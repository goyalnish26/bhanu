type PetalRelease = 'burst' | 'seam' | 'fall';

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  sprite: HTMLCanvasElement;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  terminal: number;
  sway: number;
  delay: number;
}

const COUNTS: Record<PetalRelease, number> = { burst: 64, seam: 34, fall: 30 };
const SPRITE_PX = 96;
/** Edge, body and heart-of-petal colours, taken from the site's blush and berry tokens. */
const PETAL_COLORS = [
  ['#F9DCE5', '#F2B8CC', '#C92A58'],
  ['#F2B8CC', '#D9577F', '#8E153A'],
  ['#D9486F', '#A61C46', '#5D0D25'],
];

let sprites: HTMLCanvasElement[] | null = null;
let canvas: HTMLCanvasElement | null = null;
let petals: Petal[] = [];
let lastTime = 0;

const between = (min: number, max: number) => min + Math.random() * (max - min);

function paintSprite([edge, body, heart]: string[]) {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_PX;
  sprite.height = SPRITE_PX;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;

  ctx.scale(SPRITE_PX, SPRITE_PX);
  const fill = ctx.createRadialGradient(0.5, 0.95, 0.03, 0.5, 0.55, 0.62);
  fill.addColorStop(0, heart);
  fill.addColorStop(0.5, body);
  fill.addColorStop(1, edge);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0.5, 0.96);
  ctx.bezierCurveTo(0.16, 0.8, 0.02, 0.4, 0.22, 0.14);
  ctx.bezierCurveTo(0.33, 0.02, 0.45, 0.06, 0.52, 0.14);
  ctx.bezierCurveTo(0.6, 0.03, 0.74, 0.04, 0.82, 0.18);
  ctx.bezierCurveTo(0.98, 0.46, 0.82, 0.82, 0.5, 0.96);
  ctx.fill();

  ctx.strokeStyle = heart;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 0.012;
  for (const bend of [0.32, 0.51, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(0.5, 0.92);
    ctx.quadraticCurveTo(bend, 0.6, bend, 0.26);
    ctx.stroke();
  }
  return sprite;
}

function createPetal(kind: PetalRelease, width: number, height: number): Petal {
  const petal: Petal = {
    x: width / 2,
    y: height / 2,
    vx: 0,
    vy: 0,
    size: between(13, 30),
    sprite: sprites![Math.floor(Math.random() * sprites!.length)],
    angle: between(0, Math.PI * 2),
    spin: between(-1.6, 1.6),
    flip: between(0, Math.PI * 2),
    flipSpeed: between(1.4, 3.6),
    terminal: between(95, 190),
    sway: between(18, 60),
    delay: 0,
  };

  if (kind === 'burst') {
    const direction = between(0, Math.PI * 2);
    const speed = between(260, 1300);
    petal.vx = Math.cos(direction) * speed;
    petal.vy = Math.sin(direction) * speed - 220;
  } else if (kind === 'seam') {
    petal.y = between(-0.05, 0.85) * height;
    petal.vx = between(180, 900) * (Math.random() < 0.5 ? -1 : 1);
    petal.vy = between(-160, 40);
    petal.delay = between(0, 0.3);
  } else {
    petal.x = between(0, width);
    petal.y = -40;
    petal.vy = petal.terminal;
    petal.delay = between(0, 3.2);
  }
  return petal;
}

function fitCanvas(target: HTMLCanvasElement) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.round(window.innerWidth * dpr);
  const height = Math.round(window.innerHeight * dpr);
  if (target.width !== width || target.height !== height) {
    target.width = width;
    target.height = height;
  }
  return dpr;
}

function drawFrame(now: number) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const dpr = fitCanvas(canvas);
  const height = window.innerHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const drag = Math.exp(-2.1 * dt);
  for (const p of petals) {
    if (p.delay > 0) {
      p.delay -= dt;
      continue;
    }
    p.vx *= drag;
    p.vy = p.terminal + (p.vy - p.terminal) * drag;
    p.flip += p.flipSpeed * dt;
    p.angle += p.spin * dt;
    p.x += (p.vx + Math.sin(p.flip) * p.sway) * dt;
    p.y += p.vy * dt;

    // Cosine scaling turns the flat sprite over as it falls
    const turn = 0.22 + 0.78 * Math.abs(Math.cos(p.flip * 0.8));
    const cos = Math.cos(p.angle) * dpr;
    const sin = Math.sin(p.angle) * dpr;
    ctx.globalAlpha = Math.max(0, Math.min(1, (height - p.y) / (height * 0.22)));
    ctx.setTransform(cos * turn, sin * turn, -sin, cos, p.x * dpr, p.y * dpr);
    ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
  }

  petals = petals.filter((p) => p.y < height);
  if (petals.length > 0) {
    requestAnimationFrame(drawFrame);
  } else {
    canvas.remove();
    canvas = null;
  }
}

/** Releases one flight of rose petals; the canvas removes itself when the last one lands. */
export function releasePetals(kind: PetalRelease) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  sprites ??= PETAL_COLORS.map(paintSprite);
  const { innerWidth: width, innerHeight: height } = window;
  const count = Math.round(COUNTS[kind] * (width < 720 ? 0.55 : 1));
  for (let i = 0; i < count; i += 1) petals.push(createPetal(kind, width, height));

  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'petal-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  lastTime = performance.now();
  requestAnimationFrame(drawFrame);
}
