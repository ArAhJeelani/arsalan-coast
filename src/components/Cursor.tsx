import { useEffect, useRef } from 'react';

/** A label that trails the native cursor over things that respond in a non-obvious way. The real cursor is never hidden. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.24; y += (ty - y) * 0.24;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      const label = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '' : '';
      if (label) el.firstElementChild!.textContent = label;
      if (label && el.dataset.on !== 'true') { x = tx; y = ty; }
      el.dataset.on = String(Boolean(label));
      raf ||= requestAnimationFrame(tick);
    };
    const leave = () => { el.dataset.on = 'false'; };
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, []);
  return <div ref={ref} className="cursor-label" aria-hidden="true"><span /></div>;
}
