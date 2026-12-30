import { useEffect } from 'react';
import { Hero } from './components/Hero.tsx';
import { Landscape } from './components/Landscape.tsx';
import { Nav } from './components/Nav.tsx';
import { Experience, Projects } from './components/Stops.tsx';
import { loadPrefs } from './lib/prefs.ts';

export function App() {
  useEffect(loadPrefs, []);
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Landscape />
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Projects />
        <Experience />
      </main>
    </>
  );
}
