// Opens every page and plays the whole campaign in a real browser, served with the policy of _headers.
// Run with: npm run test:browser (needs Playwright and its Chromium).
import {chromium} from 'playwright';
import http from 'node:http';
import {readFileSync, existsSync, statSync, readdirSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '../..');
const policy = readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) { response.writeHead(404).end(); return; }
  response.writeHead(200, {'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': policy}).end(readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const SAVE = 'divine-shadow-campaign-v8';

const browser = await chromium.launch();
const problems = [];
async function open(url) {
  const page = await browser.newPage({viewport: {width: 1280, height: 900}});
  page.on('pageerror', error => problems.push(`${url}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') problems.push(`${url}: ${message.text()}`); });
  page.on('request', request => { if (!request.url().startsWith(base) && !/^(data|blob):/.test(request.url())) problems.push(`${url}: outside request ${request.url()}`); });
  page.on('response', response => { if (response.status() >= 400) problems.push(`${url}: ${response.status()} ${decodeURIComponent(response.url().replace(base, ''))}`); });
  await page.goto(base + url);
  return page;
}

// Plays from where the save is until the campaign ends or `limit` scenes have gone by.
// The loop lives in the page (one round trip, not one per click) and only reads what a reader sees: visible, enabled buttons.
const play = (page, pick, limit) => page.evaluate(async ({SAVE, pick, limit}) => {
  const visible = element => element && !element.hidden && element.offsetParent !== null && !element.disabled;
  const all = selector => [...document.querySelectorAll(selector)].filter(visible);
  const state = () => JSON.parse(localStorage.getItem(SAVE) || 'null');
  const start = state()?.index ?? 0, battles = new Set();
  let same = 0, signature = '';
  for (let step = 0; step < 20000; step++) {
    const save = state();
    if (save?.finished || (save && save.index - start >= limit)) return {finished: Boolean(save.finished), index: save.index, ending: save.ending, battles: battles.size, steps: step};
    if (save?.battle) battles.add(save.index);
    const combat = all('#combat-actions button'), actions = all('#world-actions button');
    const button = ['cinematic-skip', 'encounter-close'].map(id => document.getElementById(id)).find(visible)
      ?? (combat.length ? combat[pick === 'last' ? combat.length - 1 : step % combat.length] : null)
      ?? (actions.length ? actions[pick === 'last' ? actions.length - 1 : 0] : null)
      ?? all('#encounter-options button, #adventure-ending button')[0]
      ?? [document.getElementById('dialogue-skip')].find(visible);
    const now = `${save?.index}|${JSON.stringify(save?.battle ?? null)}|${button?.textContent}`;
    same = now === signature ? same + 1 : 0;
    signature = now;
    if (same > 80) return {stuck: true, index: save?.index, scene: window.DS_CAMPAIGN.scenes[save?.index ?? 0].id, button: button?.textContent ?? null};
    button?.click();
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  return {stuck: true, index: state()?.index, reason: 'too many steps'};
}, {SAVE, pick, limit});

try {
  // Every page opens, with its images, under the policy.
  const pages = readdirSync(root).filter(file => file.endsWith('.html') && file !== 'novela-adventure.html').sort();
  let images = 0;
  for (const file of pages) {
    const page = await open(file);
    await page.evaluate(() => { for (const image of document.images) image.loading = 'eager'; });
    await page.waitForLoadState('networkidle');
    const broken = await page.evaluate(() => [...document.images].filter(image => image.isConnected && image.complete && !image.naturalWidth && image.getAttribute('src')).map(image => image.getAttribute('src')));
    assert.deepEqual(broken, [], file);
    images += await page.evaluate(() => document.images.length);
    await page.close();
  }
  console.log(`PASS ${pages.length} pages s'ouvrent, ${images} images affichées, aucune manquante`);

  const home = await open('index.html');
  await home.evaluate(() => document.fonts.ready);
  const fonts = await home.evaluate(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replace(/['"]/g, '')));
  assert.ok(fonts.includes('Barlow Condensed') && fonts.includes('DM Sans'), `fonts loaded: ${fonts}`);
  await home.close();
  console.log('PASS polices servies par le site');

  // The old address of the campaign still leads to it.
  const old = await open('novela-adventure.html?x=1#suite');
  await old.waitForURL(base + 'novela.html?x=1#suite');
  await old.close();

  // The whole campaign, twice: story mode taking the first choice, ruthless mode taking the last.
  for (const [mode, pick, label] of [['history-mode', 'first', 'histoire, premier choix'], ['ruthless-mode', 'last', 'impitoyable, dernier choix']]) {
    const page = await open('novela.html');
    await page.click(`#${mode}`);
    // Stop in the middle, reload, and go on: the save must bring the reader back to the same scene.
    const half = await play(page, pick, 300);
    assert.ok(!half.stuck && !half.finished && half.index >= 300, `${label}: ${JSON.stringify(half)}`);
    await page.reload();
    assert.equal(await page.evaluate(SAVE => JSON.parse(localStorage.getItem(SAVE)).index, SAVE), half.index, 'the save survives a reload');
    assert.ok(await page.isHidden('#mode-setup'), 'a saved game resumes without asking for the mode again');
    const end = await play(page, pick, Infinity);
    assert.ok(end.finished, `${label}: ${JSON.stringify(end)}`);
    assert.equal(end.index, 685, `${label}: the campaign ends on its last scene`);
    assert.ok(end.ending?.title && end.ending?.text, `${label}: an ending is written`);
    assert.ok(await page.isVisible('#adventure-ending'));
    assert.equal(await page.textContent('#ending-title'), end.ending.title);
    console.log(`PASS campagne (${label}) : jouée de la première scène à la conclusion « ${end.ending.title} », ${half.battles + end.battles} combats, reprise après rechargement`);
    await page.close();
  }

  assert.deepEqual(problems, []);
  console.log('PASS aucune erreur, aucune requête hors du site, aucun fichier manquant, aucune violation de la politique de sécurité');
} finally {
  await browser.close();
  server.close();
}
