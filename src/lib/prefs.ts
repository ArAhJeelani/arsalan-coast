import { createStore } from './store.ts';

const store = createStore({ theme: 'day' as 'night' | 'day', motion: 'full' as 'full' | 'reduced' });
export const usePrefs = store.use;

export function loadPrefs() {
  const root = document.documentElement, query = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => {
    if (query.matches) root.dataset.motion = 'reduced'; else delete root.dataset.motion;
    store.set({ motion: query.matches ? 'reduced' : 'full' });
  };
  store.set({ theme: root.dataset.theme === 'night' ? 'night' : 'day' });
  motion();
  query.addEventListener('change', motion);
  return () => query.removeEventListener('change', motion);
}
export function setTheme(theme: 'night' | 'day') {
  store.set({ theme });
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'day' ? '#e5e1d6' : '#101e32');
  try { localStorage.setItem('coast-theme', theme); } catch { /* private mode */ }
}
export const calm = () => store.get().motion === 'reduced';
