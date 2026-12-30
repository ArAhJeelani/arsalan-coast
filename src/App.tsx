import { useEffect, useState } from 'react';
import type { StopName } from './coast/scenes.ts';
import { Landscape } from './components/Landscape.tsx';
import { Nav } from './components/Nav.tsx';
import { About, Outside, Projects } from './components/Views.tsx';
import { loadPrefs } from './lib/prefs.ts';

export const views = [
  { id: 'about', name: 'About', stop: 'hero', View: About },
  { id: 'projects', name: 'Projects', stop: 'projects', View: Projects },
  { id: 'outside', name: 'Outside', stop: 'outside', View: Outside },
] as const satisfies { id: string; name: string; stop: StopName; View: () => React.ReactNode }[];

export function App() {
  const [current, setCurrent] = useState<(typeof views)[number]['id']>('about');
  useEffect(loadPrefs, []);
  // The address decides the view, so links, the back button and bookmarks all work.
  useEffect(() => {
    const read = () => {
      const found = location.hash ? views.find((v) => `#${v.id}` === location.hash) : views[0];
      if (found) { setCurrent(found.id); scrollTo(0, 0); }
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Landscape stop={views.find((v) => v.id === current)!.stop} />
      <div className="page" data-at={current}>
        <Nav current={current} views={views} />
        <main id="main" tabIndex={-1}>
          {views.map(({ id, name, View }) => <section key={id} aria-label={name} data-view={id} hidden={id !== current}><View /></section>)}
        </main>
      </div>
      <button className="skip-intro">Skip intro</button>
    </>
  );
}
