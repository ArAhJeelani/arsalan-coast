import { useEffect, useRef } from 'react';
import { person } from '../content.ts';
import { calm } from '../lib/prefs.ts';
import { Clock } from './Clock.tsx';
import { CopyEmail } from './CopyEmail.tsx';

/** Letters take on more ink as the cursor passes, using the typeface's weight axis. */
function useElasticType() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h1 = ref.current;
    if (!h1 || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const letters = [...h1.querySelectorAll<HTMLElement>('.letter')];
    const now = letters.map(() => 0);
    let x = -9999, y = -9999, raf = 0;
    const tick = () => {
      raf = 0;
      let moving = false;
      const size = parseFloat(getComputedStyle(h1).fontSize);
      const boxes = letters.map((l) => l.getBoundingClientRect());
      letters.forEach((l, i) => {
        const b = boxes[i]!;
        const d = Math.hypot(b.left + b.width / 2 - x, (b.top + b.height / 2 - y) * 0.9);
        const goal = calm() ? 0 : Math.exp(-((d / (size * 0.95)) ** 2));
        now[i]! += (goal - now[i]!) * 0.14;
        if (Math.abs(goal - now[i]!) > 0.004) moving = true;
        l.style.setProperty('--pull', now[i]!.toFixed(3));
      });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (scrollY > innerHeight) return;
      x = e.clientX; y = e.clientY;
      raf ||= requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return ref;
}

const Word = ({ text, from }: { text: string; from: number }) => (
  <span className="word" aria-hidden="true">
    {[...text].map((c, i) => <span className="mask" key={i}><span className="letter" style={{ '--i': i + from } as React.CSSProperties}>{c}</span></span>)}
  </span>
);

/** The brushstroke and shield from the first version of this site. */
const Waterloo = () => (
  <p className="waterloo">
    <svg className="splash" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="pigment" x="-15%" y="-35%" width="130%" height="170%">
          <feTurbulence type="fractalNoise" baseFrequency=".045 .24" numOctaves="4" seed="18" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="6" result="rough" />
          <feDiffuseLighting in="grain" surfaceScale="1.1" diffuseConstant="1.05" lightingColor="#fff8e8" result="ridges"><feDistantLight azimuth="225" elevation="48" /></feDiffuseLighting>
          <feBlend in="rough" in2="ridges" mode="multiply" /><feComposite in2="rough" operator="in" />
        </filter>
      </defs>
      <g filter="url(#pigment)" fill="none" strokeLinecap="round">
        <path d="M38 67Q180 35 355 55" stroke="#ddc583" strokeWidth="53" opacity=".48" />
        <path d="M50 79Q190 60 342 66" stroke="#eddaad" strokeWidth="24" opacity=".5" />
        <path d="M73 38L330 35M40 89L305 78" stroke="#c6ae75" strokeWidth="3" opacity=".22" />
        <path d="M62 57L340 48M93 84L320 71" stroke="#f7ead0" strokeWidth="2" opacity=".35" />
      </g>
    </svg>
    <span>Computer Science @ University of Waterloo</span>
    <svg className="shield" viewBox="50 40 70 82" aria-hidden="true"><image href="/assets/waterloo-logo.png" width="400" height="160" /></svg>
  </p>
);

export function Hero() {
  const title = useElasticType();
  return (
    <section className="hero" id="home" data-stop="hero" data-component="Hero" aria-label="Introduction">
      <div className="hero-name">
        <h1 ref={title} aria-label={person.name}>
          <span className="latin" aria-hidden="true"><Word text="Arsalan" from={0} /><Word text="Jeelani." from={5} /></span>
          <i aria-hidden="true" />
          <span className="urdu" lang="ur" dir="rtl" aria-hidden="true">ارسلان</span>
        </h1>
        <p className="motto rise">To Strive is to Sacrifice</p>
        <div className="rise"><Waterloo /></div>
        <div className="hero-links rise">
          <a className="button primary" href={person.resume} target="_blank" rel="noreferrer">Resume</a>
          <a className="text-link" href={person.github} target="_blank" rel="noreferrer">GitHub</a>
          <a className="text-link" href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <CopyEmail />
        </div>
      </div>
      <div className="hero-foot rise">
        <p><Clock /></p>
        <a className="scroll-cue" href="#work"><span>Take a sail around</span><svg viewBox="0 0 16 40" aria-hidden="true"><path d="M8 0v38M2 32l6 6 6-6" /></svg></a>
      </div>
      <button className="skip-intro">Skip intro</button>
    </section>
  );
}
