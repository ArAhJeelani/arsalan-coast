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

/** The voyage. Each view of the site has its own mooring, all close enough to the painter's spot for the brushwork to stay sharp. */
export const stops = {
  hero: { eye: [0, 1, 0], zoom: 1.06, look: { at: place(890, 20, 742), wide: [0.5, 0.83], tall: [0.92, 0.81] }, dusk: 0 },
  projects: { eye: [0.3, 1.04, -0.3], zoom: 1.5, look: { at: place(1050, 20, 742), wide: [0.5, 0.88], tall: [0.42, 0.87] }, dusk: 0.12 },
  outside: { eye: [0.12, 1.06, 0.1], zoom: 1.05, look: { at: place(890, 20, 742), wide: [0.5, 0.82], tall: [0.5, 0.82] }, dusk: 1 },
} satisfies Record<string, Stop>;
export type StopName = keyof typeof stops;
