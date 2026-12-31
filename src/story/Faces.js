// The little crayon faces June draws next to her words. In pages.js a caption says where one goes: "I’m ten!{party} Dad was here"
import { h } from '../ui/dom.js'; import { Pic, INK } from './kit.js';
const Y = '#f6c21c', RED = '#d8322c', BLUE = '#6aa9e0', PINK = '#ee8fae', S = 112;
// Everything sits in a 100 by 100 square
// A circle the way you'd really draw one: a bit lopsided, and the end runs past the start
const round = (k, over) => { const q = new Path2D(), a0 = k.s * 1.7, N = 40; for (let i = 0; i <= N; i++) { const t = i / N * (Math.PI * 2 + over), a = a0 + t, r = 1 + k.wob * (Math.sin(a * 2 + k.s) * 0.75 + Math.sin(a * 3 + k.s * 2.3) * 0.45) + (over ? k.wob * 0.9 * (t / 6.3 - 0.5) : 0), X = 50 + Math.cos(a) * 38 * r, Y = 52 + Math.sin(a) * 37 * r; i ? q.lineTo(X, Y) : q.moveTo(X, Y); } return q; };
const head = (k, col = Y) => k.fill(round(k, 0), col, { box: [10, 12, 90, 92], gap: 8 }).line(round(k, 0.45), INK, 4.6, { pencil: true });
const eyes = (k, y = 44, r = 4.8) => { k.dot(37, y, r); k.dot(63, y + k.off, r); };
const happy = (k, y = 46) => { k.c2([28, y, 36, y - 9, 44, y], INK, 5); k.c2([56, y + k.off, 64, y - 9, 72, y], INK, 5); };
const brows = (k, d) => { k.l([27, 32 - d, 43, 32 + d], INK, 4.6); k.l([57, 32 + d, 73, 32 - d], INK, 4.6); };
const grin = k => { k.p([29, 57, 72, 56, 66, 72, 51, 79, 36, 73], RED, 4, { hatch: 0 }); };
const cheeks = k => { for (const x of [23, 77]) k.o(x, 60, 7, 5, PINK, 0.01, { hatch: 0, ink: PINK }); };
const heart = (k, x, y, s) => k.at(x, y, () => k.shape(k.curve([0, 30, -28, 4, -24, -20, -8, -22, 0, -8, 9, -23, 25, -19, 27, 4, 0, 30], 1), RED, 4 / s, { box: [-30, -26, 30, 32], gap: 8 }), s);
const tear = (k, x, y, s = 1, col = BLUE) => k.at(x, y, () => k.shape(k.curve([0, -13, -8, 4, 0, 11, 8, 4, 0, -13], 0.4), col, 3 / s, { hatch: 0 }), s);
export const FACES = {
  smile: k => { head(k); eyes(k); k.c2([33, 62, 50, 72, 68, 61], INK, 5); },
  grin: k => { head(k); eyes(k, 42); grin(k); },
  laugh: k => { head(k); happy(k, 44); grin(k); tear(k, 14, 50, 0.9); tear(k, 87, 52, 0.9); },
  proud: k => { head(k); happy(k); cheeks(k); k.c2([33, 62, 50, 74, 68, 61], INK, 5); },
  love: k => { head(k); heart(k, 34, 42, 0.5); heart(k, 67, 41, 0.5); grin(k); },
  yum: k => { head(k); happy(k, 44); k.c2([30, 60, 49, 69, 70, 59], INK, 5); k.p([54, 67, 68, 63, 71, 76, 63, 81, 56, 77], RED, 3.6, { hatch: 0 }); },
  wow: k => { head(k); eyes(k, 42, 6); k.c2([28, 28, 36, 23, 44, 27], INK, 4); k.c2([57, 27, 65, 22, 73, 28], INK, 4); k.o(50, 70, 9, 11, RED, 4, { hatch: 0 }); },
  party: k => { head(k); happy(k, 52); k.p([31, 62, 70, 61, 64, 76, 50, 82, 37, 77], RED, 4, { hatch: 0 }); k.p([30, 26, 52, -4, 70, 24, 50, 29], '#58b7dd', 4, { hatch: 0 }); k.o(52, -3, 6, 6, RED, 3, { hatch: 0 }); k.dot(46, 18, 3.4, '#fffdf5'); k.dot(57, 15, 3.4, '#fffdf5'); for (const [x, y, c] of [[10, 14, RED], [90, 10, '#3f9a5a'], [82, 2, '#8a5fb0'], [16, 0, '#ee7d1a']]) k.dot(x, y, 4, c); },
  meh: k => { head(k); eyes(k); k.l([29, 35, 45, 36], INK, 4.6); k.l([55, 36, 71, 35], INK, 4.6); k.l([35, 68, 66, 66], INK, 5); },
  mad: k => { head(k, '#ec6a4c'); eyes(k, 47); brows(k, 6); k.c2([33, 73, 50, 63, 67, 73], INK, 5); },
  worry: k => { head(k); eyes(k, 46); brows(k, -5); k.c2([31, 69, 38, 64, 45, 70, 52, 64, 59, 70, 68, 65], INK, 4.6); tear(k, 84, 28, 1); },
  oops: k => { head(k); eyes(k, 46); brows(k, -4); cheeks(k); k.p([33, 61, 68, 61, 67, 73, 34, 74], '#fffdf5', 4, { hatch: 0 }); k.l([45, 62, 45, 73], INK, 3); k.l([57, 62, 57, 73], INK, 3); },
  stuck: k => { head(k); eyes(k, 46); brows(k, -3); k.l([31, 68, 69, 67], INK, 4.6); for (const x of [36, 44, 52, 60]) k.l([x, 62, x + 2, 73], INK, 3.4); },
  sad: k => { head(k, '#8fbde6'); eyes(k, 47); brows(k, -5); k.c2([34, 73, 50, 63, 67, 73], INK, 5); },
  cry: k => { head(k, '#8fbde6'); k.c2([28, 45, 36, 51, 44, 45], INK, 5); k.c2([56, 45, 64, 51, 72, 45], INK, 5); k.c2([35, 75, 50, 65, 66, 75], INK, 5); tear(k, 32, 67, 1.15, '#2f66c4'); tear(k, 69, 70, 1.3, '#2f66c4'); },
  hide: k => { head(k); k.c2([37, 74, 50, 69, 64, 74], INK, 5); for (const [x, a] of [[33, -0.15], [68, 0.15]]) k.at(x, 46, () => { k.o(0, 4, 15, 13, '#f2c79b', 4, { hatch: 0 }); for (const q of [-8, 0, 8]) k.l([q, -8, q, 4], INK, 3); }, 1, a); },
  heart: k => heart(k, 50, 50, 1.35),
  duck: k => { k.shape(k.curve([24, 56, 20, 78, 46, 90, 76, 82, 90, 56, 74, 64, 52, 58, 24, 56], 1), Y, 4.4, { box: [16, 50, 92, 92], gap: 8 }); k.o(36, 38, 20, 19, Y, 4.4, { gap: 8 }); k.p([18, 36, 0, 42, 2, 49, 20, 47], '#ee7d1a', 4, { hatch: 0 }); k.dot(32, 34, 4); k.c2([50, 70, 60, 76, 70, 70], INK, 4); },
  moon: k => { k.o(50, 50, 39, 38, Y, 4.6, { gap: 8 }); k.ring(37, 38, 8, 7, INK, 3); k.ring(62, 62, 10, 9, INK, 3); k.ring(66, 34, 5, 5, INK, 3); },
  croc: k => { k.o(24, 34, 11, 12, '#58a34a', 4, { hatch: 0 }); k.p([10, 42, 40, 34, 96, 52, 97, 62, 40, 62, 12, 66], '#58a34a', 4.4, { gap: 8 }); k.p([12, 72, 40, 70, 92, 74, 90, 84, 40, 88, 12, 86], '#58a34a', 4.4, { gap: 8 }); k.l([36, 63, 42, 71, 49, 63, 56, 71, 63, 63, 70, 71, 77, 63, 84, 71, 90, 63], INK, 3.4); k.dot(25, 32, 4.4); k.dot(88, 50, 3); },
};
// Shakiest when she's eight. seed keeps two of the same face from being twins.
export function face(cr, name, age = 8, seed = 1) {
  const e = h('canvas.face', { 'aria-hidden': 'true' }), x = e.getContext('2d'), dark = cr.dark; e.width = e.height = S; const k = new Pic(x, cr, 3 + seed % 23); k.wob = age > 9 ? 0.03 : age > 8 ? 0.05 : 0.075; k.off = age > 9 ? 0 : seed % 3 - 1; x.translate(S * 0.08, S * 0.11); x.scale(S / 119, S / 119); x.translate(50, 50); x.rotate((seed % 5 - 2) * (age > 9 ? 0.025 : 0.055)); x.translate(-50, -50); cr.dark = false; try { FACES[name](k); } finally { cr.dark = dark; } return e;
}
export const bare = t => t.replace(/\{\w+\}/g, '');
// Turns a caption into words and faces. A face holds on to the word before it, so it never starts a line on its own.
export function words(cr, t, age) { const out = []; t.split(/(\S+\{\w+\})/).forEach((q, i) => { const m = i % 2 && /^(\S+)\{(\w+)\}$/.exec(q); out.push(m ? h('span.felt', null, m[1], face(cr, m[2], age, i * 7 + t.length)) : q); }); return out; }
