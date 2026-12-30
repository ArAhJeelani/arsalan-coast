import { useEffect, useState } from 'react';
import { person, sections } from '../content.ts';
import { setTheme, ui, usePrefs } from '../lib/prefs.ts';

export function Nav() {
  const { theme } = usePrefs();
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
    }, { rootMargin: '-45% 0px -54% 0px' });
    for (const [hash] of sections) { const el = document.querySelector(hash); if (el) io.observe(el); }
    const home = document.getElementById('home');
    const top = new IntersectionObserver(([e]) => { if (e!.isIntersecting) setActive(''); }, { rootMargin: '-45% 0px -54% 0px' });
    if (home) top.observe(home);
    return () => { io.disconnect(); top.disconnect(); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="nav" data-open={open} data-component="Nav">
      <a className="nav-home" href="#home" aria-label="a. Arsalan Jeelani, back to top">a<span>.</span></a>
      <nav aria-label="Main" id="menu">
        {sections.map(([hash, label]) => (
          <a key={hash} href={hash} aria-current={active === hash ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a href={person.resume} target="_blank" rel="noreferrer">Resume</a>
      </nav>
      <div className="nav-tools">
        <button className="icon-button" onClick={() => setTheme(theme === 'night' ? 'day' : 'night')} aria-label={theme === 'night' ? 'Switch to day' : 'Switch to night'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {theme === 'night'
              ? <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>
              : <path d="M20.5 14A8.6 8.6 0 0 1 10 3.5 8.7 8.7 0 1 0 20.5 14Z" />}
          </svg>
        </button>
        <button className="nav-search" onClick={() => ui.set({ palette: true })} aria-label="Ctrl K, open command palette" aria-keyshortcuts="Control+K Meta+K">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></svg><kbd>Ctrl K</kbd>
        </button>
        <button className="icon-button nav-toggle" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="m5 5 14 14M19 5 5 19" /> : <path d="M3 8h18M3 16h18" />}</svg>
        </button>
      </div>
    </header>
  );
}
