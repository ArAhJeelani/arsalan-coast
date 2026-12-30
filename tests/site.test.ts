import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { boats, CX, FOCAL, HORIZON, place, stops } from '../src/coast/scenes.ts';
import { person, projects } from '../src/content.ts';

test('from the painter’s viewpoint, a placed point projects back to its own pixel', () => {
  for (const [px, d, py] of [[575, 144, 790], [1152, 37, 700], [1480, 16, 640], [40, 200, 300]] as const) {
    const [x, y, z] = place(px, d, py);
    assert.ok(Math.abs((FOCAL * x) / -z + CX - px) < 1e-9);
    assert.ok(Math.abs((FOCAL * (1 - y)) / -z + HORIZON - py) < 1e-9);
  }
});
test('boats float: every hull meets the sea at height zero', () => { for (const b of boats) assert.ok(Math.abs(place(b.px, b.d)[1]) < 1e-9); });
test('the voyage starts exactly where the painter stood', () => assert.deepEqual(stops.hero, { eye: [0, 1, 0], zoom: 1, look: null, dusk: 0 }));
test('unverified numbers cannot reach the project cards', () => {
  for (const p of projects) { const shown = p.metrics.filter((m) => m.status === 'verified'); assert.ok(shown.length >= 3); for (const m of p.metrics) assert.ok(m.basis); }
  assert.ok(!projects.flatMap((p) => p.metrics).some((m) => m.status === 'verified' && /95%|1,000\+|30\+/.test(m.value)));
});
test('the resume and painting layers exist', () => { for (const f of [person.resume, ...['base.webp', 'land.webp', 'boats.webp', 'depth.png', 'still.webp'].map((n) => `/assets/coast/${n}`)]) assert.ok(existsSync(`public${f}`), f); });
test('retired projects are gone and no phone number is published', () => {
  const text = readFileSync('src/content.ts', 'utf8') + readFileSync('index.html', 'utf8');
  assert.doesNotMatch(text, /AutoDex|Jespen|graveyard/i);
  assert.doesNotMatch(text, /\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/);
});
