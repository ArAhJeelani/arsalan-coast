import { lazy, Suspense, useEffect, useState } from 'react';
import { type Project, projects } from '../content.ts';

const CaseStudy = lazy(() => import('./CaseStudy.tsx'));

function useCase() {
  const [id, set] = useState<Project['id'] | null>(null);
  useEffect(() => {
    const read = () => set(projects.find((p) => location.hash === `#case-${p.id}`)?.id ?? null);
    read();
    addEventListener('hashchange', read);
    addEventListener('popstate', read);
    return () => { removeEventListener('hashchange', read); removeEventListener('popstate', read); };
  }, []);
  const close = () => { if (id) history.replaceState(null, '', `#${id}`); set(null); };
  return [id, close] as const;
}

function Stop({ p }: { p: Project }) {
  return (
    <article className="project" id={p.id} data-project={p.id} data-stop={p.id} aria-labelledby={`${p.id}-title`} data-component="Project">
      <div className="panel project-card">
        <h3 id={`${p.id}-title`}>{p.name}</h3>
        <p className="project-line">{p.line}</p>
        <p className="project-summary">{p.summary}</p>
        <p>{p.study.approach}</p>
        <dl className="proof">{p.metrics.filter((m) => m.status === 'verified').slice(0, 3).map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd><dd className="basis">{m.basis}</dd></div>)}</dl>
        <ul className="stack" aria-label="Technologies">{p.stack.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="project-links"><a className="button primary" href={`#case-${p.id}`}>Read the case study</a>{p.repo ? <a className="text-link" href={p.repo} target="_blank" rel="noreferrer">Source on GitHub</a> : <span className="muted">Source is private</span>}</p>
      </div>
    </article>
  );
}

export function Work() {
  const [study, close] = useCase();
  const [active, setActive] = useState('');
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setActive(e.target.id); }, { rootMargin: '-40% 0px -59% 0px' });
    for (const p of projects) io.observe(document.getElementById(p.id)!);
    return () => io.disconnect();
  }, []);
  return (
    <section className="work" id="work" aria-labelledby="work-title" data-component="Work">
      <div className="wrap work-intro" data-stop="sail">
        <h2 id="work-title">I build software that shows its work.</h2>
        <p>Where a request stalled, what a trade really cost, why a search found what it found. Three projects, three stops around the harbour.</p>
      </div>
      <nav className="switcher" aria-label="Projects"><div className="wrap">{projects.map((p) => <a key={p.id} href={`#${p.id}`} aria-current={active === p.id ? 'true' : undefined}>{p.name}</a>)}</div></nav>
      {projects.map((p) => <Stop key={p.id} p={p} />)}
      <Suspense fallback={null}>{study && <CaseStudy key={study} id={study} onClose={close} />}</Suspense>
    </section>
  );
}
