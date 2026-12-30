import { useEffect, useRef } from 'react';
import { harbour } from '../coast/bridge.ts';
import type { Coast } from '../coast/renderer.ts';
import type { StopName } from '../coast/scenes.ts';
import { usePrefs } from '../lib/prefs.ts';

const wakeups = ['keydown', 'pointerdown', 'wheel', 'touchmove'] as const;

export function Landscape() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { theme, motion } = usePrefs();
  const { coast, failed } = harbour.use();

  useEffect(() => {
    let engine: Coast | null = null, gone = false, timer = 0;
    const root = document.documentElement;
    const finish = () => { root.dataset.intro = 'done'; try { sessionStorage.setItem('opened', '1'); } catch { /* private mode */ } };
    const playing = root.dataset.intro === 'playing';
    const skip = () => { engine?.skipIntro(); finish(); };
    if (playing) {
      timer = window.setTimeout(finish, 2600);
      for (const e of wakeups) addEventListener(e, skip, { once: true, passive: true });
    }
    const fall = (error: unknown) => {
      root.dataset.scene = 'still';
      harbour.set({ failed: true });
      if (import.meta.env.DEV) console.warn(error);
    };
    import('../coast/renderer.ts').then(async ({ Coast, loadPaint }) => {
      const paint = await loadPaint();
      if (gone || !canvas.current) { paint.forEach((p) => p.close()); return; }
      engine = new Coast(canvas.current, {
        small: matchMedia('(max-width: 760px), (pointer: coarse)').matches,
        calm: root.dataset.motion === 'reduced',
        intro: root.dataset.intro === 'playing',
        night: root.dataset.theme === 'night',
      });
      await engine.load(paint);
      if (gone) return;
      harbour.set({ coast: engine });
      root.dataset.scene = 'ready';
    }).catch(fall);

    const el = canvas.current!;
    const lost = (e: Event) => { e.preventDefault(); fall('context lost'); };
    el.addEventListener('webglcontextlost', lost);
    return () => {
      gone = true;
      clearTimeout(timer);
      for (const e of wakeups) removeEventListener(e, skip);
      el.removeEventListener('webglcontextlost', lost);
      engine?.dispose();
      harbour.set({ coast: null });
    };
  }, []);

  useEffect(() => { coast?.setNight(theme === 'night'); }, [coast, theme]);
  useEffect(() => { coast?.setCalm(motion === 'reduced'); }, [coast, motion]);

  // Scrolling is the voyage: each [data-stop] block is a place to be, and the space between them is sailing.
  useEffect(() => {
    if (!coast) return;
    let raf = 0;
    const blocks = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
    const read = () => {
      raf = 0;
      const h = innerHeight, rects = blocks.map((b) => b.getBoundingClientRect());
      const visible = rects.some((r) => r.bottom > 0 && r.top < h);
      coast.setHidden(!visible || document.hidden);
      if (!visible) return;
      const at = rects.map((r) => r.top + Math.max(0, r.height - h) / 2); // 0 when that stop is centred
      let i = 0;
      while (i < at.length - 2 && at[i + 1]! <= 0) i++;
      const t = -at[i]! / (at[i + 1]! - at[i]!);
      coast.setVoyage(blocks[i]!.dataset.stop as StopName, blocks[i + 1]!.dataset.stop as StopName, (t - 0.12) / 0.76);
    };
    const onScroll = () => { raf ||= requestAnimationFrame(read); };
    const open = (e: Event) => e.target instanceof Element && !e.target.closest('a, button, .card, .nav');
    const onMove = (e: PointerEvent) => {
      const free = e.pointerType === 'mouse' && open(e);
      coast.setPointer(e.clientX, e.clientY, free);
      document.documentElement.classList.toggle('on-boat', free && coast.boatAt(e.clientX, e.clientY) >= 0);
    };
    const onDown = (e: PointerEvent) => { if (open(e)) coast.tap(e.clientX, e.clientY); };
    read();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('visibilitychange', read);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', read);
    };
  }, [coast]);

  return (
    <div className="landscape" aria-hidden="true">
      {failed && <div className="landscape-still" />}
      <canvas ref={canvas} hidden={failed} />
    </div>
  );
}
