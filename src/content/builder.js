// Turtle-style helper for laying out hand-made courses in code.
import { hyp, simplify, bboxOf } from '../util.js';
let seedN = 1;
export const resetSeeds = n => { seedN = n; };
export function stroke(pts, o = {}) {
  const mat = o.mat || 'classic', scen = mat === 'scenery'; const id = o.id || 's' + (seedN++);
  return { id, kind: 'stroke', mat, layer: o.layer || (scen ? 'bg' : 'track'), tex: o.tex || (mat === 'charcoal' ? 'charcoal' : 'crayon'), color: o.color || null, width: o.width || 6, opacity: o.opacity ?? 1, seed: o.seed ?? (seedN * 7349) % 99991, pts: pts.map(v => Math.round(v * 100) / 100), str: o.str ?? 1, ...(o.anim ? { anim: o.anim } : {}), two: !!o.two, fill: !!o.fill, off: 0, locked: !!o.locked, group: o.group || null };
}
export const prop = (type, x, y, o = {}) => ({ id: 'p' + (seedN++), kind: 'prop', type, x, y, rot: o.rot || 0, size: o.size ?? 1, str: o.str ?? 1, ch: o.ch || 1, dir: o.dir || 0, range: o.range ?? 100, text: o.text || '', to: o.to || '', ...(o.anim ? { anim: o.anim } : {}), color: o.color || null, layer: o.layer || (['sun', 'cloud', 'mountain', 'tree', 'pine', 'house', 'school', 'spectator', 'bird', 'monster', 'glider', 'arrow', 'note', 'crumbs'].includes(type) ? 'bg' : 'track'), group: null, locked: !!o.locked, seed: (seedN * 911) % 9973 });
// Rounds off a rough outline: a bell-curve average along the line, with both ends left where they are.
export function smoothTo(P, soft = 30) {
  const R = [P[0].slice()]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], n = Math.max(1, Math.round(hyp(c - a, d - b) / 6)); for (let k = 1; k <= n; k++) R.push([a + (c - a) * k / n, b + (d - b) * k / n]); }
  const n = R.length, w = Math.ceil(soft / 6 * 2.6); return R.map((_, i) => { const r = Math.min(w, i, n - 1 - i); let x = 0, y = 0, t = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-((k * 6 / soft) ** 2) / 2); x += R[i + k][0] * g; y += R[i + k][1] * g; t += g; } return [x / t, y / t]; });
}
export class Pen {
  constructor(x, y, o = {}) { this.x = x; this.y = y; this.a = 0; this.o = o; this.items = []; this.begin(o.mat || 'classic'); }
  begin(mat, o) { this.cur = [this.x, this.y, 0.6]; this.mat = mat; this.so = o || {}; }
  done() { if (this.cur && this.cur.length > 3) this.items.push(stroke(simplify(this.cur, 0.12, 60), { ...this.o, ...this.so, mat: this.mat })); this.cur = null; return this; }
  as(mat, o) { this.done(); this.begin(mat, o); return this; }
  put(x, y) { this.a = Math.atan2(y - this.y, x - this.x); this.x = x; this.y = y; this.cur.push(x, y, 0.55 + 0.12 * Math.sin(this.cur.length * 0.13)); return this; }
  line(dx, dy) { const n = Math.max(1, Math.ceil(hyp(dx, dy) / 12)), x = this.x, y = this.y; for (let i = 1; i <= n; i++) this.put(x + dx * i / n, y + dy * i / n); return this; }
  // eased hill: flat at both ends
  ease(dx, dy) { const n = Math.ceil(hyp(dx, dy) / 7), x = this.x, y = this.y; for (let i = 1; i <= n; i++) { const t = i / n; this.put(x + dx * t, y + dy * t * t * (3 - 2 * t)); } return this; }
  curve(c1x, c1y, c2x, c2y, dx, dy) { const x = this.x, y = this.y, n = Math.max(8, Math.ceil((hyp(c1x, c1y) + hyp(c2x - c1x, c2y - c1y) + hyp(dx - c2x, dy - c2y)) / 7)); for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; this.put(x + b * c1x + c * c2x + d * dx, y + b * c1y + c * c2y + d * dy); } return this; }
  // arc of radius r turning by deg (positive climbs/left, negative dives/right)
  arc(r, deg, from) { let a = from === undefined ? this.a : from * Math.PI / 180; const tot = deg * Math.PI / 180, n = Math.max(3, Math.ceil(Math.abs(tot) * r / 6)); for (let i = 0; i < n; i++) { const s = tot / n; a -= s / 2; const l = 2 * r * Math.sin(Math.abs(s) / 2); this.put(this.x + Math.cos(a) * l, this.y + Math.sin(a) * l); a -= s / 2; } this.a = a; return this; }
  // full loop that drifts forward so it can be drawn in one stroke
  loop(r, drift = 30) { const x = this.x, y = this.y, n = Math.ceil(2 * Math.PI * r / 6); for (let i = 1; i <= n; i++) { const t = i / n * 2 * Math.PI; this.put(x + Math.sin(t) * r + drift * i / n, y - (1 - Math.cos(t)) * r); } this.a = 0; return this; }
  // through rough points in page coordinates, rounded off
  draw(P, soft) { for (const [x, y] of smoothTo([[this.x, this.y], ...P.filter((q, i) => i || hyp(q[0] - this.x, q[1] - this.y) > 6)], soft).slice(1)) this.put(x, y); return this; }
  jump(dx, dy) { this.done(); this.x += dx; this.y += dy; this.begin(this.mat, this.so); return this; }
  end() { this.done(); return this.items; }
}
export const pen = (x, y, o) => new Pen(x, y, o);
export { bboxOf };
