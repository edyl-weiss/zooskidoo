// Six animals in a cardboard box. Heads and bodies are drawn in local frames where +x is forward.
import { INK } from './Sketch.js'; import { rgb, clamp, hyp } from '../util.js';
export const shade = (c, k) => '#' + rgb(c).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
const CREAM = '#fff4e2', PINK = '#f4a9b4', tri = (k, p, c, inner, ic) => { k.shape(k.poly(p, true, 0.4), c, 1.4, { gap: 2.4 }); if (inner) k.fill(k.poly(inner, true, 0.3), ic, { hatch: 0 }); };
const whisk = k => { for (const [x, y, X, Y] of [[-6, 5, -16, 3], [-6, 6.6, -15.5, 8], [10, 5, 18.5, 3], [10, 6.6, 18, 8]]) k.pen([x, y, X, Y], '#6b6670', 0.7); };
// fur: main color. paw: feet and hands. tail: resting shape, width along it, tip color.
export const SPECIES = {
  fox: { name: 'Fox', fur: '#ec7a28', paw: '#5a3322', light: CREAM, nose: '#33272a', tail: { len: 0.72, rest: t => [-22 * t + 7 * t * t, -5 * Math.sin(t * 2.6) + 24 * t * t], w: t => 1.6 + 8.2 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)), tip: CREAM },
    head(k, c) { tri(k, [-13, -4, -12, -22, -1.5, -11], c, [-10.5, -8, -10.6, -17.6, -4.6, -10.8], '#5a3322'); tri(k, [2.5, -11, 11.5, -22, 14, -4], c, [5.6, -10.6, 11, -17.6, 11.6, -7.6], '#5a3322'); k.shape(k.curve([-15.6, 1, -13, -6.6, -7, -11.4, 0, -12.8, 7, -11.4, 13, -6.6, 15.6, 1, 9.4, 7.8, 2.6, 11.6, -5.4, 9, -15.6, 1], 0.2), c, 1.5, { gap: 2.6 }); k.fill(k.curve([-14.6, 1.4, -9, 1.6, -2.4, 4, 2.6, 2.4, 7, 4, 11.4, 1.6, 14.8, 1, 8.6, 8, 2.6, 11.6, -4.8, 8.8, -14.6, 1.4], 0.2), CREAM, { hatch: 0 }); } },
  dog: { name: 'Dog', fur: '#dba768', paw: CREAM, light: CREAM, nose: '#33272a', tail: { len: 0.4, wag: 1, rest: t => [-12 * t, 19 * t - 3 * t * t], w: t => 3.6 - t * 1.6, tip: CREAM },
    head(k, c) { k.shape(k.blob(0, -0.4, 13.6, 12.2, 0.03), c, 1.5, { gap: 2.6 }); k.fill(k.blob(7.6, -3.4, 5, 6, 0.08), shade(c, -0.36), { hatch: 0 }); k.shape(k.blob(3, 5.6, 7.6, 5.4, 0.04), CREAM, 0.9, { hatch: 0 }); },
    ear(k, c) { k.shape(k.curve([-3, -2, -7, 6, -6, 15, 0, 17, 4, 11, 4, 0, -3, -2], 0.3), shade(c, -0.42), 1.3, { gap: 2.4 }); } },
  cat: { name: 'Cat', fur: '#a3a9b6', paw: '#fdfaf4', light: '#fdfaf4', nose: '#e8798c', tail: { len: 0.8, rest: t => [-13 * Math.sin(t * 2.7), 33 * t], w: t => 3.1 - t * 0.7, bands: 1 },
    head(k, c) { tri(k, [-12.6, -4, -12.4, -19, -3, -11], c, [-10.6, -8, -10.8, -15.4, -5.6, -10.8], PINK); tri(k, [3.4, -11, 11.8, -19, 13, -4], c, [6, -10.8, 10.8, -15.4, 11.2, -8], PINK); k.shape(k.blob(0, 0, 14, 11.8, 0.025), c, 1.5, { gap: 2.6 }); const d = shade(c, -0.38); k.pen([-2.6, -11, -2.2, -6.4], d, 1.7); k.pen([1.4, -11.6, 1.4, -5.8], d, 1.7); k.pen([5.4, -11, 5, -6.4], d, 1.7); k.pen([-13.4, 0, -9.6, 0.6], d, 1.4); k.fill(k.blob(2.8, 6.2, 6, 4, 0.05), '#fdfaf4', { hatch: 0 }); whisk(k); } },
  mouse: { name: 'Mouse', fur: '#c3bcc8', paw: PINK, light: '#f6f0f2', nose: '#ee7f93', tail: { len: 0.95, rest: t => [-24 * t, 7 * Math.sin(t * 5.4) + 8 * t], w: t => 1.7 - t * 0.7, color: '#eea0ad' },
    head(k, c) { for (const [x, y] of [[-10.6, -11.6], [10, -12.2]]) { k.shape(k.blob(x, y, 8.8, 8.8, 0.04), c, 1.5, { gap: 2.4 }); k.fill(k.blob(x + 0.4, y + 0.4, 5.6, 5.6, 0.05), PINK, { hatch: 0 }); } k.shape(k.curve([-12.6, 0, -9, -9.4, 0, -11.6, 9, -9.4, 12.8, 0, 8.6, 8, 3, 11.4, -4.6, 9, -12.6, 0], 0.3), c, 1.5, { gap: 2.6 }); k.fill(k.blob(3, 7, 5, 3.6, 0.05), '#f6f0f2', { hatch: 0 }); whisk(k); } },
  bird: { name: 'Bird', fur: '#4fa6de', paw: '#ee8a1f', light: CREAM, tail: { len: 0.42, rest: t => [-19 * t, 7 * t], w: t => 2.6 + t * 3.4 },
    head(k, c) { for (const p of [[-2, -11, -8, -19, 0, -14], [0, -12, -2, -22, 4, -13.4], [2, -12, 6, -20, 6.4, -12]]) k.shape(k.curve(p, 0.2), c, 1.3, { hatch: 0 }); k.shape(k.blob(0, 0, 13.2, 12.4, 0.03), c, 1.5, { gap: 2.6 }); k.fill(k.blob(3.6, 4, 8.6, 6.6, 0.05), CREAM, { hatch: 0 }); } },
  fish: { name: 'Fish', fur: '#f9a92e', paw: '#f9a92e', light: CREAM },
};
export const ANIMALS = Object.keys(SPECIES).map(k => [k, SPECIES[k].name]);
export const furOf = L => L.fur || SPECIES[L.animal].fur;

const BOX = [-40, -40, 40, 40], RED = '#8a2f35';
function gaze(act) { let x = clamp(act.look[0], -1, 1) * 1.7, y = clamp(act.look[1], -1, 1) * 1.4; if (act.idle?.n === 'around') x = Math.sin(act.idle.t * 2.8) * 2.8; if (act.idle?.n === 'examine' || act.idle?.n === 'doodle') { x = 2.4; y = 1.6; } return [x, y]; }
// Faces are crayon too. Each look is drawn once and stamped, so eyes and mouths have the same waxy edge as the rest.
function eye(k, x, y, F, shut, s = 1, side = 1) {
  if (F === 'dizzy') { const r = 2.3 * s; k.pen([x - r, y - r, x + r, y + r], INK, 1.5); k.pen([x - r, y + r, x + r, y - r], INK, 1.5); return; }
  if (F === 'relieved' || F === 'happy') return void k.line(k.curve([x - 2.4 * s, y + 0.7 * s, x - 1.2 * s, y - 1 * s, x + 1 * s, y - 1.1 * s, x + 2.4 * s, y + 0.8 * s], 0.25), INK, 1.6); if (shut || F === 'sleepy') return void k.pen([x - 2.4 * s, y + 0.2, x, y + 0.7, x + 2.4 * s, y + 0.3], INK, 1.6);
  if (F === 'surprised' || F === 'nervous') { const q = k.blob(x, y, 3.5 * s, 3.9 * s, 0.05); k.dab(q, '#fffdf6'); k.line(q, INK, 1.1); k.dab(k.blob(x + 0.4, y, 1.7 * s, 2 * s, 0.07), INK); } else { k.dab(k.blob(x, y, 2.6 * s, 3.2 * s, 0.06), INK); k.dab(k.blob(x + 0.9 * s, y - 1.2 * s, 1 * s, 1.05 * s, 0.12), '#ffffff'); }
  if (F === 'nervous') k.pen([x - 2.4, y - 5 + side, x + 2, y - 5 - side], INK, 1.3); if (F === 'confused') k.pen([x - 2, y - 4.8 - (side > 0 ? 1 : 0), x + 2, y - 4.8], INK, 1.3);
}
function eyes(k, F, shut) { k.fill(k.blob(-8.2, 4.4, 2.9, 1.9, 0.1), '#f0868a', { hatch: 0, solid: false, a: 0.6 }); k.fill(k.blob(10.2, 4.4, 2.6, 1.9, 0.1), '#f0868a', { hatch: 0, solid: false, a: 0.6 }); eye(k, -4, -1.2, F, shut, 1, -1); eye(k, 7.6, -1.2, F, shut, 1, 1); }
function mouth(k, F, sp, kind) {
  const open = F === 'excited' || F === 'surprised' || F === 'dizzy', x = 2.9, my = 5.4, y = 6.9;
  if (kind === 'bird') { const X = 3, Y = 3, O = '#f39a24'; if (open || F === 'happy') { k.shape(k.curve([X - 0.4, Y + 2.4, X + 3, Y + 6.4, X + 10, Y + 6.4, X + 5, Y + 3.6, X - 0.4, Y + 2.4], 0.25), shade(O, -0.14), 1.2, { hatch: 0 }); k.shape(k.curve([X - 1, Y, X + 6, Y - 3, X + 14, Y - 1.4, X + 7, Y + 1.2, X - 1, Y + 1.6, X - 1, Y], 0.25), O, 1.2, { hatch: 0 }); } else { k.shape(k.curve([X - 1, Y - 1, X + 6, Y - 1.4, X + 13.4, Y + 2, X + 6, Y + 5, X - 1, Y + 4.6, X - 1, Y - 1], 0.25), O, 1.2, { hatch: 0 }); k.pen([X, Y + 2, X + 12.2, Y + 2.1], INK, 1.1); } return; }
  const n = kind === 'dog' ? 3 : kind === 'mouse' ? 2 : 2.2; k.dab(k.blob(x, my - 1.4, n, n * 0.74, 0.08), sp.nose); if (kind !== 'dog') k.line(k.blob(x, my - 1.4, n, n * 0.74, 0.08), INK, 0.8);
  if (F === 'excited' || (F === 'happy' && kind === 'dog')) { const q = k.curve([x - 3.5, y, x, y + 0.9, x + 3.5, y, x + 2.4, y + 4.6, x, y + 5.8, x - 2.4, y + 4.6, x - 3.5, y], 0.2); k.dab(q, RED); k.dab(k.blob(x, y + 4, 1.8, kind === 'dog' ? 2.6 : 1.3, 0.08), '#f2818f'); k.line(q, INK, 1.2); return; }
  if (F === 'surprised') { const q = k.blob(x, y + 2, 1.8, 2.3, 0.08); k.dab(q, RED); k.line(q, INK, 1.2); return; } if (F === 'dizzy' || F === 'nervous') { const p = []; for (let i = 0; i <= 8; i++) p.push(x - 3.2 + i * 0.8, y + 1.2 + (i % 2 ? 0.8 : -0.6)); k.pen(p, INK, 1.3); return; } if (F === 'confused') return void k.pen([x - 2.4, y + 1.6, x + 2.4, y + 0.4], INK, 1.4);
  k.pen([x, my, x, y], INK, 1.1); k.line(k.curve([x, y, x - 1.4, y + 1.7, x - 3.4, y + 0.8], 0.2), INK, 1.35); k.line(k.curve([x, y, x + 1.4, y + 1.7, x + 3.4, y + 0.8], 0.2), INK, 1.35);
}
// stamp(name, dx, dy, draw) keeps one picture per look
export function animalFace(stamp, act, sp, kind) { const F = act.face, [lx, ly] = gaze(act), shut = act.blink > 0; stamp('eyes' + F + (shut ? 1 : 0), lx, ly, k => eyes(k, F, shut)); stamp('mouth' + F, lx * 0.7, ly * 0.5, k => mouth(k, F, sp, kind)); }
// Tail points come in page coordinates; a is how the box is tilted, so the wax turns with it.
export function drawTail(k, pts, T, col, a) {
  const c = k.c, O = pts[0], cs = Math.cos(a), sn = Math.sin(a), P = pts.map(([x, y]) => [(x - O[0]) * cs + (y - O[1]) * sn, -(x - O[0]) * sn + (y - O[1]) * cs]), o = { gap: 2.4, box: BOX }; c.save(); c.translate(...O); c.rotate(a);
  k.n = 40; const full = k.noodle(P, T.w, 0.55); k.fill(full, col, o); if (T.tip) { k.n = 40; const q = k.noodle(P, T.w, 0.55, 0.66, 1); k.fill(q, T.tip, { hatch: 0 }); k.n = 60; k.fill(q, shade(T.tip, -0.08), { solid: false, gap: 2.6, box: BOX, a: 0.5 }); }
  if (T.bands) for (let i = 2; i < P.length; i += 2) { const p = P[i], b = P[Math.min(P.length - 1, i + 1)], q = P[i - 1], dx = b[0] - q[0], dy = b[1] - q[1], d = hyp(dx, dy) || 1, w = T.w(i / (P.length - 1)) * 0.86; k.n = 50 + i; k.pen([p[0] - dy / d * w, p[1] + dx / d * w, p[0] + dy / d * w, p[1] - dx / d * w], shade(col, -0.38), 2); }
  k.line(full, INK, 1.4, { pencil: true }); c.restore();
}
// A goldfish has to bring its own water.
export function drawBowl(k, stamp, C, R, tilt, act, col, crashed) {
  const c = k.c, w = Math.sin(act.t * 7), F = act.face, y = -R * 0.5, sl = clamp(act.lean * -0.25 + Math.sin(act.t * 3) * 0.03 + act.wob * Math.sin(act.t * 15) * 0.25, -0.5, 0.5); c.save(); c.translate(...C);
  stamp('glass', 0, 0, q => q.fill(q.blob(0, 0, R, R, 0.03), '#e4f3fb', { hatch: 0 })); c.save(); k.n = 70; c.beginPath(); c.arc(0, 0, R - 0.7, 0, 7); c.clip(); const p = [-R, R, -R, y - sl * R]; for (let i = 1; i <= 8; i++) p.push(-R + i * R / 4, y + sl * (i / 4 - 1) * R + Math.sin(i * 1.4 + act.t * 4) * 0.8); p.push(R, R); k.fill(k.poly(p, true, 0.3), '#6db4e0', { gap: 2.6, hatch: 0.2, box: BOX }); c.restore();
  c.save(); c.rotate(tilt * 0.6 + (crashed ? act.t * 0.4 : 0)); c.translate(-0.5, 2.6 + Math.sin(act.t * 2.4) * 0.9); const dk = shade(col, -0.16), fin = (p, n) => { k.n = n; k.shape(k.poly(p, true, 0.3), dk, 1.2, { gap: 2.2, box: BOX }); }; fin([-8, 0, -15.5, -7 + w * 1.8, -13, 0.5, -15, 8 - w * 1.4], 0); fin([-4, -6, 1, -12.6, 5, -6], 3);
  stamp('fishbody', 0, 0, q => { q.shape(q.blob(0.5, 0, 10.6, 8, 0.03), col, 1.5, { gap: 2.4 }); q.fill(q.blob(2.4, 3.6, 7, 3.4, 0.05), CREAM, { hatch: 0 }); q.fill(q.blob(2.4, 2.4, 1.9, 1.3, 0.1), '#f0868a', { hatch: 0, solid: false, a: 0.7 }); }); fin([-2.6, 1.6, -7.4, 5.4 + w * 1.4, -1, 5], 11); const [lx, ly] = gaze(act), shut = act.blink > 0, open = F === 'excited' || F === 'surprised' || F === 'dizzy';
  stamp('fisheye' + F + (shut ? 1 : 0), lx * 0.5, ly * 0.5, q => eye(q, 4.8, -1.6, F, shut, 1.06, 1)); stamp('fishlips' + (open ? 1 : 0), 0, 0, q => { if (open) { const b = q.blob(9.6, 2, 1.5, 2, 0.08); q.dab(b, RED); q.line(b, INK, 1.1); } else q.line(q.curve([10.2, 1.2, 9.4, 2.6, 7.8, 2.6], 0.2), INK, 1.3); }); c.restore();
  for (let i = 0; i < 3; i++) { const u = (act.t * 0.45 + i * 0.37) % 1; c.save(); c.globalAlpha *= 1 - u; stamp('bub' + i, 9 + Math.sin(u * 9 + i) * 1.6, 3 - u * 11, q => q.line(q.blob(0, 0, 1.2 + i * 0.3, 1.2 + i * 0.3, 0.1), '#4f9cc8', 0.9)); c.restore(); }
  c.rotate(tilt); stamp('bowlrim', 0, 0, q => { q.line(q.blob(0, 0, R, R, 0.03), INK, 1.6, { pencil: true }); const r = q.blob(0, -R + 1.4, R * 0.62, 2.8, 0.05); q.fill(r, '#eef8fd', { hatch: 0 }); q.line(r, INK, 1.4, { pencil: true }); }); c.restore();
}
