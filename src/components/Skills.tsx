import { useEffect, useRef, useState } from 'react';
import { skills, type Work, works } from '../content.ts';
import { useSize } from '../lib/hooks.ts';

const order = Object.keys(works) as Work[];
type Pick = { skill: string } | { work: Work };

/** Pick a technology to see where it was used, or pick a piece of work to see what went into it. */
export function Skills() {
  const box = useRef<HTMLDivElement>(null);
  const { width } = useSize(box);
  const [pick, setPick] = useState<Pick>({ skill: 'Python' });
  const [lines, setLines] = useState<{ d: string; on: boolean }[]>([]);
  const links = skills.flatMap((g) => g.items);
  const linked = (skill: string, work: Work) => links.find(([n]) => n === skill)![1].includes(work);
  const skillOn = (n: string) => ('skill' in pick ? pick.skill === n : linked(n, pick.work));
  const workOn = (w: Work) => ('work' in pick ? pick.work === w : linked(pick.skill, w));

  useEffect(() => {
    const el = box.current;
    if (!el || width < 820) { setLines([]); return; }
    const o = el.getBoundingClientRect(), right = el.querySelector('.skill-groups')!.getBoundingClientRect().right - o.left, out: { d: string; on: boolean }[] = [];
    for (const [name, used] of skills.flatMap((g) => g.items)) for (const w of used) {
      const a = el.querySelector(`[data-skill="${CSS.escape(name)}"]`)!.getBoundingClientRect(), b = el.querySelector(`[data-work="${w}"]`)!.getBoundingClientRect();
      // Leave from under the chip, run through the gap below its row, then curve across the open space.
      const x1 = a.left + a.width / 2 - o.left, y1 = a.bottom - o.top, lane = y1 + 7, x2 = b.left - o.left - 10, y2 = b.top + b.height / 2 - o.top, m = (right + x2) / 2;
      out.push({ d: `M${x1} ${y1}Q${x1} ${lane} ${x1 + 7} ${lane}H${right}C${m} ${lane} ${m} ${y2} ${x2} ${y2}`, on: 'skill' in pick ? pick.skill === name : pick.work === w });
    }
    setLines(out.sort((a, b) => Number(a.on) - Number(b.on)));
  }, [width, pick]);

  const summary = 'skill' in pick
    ? (() => { const used = order.filter((w) => linked(pick.skill, w)).map((w) => works[w].name); return used.length ? `${pick.skill} is used in ${new Intl.ListFormat('en').format(used)}.` : `${pick.skill} is part of my toolkit, but isn’t tied to one piece of work on this page.`; })()
    : `${works[pick.work].name} uses ${new Intl.ListFormat('en').format(links.filter(([, u]) => u.includes(pick.work)).map(([n]) => n))}.`;
  return (
    <section className="skills solid" id="skills" aria-labelledby="skills-title" data-component="Skills">
      <div className="wrap">
        <div className="skills-head"><h2 id="skills-title">What I used, and where</h2><p role="status">{summary}</p></div>
        <div className="skills-map" ref={box}>
          <svg aria-hidden="true">{lines.map((l) => <path key={l.d} d={l.d} data-on={l.on} />)}</svg>
          <div className="skill-groups">{skills.map((g) => <div key={g.group}><h3>{g.group}</h3><ul>{g.items.map(([n, used]) => <li key={n}><button data-skill={n} data-linked={used.length > 0} data-on={skillOn(n)} aria-pressed={'skill' in pick && pick.skill === n} onClick={() => setPick({ skill: n })}>{n}</button></li>)}</ul></div>)}</div>
          <ul className="skill-works">{order.map((w) => <li key={w} data-work={w} data-on={workOn(w)}><button aria-pressed={'work' in pick && pick.work === w} onClick={() => setPick({ work: w })}>{works[w].name}</button><a href={works[w].hash} aria-label={`View ${works[w].name}`}>View</a></li>)}</ul>
        </div>
      </div>
    </section>
  );
}
