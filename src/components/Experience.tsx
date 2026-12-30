import { lazy, Suspense, useRef, useState } from 'react';
import { experience } from '../content.ts';
import { useInView } from '../lib/hooks.ts';

const views = { reality: lazy(() => import('./Hand.tsx')), fym: lazy(() => import('./Reflow.tsx')) };
type Key = keyof typeof views;

export function Experience() {
  const [active, setActive] = useState<Key>('reality');
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, '600px 0px', true);
  const View = views[active];
  return (
    <section className="experience solid" id="experience" aria-labelledby="experience-title" data-component="Experience">
      <div className="wrap">
        <h2 id="experience-title">Experience</h2>
        <div className="experience-grid">
          <div className="roles">
            {(Object.keys(views) as Key[]).map((k) => { const e = experience[k]; return (
              <article key={k} data-active={active === k}>
                <h3><button aria-expanded={active === k} aria-controls="experience-view" onClick={() => setActive(k)}>{e.place}</button></h3>
                <p className="role-meta">{e.role}<br />{e.dates}<br />{e.where}</p>
                <ul>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </article>); })}
          </div>
          <div className="experience-view" id="experience-view" ref={ref}><div className="panel" key={active}><Suspense fallback={<div className="view-wait"><p>Loading</p></div>}>{near && <View />}</Suspense></div></div>
        </div>
      </div>
    </section>
  );
}
