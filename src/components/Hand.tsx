import { useCallback, useEffect, useRef, useState } from 'react';
import { blend, bones, landmarks, match, type P3, type Pose, poses } from '../hand/model.ts';
import { useFrame, useInView, useSize } from '../lib/hooks.ts';
import { calm, usePrefs } from '../lib/prefs.ts';

type Camera = 'off' | 'starting' | 'on' | 'denied' | 'failed';

export default function Hand() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null);
  const { width, height } = useSize(box);
  const visible = useInView(box);
  const { theme } = usePrefs();
  const [pose, setPose] = useState(0);
  const [labels, setLabels] = useState(false);
  const [scores, setScores] = useState<number[]>(() => match(landmarks(poses[0]!)));
  const [camera, setCamera] = useState<Camera>('off');
  const abort = useRef<AbortController | null>(null);
  const tracked = useRef<P3[] | null>(null);
  const state = useRef({ from: poses[0]!, now: poses[0]! as Pose, t: 1, yaw: -0.35, pitch: 0.05, tyaw: -0.35, tpitch: 0.05, points: landmarks(poses[0]!), clock: 0, shown: 0, drag: null as null | [number, number] });

  const choose = (i: number) => { const s = state.current; s.from = s.now; s.t = calm() ? 1 : 0; setPose(i); };
  const stop = useCallback(() => { abort.current?.abort(); abort.current = null; tracked.current = null; setCamera((c) => (c === 'on' || c === 'starting' ? 'off' : c)); }, []);
  const start = async () => {
    const control = new AbortController();
    abort.current = control;
    setCamera('starting');
    try {
      const { startCamera } = await import('../hand/camera.ts');
      if (control.signal.aborted) return;
      await startCamera(video.current!, control.signal, (p) => { tracked.current = p; });
      if (!control.signal.aborted) setCamera('on');
    } catch (e) {
      if (control.signal.aborted) return;
      stop();
      setCamera(e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'NotFoundError') ? 'denied' : 'failed');
    }
  };
  // The camera never outlives the demo: scrolling away, hiding the tab or unmounting all stop it.
  useEffect(() => { if (!visible) stop(); }, [visible, stop]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); stop(); };
  }, [stop]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !box.current) return;
      const r = box.current.getBoundingClientRect(), s = state.current;
      s.tyaw = ((e.clientX - r.left) / r.width - 0.5) * 1.7;
      s.tpitch = Math.max(-0.7, Math.min(0.7, ((e.clientY - r.top) / r.height - 0.5) * 1.1));
    };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame(visible && width > 0, (dt) => {
    const s = state.current, el = canvas.current!, ctx = el.getContext('2d')!;
    s.clock += dt; s.shown += dt;
    if (s.t < 1) s.t = Math.min(1, s.t + dt / 520);
    const k = calm() ? 1 : 1 - Math.exp(-dt / 110);
    s.yaw += (s.tyaw - s.yaw) * k; s.pitch += (s.tpitch - s.pitch) * k;
    if (tracked.current) s.points = s.points.map((p, i) => p.map((v, a) => v + (tracked.current![i]![a]! - v) * 0.5) as P3);
    else {
      s.now = blend(s.from, poses[pose]!, s.t * s.t * (3 - 2 * s.t));
      const breathe = calm() ? 0 : Math.sin(s.clock / 900) * 0.025;
      s.points = landmarks({ ...s.now, curl: s.now.curl.map((c, i) => Math.max(0, c + breathe * (1 + i * 0.2))) as Pose['curl'] });
    }
    if (s.shown > 90) { s.shown = 0; setScores(match(s.points)); }

    const d = Math.min(devicePixelRatio, 2);
    if (el.width !== Math.round(width * d)) el.width = Math.round(width * d);
    if (el.height !== Math.round(height * d)) el.height = Math.round(height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const css = getComputedStyle(el), ink = css.getPropertyValue('--text'), hot = css.getPropertyValue('--accent');
    const live = Boolean(tracked.current), yaw = live ? s.yaw * 0.4 : s.yaw, pitch = live ? 0 : s.pitch;
    const size = Math.min(height / 2.55, width / 2.2), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const flat = s.points.map(([x, y0, z]) => {
      const y = y0 - 0.95, X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * cp - Z * sp, D = Z * cp + y * sp;
      const f = 4.6 / (4.6 - D);
      return { x: width / 2 + X * size * f, y: height / 2 - Y * size * f, z: D, f };
    });
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = hot; ctx.globalAlpha = 0.09;
    ctx.beginPath(); for (const i of [0, 1, 5, 9, 13, 17]) ctx.lineTo(flat[i]!.x, flat[i]!.y); ctx.fill();
    for (const [a, b] of [...bones].sort((p, q) => flat[p[0]]!.z + flat[p[1]]!.z - flat[q[0]]!.z - flat[q[1]]!.z)) {
      const p = flat[a]!, q = flat[b]!;
      ctx.globalAlpha = Math.max(0.25, Math.min(1, 0.7 + (p.z + q.z) * 0.35));
      ctx.strokeStyle = ink; ctx.lineWidth = 2.4 * p.f;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    ctx.font = '500 11px Archivo, sans-serif';
    flat.forEach((p, i) => {
      const tip = i % 4 === 0 && i > 0;
      ctx.globalAlpha = Math.max(0.45, Math.min(1, 0.85 + p.z * 0.4));
      ctx.fillStyle = tip ? hot : ink;
      ctx.beginPath(); ctx.arc(p.x, p.y, (tip ? 6 : 3.8) * p.f, 0, 7); ctx.fill();
      if (labels) { ctx.fillStyle = ink; ctx.fillText(String(i), p.x + 9, p.y - 7); }
    });
    ctx.globalAlpha = 1;
  });
  void theme;

  const best = scores.indexOf(Math.max(...scores));
  return (
    <div className="hand" data-component="Hand">
      <div className="hand-stage" ref={box} data-cursor={camera === 'on' ? undefined : 'Turn'}
        onPointerDown={(e) => { if (e.pointerType === 'touch') state.current.drag = [e.clientX, e.clientY]; }}
        onPointerMove={(e) => { const s = state.current; if (!s.drag) return; s.tyaw = Math.max(-1.3, Math.min(1.3, s.tyaw + (e.clientX - s.drag[0]) / 130)); s.drag = [e.clientX, e.clientY]; }}
        onPointerUp={() => { state.current.drag = null; }} onPointerCancel={() => { state.current.drag = null; }}>
        <canvas ref={canvas} role="img" aria-label={`Skeleton of a hand with 21 landmarks, showing: ${poses[camera === 'on' ? best : pose]!.name}`} />
        <video ref={video} muted playsInline hidden={camera !== 'on'} aria-label="Your camera, visible only to you" />
      </div>
      <div className="hand-panel">
        <div className="hand-poses" role="group" aria-label="Gesture">
          {poses.map((p, i) => (
            <button key={p.name} aria-pressed={camera !== 'on' && pose === i} disabled={camera === 'on'} onClick={() => choose(i)}>
              <span>{p.name}</span><i><b style={{ transform: `scaleX(${scores[i]!.toFixed(3)})` }} /></i><em>{Math.round(scores[i]! * 100)}%</em>
            </button>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />Number the 21 landmarks</label>
        <div className="hand-camera">
          {camera === 'on' || camera === 'starting' ? <button className="button" onClick={stop}>{camera === 'on' ? 'Stop camera' : 'Cancel'}</button> : <button className="button" onClick={start}>Try it with your hand</button>}
          <p role="status">{{
            off: 'Uses your camera. Video stays in this tab and is never saved or sent. The tracker (about 20 MB) loads from Google and jsDelivr.',
            starting: 'Starting the camera and loading the tracker…',
            on: 'Tracking on this device. It stops when you scroll away.',
            denied: 'No camera access. The gestures above work without it.',
            failed: 'The tracker didn’t load. Check your connection and try again.',
          }[camera]}</p>
        </div>
        <p className="disclosure">Percentages here come from a small geometric matcher written for this page. The 95% result belongs to the separate PyTorch recognizer.</p>
      </div>
    </div>
  );
}
