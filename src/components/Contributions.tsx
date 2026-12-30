import { useState } from 'react';
import { github } from '../content.ts';
import data from '../contributions.json';

const cell = 12, weeks = Math.ceil(data.counts.length / 7);
const day = (i: number) => new Date(Date.parse(data.from) + i * 864e5).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', timeZone: 'UTC' });
const count = (n: number) => `${n.toLocaleString('en-CA')} contribution${n === 1 ? '' : 's'}`;
const total = `${count(data.total)} on GitHub in the last year`;

/** The green squares. Point at one to read its day. */
export function Contributions() {
  const [at, setAt] = useState<number | null>(null);
  return (
    <div className="contributions rise">
      <a href={github} aria-label={total}>
        <svg viewBox={`0 0 ${weeks * cell} ${7 * cell}`} width={weeks * cell} height={7 * cell} aria-hidden="true" onPointerLeave={() => setAt(null)}
          onPointerMove={(e) => { const i = (e.target as Element).getAttribute('data-i'); if (i) setAt(Number(i)); }}>
          {data.counts.map((_, i) => <rect key={i} data-i={i} className={`l${data.levels[i]}`} x={Math.floor(i / 7) * cell + 1} y={(i % 7) * cell + 1} width={cell - 2} height={cell - 2} rx="2" />)}
        </svg>
      </a>
      <p className="stack" aria-hidden="true">{at === null ? total : `${count(data.counts[at]!)} on ${day(at)}`}</p>
    </div>
  );
}
