import { useRef, useState } from 'react';
import { useSize } from '../lib/hooks.ts';

const presets: [string, number][] = [['Mobile', 375], ['Tablet', 768], ['Desktop', 1200]];
const articles = [
  { title: 'How to read a contour line', kicker: 'Maps', lead: 'Every point on the line sits at the same height. Once you see that, a flat sheet starts to have valleys.', quote: 'Where lines crowd together, the ground is steep.', body: ['Start with two lines side by side. Walking along one keeps you level. Crossing to the next means climbing or descending by a fixed amount, usually printed in the corner of the map.', 'Closed loops are hilltops, or occasionally hollows. V shapes that point uphill are valleys, and most of them hold a stream.'] },
  { title: 'Why old maps show cliffs as hair', kicker: 'History', lead: 'Before contours were common, surveyors drew slopes with thousands of short strokes called hachures.', quote: 'Thicker strokes meant steeper ground.', body: ['Each stroke ran downhill, in the direction water would flow. Dense, dark patches warned travellers away from a slope.', 'The method was beautiful and slow. It showed shape well, but it could not tell you a height.'] },
  { title: 'Packing for a change in weather', kicker: 'Outdoors', lead: 'Conditions on a ridge can differ from the car park below. Plan for the ridge.', quote: 'Dry layers are only useful if they stay dry.', body: ['Bring one more warm layer than you expect to wear, and keep it in a waterproof bag.', 'Check the forecast for the height you are climbing to, as well as for the nearest town.'] },
];

export default function Reflow() {
  const box = useRef<HTMLDivElement>(null);
  const { width: room } = useSize(box);
  const [width, setWidth] = useState(768);
  const [article, setArticle] = useState(0);
  const [parts, setParts] = useState(false);
  const drag = useRef<{ x: number; width: number; scale: number } | null>(null);
  const scale = room ? Math.min(1, room / width) : 1;
  const a = articles[article]!;
  const clamp = (w: number) => Math.round(Math.max(320, Math.min(1200, w)));
  return (
    <div className="reflow" data-component="Reflow">
      <div className="toolbar">
        <div className="segments" role="group" aria-label="Viewport">{presets.map(([l, w]) => <button key={l} aria-pressed={width === w} onClick={() => setWidth(w)}>{l}</button>)}</div>
        <output>{width} px{scale < 0.995 && <span className="muted">, shown at {Math.round(scale * 100)}%</span>}</output>
        <label className="check"><input type="checkbox" checked={parts} onChange={(e) => setParts(e.target.checked)} />Show components</label>
      </div>
      <div className="reflow-room" ref={box}>
        <div className="reflow-frame" style={{ width: width * scale }}>
          <div className="reflow-clip"><div className="site" data-parts={parts} style={{ width, transform: `scale(${scale})`, height: `${100 / scale}%` }} tabIndex={0} role="region" aria-label="Sample article page">
            <header data-part="SiteHeader"><b>Field Notes</b><nav aria-label="Sample site"><span>Maps</span><span>History</span><span>Outdoors</span></nav><span className="site-menu" aria-hidden="true">Menu</span></header>
            <div className="site-main">
              <article>
                <div data-part="ArticleHeader"><small>{a.kicker}</small><h5>{a.title}</h5><p>{a.lead}</p></div>
                <div className="site-art" data-part="Figure"><svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-10 ${128 - i * 14}C70 ${110 - i * 22} 120 ${126 - i * 9 - article * 6} 200 ${92 - i * 17 + article * 5}S330 ${120 - i * 14} 410 ${96 - i * 12}`} />)}</svg></div>
                <div className="site-text" data-part="ArticleBody"><p>{a.body[0]}</p><blockquote data-part="PullQuote">{a.quote}</blockquote><p>{a.body[1]}</p></div>
              </article>
              <aside data-part="RelatedArticles"><h6>More to read</h6>{articles.map((x, i) => i !== article && <button key={x.title} onClick={() => setArticle(i)}><small>{x.kicker}</small>{x.title}</button>)}</aside>
            </div>
          </div></div>
          <div className="reflow-handle" role="slider" tabIndex={0} aria-label="Viewport width" aria-valuemin={320} aria-valuemax={1200} aria-valuenow={width} aria-valuetext={`${width} pixels`} data-cursor="Drag"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, width, scale }; }}
            onPointerMove={(e) => { const d = drag.current; if (d) setWidth(clamp(d.width + ((e.clientX - d.x) * 2) / d.scale)); }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            onKeyDown={(e) => { const m = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (m) { e.preventDefault(); setWidth(clamp(width + m)); } }} />
        </div>
      </div>
      <p className="disclosure">One set of article components, laid out with container queries. The articles were written for this demo and are not Free Your Mind content.</p>
    </div>
  );
}
