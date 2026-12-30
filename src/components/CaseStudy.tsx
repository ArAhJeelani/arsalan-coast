import { projects, type Project } from '../content.ts';
import { Architecture } from './Architecture.tsx';
import { Dialog } from './Dialog.tsx';

export default function CaseStudy({ id, onClose }: { id: Project['id']; onClose: () => void }) {
  const i = projects.findIndex((p) => p.id === id), p = projects[i]!, next = projects[(i + 1) % projects.length]!, s = p.study;
  return (
    <Dialog label={`${p.name} case study`} className="case" onClose={onClose}>
      <div className="case-bar"><span>{p.name}</span><button className="button small" onClick={onClose}>Back to the harbour</button></div>
      <article data-project={p.id}>
        <header><h2>{p.name}</h2><p>{p.summary}</p></header>
        <section className="case-pair"><div><h3>The problem</h3><p>{s.problem}</p></div><div><h3>Why it exists</h3><p>{s.why}</p></div></section>
        <section><h3>How it fits together</h3><p className="case-lead">{s.approach}</p><Architecture project={p} /></section>
        <section><h3>Decisions that shaped it</h3><dl className="decisions">{s.decisions.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
        <section className="case-pair"><div><h3>The hard part</h3><p>{s.challenges}</p></div><div><h3>Performance</h3><p>{s.performance}</p></div></section>
        <section><h3>Measured results</h3><dl className="proof">{p.metrics.filter((m) => m.status === 'verified').map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd><dd className="basis">{m.basis}</dd></div>)}</dl></section>
        <section><h3>Testing</h3><p className="case-lead">{s.testing}</p></section>
        <section className="case-pair"><div><h3>Limits</h3><ul>{s.limits.map((l) => <li key={l}>{l}</li>)}</ul></div><div><h3>What comes next</h3><ul>{s.next.map((l) => <li key={l}>{l}</li>)}</ul></div></section>
        <footer><a href={`#case-${next.id}`}><span>Next case study</span>{next.name}</a></footer>
      </article>
    </Dialog>
  );
}
