/** Width of the bent rim and how far it pulls the page behind it, in CSS pixels. */
const RIM = 16;
const PULL = 44;
const SVG_NS = 'http://www.w3.org/2000/svg';

let lensCount = 0;

/** Only Chromium renders SVG filters behind an element; phones skip them for scroll speed. */
function canRefract() {
  return 'userAgentData' in navigator && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/** Paints a lens map: red/green store how far each rim pixel looks toward the centre. */
function paintLensMap(width: number, height: number, radius: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const image = ctx.createImageData(width, height);
  const { data } = image;
  const r = Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);
      const bend = Math.max(0, 1 - Math.max(0, depth) / RIM) ** 2;

      let nx = 0;
      let ny = 0;
      if (corner > 0) {
        nx = Math.max(qx, 0) / corner;
        ny = Math.max(qy, 0) / corner;
      } else if (qx > qy) nx = 1;
      else ny = 1;

      const i = (y * width + x) * 4;
      data[i] = 128 - Math.sign(px) * nx * bend * 127;
      data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function svg(name: string, attributes: Record<string, string>) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function mountLens(el: HTMLElement) {
  lensCount += 1;
  const id = `liquid-lens-${lensCount}`;
  const root = svg('svg', { width: '0', height: '0', 'aria-hidden': 'true' });
  root.style.position = 'absolute';
  const filter = svg('filter', {
    id,
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  });
  const map = svg('feImage', { x: '0', y: '0', result: 'lens', preserveAspectRatio: 'none' });
  filter.append(
    map,
    svg('feDisplacementMap', {
      in: 'SourceGraphic',
      in2: 'lens',
      scale: String(PULL),
      xChannelSelector: 'R',
      yChannelSelector: 'G',
    }),
  );
  root.append(filter);
  document.body.append(root);

  const resize = new ResizeObserver(() => {
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    if (!width || !height) return;
    for (const node of [filter, map]) {
      node.setAttribute('width', String(width));
      node.setAttribute('height', String(height));
    }
    map.setAttribute(
      'href',
      paintLensMap(width, height, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0),
    );
    el.style.setProperty('--glass-lens', `url(#${id})`);
  });
  resize.observe(el);

  return () => {
    resize.disconnect();
    root.remove();
  };
}

/**
 * Ref callback for `.liquid-glass` surfaces: bends the page at the rim where the browser
 * supports it, and lets the highlight follow the pointer. Without it the CSS glass still works.
 */
export function attachLiquidGlass(el: HTMLElement | null) {
  if (!el) return undefined;
  const removeLens = canRefract() ? mountLens(el) : undefined;

  const moveLight = (e: PointerEvent) => {
    const box = el.getBoundingClientRect();
    el.style.setProperty('--glass-x', `${(e.clientX - box.left).toFixed(0)}px`);
    el.style.setProperty('--glass-y', `${(e.clientY - box.top).toFixed(0)}px`);
  };
  el.addEventListener('pointermove', moveLight, { passive: true });

  return () => {
    el.removeEventListener('pointermove', moveLight);
    removeLens?.();
  };
}
