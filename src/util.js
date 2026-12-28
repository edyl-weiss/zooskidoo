export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = (x, y) => Math.sqrt(x * x + y * y);
export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
export function noise1(x, seed) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash2(i, 0, seed), hash2(i + 1, 0, seed), u); }
let _n = 0;
export const uid = (p = 'i') => p + Date.now().toString(36) + (_n++).toString(36) + Math.floor(Math.random() * 46656).toString(36);
export const newSeed = () => Math.floor(Math.random() * 1e9);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- geometry on flat [x,y,p, x,y,p, ...] arrays ----
export function bboxOf(pts, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 3) { const x = pts[i], y = pts[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}
export const hit = (a, b) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0;
export const union = (a, b) => a ? b ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : a : b;
export function pathLen(p) { let L = 0; for (let i = 3; i < p.length; i += 3) L += hyp(p[i] - p[i - 3], p[i + 1] - p[i - 2]); return L; }
export function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; const t = l ? clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0;
  return hyp(px - x1 - t * dx, py - y1 - t * dy);
}
export function distToPath(p, x, y) { let d = Infinity; if (p.length === 3) return hyp(p[0] - x, p[1] - y); for (let i = 3; i < p.length; i += 3) d = Math.min(d, segDist(x, y, p[i - 3], p[i - 2], p[i], p[i + 1])); return d; }
export function inPoly(p, x, y, st = 3) {
  let c = false; const n = p.length / st;
  for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * st], yi = p[i * st + 1], xj = p[j * st], yj = p[j * st + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
export function resample(p, step) {
  if (p.length < 6) return p.slice();
  const out = [p[0], p[1], p[2]]; let need = step;
  for (let i = 3; i < p.length; i += 3) {
    let ax = p[i - 3], ay = p[i - 2], ap = p[i - 1]; const bx = p[i], by = p[i + 1], bp = p[i + 2]; let d = hyp(bx - ax, by - ay);
    while (d >= need && d > 0) { const t = need / d; ax += (bx - ax) * t; ay += (by - ay) * t; ap += (bp - ap) * t; out.push(ax, ay, ap); d = hyp(bx - ax, by - ay); need = step; }
    need -= d;
  }
  const n = out.length, lx = p[p.length - 3], ly = p[p.length - 2];
  if (hyp(out[n - 3] - lx, out[n - 2] - ly) > step * 0.3 || n === 3) out.push(lx, ly, p[p.length - 1]); else { out[n - 3] = lx; out[n - 2] = ly; }
  return out;
}
// Laplacian smoothing that pins sharp corners and end points.
export function smoothPath(p, amount) {
  const n = p.length / 3; if (n < 4 || amount <= 0) return p.slice();
  const pin = new Uint8Array(n); pin[0] = pin[n - 1] = 1; const w = 3;
  for (let i = w; i < n - w; i++) {
    const ax = p[i * 3] - p[(i - w) * 3], ay = p[i * 3 + 1] - p[(i - w) * 3 + 1], bx = p[(i + w) * 3] - p[i * 3], by = p[(i + w) * 3 + 1] - p[i * 3 + 1];
    if ((ax * bx + ay * by) / ((hyp(ax, ay) * hyp(bx, by)) || 1) < 0.45) pin[i] = 1;
  }
  let q = p.slice(); const it = Math.round(1 + amount * 14);
  for (let k = 0; k < it; k++) {
    const r = q.slice();
    for (let i = 1; i < n - 1; i++) if (!pin[i]) for (let a = 0; a < 2; a++) r[i * 3 + a] = q[i * 3 + a] * 0.5 + (q[i * 3 - 3 + a] + q[i * 3 + 3 + a]) * 0.25;
    q = r;
  }
  return q;
}
// Drop points that lie on a nearly straight run (keeps 0.2 unit accuracy, max run length).
export function simplify(p, tol = 0.2, maxLen = 60) {
  const n = p.length / 3; if (n < 3) return p.slice(); const out = [p[0], p[1], p[2]]; let a = 0;
  while (a < n - 1) {
    let b = a + 1;
    for (let c = a + 2; c < n; c++) {
      if (hyp(p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1]) > maxLen) break; let ok = true;
      for (let k = a + 1; k < c; k++) if (segDist(p[k * 3], p[k * 3 + 1], p[a * 3], p[a * 3 + 1], p[c * 3], p[c * 3 + 1]) > tol || Math.abs(p[k * 3 + 2] - p[a * 3 + 2]) > 0.15) { ok = false; break; }
      if (!ok) break; b = c;
    }
    out.push(p[b * 3], p[b * 3 + 1], p[b * 3 + 2]); a = b;
  }
  return out;
}
export function reversePts(p) { const o = []; for (let i = p.length - 3; i >= 0; i -= 3) o.push(p[i], p[i + 1], p[i + 2]); return o; }
export const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
export function hsv(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join(''); }
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function toHsv(hex) { const [r, g, b] = rgb(hex).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M]; }
export const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + Math.floor(s * 10 % 10);
export const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
