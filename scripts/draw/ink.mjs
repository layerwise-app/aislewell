// The drawing hand. Every illustration on the site is made of three marks:
// `ink` (a pen line that swells, tapers and wobbles), `wash` (a flat spot
// colour printed slightly out of register) and `dots`. Using the same three
// marks everywhere is what keeps the drawings looking like one person's.
// Randomness is seeded, so running the script twice gives the same files.

let state = 1;
export const seed = (n) => {
  state = n * 7919 + 13;
};
export const rand = (min = 0, max = 1) => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min);
};
const f = (n) => String(Math.round(n * 10) / 10);

export function spline(points, closed = false, step = 7) {
  const n = points.length;
  if (n < 3 && !closed) {
    const [a, b] = points;
    const count = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: count + 1 }, (_, i) => [
      a[0] + ((b[0] - a[0]) * i) / count,
      a[1] + ((b[1] - a[1]) * i) / count
    ]);
  }
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const count = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < count; j++) {
      const t = j / count;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * p1[k] +
              (p2[k] - p0[k]) * t +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
              (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
        )
      );
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

// Relative coordinates keep the files small; positions are tracked after
// rounding so the errors don't add up along a line.
const smooth = (pts) => {
  const r = (n) => Math.round(n * 10) / 10;
  const last = pts.at(-1);
  let [cx, cy] = [r((last[0] + pts[0][0]) / 2), r((last[1] + pts[0][1]) / 2)];
  let d = `M${cx} ${cy}q`;
  pts.forEach((p, i) => {
    const next = pts[(i + 1) % pts.length];
    const [ex, ey] = [r((p[0] + next[0]) / 2), r((p[1] + next[1]) / 2)];
    const list = [p[0] - cx, p[1] - cy, ex - cx, ey - cy].map((n) => f(n).replace(/^(-?)0\./, '$1.'));
    d += (i ? ' ' : '') + list.join(' ').replace(/ -/g, '-');
    [cx, cy] = [ex, ey];
  });
  return `${d.replace(/ -/g, '-')}z`;
};

const noise = () => {
  const [a, b, c, d] = [rand(0, 9), rand(0, 9), rand(0.02, 0.05), rand(0.09, 0.16)];
  return (x) => Math.sin(x * c + a) * 0.65 + Math.sin(x * d + b) * 0.35;
};

/** A pen line through `points`. */
export function ink(points, o = {}) {
  const { w = 2.6, closed = false, wobble = 0.9, color = 'var(--ink)', step = 7, straight = false } = o;
  const base = straight
    ? points
        .slice(0, -1)
        .flatMap((p, i) => spline([p, points[i + 1]], false, step).slice(0, -1))
        .concat([points.at(-1)])
    : spline(points, closed, step);
  if (closed) base.push(base[0], base[1] ?? base[0]);
  const [nx, ny, nw] = [noise(), noise(), noise()];
  const pts = base.map(([x, y], i) => [x + nx(i * step) * wobble, y + ny(i * step) * wobble]);
  const left = [];
  const right = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const edge = Math.min(i, pts.length - 1 - i) / Math.min(4, pts.length / 2);
    const taper = closed ? 1 : 0.35 + 0.65 * Math.min(1, edge);
    const half = (w / 2) * taper * (0.82 + 0.34 * nw(i * step));
    const [ox, oy] = [(-(b[1] - a[1]) / len) * half, ((b[0] - a[0]) / len) * half];
    left.push([p[0] + ox, p[1] + oy]);
    right.unshift([p[0] - ox, p[1] - oy]);
  });
  return `<path fill="${color}" d="${smooth([...left, ...right])}"/>`;
}

/** A flat colour shape, nudged off the line work like a second plate. */
export function wash(points, color, o = {}) {
  const { dx = 4, dy = 3, straight = false, wobble = 1.2, opacity } = o;
  const src = straight ? points : spline(points, true, 16);
  const moved = src.map(([x, y]) => [x + dx + rand(-wobble, wobble), y + dy + rand(-wobble, wobble)]);
  const d = straight ? `M${moved.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z` : smooth(moved);
  return `<path fill="${color}"${opacity ? ` opacity="${opacity}"` : ''} d="${d}"/>`;
}

export function dots(list, color = 'var(--ink)', r = 1.5) {
  return `<path fill="${color}" d="${list
    .map(([x, y]) => {
      const s = r * rand(0.6, 1.3);
      return `M${f(x - s)} ${f(y)}a${f(s)} ${f(s * 0.9)} 0 1 0 ${f(s * 2)} 0a${f(s)} ${f(s * 0.9)} 0 1 0 ${f(-s * 2)} 0`;
    })
    .join('')}"/>`;
}

/** Moves points: scale, then rotate (degrees), then translate. */
export const place = (points, x, y, s = 1, deg = 0) => {
  const r = (deg * Math.PI) / 180;
  return points.map(([a, b]) => [
    x + (a * Math.cos(r) - b * Math.sin(r)) * s,
    y + (a * Math.sin(r) + b * Math.cos(r)) * s
  ]);
};

export const water = (x1, x2, y, rows = 4, o = {}) => {
  let out = '';
  for (let r = 0; r < rows; r++) {
    let x = x1 + rand(0, 40);
    while (x < x2 - 20) {
      const len = rand(26, 90);
      const yy = y + r * (o.gap ?? 13) + rand(-3, 3);
      const end = Math.min(x + len, x2);
      out += ink(
        [
          [x, yy],
          [x + (end - x) * 0.33, yy - rand(1, 4)],
          [x + (end - x) * 0.66, yy + rand(1, 3)],
          [end, yy - 1]
        ],
        { w: o.w ?? 1.9, color: o.color, step: 11 }
      );
      x = end + rand(18, 90);
    }
  }
  return out;
};

export const svg = (w, h, body, label = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false">${body}</svg>\n`;
