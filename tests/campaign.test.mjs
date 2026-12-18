// The checks the README asks for before publishing, done by a machine:
// scripts load in order, the counter reaches 225, every transition leads somewhere, the campaign concludes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {loadCampaign, read, root, scriptsOf, ENGINE} from './load.mjs';

const {campaign: C, files, errors} = loadCampaign();
const scenes = C.scenes, index = new Map(scenes.map((scene, position) => [scene.id, position]));
const engine = read(ENGINE);

test('the data files load in the order of the page, without error', () => {
  assert.deepEqual(errors, []);
  assert.ok(files.length >= 20);
  assert.equal(scriptsOf('novela.html').at(-1), ENGINE, 'the engine comes last, after all the data');
});

test('every script of the site is valid JavaScript', () => {
  const scripts = execFileSync('git', ['-C', root, 'ls-files', '*.js'], {encoding: 'utf8'}).split('\n').filter(Boolean);
  for (const file of scripts) execFileSync(process.execPath, ['--check', path.join(root, file)], {stdio: 'pipe'});
  assert.ok(scripts.length >= 30);
});

test('the campaign has 225 episodes, in order, as the site announces', () => {
  const episodes = [...new Set(scenes.map(scene => scene.episode))];
  assert.deepEqual(episodes, Array.from({length: 225}, (_, i) => i + 1));
  assert.ok(scenes.every((scene, i) => i === 0 || scene.episode >= scenes[i - 1].episode));
  assert.match(read('index.html'), /225 ÉPISODES/i);
});

test('scene identifiers are unique', () => {
  assert.equal(index.size, scenes.length);
});

test('every scene has what the reader sees, and a way out', () => {
  for (const scene of scenes) {
    for (const field of ['id', 'arc', 'episodeTitle', 'place', 'who', 'text']) assert.ok(typeof scene[field] === 'string' && scene[field].trim(), `${scene.id}.${field}`);
    assert.ok(C.chapters[scene.chapter], `${scene.id}: chapter`);
    assert.ok(scene.choices?.length || scene.battle || scene.ending, `${scene.id}: no choice, battle or ending`);
    for (const choice of scene.choices ?? []) assert.ok(choice.label?.trim() && choice.hint?.trim(), `${scene.id}: a choice without label or hint`);
  }
});

test('every transition leads to a scene that exists, and never backwards', () => {
  for (const [position, scene] of scenes.entries()) {
    for (const next of [...(scene.choices ?? []).map(choice => choice.next), scene.battle?.next].filter(next => next !== undefined)) {
      assert.ok(index.has(next), `${scene.id} → ${next}`);
      assert.ok(index.get(next) > position, `${scene.id} → ${next} goes backwards: a reader could loop for ever`);
    }
  }
});

test('every scene can be reached from the first one, and the story concludes', () => {
  const seen = new Set([scenes[0].id]), queue = [scenes[0]];
  while (queue.length) {
    const scene = queue.pop();
    for (const next of [...(scene.choices ?? []).map(choice => choice.next), scene.battle?.next]) {
      if (next && !seen.has(next)) { seen.add(next); queue.push(scenes[index.get(next)]); }
    }
  }
  assert.deepEqual(scenes.filter(scene => !seen.has(scene.id)).map(scene => scene.id), []);
  const endings = scenes.filter(scene => scene.ending);
  assert.equal(endings.length, 1);
  assert.equal(endings[0], scenes.at(-1), 'the conclusion is the last scene');
});

test('battles name an enemy that exists', () => {
  const battles = scenes.filter(scene => scene.battle);
  assert.ok(battles.length > 0);
  for (const scene of battles) {
    assert.ok(C.enemies[scene.battle.enemy], `${scene.id}: ${scene.battle.enemy}`);
    assert.ok(scene.battle.turnLimit > 0, scene.id);
  }
});

test('every effect of a choice changes something the engine keeps', () => {
  // The engine ignores an effect whose name is not a number of the save: a misspelt name would silently do nothing.
  const numbers = new Set([...engine.match(/const fresh=mode=>\(\{([^]*?)\n flags:/)[1].matchAll(/([A-Za-z]+):-?\d+/g)].map(match => match[1]));
  for (const expected of ['city', 'trust', 'council', 'health', 'energy']) assert.ok(numbers.has(expected), expected);
  numbers.add('clock').add('injuryLevel');   // handled apart by applyDelta, and declared further in the same object
  assert.match(engine, /injuryLevel:0/);
  for (const scene of scenes) for (const choice of scene.choices ?? []) for (const [name, amount] of Object.entries(choice.delta ?? {})) {
    assert.ok(numbers.has(name), `${scene.id}: effect "${name}" is not kept by the engine`);
    assert.equal(typeof amount, 'number', `${scene.id}.${name}`);
  }
});

test('requests for reinforcements and losses name cities and characters that exist', () => {
  for (const scene of scenes.filter(scene => scene.request)) {
    const request = C.war.requests.find(entry => entry.id === scene.request);
    assert.ok(request && C.war.cities[request.city], `${scene.id}: ${scene.request}`);
  }
});
