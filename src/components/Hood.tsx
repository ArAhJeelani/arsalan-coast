import { useEffect, useState } from 'react';
import { ui } from '../lib/prefs.ts';
import { harbour } from '../coast/bridge.ts';
import type { Overrides } from '../coast/renderer.ts';

interface Vitals { lcp: number | null; cls: number; long: number }
const kb = (n: number) => `${Math.round(n / 1000).toLocaleString('en-CA')} kB`;

/** All of these come from the running page. If the browser does not report one, it says so. */
function useVitals() {
  const [v, set] = useState<Vitals>({ lcp: null, cls: 0, long: 0 });
  useEffect(() => {
    const observers: PerformanceObserver[] = [];
    const watch = (type: string, fn: (e: PerformanceEntry) => void) => {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) return;
      const o = new PerformanceObserver((list) => list.getEntries().forEach(fn));
      o.observe({ type, buffered: true });
      observers.push(o);
    };
    watch('largest-contentful-paint', (e) => set((s) => ({ ...s, lcp: e.startTime })));
    watch('layout-shift', (e) => { const l = e as PerformanceEntry & { value: number; hadRecentInput: boolean }; if (!l.hadRecentInput) set((s) => ({ ...s, cls: s.cls + l.value })); });
    watch('longtask', () => set((s) => ({ ...s, long: s.long + 1 })));
    return () => observers.forEach((o) => o.disconnect());
  }, []);
  return v;
}

const notes: [string, string][] = [
  ['A painting with depth', 'A depth model read the painting once, on my laptop. Its answer was fitted to the sea, which is a flat plane with a known horizon, so every wall, hill and hull has a position in one consistent space.'],
  ['Projected, not modelled', 'The brushwork is thrown onto that geometry from the painter’s viewpoint, a trick from film matte painting. From the starting position the 3D scene and the canvas are the same picture.'],
  ['What the boats were hiding', 'Sky, land and boats are separate layers. The house behind the mast, the hills behind the town and the water under each hull were filled in from nearby strokes.'],
  ['One sea for everything', 'Waves are a sum of five sines plus ripples from your cursor. The boats read the same function to know how high to float and how far to lean.'],
];

export default function Hood() {
  const { coast } = harbour.use();
  const vitals = useVitals();
  const [, tick] = useState(0);
  const [page, setPage] = useState({ nodes: 0, bytes: 0, script: 0 });
  const [grid, setGrid] = useState(true);
  const [bounds, setBounds] = useState(true);

  useEffect(() => {
    const read = () => {
      const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[];
      setPage({
        nodes: document.getElementsByTagName('*').length,
        bytes: files.reduce((s, f) => s + f.transferSize, 0),
        script: files.filter((f) => /\.js($|\?)/.test(f.name)).reduce((s, f) => s + f.encodedBodySize, 0),
      });
      tick((n) => n + 1);
    };
    read();
    const id = setInterval(read, 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-bounds', bounds);
    return () => root.removeAttribute('data-bounds');
  }, [bounds]);
  useEffect(() => () => {
    const c = harbour.get().coast;
    if (c) { Object.assign(c.overrides, { depth: 1, sea: 1, relief: 1, show: 0 }); c.start(); }
  }, []);

  const s = coast?.stats;
  const slider = (label: string, key: keyof Overrides, max: number, fallback: number) => (
    <label className="slider">{label}
      <input type="range" min={0} max={max} step={max / 100} defaultValue={coast?.overrides[key] ?? fallback} disabled={!coast}
        onChange={(e) => { if (coast) { coast.overrides[key] = Number(e.target.value); coast.start(); } }} />
    </label>
  );
  return (
    <>
      {grid && <div className="hood-grid" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>}
      <aside className="hood" aria-label="Under the hood">
        <header><h2>Under the hood</h2><button className="icon-button" onClick={() => ui.set({ hood: false })} aria-label="Close Under the hood"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg></button></header>
        <h3>Measured on your device</h3>
        <dl className="readings">
          <div><dt>Harbour</dt><dd>{!s ? 'Still painting' : s.running ? (s.fps ? `${s.fps} fps` : 'Measuring') : 'Idle'}</dd></div>
          <div><dt>Script time per frame</dt><dd>{s?.fps ? `${s.frameMs.toFixed(1)} ms` : '–'}</dd></div>
          <div><dt>Triangles</dt><dd>{s ? s.triangles.toLocaleString('en-CA') : '–'}</dd></div>
          <div><dt>Draw calls</dt><dd>{s?.drawCalls ?? '–'}</dd></div>
          <div><dt>Render scale</dt><dd>{s ? `${s.scale.toFixed(2)}×` : '–'}</dd></div>
          <div><dt>Largest paint</dt><dd>{vitals.lcp === null ? 'Not reported' : `${(vitals.lcp / 1000).toFixed(2)} s`}</dd></div>
          <div><dt>Layout shift</dt><dd>{vitals.cls.toFixed(3)}</dd></div>
          <div><dt>Long tasks</dt><dd>{vitals.long}</dd></div>
          <div><dt>DOM elements</dt><dd>{page.nodes.toLocaleString('en-CA')}</dd></div>
          <div><dt>JavaScript, compressed</dt><dd>{kb(page.script)}</dd></div>
          <div><dt>Transferred</dt><dd>{page.bytes ? kb(page.bytes) : 'From cache'}</dd></div>
        </dl>
        <h3>Take the painting apart</h3>
        <p>These change what the renderer is drawing right now.</p>
        {slider('Paint off, geometry on', 'show', 1, 0)}
        {slider('Depth, from flat canvas to harbour', 'depth', 1, 1)}
        {slider('Swell', 'sea', 2.5, 1)}
        {slider('Light raking across the paint', 'relief', 3, 1)}
        <h3>Page structure</h3>
        <label className="check"><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} />Layout grid</label>
        <label className="check"><input type="checkbox" checked={bounds} onChange={(e) => setBounds(e.target.checked)} />Component boundaries</label>
        <h3>How it works</h3>
        {notes.map(([t, d]) => <details key={t}><summary>{t}</summary><p>{d}</p></details>)}
      </aside>
    </>
  );
}
