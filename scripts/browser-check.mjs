// Drives the built site in Chrome. Start `npm run preview` first, then `npm run browser-check`.
import { chromium } from 'playwright-core';

const url = process.env.SITE ?? 'http://127.0.0.1:4173/';
const gpu = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const [browser, plain] = await Promise.all([chromium.launch({ channel: 'chrome', args: gpu }), chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--disable-3d-apis'] })]);
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`); };
async function open({ width = 1440, height = 900, seen = true, theme = 'day', b = browser, hash = '', allow = null, ...rest } = {}) {
  const context = await b.newContext({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800, ...rest });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !allow?.test(m.text())) errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(([s, t]) => { if (s) sessionStorage.setItem('opened', '1'); localStorage.setItem('coast-theme', t); }, [seen, theme]);
  await page.goto(url + hash);
  return { page, errors, context };
}
const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.scene, null, { timeout: 15000 });
const jump = (page, view) => page.evaluate((v) => { location.hash = v; }, view);
const pixels = (page) => page.screenshot({ clip: { x: 500, y: 760, width: 500, height: 120 } });

const parts = {
  async widths(list) {
    for (const width of list) {
      const { page, errors, context } = await open({ width, height: width < 800 ? 780 : 900 });
      await ready(page);
      let wide = 0;
      for (const s of ['#projects', '#outside', '#about']) { await jump(page, s); await page.waitForTimeout(130); wide = Math.max(wide, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
      let cut = []; for (const v of ['#projects', '#outside', '#about']) { await jump(page, v); await page.waitForTimeout(60); cut = cut.concat(await page.evaluate(() => [...document.querySelectorAll('h1 .word, .urdu, h2, h3, .painted, p, nav a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).position !== 'absolute' && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.textContent.slice(0, 20)))); }
      check(`${width}px: no overflow, nothing cut off, no errors`, wide <= 0 && !cut.length && !errors.length, [wide, ...cut, ...errors].join('; '));
      await context.close();
    }
  },
  async harbour() {
    const { page, errors, context } = await open();
    await ready(page);
    check('harbour renders in WebGL', await page.evaluate(() => document.documentElement.dataset.scene === 'ready'));
    const a = await pixels(page); await page.waitForTimeout(500); const b = await pixels(page);
    check('the sea moves', !a.equals(b));
    await page.mouse.move(345, 835, { steps: 6 }); await page.waitForTimeout(900); await page.mouse.move(346, 835);
    check('boats invite a click', await page.evaluate(() => document.documentElement.classList.contains('on-boat')));
    await page.mouse.click(346, 835); await page.waitForTimeout(300);
    const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 > 2000) done(Math.round(n / (t - t0) * 1000)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    check('runs smoothly', fps >= 50, `${fps} fps`);
    await page.getByRole('button', { name: 'Switch to night' }).click();
    check('night is remembered', await page.evaluate(() => localStorage.getItem('coast-theme') === 'night' && document.documentElement.dataset.theme === 'night'));
    await jump(page, '#projects'); await page.waitForTimeout(400);
    check('no errors in the harbour', !errors.length, errors.join('; '));
    await context.close();
  },
  async keyboard() {
    const { page, errors, context } = await open();
    await ready(page);
    await page.keyboard.press('Tab');
    check('first Tab reaches the skip link', await page.evaluate(() => document.activeElement.className === 'skip-link'));
    for (const [name, words] of [['Projects', 'SpeedBump'], ['Outside', 'basketball'], ['About', 'computer science student']]) {
      await page.getByRole('link', { name }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      check(`nav reaches ${name}`, await page.evaluate((w) => { const s = [...document.querySelectorAll('[data-view]:not([hidden])')]; return s.length === 1 && s[0].textContent.includes(w); }, words) && await page.getByRole('link', { name }).getAttribute('aria-current') === 'page');
    }
    await page.goBack(); await page.waitForTimeout(150);
    check('the back button returns to the last view', await page.locator('[data-view="outside"]').isVisible());
    const links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((h) => !h.startsWith('https://github.com/ArAhJeelani') && (!h.startsWith('#') || !document.querySelector(`${h}, [data-view="${h.slice(1)}"]`))));
    check('every link has a target', !links.length, links.join());
    check('no errors on the keyboard path', !errors.length, errors.join('; '));
    await context.close();
  },
  async opening() {
    const { page, errors, context } = await open({ seen: false });
    check('intro plays on a first visit', await page.evaluate(() => document.documentElement.dataset.intro) === 'playing');
    await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 5000 });
    await page.reload(); check('intro does not replay on refresh', await page.evaluate(() => document.documentElement.dataset.intro) === 'done');
    await context.close();
    const second = await open({ seen: false }); await second.page.getByRole('button', { name: 'Skip intro' }).click();
    check('intro can be skipped', await second.page.evaluate(() => document.documentElement.dataset.intro) === 'done');
    await second.context.close();
    const calm = await open({ reducedMotion: 'reduce', seen: false }); await ready(calm.page); await calm.page.waitForTimeout(900);
    const a = await pixels(calm.page); await calm.page.waitForTimeout(600);
    check('reduced motion: no intro and a still sea', a.equals(await pixels(calm.page)) && await calm.page.evaluate(() => document.documentElement.dataset.intro) === 'done');
    await calm.context.close();
    const flat = await open({ b: plain, allow: /WebGL|GPU|GL_/i }); await ready(flat.page);
    check('without WebGL the painting is shown', await flat.page.evaluate(() => document.documentElement.dataset.scene === 'still' && !!document.querySelector('.landscape-still')));
    check('no errors in opening and fallback', !errors.length && !flat.errors.length, [...errors, ...flat.errors].join('; '));
    await flat.context.close();
  },
};
const run = async (name, ...args) => { try { await parts[name](...args); } catch (e) { check(`${name} finished`, false, e.message.split('\n')[0]); } };
await Promise.all([run('widths', [320, 768, 1024]), run('widths', [375, 430, 390]), run('widths', [1920, 1440]), run('keyboard'), run('opening')]);
await run('harbour'); // alone, so the frame rate it reports is meaningful
await Promise.all([browser.close(), plain.close()]);
console.log(failed ? `${failed} failed` : 'All browser checks passed');
process.exit(failed ? 1 : 0);
