// Refreshes src/contributions.json from the public GitHub calendar. Runs before every build; if GitHub cannot be reached, the last copy is kept.
import { writeFileSync } from 'node:fs';

const user = 'ArAhJeelani', file = new URL('../src/contributions.json', import.meta.url);
try {
  const r = await fetch(`https://github.com/users/${user}/contributions`, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const html = await r.text();
  const said = new Map([...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]));
  const days = [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)].map(([td]) => {
    const get = (k) => td.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1];
    return { date: get('data-date'), level: Number(get('data-level')), count: parseInt(said.get(get('id')) ?? '', 10) || 0 };
  }).sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 360 || days.some((d) => !d.date || Number.isNaN(d.level) || (d.level > 0) !== (d.count > 0))) throw new Error('the page has changed shape');
  const total = days.reduce((n, d) => n + d.count, 0), shown = html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1];
  if (shown && Number(shown.replace(',', '')) !== total) throw new Error(`counted ${total}, GitHub says ${shown}`);
  writeFileSync(file, `${JSON.stringify({ from: days[0].date, total, counts: days.map((d) => d.count), levels: days.map((d) => d.level).join('') })}\n`);
  console.log(`GitHub: ${total} contributions, ${days[0].date} to ${days.at(-1).date}`);
} catch (e) { console.warn(`GitHub calendar not refreshed (${e.message}); using the saved copy.`); }
