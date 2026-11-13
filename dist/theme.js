// Shared day/night atmosphere. Your preference follows you between pages.
const themeButton = document.createElement('button');
themeButton.className = 'theme-toggle';
themeButton.type = 'button';
const logo = document.querySelector('.monogram');
if (logo) {
  const brand = document.createElement('div');
  brand.className = 'brand-controls';
  logo.before(brand);
  brand.append(logo, themeButton);
}

const stars = document.createElement('div');
stars.className = 'star-field';
stars.setAttribute('aria-hidden', 'true');
for (let i = 0; i < 74; i++) {
  const star = document.createElement('span');
  star.style.cssText = `left:${(i * 61.8034) % 100}%;top:${3 + (i * 17.31) % 59}%;--size:${i % 9 === 0 ? 2.5 : 1.3}px;--duration:${3 + i % 6}s;--delay:-${i * .73}s`;
  stars.append(star);
}
const sky = document.querySelector('.scene, .projects-page') || document.body;
sky.append(stars);

let night = false;
try { night = localStorage.getItem('coast-theme') === 'night'; } catch {}

function applyTheme() {
  document.documentElement.classList.toggle('night', night);
  themeButton.innerHTML = night
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14A8.6 8.6 0 0 1 10 3.5 8.7 8.7 0 1 0 20.5 14Z"/></svg>';
  themeButton.setAttribute('aria-label', night ? 'Switch to day mode' : 'Switch to night mode');
  themeButton.title = night ? 'Switch to day mode' : 'Switch to night mode';
  themeButton.setAttribute('aria-pressed', String(night));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#101e32' : '#e5e1d6');
}

applyTheme();
themeButton.addEventListener('click', () => {
  night = !night;
  applyTheme();
  try { localStorage.setItem('coast-theme', night ? 'night' : 'day'); } catch {}
});
