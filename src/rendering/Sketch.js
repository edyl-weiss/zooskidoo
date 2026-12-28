// Drawing kit for illustrated objects: wobbly outlines, crayon fills with hatching.
import { noise1, hyp, mulberry, rgb } from '../util.js';
export const INK = '#3a383f';
export class Sketch {
  constructor(ctx, cr, seed = 1) { this.c = ctx; this.cr = cr; this.s = seed; this.n = 0; this.kind = 'body'; }
  // points as flat [x,y,...]; edges get a hand tremor
  poly(p, closed = true, wob = 0.8) {
    const q = new Path2D(), n = p.length / 2, sd = this.s * 31 + (this.n++) * 17; let k = 0; const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const ax = p[i * 2], ay = p[i * 2 + 1], j = (i + 1) % n, bx = p[j * 2], by = p[j * 2 + 1], d = hyp(bx - ax, by - ay) || 1, st = Math.max(1, Math.round(d / 7)), nx = -(by - ay) / d, ny = (bx - ax) / d; for (let t = 0; t < st; t++) { const f = t / st, o = (noise1(k * 0.6, sd) - 0.5) * 2 * wob; const X = ax + (bx - ax) * f + nx * o, Y = ay + (by - ay) * f + ny * o; k ? q.lineTo(X, Y) : q.moveTo(X, Y); k++; } }
    if (closed) q.closePath(); else q.lineTo(p[n * 2 - 2], p[n * 2 - 1]); return q;
  }
  blob(x, y, rx, ry = rx, wob = 0.05, a0 = 0, a1 = Math.PI * 2) { const q = new Path2D(), sd = this.s * 13 + (this.n++) * 29, N = Math.max(14, Math.round(rx * 0.8)); const full = a1 - a0 > 6.2; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, r = 1 + (noise1((i % (full ? N : 99)) * 0.55, sd) - 0.5) * 2 * wob, X = x + Math.cos(a) * rx * r, Y = y + Math.sin(a) * ry * r; i ? q.lineTo(X, Y) : q.moveTo(X, Y); } if (full) q.closePath(); return q; }
  curve(pts, wob = 0.5) { // smooth open line through points
    const o = [], n = pts.length / 2, g = i => { i = Math.max(0, Math.min(n - 1, i)); return [pts[i * 2], pts[i * 2 + 1]]; };
    for (let i = 0; i < n - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let t = 0; t < 1; t += 0.2) { const u = t * t, v = u * t; o.push(...[0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } o.push(...g(n - 1)); return this.poly(o, false, wob);
  }
  adj(col) { return this.cr.dark ? this.cr.colorOf({ color: col, mat: 'scenery' }) : col; }
  fill(path, color, o = {}) {
    const c = this.c, col = this.adj(color); c.save();
    if (o.solid !== false) { const [r, g, b] = rgb(col), m = this.cr.dark ? 0.3 : 0.55, to = this.cr.dark ? 40 : 250; c.globalAlpha = o.a ?? 1; c.fillStyle = `rgb(${r + (to - r) * m | 0},${g + (to - g) * m | 0},${b + (to - b) * m | 0})`; c.fill(path); }
    c.globalAlpha = (o.a ?? 1) * 0.72; c.fillStyle = this.cr.fill(col, this.kind, this.s + this.n); c.fill(path);
    if (o.hatch !== 0 && this.kind !== 'marker') { c.clip(path); const b = o.box || [-140, -180, 140, 140], g = o.gap || 5, an = o.hatch ?? -0.8, R = hyp(b[2] - b[0], b[3] - b[1]) / 2, X = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2, r = mulberry(this.s * 7 + this.n * 3); c.translate(X, Y); c.rotate(an); c.beginPath(); for (let v = -R, k = 0; v < R; v += g, k++) { const w = (r() - 0.5) * g * 0.8; k % 2 ? (c.moveTo(R, v + w), c.lineTo(-R, v + g * 0.8 + w)) : (c.moveTo(-R, v + w), c.lineTo(R, v + g * 0.8 + w)); } c.globalAlpha = (o.a ?? 1) * 0.5; c.strokeStyle = this.cr.fill(col, 'streak', this.s); c.lineWidth = g * 0.78; c.stroke(); }
    c.restore(); return this;
  }
  line(path, color = INK, w = 2, o = {}) { const c = this.c, col = this.adj(color); c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = this.cr.fill(col, o.pencil ? 'pencil' : 'body', this.s); c.globalAlpha = (o.a ?? 1) * 0.95; c.lineWidth = w; c.stroke(path); c.globalAlpha = (o.a ?? 1) * 0.55; c.translate(0.35 * w * 0.5, -0.3 * w * 0.5); c.lineWidth = w * 0.6; c.strokeStyle = this.cr.fill(col, 'streak', this.s + 5); c.stroke(path); c.restore(); return this; }
  pen(p, color, w, o) { return this.line(this.poly(p, false, 0.5), color, w, o); }
  shape(path, color, lw = 1.8, o) { return this.fill(path, color, o).line(path, o?.ink || INK, lw, { pencil: true }); }
  // Little-kid printing: every letter gets its own size and tilt, and nobody stays on the line.
  scrawl(t, x, y, size, color = INK, seed = 1) { const c = this.c; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = this.cr.fill(this.adj(color), 'body', 3); const L = [...t], f = i => { const v = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); }, S = L.map((_, i) => size * (0.9 + f(i) * 0.3)), W = L.map((q, i) => { c.font = `${S[i]}px "Gochi Hand", "Patrick Hand", cursive`; return c.measureText(q).width; }); let X = x - W.reduce((a, b) => a + b, 0) / 2; L.forEach((q, i) => { c.save(); c.font = `${S[i]}px "Gochi Hand", "Patrick Hand", cursive`; c.translate(X + W[i] / 2, y + (f(i + 50) - 0.5) * size * 0.2); c.rotate((f(i + 90) - 0.5) * 0.26); c.fillText(q, 0, 0); c.globalAlpha *= 0.65; c.fillText(q, 0.7, 0.4); c.restore(); X += W[i]; }); c.restore(); return this; }
  text(t, x, y, size, color = INK, o = {}) { const c = this.c; c.save(); c.font = `${size}px "Gochi Hand", "Patrick Hand", cursive`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.translate(x, y); c.rotate(o.rot || 0); c.fillStyle = this.cr.fill(this.adj(color), 'body', 3); c.globalAlpha = o.a ?? 1; c.fillText(t, 0, 0); c.globalAlpha *= 0.6; c.fillText(t, 0.4, 0.3); c.restore(); return this; }
}
