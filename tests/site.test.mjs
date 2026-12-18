import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import path from 'node:path';
import {read, exists, pages, root, scriptsOf, loadCampaign} from './load.mjs';

const local = target => decodeURIComponent(target.split(/[?#]/)[0]).replace(/^\.\//, '');

test('every script, stylesheet, image and link of a page points at a file that exists', () => {
  assert.ok(pages.length >= 14);
  for (const page of pages) {
    const html = read(page);
    for (const [, target] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|#|data:)/.test(target)) continue;
      assert.ok(exists(local(target) || 'index.html'), `${page} → ${target}`);
    }
  }
});

test('nothing is loaded from another site', () => {
  for (const page of pages) assert.doesNotMatch(read(page), /<(script|link|img|iframe)[^>]+(src|href)="https?:/, page);
  for (const file of readdirSync(root).filter(file => file.endsWith('.css'))) assert.doesNotMatch(read(file), /url\(['"]?https?:|@import url\(['"]?https?:/, file);
});

test('no script or handler is written in a page', () => {
  for (const page of pages) assert.doesNotMatch(read(page), /<script(?![^>]*\ssrc=)|\son[a-z]+="/, page);
});

test('the fonts are served by the site, with their licence', () => {
  const css = read('fonts/fonts.css');
  const files = [...css.matchAll(/url\(\.\/([^)]+)\)/g)].map(match => match[1]);
  assert.equal(files.length, 18);
  for (const file of files) assert.ok(exists(`fonts/${file}`), file);
  for (const [family, weights] of [['Barlow Condensed', [500, 600, 700, 800, 900]], ['DM Sans', [400, 500, 600, 700]]]) {
    for (const weight of weights) assert.match(css, new RegExp(`font-family: '${family}';[^}]*font-weight: ${weight};`), `${family} ${weight}`);
  }
  assert.match(read('fonts/OFL-barlow-condensed.txt'), /SIL Open Font License/i);
  assert.match(read('fonts/OFL-dm-sans.txt'), /SIL Open Font License/i);
  assert.match(read('styles.css'), /^@import url\('\.\/fonts\/fonts\.css'\);/);
});

test('the portraits named by the site exist', () => {
  // Cast: the table of site-cast.js. A portrait under hd/ falls back to the plain file, so one of the two is enough.
  const table = JSON.parse(read('site-cast.js').match(/const portraits=(\{[^}]+\})/)[1]);
  assert.ok(Object.keys(table).length >= 20);
  for (const [id, file] of Object.entries(table)) assert.ok(exists(`assets/cast/${file}`) || exists(`assets/cast/${id}.webp`), `cast ${id}`);
  // Population: forty residents, numbered 00 to 39.
  for (let n = 0; n < 40; n++) {
    const file = `portrait-${String(n).padStart(2, '0')}.webp`;
    assert.ok(exists(`assets/population/new/${file}`) || exists(`assets/population/hd/${file}`), file);
  }
  // Enemies of the battles.
  const {campaign} = loadCampaign();
  const arts = JSON.parse(read('novela-campaign.js').match(/const enemyArts=(\{[^}]+\})/)[1].replace(/(\w+):/g, '"$1":'));
  for (const enemy of Object.keys(campaign.enemies)) assert.ok(exists(`assets/enemies/${arts[enemy] ?? 'shade'}.svg`), `enemy ${enemy}`);
});

test('the security policy only allows what this site serves', () => {
  const policy = read('_headers').match(/Content-Security-Policy: (.+)/)[1];
  assert.equal(policy.match(/script-src[^;]*/)[0], "script-src 'self'");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /font-src 'self'/);
});

test('the version is written once and the README quotes the same', () => {
  assert.ok(read('README.md').includes(`Version ${JSON.parse(read('package.json')).version}`));
});
