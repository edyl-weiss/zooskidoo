// Drawing helpers shared by the example tracks.
import { pen, prop, stroke, smoothTo } from './builder.js'; import { mkAnim } from '../animation/Animation.js';
const INK = '#37343c', art = (pts, o = {}) => stroke(pts.flatMap(p => [p[0], p[1], 0.6]), { mat: 'scenery', color: INK, width: 5, ...o });
const len = P => P.reduce((t, q, i) => i ? t + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0, 0), curve = (pts, o) => stroke(smoothTo(pts, Math.min(30, len(pts) / pts.length / 2.6)).flatMap(p => [p[0], p[1], 0.6]), { mat: 'scenery', color: INK, width: 5, ...o });
const round = (x, y, rx, ry = rx, o = {}) => art(Array.from({ length: 37 }, (_, i) => [x + Math.cos(i * Math.PI / 18) * rx, y + Math.sin(i * Math.PI / 18) * ry]), { fill: true, ...o });
const shape = (pts, o) => curve([...pts, pts[0]], { fill: true, ...o });
const say = (x, y, t, o) => prop('note', x, y, { text: t, ...o });
const wiggle = (id, pivot, amt, dur = 1.4) => mkAnim('swing', { id, amt, dur, loop: true, pivot });
const pop = (id, x, y, r, pivot, from, to = {}) => mkAnim('keys', { id, when: 'near', x, y, r, dur: 0.5, ease: 'boing', pivot, keys: [{ t: 0, x: 0, y: 0, a: 0, s: 1, o: 1, c: null, ...from }, { t: 1, x: 0, y: 0, a: 0, s: 1, o: 1, c: null, ...to }] });
// Eyes that go wide when somebody comes past
const eye = (id, x, y, r, near, o = {}) => [round(x, y, r, r * 1.1, { color: '#fffdf6' }), art(Array.from({ length: 37 }, (_, i) => [x + Math.cos(i * Math.PI / 18) * r, y + Math.sin(i * Math.PI / 18) * r * 1.1]), { width: 4 }), round(x + r * 0.2, y + r * 0.1, r * 0.5, r * 0.56, { color: o.color || INK, anim: pop(id, ...near, [x + r * 0.2, y + r * 0.1], { s: 0.75 }, { s: 1.35 }) })];
const grass = (x0, x1, y, o) => curve(Array.from({ length: Math.ceil((x1 - x0) / 120) + 1 }, (_, i) => [x0 + i * 120, y + (i * 37 % 5 - 2) * 5]), { color: '#5aa83c', width: 9, ...o });
const at = (cx, cy, P, s = 1) => P.map(([x, y]) => [cx + x * s, cy + y * s]);

// A magnet holds on but slows down. This lays rocket wax under it wherever the line climbs, away from the places where it crosses itself.
function zoom(items, str = 0.5, down = 0.35, from = 200) {
  const out = []; for (const s of items) { if (s.mat === 'magnet' && s.pts.length > 300) { const P = []; for (let i = 0; i < s.pts.length; i += 3) P.push([s.pts[i], s.pts[i + 1], i ? P[P.length - 1][2] + Math.hypot(s.pts[i] - s.pts[i - 3], s.pts[i + 1] - s.pts[i - 2]) : 0]);
    let run = []; const flush = () => { if (run.length > 3) out.push(stroke(run.flatMap(q => [q[0], q[1], 0.5]), { mat: 'rocket', str })); run = []; }; P.forEach((q, i) => { const n = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1, busy = P.some(o => Math.abs(o[2] - q[2]) > 260 && Math.hypot(o[0] - q[0], o[1] - q[1]) < 70); if (!busy && q[2] > from && (n[1] - q[1]) / d < down) run.push(q); else flush(); }); flush(); } out.push(s); }
  return out;
}
// Corners of a pointy shape swapped for round bends a box can get round
function bends(P, r) { const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [x, y] = P[i], u = [P[i - 1][0] - x, P[i - 1][1] - y], v = [P[i + 1][0] - x, P[i + 1][1] - y], a = Math.hypot(...u), b = Math.hypot(...v), h = Math.acos((u[0] * v[0] + u[1] * v[1]) / a / b) / 2, t = Math.min(r / Math.tan(h), a * 0.48, b * 0.48), R = t * Math.tan(h), A = [x + u[0] / a * t, y + u[1] / a * t], B = [x + v[0] / b * t, y + v[1] / b * t], m = [u[0] / a + v[0] / b, u[1] / a + v[1] / b], k = Math.hypot(...m) || 1, c = [x + m[0] / k * R / Math.sin(h), y + m[1] / k * R / Math.sin(h)], a0 = Math.atan2(A[1] - c[1], A[0] - c[0]); let da = Math.atan2(B[1] - c[1], B[0] - c[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const n = Math.max(2, Math.ceil(Math.abs(da) * R / 8)); for (let j = 0; j <= n; j++) o.push([c[0] + Math.cos(a0 + da * j / n) * R, c[1] + Math.sin(a0 + da * j / n) * R]); } o.push(P[P.length - 1]); return o; }
export { art, len, curve, round, shape, say, wiggle, pop, eye, grass, at, zoom, bends, INK };
