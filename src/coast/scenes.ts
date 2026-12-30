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

/** The voyage. Each view of the site has its own mooring. */
export const stops = {
  hero: { eye: [0, 1, 0], zoom: 1, look: null, dusk: 0 },
  projects: { eye: [2.2, 1.12, -6.5], zoom: 1.6, look: { at: place(1152, 37, 738), wide: [0.58, 0.8], tall: [0.6, 0.86] }, dusk: 0.15 },
  outside: { eye: [5.5, 1.5, -10], zoom: 1.5, look: { at: place(1480, 16, 700), wide: [0.76, 0.76], tall: [0.62, 0.8] }, dusk: 0.8 },
} satisfies Record<string, Stop>;
export type StopName = keyof typeof stops;
/** Stops far enough from the painter's spot to need water of their own. */
export const afloat = ['projects', 'outside'] as const satisfies StopName[];
