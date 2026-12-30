import { setTheme, usePrefs } from '../lib/prefs.ts';

export function Nav({ current, views }: { current: string; views: readonly { id: string; name: string }[] }) {
  const { theme } = usePrefs();
  return (
    <header className="nav">
      <nav aria-label="Main">{views.map((v) => <a key={v.id} href={`#${v.id}`} aria-current={v.id === current ? 'page' : undefined}>{v.name}</a>)}</nav>
      <button className="icon-button" onClick={() => setTheme(theme === 'night' ? 'day' : 'night')} aria-label={theme === 'night' ? 'Switch to day' : 'Switch to night'}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {theme === 'night'
            ? <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>
            : <path d="M20.5 14A8.6 8.6 0 0 1 10 3.5 8.7 8.7 0 1 0 20.5 14Z" />}
        </svg>
      </button>
    </header>
  );
}
