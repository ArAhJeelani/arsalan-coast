import { useEffect, useRef } from 'react';
import { harbour } from '../coast/bridge.ts';
import type { Coast } from '../coast/renderer.ts';
import type { StopName } from '../coast/scenes.ts';
import { usePrefs } from '../lib/prefs.ts';

const wakeups = ['keydown', 'pointerdown', 'wheel', 'touchmove'] as const;

export function Landscape({ stop }: { stop: StopName }) {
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
      const small = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
      const paint = await loadPaint();
      if (gone || !canvas.current) { paint.forEach((p) => p.close()); return; }
      engine = new Coast(canvas.current, {
        small,
        calm: root.dataset.motion === 'reduced',
        intro: root.dataset.intro === 'playing',
        night: root.dataset.theme === 'night',
      });
      await engine.load(paint);
      if (gone) return;
      harbour.set({ coast: engine });
      root.dataset.scene = 'ready';
      if (!small) engine.sharpen().catch(() => { /* the first set of textures stays */ });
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

  useEffect(() => { coast?.sail(stop); }, [coast, stop]);

  useEffect(() => {
    if (!coast) return;
    const wake = () => coast.setHidden(document.hidden);
    const open = (e: Event) => e.target instanceof Element && !e.target.closest('a, button');
    const onMove = (e: PointerEvent) => {
      const free = e.pointerType === 'mouse' && open(e);
      coast.setPointer(e.clientX, e.clientY, free);
      document.documentElement.classList.toggle('on-boat', free && coast.boatAt(e.clientX, e.clientY) >= 0);
    };
    const onDown = (e: PointerEvent) => { if (open(e)) coast.tap(e.clientX, e.clientY); };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('visibilitychange', wake);
    return () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [coast]);

  return (
    <div className="landscape" aria-hidden="true">
      {failed && <div className="landscape-still" />}
      <canvas ref={canvas} hidden={failed} />
    </div>
  );
}
