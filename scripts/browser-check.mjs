// Drives the built site in Chrome. Start `npm run preview` first, then `npm run browser-check`.
import { chromium } from 'playwright-core';

const url = process.env.SITE ?? 'http://127.0.0.1:4173/';
const gpu = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], camera = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
const [browser, plain] = await Promise.all([chromium.launch({ channel: 'chrome', args: [...gpu, ...camera] }), chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--disable-3d-apis'] })]);
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`); };
async function open({ width = 1440, height = 900, seen = true, theme = 'day', b = browser, hash = '', allow = null, ...rest } = {}) {
  const context = await b.newContext({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800, permissions: b === browser ? ['clipboard-read', 'clipboard-write'] : [], ...rest });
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
const jump = (page, sel) => page.evaluate((s) => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(s).scrollIntoView({ behavior: 'instant' }); }, sel);
const pixels = (page) => page.screenshot({ clip: { x: 500, y: 760, width: 500, height: 120 } });

const parts = {
  async widths(list) {
    for (const width of list) {
      const { page, errors, context } = await open({ width, height: width < 800 ? 780 : 900 });
      await ready(page);
      let wide = 0;
      for (const s of ['#home', '#work', '#networklens', '#speedbump', '#dua', '#experience', '#about', '#skills', '#contact']) { await jump(page, s); await page.waitForTimeout(130); wide = Math.max(wide, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
      const cut = await page.evaluate(() => [...document.querySelectorAll('h1 .word, h2, h3, .button, .project-card, p')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).position !== 'absolute' && !e.closest('.site, .sr-only') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.textContent.slice(0, 20)));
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
    await page.mouse.move(1000, 820); await page.mouse.move(700, 800, { steps: 8 }); await page.mouse.click(440, 800);
    await page.keyboard.press('Control+k'); await page.waitForSelector('.palette input:focus'); await page.keyboard.type('hood'); await page.keyboard.press('Enter');
    await page.waitForSelector('.hood'); await page.waitForTimeout(2600);
    const reading = await page.locator('.readings').innerText();
    check('Under the hood reports live numbers', /\d+ fps/.test(reading), reading.replace(/\s+/g, ' ').slice(0, 330));
    await page.locator('.hood input[type=range]').first().fill('1'); await page.waitForTimeout(400);
    check('geometry view changes the picture', !(await pixels(page)).equals(b));
    await page.getByLabel('Close Under the hood').click();
    await page.getByRole('button', { name: 'Switch to night' }).click();
    check('night is remembered', await page.evaluate(() => localStorage.getItem('coast-theme') === 'night' && document.documentElement.dataset.theme === 'night'));
    await jump(page, '#about'); await page.waitForTimeout(400);
    check('no errors in the harbour', !errors.length, errors.join('; '));
    await context.close();
  },
  async keyboard() {
    const { page, errors, context } = await open();
    await ready(page);
    await page.keyboard.press('Tab');
    check('first Tab reaches the skip link', await page.evaluate(() => document.activeElement.className === 'skip-link'));
    await page.keyboard.press('Control+k'); await page.waitForSelector('.palette input:focus'); await page.keyboard.type('speedbump case'); await page.keyboard.press('Enter');
    await page.waitForSelector('dialog.case[open]');
    check('palette opens a case study', page.url().endsWith('#case-speedbump'));
    const steps = page.locator('.flow button'); await steps.nth(2).click();
    check('architecture steps respond', await steps.nth(2).getAttribute('aria-pressed') === 'true');
    await page.keyboard.press('Escape'); await page.waitForSelector('dialog.case', { state: 'detached' });
    check('Escape returns to the harbour', page.url().endsWith('#speedbump'));
    await page.locator('#networklens .project-links a').first().click(); await page.waitForSelector('dialog.case[open]'); await page.goBack();
    await page.waitForSelector('dialog.case', { state: 'detached' }); check('browser back closes a case study', true);
    await jump(page, '#contact'); await page.locator('#contact .copy').click();
    check('copy email', await page.evaluate(() => navigator.clipboard.readText()) === 'aajeelan@uwaterloo.ca');
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => !h.startsWith('#case-') && !document.querySelector(h)));
    check('every in-page link has a target', !links.length, links.join());
    check('resume is a PDF', await page.evaluate(async () => (await fetch('/Arsalan-Jeelani-Resume.pdf')).headers.get('content-type')) === 'application/pdf');
    await jump(page, '#skills'); await page.getByRole('button', { name: 'TypeScript', exact: true }).click();
    check('skills explain where they were used', /NetworkLens/.test(await page.locator('#skills').innerText()));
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
  async experience() {
    const { page, errors, context } = await open({ allow: /XNNPACK|TensorFlow|gl_context|inference_feedback|landmark_projection|GL Driver|OpenGL|Feedback manager|WebGL/i });
    await jump(page, '#experience'); await page.waitForSelector('.hand-poses');
    await page.locator('.hand-poses button').nth(1).click(); await page.waitForTimeout(1300);
    check('hand settles into a fist', /[6-9]\d%|100%/.test(await page.locator('.hand-poses button').nth(1).innerText()));
    check('camera is off until asked', await page.evaluate(() => !document.querySelector('.hand video')?.srcObject));
    await page.getByRole('button', { name: 'Try it with your hand' }).click();
    const on = await page.waitForFunction(() => document.querySelector('.hand video')?.srcObject?.active, null, { timeout: 25000 }).then(() => true, () => false);
    check('camera starts after a click', on);
    if (on) {
      await page.evaluate(() => { window.track = document.querySelector('.hand video').srcObject.getTracks()[0]; });
      await jump(page, '#contact'); await page.waitForTimeout(700);
      check('camera stops when you leave', await page.evaluate(() => window.track.readyState) === 'ended');
      await jump(page, '#experience');
    }
    await page.locator('.roles').getByRole('button', { name: /Free Your Mind/ }).click(); await page.waitForSelector('.reflow');
    const width = () => page.locator('.reflow-frame').evaluate((e) => e.clientWidth), before = await width();
    await page.locator('.reflow-handle').focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(600);
    check('preview resizes from the keyboard', await width() < before, `${before} to ${await width()}`);
    check('no errors in experience', !errors.length, errors.join('; '));
    await context.close();
  },
};
const run = async (name, ...args) => { try { await parts[name](...args); } catch (e) { check(`${name} finished`, false, e.message.split('\n')[0]); } };
await Promise.all([run('widths', [320, 768, 1024]), run('widths', [375, 430, 390]), run('widths', [1920, 1440]), run('keyboard'), run('opening')]);
await run('harbour'); // alone, so the frame rate it reports is meaningful
await run('experience');
await Promise.all([browser.close(), plain.close()]);
console.log(failed ? `${failed} failed` : 'All browser checks passed');
process.exit(failed ? 1 : 0);
