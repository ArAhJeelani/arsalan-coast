import { createStore } from '../lib/store.ts';
import type { Coast } from './renderer.ts';

/** Lets the page talk to the harbour without importing the renderer, which loads after first paint. */
export const harbour = createStore({ coast: null as Coast | null, failed: false });
