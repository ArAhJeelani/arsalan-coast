import { useEffect, useRef } from 'react';
import { name } from '../content.ts';
import { calm } from '../lib/prefs.ts';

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
      if (h1.offsetParent === null) return;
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

export function Name() {
  const title = useElasticType();
  return (
    <h1 ref={title} aria-label={name}>
      <span className="latin" aria-hidden="true"><Word text="Arsalan" from={0} /><Word text="Jeelani." from={5} /></span>
      <span className="urdu" lang="ur" dir="rtl" aria-hidden="true">ارسلان</span>
    </h1>
  );
}
