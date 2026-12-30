import { useMemo, useState } from 'react';
import { harbour } from '../coast/bridge.ts';
import { person, projects, sections } from '../content.ts';
import { goTo, setMotion, setTheme, ui, usePrefs } from '../lib/prefs.ts';
import { Dialog } from './Dialog.tsx';

interface Command { group: string; label: string; hint?: string; words?: string; run: () => void }

export default function Palette() {
  const { theme, motion, hood } = usePrefs();
  const { coast } = harbour.use();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState('');
  const close = () => ui.set({ palette: false });

  const commands = useMemo<Command[]>(() => {
    const after = (fn: () => void) => () => { ui.set({ palette: false }); setTimeout(fn, 30); };
    const open = (url: string) => () => { window.open(url, '_blank', 'noopener'); ui.set({ palette: false }); };
    return [
      ...projects.map((p) => ({ group: 'Projects', label: `Go to ${p.name}`, words: p.stack.join(' '), run: after(() => goTo(p.id)) })),
      ...projects.map((p) => ({ group: 'Projects', label: `Read the ${p.name} case study`, words: 'architecture', run: after(() => { location.hash = `case-${p.id}`; }) })),
      { group: 'Go to', label: 'Top', words: 'home', run: after(() => goTo('home')) },
      ...sections.map(([hash, label]) => ({ group: 'Go to', label, run: after(() => goTo(hash)) })),
      { group: 'Contact', label: 'View resume', hint: 'PDF', words: 'cv download', run: open(person.resume) },
      { group: 'Contact', label: 'Copy email address', hint: person.email, run: () => { navigator.clipboard.writeText(person.email).then(() => setNote('Email address copied'), () => setNote(`Copying is blocked here. The address is ${person.email}`)); } },
      { group: 'Contact', label: 'Open GitHub', run: open(person.github) },
      { group: 'Contact', label: 'Open LinkedIn', run: open(person.linkedin) },
      { group: 'View', label: theme === 'night' ? 'Switch to day' : 'Switch to night', words: 'theme dark light', run: () => setTheme(theme === 'night' ? 'day' : 'night') },
      { group: 'View', label: motion === 'full' ? 'Reduce motion' : 'Allow full motion', words: 'animation accessibility', run: () => setMotion(motion === 'full' ? 'reduced' : 'full') },
      ...(coast ? [{ group: 'View', label: 'Rock the boats', words: 'easter egg harbour', run: after(() => { goTo('home'); coast.rockBoats(); }) }] : []),
      { group: 'View', label: hood ? 'Close Under the hood' : 'Look under the hood', words: 'engineering mode fps shader grid', run: after(() => ui.set({ hood: !hood })) },
    ];
  }, [theme, motion, hood, coast]);

  const found = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return commands.filter((c) => { const text = `${c.label} ${c.group} ${c.words ?? ''}`.toLowerCase(); return terms.every((t) => text.includes(t)); });
  }, [commands, query]);
  const current = Math.min(index, Math.max(0, found.length - 1));

  const onKeyDown = (e: React.KeyboardEvent) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move && found.length) {
      e.preventDefault();
      const next = (current + move + found.length) % found.length;
      setIndex(next);
      document.getElementById(`cmd-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); found[current]?.run(); }
  };
  return (
    <Dialog label="Command palette" className="palette" onClose={close}>
      <input autoFocus type="text" role="combobox" aria-expanded="true" aria-controls="commands" aria-activedescendant={found.length ? `cmd-${current}` : undefined} aria-label="Search commands" placeholder="Where to?" value={query}
        onChange={(e) => { setQuery(e.target.value); setIndex(0); setNote(''); }} onKeyDown={onKeyDown} />
      <ul id="commands" role="listbox" aria-label="Commands">
        {found.map((c, i) => (
          <li key={c.label} role="presentation">
            {c.group !== found[i - 1]?.group && <span className="palette-group" aria-hidden="true">{c.group}</span>}
            <div id={`cmd-${i}`} role="option" aria-selected={i === current} onPointerMove={() => setIndex(i)} onClick={c.run}>{c.label}{c.hint && <span>{c.hint}</span>}</div>
          </li>
        ))}
        {!found.length && <li className="palette-empty">Nothing matches “{query}”. Try “resume” or “search”.</li>}
      </ul>
      <p className="palette-note" role="status">{note || 'Arrow keys to move, Enter to choose, Esc to close'}</p>
    </Dialog>
  );
}
