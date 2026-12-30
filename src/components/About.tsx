import { useEffect, useRef, useState } from 'react';
import { education } from '../content.ts';
import { useInView } from '../lib/hooks.ts';
import { calm } from '../lib/prefs.ts';

function Count({ to, prefix = '' }: { to: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, '-10% 0px', true);
  const [n, set] = useState(to);
  useEffect(() => {
    if (!seen || calm()) return;
    let raf = 0;
    const from = performance.now();
    const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - from) / 1100)); set(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); set(to); };
  }, [seen, to]);
  return <span ref={ref} className="count"><span aria-hidden="true">{prefix}{n.toLocaleString('en-CA')}</span><span className="sr-only">{prefix}{to.toLocaleString('en-CA')}</span></span>;
}

export function About() {
  const e = education;
  return (
    <section className="about solid" id="about" aria-labelledby="about-title" data-component="About">
      <div className="wrap">
        <div className="about-grid">
          <figure className="about-name"><span lang="ur" dir="rtl">ارسلان</span><figcaption>Arsalan, meaning lion</figcaption></figure>
          <div className="about-copy">
            <h2 id="about-title">I like finding out why.</h2>
            <p>Each project here makes something easier to see. NetworkLens looks at a page load, SpeedBump at the real price of a trade, and One Dua Away at the gap between how you feel and the words you would search for.</p>
            <p>Different subjects, same habit: take a system apart, measure it, then build an interface that lets someone else see what I saw. That is also what draws me to computer vision at Reality Labs, where the system is a hand and the interface is thin air.</p>
            <p className="motto">To strive is to sacrifice.</p>
          </div>
        </div>
        <div className="school">
          <h3>{e.school}</h3>
          <dl>
            <div><dt>Degree</dt><dd>{e.degree}</dd></div><div><dt>Dates</dt><dd>{e.dates}</dd></div><div><dt>GPA</dt><dd>{e.gpa}</dd></div><div><dt>Activities</dt><dd>{e.activities}</dd></div>
            <div className="wide"><dt>Relevant coursework</dt><dd>{e.courses.join(', ')}</dd></div>
          </dl>
        </div>
        <div className="community">
          <h3>Outside of code</h3>
          <article><h4>Youth in Policing</h4><p className="big"><Count to={10000} prefix="$" /> <small>helped raise for a local support centre</small></p><p className="big"><Count to={3000} /> <small>food items helped collect for a local food bank</small></p></article>
          <article><h4>TD Talent Lab × MINA Project</h4><p>A two-year mentorship program with workshops in fintech, cybersecurity and investment banking. I worked with other mentees to develop and present team business projects.</p></article>
        </div>
      </div>
    </section>
  );
}
