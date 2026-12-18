// Exercise the lab's real simulation independently of the artwork and the DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function lab() {
  const effects = [];
  const window = { fx: (...args) => effects.push(args), sound: { play() {} } };
  for (const name of ['loot', 'combat']) {
    runInNewContext(readFileSync(`public/six-feet-under/lab/${name}.js`, 'utf8'), { window });
  }
  return { ...window, effects };
}

test('Last Rest batches finite world geometry with unit normals and raised emitters', () => {
  const window = {};
  runInNewContext(readFileSync('public/six-feet-under/lab/cemetery.js', 'utf8'), { window });
  const { vertices, lights, candles } = window.buildCemetery();
  assert.equal(vertices.length % 30, 0);
  assert.ok(vertices.length > 0 && vertices.every(Number.isFinite));
  let tallest = 0;
  for (let i = 0; i < vertices.length; i += 10) {
    tallest = Math.max(tallest, vertices[i + 2]);
    const length = Math.hypot(vertices[i + 3], vertices[i + 4], vertices[i + 5]);
    assert.ok(Math.abs(1 - length) < 0.001);
  }
  assert.ok(tallest > 100);
  assert.ok(candles.length > lights.length && lights.length > 0);
  assert.ok(candles.every(([, , height]) => height > 0));
});

test('Last Rest stages a replayable, dodgeable Hangman charge without replacing the sandbox', () => {
  const { Combat, effects } = lab();
  const config = Object.freeze({ sandbox: true, waves: false, aim: 'assist' });
  const run = () => Combat.create(0, 3, [0, 7], 92, config);
  const g = run();
  assert.equal(g.enemies.length, 0);
  Combat.startEncounter(g);
  const boss = g.enemies.find((p) => p.type === 4);
  assert.ok(boss.x > g.x && boss.y < g.y);
  assert.equal(boss.spawn, 0);
  const replay = run();
  Combat.startEncounter(replay);
  assert.deepEqual(g.enemies, replay.enemies);
  Combat.step(g, 1 / 60, { fire: true, ax: boss.x - g.x, ay: boss.y - g.y });
  assert.ok(boss.hp < boss.maxhp);
  assert.equal(g.ammo[0], 5);
  assert.ok(effects.some(([type, , , opts]) => type === 'shot' && opts.target === boss));
  for (let i = 0; i < 90 && !g.tells.length; i++) Combat.step(g, 1 / 60);
  assert.ok(g.tells.some((q) => q.owner === boss && q.kind === 'line'));
  Combat.step(g, 1 / 60, { dash: true, y: 1 });
  assert.ok(g.echo);
  for (let i = 0; i < 55; i++) Combat.step(g, 1 / 60);
  assert.ok(boss.charge > 0);
  assert.equal(g.hp, g.maxhp);
  Combat.clear(g);
  assert.equal(g.tells.length + g.enemies.length, 0);
});
