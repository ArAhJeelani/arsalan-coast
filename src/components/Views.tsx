import type { ReactNode } from 'react';
import { projects } from '../content.ts';
import { Contributions } from './Contributions.tsx';
import { Name } from './Name.tsx';

/** A word with a pastel brushstroke behind it. */
const Painted = ({ tone, children }: { tone: 'ochre' | 'blue' | 'sage' | 'clay'; children: ReactNode }) => <strong className={`painted ${tone}`}>{children}</strong>;
const Mark = ({ file }: { file: string }) => <img src={`/assets/marks/${file}`} alt="" />;

export const About = () => (
  <>
    <Name />
    <div className="prose rise">
      <p>I’m a computer science student at the <Painted tone="ochre"><svg viewBox="50 40 70 82" aria-hidden="true"><image href="/assets/waterloo-logo.png" width="400" height="160" /></svg>University of Waterloo</Painted>.</p>
      <p>I’m a software developer at <Painted tone="blue"><Mark file="reality-labs.webp" />Waterloo Reality Labs</Painted>, working on real-time hand tracking for VR.</p>
      <p className="motto">To Strive is to Sacrifice</p>
    </div>
    <Contributions />
  </>
);

export const Projects = () => (
  <>
    <h2>Projects<i>.</i></h2>
    <ul className="projects">
      {projects.map((p) => (
        <li key={p.id}>
          <h3><Painted tone={p.tone}><Mark file={p.logo} />{p.repo ? <a href={p.repo}>{p.name}</a> : p.name}</Painted></h3>
          <p>{p.text}</p>
          <p className="stack">{p.stack.join(', ')}</p>
        </li>
      ))}
    </ul>
  </>
);

export const Outside = () => (
  <>
    <h2>Outside of code<i>.</i></h2>
    <div className="prose">
      <p>When I’m not at a keyboard, I’m playing <Painted tone="clay"><Mark file="basketball.webp" />basketball</Painted>.</p>
      <p>With <Painted tone="blue"><Mark file="drps.webp" />Durham Regional Police</Painted>’s Youth in Policing program, I helped raise $10,000 for a local support centre and collect 3,000 food items for a food bank.</p>
      <p>I also spent two years being mentored through <Painted tone="sage"><Mark file="td.svg" />TD Talent Lab</Painted>, with workshops in fintech, cybersecurity and investment banking.</p>
    </div>
  </>
);
