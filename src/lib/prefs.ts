import { createStore } from './store.ts';

const store = createStore({ theme: 'day' as 'night' | 'day', motion: 'full' as 'full' | 'reduced', hood: false, palette: false });
export const ui = store;
export const usePrefs = store.use;
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function loadPrefs() {
  const d = document.documentElement.dataset;
  store.set({ theme: d.theme === 'night' ? 'night' : 'day', motion: d.motion === 'reduced' ? 'reduced' : 'full' });
}
export function setTheme(theme: 'night' | 'day') {
  store.set({ theme });
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'day' ? '#e5e1d6' : '#101e32');
  save('coast-theme', theme);
}
export function setMotion(motion: 'full' | 'reduced') {
  store.set({ motion });
  if (motion === 'reduced') document.documentElement.dataset.motion = 'reduced';
  else delete document.documentElement.dataset.motion;
  save('motion', motion);
}
export const calm = () => store.get().motion === 'reduced';
export function goTo(hash: string) {
  const id = hash.replace('#', '');
  document.getElementById(id)?.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth', block: 'start' });
  if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
}
