import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { boats, CX, FOCAL, HORIZON, place, stops } from '../src/coast/scenes.ts';

test('from the painter’s viewpoint, a placed point projects back to its own pixel', () => {
  for (const [px, d, py] of [[575, 144, 790], [1152, 37, 700], [1480, 16, 640], [40, 200, 300]] as const) {
    const [x, y, z] = place(px, d, py);
    assert.ok(Math.abs((FOCAL * x) / -z + CX - px) < 1e-9);
    assert.ok(Math.abs((FOCAL * (1 - y)) / -z + HORIZON - py) < 1e-9);
  }
});
test('boats float: every hull meets the sea at height zero', () => { for (const b of boats) assert.ok(Math.abs(place(b.px, b.d)[1]) < 1e-9); });
test('the voyage starts exactly where the painter stood', () => assert.deepEqual(stops.hero.eye, [0, 1, 0]));
test('the painting layers exist', () => { for (const f of [...['base.webp', 'land.webp', 'boats.webp', 'depth.png', 'still.webp', 'base-large.webp', 'land-large.webp', 'boats-large.webp'].map((n) => `/assets/coast/${n}`), ...['networklens.png', 'speedbump.svg', 'dua.webp', 'drps.webp', 'td.svg'].map((n) => `/assets/marks/${n}`), ...['basketball', 'reality-labs', 'stroke-ochre', 'stroke-blue', 'stroke-sage', 'stroke-clay'].map((n) => `/assets/marks/${n}.webp`)]) assert.ok(existsSync(`public${f}`), f); });
test('no retired projects or contact details are published', () => {
  const text = readFileSync('src/content.ts', 'utf8') + readFileSync('src/components/Views.tsx', 'utf8') + readFileSync('index.html', 'utf8');
  assert.doesNotMatch(text, /AutoDex|Jespen|graveyard|@uwaterloo|linkedin/i);
  assert.doesNotMatch(text, /\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/);
});
