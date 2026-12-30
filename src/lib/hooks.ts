import { type RefObject, useEffect, useRef, useState } from 'react';

/** True while the element is within `margin` of the viewport. With `once`, stays true after the first time. */
export function useInView(ref: RefObject<Element | null>, margin = '0px', once = false) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setSeen(e!.isIntersecting);
      if (e!.isIntersecting && once) io.disconnect();
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, once]);
  return seen;
}

/** Runs `tick(dtMs)` every frame while active, and cleans up after itself. */
export function useFrame(active: boolean, tick: (dt: number) => void) {
  const saved = useRef(tick);
  useEffect(() => { saved.current = tick; });
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      saved.current(Math.min(100, Math.max(0, t - last)));
      last = t;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, set] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => set({ width: el.clientWidth, height: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export function useCopy(text: string) {
  const [state, set] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => set('idle'), 2200);
    return () => clearTimeout(t);
  }, [state]);
  const copy = () => navigator.clipboard.writeText(text).then(() => set('copied'), () => set('failed'));
  return [state, copy] as const;
}
