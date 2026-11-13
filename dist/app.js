const canvas = document.querySelector('#gulls');
const ctx = canvas.getContext('2d');

let w;
let h;
let t = 0;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animate a small area of the painting around the foreground boat.
const painting = document.querySelector('.painting');
const boatCanvas = document.createElement('canvas');
const boatCtx = boatCanvas.getContext('2d');
const coast = new Image();
boatCanvas.setAttribute('aria-hidden', 'true');
painting.append(boatCanvas);
coast.src = 'assets/coast.png';

function drawBoat() {
  if (!coast.complete || !coast.naturalWidth) return;

  const width = painting.clientWidth;
  const height = painting.clientHeight;
  const scale = Math.max(width / coast.naturalWidth, height / coast.naturalHeight);
  const imageWidth = coast.naturalWidth * scale;
  const imageHeight = coast.naturalHeight * scale;
  const mobile = matchMedia('(max-width: 650px)').matches;
  const left = (width - imageWidth) * (mobile ? .47 : .5);
  const top = (height - imageHeight) * (mobile ? .5 : .62);
  const x = left + imageWidth * .335;
  const y = top + imageHeight * .82;
  const radiusX = imageWidth * .085;
  const radiusY = imageHeight * .155;

  boatCtx.clearRect(0, 0, width, height);
  boatCtx.save();
  boatCtx.translate(x, y + Math.sin(t * .018) * 1.5);
  boatCtx.rotate(Math.sin(t * .012) * .003);
  boatCtx.drawImage(coast, left - x, top - y, imageWidth, imageHeight);
  boatCtx.restore();

  // Fade the moving patch into the surrounding water and sky.
  boatCtx.save();
  boatCtx.globalCompositeOperation = 'destination-in';
  boatCtx.translate(x, y);
  boatCtx.scale(radiusX, radiusY);
  const mask = boatCtx.createRadialGradient(0, 0, .72, 0, 0, 1);
  mask.addColorStop(0, '#000');
  mask.addColorStop(1, 'transparent');
  boatCtx.fillStyle = mask;
  boatCtx.fillRect(-x / radiusX, -y / radiusY, width / radiusX, height / radiusY);
  boatCtx.restore();
}

const birds = Array.from({ length: 9 }, (_, i) => ({
  x: (i * .173) % 1,
  y: .09 + (i % 4) * .065,
  size: 7 + (i % 3) * 3,
  speed: .00017 + (i % 3) * .000045,
  phase: i * 2.3
}));

function resize() {
  w = innerWidth;
  h = innerHeight;

  const d = Math.min(devicePixelRatio, 2);
  canvas.width = w * d;
  canvas.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  boatCanvas.width = painting.clientWidth * d;
  boatCanvas.height = painting.clientHeight * d;
  boatCtx.setTransform(d, 0, 0, d, 0, 0);
}

addEventListener('resize', resize);
resize();

function draw() {
  ctx.clearRect(0, 0, w, h);
  drawBoat();

  for (const b of birds) {
    const x = ((b.x + t * b.speed) % 1.3 - .15) * w;
    const y = (b.y + Math.sin(t * .007 + b.phase) * .014) * h;
    const flap = Math.sin(t * .045 + b.phase);
    const s = b.size;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.06);
    ctx.strokeStyle = 'rgba(53,64,57,.65)';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s, -3 - flap * 3);
    ctx.quadraticCurveTo(-s * .45, -5 - flap * 6, 0, 0);
    ctx.quadraticCurveTo(s * .45, -5 - flap * 6, s, -3 - flap * 3);
    ctx.stroke();
    ctx.restore();
  }

  if (!paused) t++;
  requestAnimationFrame(draw);
}

draw();

const motion = document.querySelector('#motion');

function update() {
  if (!motion) return;
  motion.innerHTML = paused
    ? 'Resume the sky <span>▷</span>'
    : 'Pause the sky <span>Ⅱ</span>';
  motion.setAttribute('aria-pressed', String(paused));
}

update();

if (motion) {
  motion.onclick = () => {
    paused = !paused;
    update();
  };
}

matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => {
  paused = e.matches;
  update();
});

const about = document.querySelector('#about');

const aboutOpen = document.querySelector('#about-open');
if (aboutOpen) aboutOpen.onclick = () => about.showModal();
document.querySelector('.close').onclick = () => about.close();

about.onclick = e => {
  if (e.target === about) {
    const r = about.getBoundingClientRect();

    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    ) {
      about.close();
    }
  }
};

const caption = document.querySelector('#caption');

const explore = document.querySelector('#explore');
if (explore) {
  explore.onclick = () => {
    if (caption) caption.hidden = !caption.hidden;
    else location.href = 'Projects.html';
  };
}

if (caption) caption.querySelector('button').onclick = () => caption.hidden = true;
