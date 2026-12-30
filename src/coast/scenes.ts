/**
 * World units: the painter's eye is 1 unit above the sea at the origin, looking down -z.
 * A point drawn at (px, py) whose foot is `d` pixels below the horizon sits at
 * x = (px - CX) / d, z = -FOCAL / d. From the origin, the 3D scene is therefore the painting itself.
 */
export const W = 1672, H = 941, FOCAL = 1270, CX = 836, HORIZON = 742;
export const place = (px: number, d: number, py = HORIZON + d): [number, number, number] => [(px - CX) / d, 1 - (py - HORIZON) / d, -FOCAL / d];

export interface Boat { px: number; d: number; half: number; top: number }
export const boats: Boat[] = [
  { px: 532, d: 138, half: 156, top: 606 }, { px: 708, d: 77, half: 60, top: 768 }, { px: 1152, d: 37, half: 54, top: 676 },
  { px: 1510, d: 18, half: 30, top: 690 }, { px: 981, d: 14, half: 22, top: 714 },
];

export interface Stop {
  eye: [number, number, number];
  zoom: number;
  /** What to look at, and where it should sit on a wide and on a tall screen (0..1, from the top left). Null keeps the painter's own view. */
  look: { at: [number, number, number]; wide: [number, number]; tall: [number, number] } | null;
  /** Late light, for the return to harbour. */
  dusk: number;
}

/** The voyage. Scrolling moves the eye from one stop to the next. */
export const stops = {
  hero: { eye: [0, 1, 0], zoom: 1, look: null, dusk: 0 },
  networklens: { eye: [0.12, 0.98, -1.5], zoom: 1.4, look: { at: place(575, 144, 790), wide: [0.26, 0.6], tall: [0.5, 0.26] }, dusk: 0 },
  speedbump: { eye: [2.2, 1.12, -6.5], zoom: 1.75, look: { at: place(1152, 37, 738), wide: [0.76, 0.56], tall: [0.5, 0.26] }, dusk: 0.2 },
  dua: { eye: [5.5, 1.5, -10], zoom: 1.7, look: { at: place(1480, 16, 640), wide: [0.25, 0.48], tall: [0.5, 0.22] }, dusk: 0.5 },
  home: { eye: [0.32, 1.2, 0.35], zoom: 1, look: { at: place(800, 30, 700), wide: [0.46, 0.72], tall: [0.5, 0.56] }, dusk: 1 },
} satisfies Record<string, Stop>;
export type StopName = keyof typeof stops;
