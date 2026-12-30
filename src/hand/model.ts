/** A small forward-kinematics hand with MediaPipe's 21-landmark numbering. Units are palm lengths. */
export type P3 = [number, number, number];
export interface Pose { name: string; /** thumb, index, middle, ring, pinky. 0 is straight, 1 is fully curled. */ curl: [number, number, number, number, number]; spread: number; /** 0 beside the palm, 1 across it. */ thumbIn: number }

export const poses: Pose[] = [
  { name: 'Open palm', curl: [0, 0, 0, 0, 0], spread: 1, thumbIn: 0 },
  { name: 'Fist', curl: [0.75, 1, 1, 1, 1], spread: 0.1, thumbIn: 0.95 },
  { name: 'Point', curl: [0.7, 0, 1, 1, 1], spread: 0.1, thumbIn: 0.9 },
  { name: 'Peace', curl: [0.75, 0, 0, 1, 1], spread: 1.1, thumbIn: 1 },
  { name: 'Thumbs up', curl: [0, 1, 1, 1, 1], spread: 0.1, thumbIn: -0.35 },
  { name: 'Pinch', curl: [0.32, 0.56, 0.12, 0.08, 0.05], spread: 0.8, thumbIn: 0.72 },
];
export const bones: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const fingers: { base: P3; splay: number; bones: [number, number, number] }[] = [
  { base: [-0.3, 0.98, 0], splay: -0.13, bones: [0.44, 0.27, 0.22] },
  { base: [-0.04, 1.02, 0.03], splay: -0.02, bones: [0.49, 0.31, 0.24] },
  { base: [0.2, 0.95, 0.01], splay: 0.09, bones: [0.45, 0.29, 0.23] },
  { base: [0.41, 0.83, -0.04], splay: 0.23, bones: [0.35, 0.21, 0.19] },
];

export function landmarks({ curl, spread, thumbIn }: Pose): P3[] {
  const out: P3[] = [[0, 0, 0]];
  // Thumb: swings about its base from beside the palm to across it, then flexes.
  const swing = -0.92 + thumbIn * 0.98, lift = 0.1 + Math.max(0, thumbIn) * 0.42;
  let at: P3 = [-0.24, 0.24, 0.08];
  out.push(at);
  let angle = swing;
  [0.36, 0.3, 0.25].forEach((length, i) => {
    if (i) angle += curl[0] * 0.72;
    at = [at[0] + Math.sin(angle) * length, at[1] + Math.cos(angle) * length, at[2] + lift * length];
    out.push(at);
  });
  // Fingers: each joint adds to the bend, in the proportions a real finger follows (the tip bends least).
  fingers.forEach((f, i) => {
    const c = curl[i + 1]!, side = f.splay * spread;
    let p = f.base, bend = 0;
    out.push(p);
    f.bones.forEach((length, j) => {
      bend += c * [1.45, 1.75, 1.05][j]!;
      const up = Math.cos(bend) * length;
      p = [p[0] + Math.sin(side) * up, p[1] + Math.cos(side) * up, p[2] + Math.sin(bend) * length];
      out.push(p);
    });
  });
  return out;
}

const gap = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Scale-free description: how far each fingertip is from the wrist, and where the thumb is. */
export function features(p: readonly P3[]) {
  const palm = gap(p[0]!, p[9]!) || 1;
  return [...[8, 12, 16, 20].map((i) => gap(p[i]!, p[0]!) / palm), gap(p[4]!, p[8]!) / palm, gap(p[4]!, p[17]!) / palm, gap(p[8]!, p[12]!) / palm];
}
const templates = poses.map((p) => features(landmarks(p)));

/** Nearest-template match with a softmax. A deliberately simple stand-in, not the PyTorch research model. */
export function match(p: readonly P3[]) {
  const f = features(p);
  const scores = templates.map((t) => Math.exp(-5 * t.reduce((s, v, i) => s + (v - f[i]!) ** 2, 0)));
  const total = scores.reduce((a, b) => a + b, 0) || 1;
  return scores.map((s) => s / total);
}
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  name: b.name, spread: a.spread + (b.spread - a.spread) * t, thumbIn: a.thumbIn + (b.thumbIn - a.thumbIn) * t,
  curl: a.curl.map((c, i) => c + (b.curl[i]! - c) * t) as Pose['curl'],
});
