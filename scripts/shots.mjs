// Captures named views of a running preview. Usage: node scripts/shots.mjs <out-dir> <width>x<height> <view,view,...> [theme]
import { chromium } from 'playwright-core';

const [out, size, views, theme = 'day'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800 });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(size, m.type(), m.text().slice(0, 300)); });
page.on('pageerror', (e) => console.log(size, 'pageerror', e.message));
await page.addInitScript((t) => { sessionStorage.setItem('opened', '1'); localStorage.setItem('coast-theme', t); }, theme);
await page.goto('http://127.0.0.1:4173/');
await page.waitForTimeout(1200);
for (const view of views.split(',')) {
  const [selector, offset = '0'] = view.split('+');
  await page.evaluate(([s, o]) => {
    document.documentElement.style.scrollBehavior = 'auto';
    const top = document.querySelector(s).getBoundingClientRect().top + scrollY;
    scrollTo(0, top + (o.endsWith('h') ? parseFloat(o) * innerHeight : Number(o)));
  }, [selector, offset]);
  await page.waitForTimeout(2300);
  await page.screenshot({ path: `${out}/${width}-${theme}-${view.replace(/[^a-z0-9]+/gi, '_')}.png` });
}
console.log(size, 'gpu:', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; }), 'overflow:', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
await browser.close();
