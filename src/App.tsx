import { lazy, Suspense, useEffect } from 'react';
import { About } from './components/About.tsx';
import { Contact } from './components/Contact.tsx';
import { Cursor } from './components/Cursor.tsx';
import { Experience } from './components/Experience.tsx';
import { Hero } from './components/Hero.tsx';
import { Landscape } from './components/Landscape.tsx';
import { Nav } from './components/Nav.tsx';
import { Skills } from './components/Skills.tsx';
import { Work } from './components/Work.tsx';
import { loadPrefs, ui, usePrefs } from './lib/prefs.ts';

const Palette = lazy(() => import('./components/Palette.tsx'));
const Hood = lazy(() => import('./components/Hood.tsx'));

export function App() {
  const { palette, hood } = usePrefs();
  useEffect(() => {
    loadPrefs();
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.set({ palette: !ui.get().palette });
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { document.documentElement.toggleAttribute('data-hood', hood); }, [hood]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Landscape />
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Work />
        <Experience />
        <About />
        <Skills />
      </main>
      <Contact />
      <Cursor />
      <Suspense fallback={null}>
        {palette && <Palette />}
        {hood && <Hood />}
      </Suspense>
    </>
  );
}
