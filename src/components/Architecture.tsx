import { useState } from 'react';
import type { Project } from '../content.ts';

/** Stages laid out as a flow. When `parallel` is set, that part shares a column with the one before it. */
export function Architecture({ project }: { project: Project }) {
  const { parts, parallel } = project.flow;
  const [open, setOpen] = useState(parts[0]!.id);
  const columns: (typeof parts)[] = [];
  parts.forEach((p, i) => { if (i === parallel) columns.at(-1)!.push(p); else columns.push([p]); });
  const part = parts.find((p) => p.id === open)!;
  return (
    <div className="flow" style={{ '--columns': columns.length } as React.CSSProperties}>
      <ol>
        {columns.map((column, i) => (
          <li key={column[0]!.id} data-split={column.length > 1 || undefined}>
            {i > 0 && (
              <svg className="wire" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
                {(column.length > 1 ? ['M0 50C20 50 20 25 40 25', 'M0 50C20 50 20 75 40 75'] : columns[i - 1]!.length > 1 ? ['M0 25C20 25 20 50 40 50', 'M0 75C20 75 20 50 40 50'] : ['M0 50H40']).map((d) => <g key={d}><path d={d} /><path className="pulse" d={d} pathLength="1" /></g>)}
              </svg>
            )}
            <div>{column.map((p) => <button key={p.id} aria-pressed={open === p.id} onClick={() => setOpen(p.id)}><strong>{p.name}</strong><span>{p.plain}</span></button>)}</div>
          </li>
        ))}
      </ol>
      <div className="flow-detail" aria-live="polite"><h4>{part.name}</h4><p>{part.detail}</p></div>
    </div>
  );
}
