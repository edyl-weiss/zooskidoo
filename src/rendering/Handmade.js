// Two kinds of thing. Whatever is drawn in the notebook (buttons, boxes, highlights, icons) is a shaky pen or crayon drawing.
// Whatever is a real object (paper, ruler, pencil case, crayons) is flat and clean. Both are handed to the stylesheets as pictures.
import { CrayonRenderer } from './CrayonRenderer.js'; import { mulberry, noise1 } from '../util.js'; import { write, toPath } from './Lettering.js';
const f = v => v.toFixed(1), INK = '#37353d', PAPER = '#fffdf4';
const shade = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
const url = (w, h, body, stretch) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${stretch ? ' preserveAspectRatio="none"' : ` width="${w}" height="${h}"`}>${body}</svg>`)}")`;
const P = (d, o) => `<path d="${d}" fill="${o.fill || 'none'}"${o.ink ? ` stroke="${o.ink}" stroke-width="${o.w || 1.8}"` : ''} stroke-linecap="round" stroke-linejoin="round"${o.fix === false ? '' : ' vector-effect="non-scaling-stroke"'}${o.op ? ` opacity="${o.op}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
// One side of a box: a line that wanders and does not quite stop where it should
const side = (x0, y0, x1, y1, wob, r, over = 0) => { const n = 5, sx = r() * 99, L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, a = -over * r(), b = L + over * r(), o = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, k = (noise1(i * 0.9, sx) - 0.5) * 2 * wob; o.push([x0 + ux * t - uy * k, y0 + uy * t + ux * k]); } let d = `M${f(o[0][0])} ${f(o[0][1])}`; for (let i = 1; i < o.length; i++) { const m = [(o[i - 1][0] + o[i][0]) / 2, (o[i - 1][1] + o[i][1]) / 2]; d += `Q${f(o[i - 1][0])} ${f(o[i - 1][1])} ${f(m[0])} ${f(m[1])}`; } return d + `L${f(o[n][0])} ${f(o[n][1])}`; };
// Back and forth with a crayon until the box is mostly full
const scribble = (x0, y0, x1, y1, rows, r, loose = 5, tilt = 5) => { let d = ''; const q = (y1 - y0) / rows; for (let i = 0; i <= rows; i++) { const y = y0 + q * i, a = x0 + r() * loose, b = x1 - r() * loose, up = v => Math.max(y0, Math.min(y1, v)), L = up(y + tilt / 2 + (r() - 0.5) * q), R = up(y - tilt / 2 + (r() - 0.5) * q), [u, v, m, n] = i % 2 ? [b, a, R, L] : [a, b, L, R]; d += `${i ? 'L' : 'M'}${f(u)} ${f(m)}Q${f(35 + r() * 30)} ${f(up((m + n) / 2 + (r() - 0.5) * q * 1.6))} ${f(v)} ${f(n)}`; } return d; };
// A box that stretches to any size. wob and pad are in hundredths of its size, so big sheets use small numbers.
function frame(o) {
  const r = mulberry(o.seed || 1), q = o.pad ?? 3, w = o.wob ?? 1.6, wx = o.wx ?? 1, A = [[q, q], [100 - q, q], [100 - q, 100 - q], [q, 100 - q]].map(([x, y]) => [x + (r() - 0.5) * w * 1.6 * wx, y + (r() - 0.5) * w * 1.6]); let s = '';
  if (o.fill) s += P('M' + A.map(p => p.map(f).join(' ')).join('L') + 'Z', { fill: o.fill, ink: o.fill, w: 2 }); if (o.scrib) s += P(scribble(q + 1, q + 2, 99 - q, 98 - q, o.rows || 9, r, o.loose, o.tilt), { ink: o.scrib, w: o.sw || 5, op: o.sop || 0.55 });
  if (o.ink !== null) for (let k = 0; k < (o.twice === false ? 1 : 2); k++) for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4]; s += P(side(a[0] + (r() - 0.5) * w * k * wx, a[1] + (r() - 0.5) * w * k, b[0], b[1], w * 0.7 * (i % 2 ? wx : 1), r, o.over ?? 2), { ink: o.ink || INK, w: k ? (o.w || 1.8) * 0.6 : o.w || 1.8, op: k ? 0.6 : 0.95 }); }
  return url(100, 100, s + (o.extra || ''), true);
}
const ringPts = (r, wob, a0 = 0, turns = 1.06, R = 44) => Array.from({ length: 23 }, (_, i) => { const t = a0 + i / 22 * 6.283 * turns, k = R + (noise1(i * 0.7, r) - 0.5) * 2 * wob; return [50 + Math.cos(t) * k, 50 + Math.sin(t) * k]; });
const thru = p => { let d = `M${f(p[0][0])} ${f(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`; return d + `L${f(p[p.length - 1][0])} ${f(p[p.length - 1][1])}`; };
const rules = (gap, col) => url(40, gap, `<path d="M0 ${gap - 1.5}H40" stroke="${col}" stroke-width="1.6" opacity=".6"/>`); // printed, so dead straight
const speckle = (n, size, cols, seed) => { const r = mulberry(seed); let s = ''; for (let i = 0; i < n; i++) { const x = 6 + r() * (size - 12), y = 6 + r() * (size - 12), a = r() * 6.28, l = 1.5 + r() * 5; s += P(`M${f(x)} ${f(y)}q${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)} ${f(Math.cos(a + 0.8) * l * 1.6)} ${f(Math.sin(a + 0.8) * l * 1.6)}`, { ink: cols[i % cols.length], w: 1.6 + r() * 2, fix: false, op: 0.6 }); } return url(size, size, s); };

export function paintUI(root = document.documentElement) {
  const V = {}, one = (n, o) => { V[n] = frame(o); };
  for (const [i, s] of [3, 8, 21].entries()) { one('btn' + i, { wx: 0.5, seed: s, fill: PAPER, wob: 4, pad: 5, over: 3 }); one('card' + i, { seed: s + 40, fill: '#fffefa', wob: 1.5, pad: 2.2 }); one('mark' + i, { seed: s + 70, scrib: '#ffd83d', ink: null, wob: 2, pad: 7, rows: 5, sw: 7, sop: 0.85, loose: 10, tilt: 12 }); }
  one('btnon', { wx: 0.5, seed: 5, fill: '#ffe98a', scrib: '#ffd83d', rows: 6, sw: 6, wob: 4, pad: 5, over: 3 }); one('cardon', { seed: 47, fill: '#fff0a8', scrib: '#ffd83d', rows: 9, sw: 7, sop: 0.5, tilt: 14, wob: 1.5, pad: 2.2 }); one('go', { wx: 0.5, seed: 13, fill: '#3a6bcb', scrib: '#2455b4', rows: 7, sw: 5, sop: 0.8, ink: '#1b3a7c', wob: 4, pad: 5, over: 3 }); one('stop', { wx: 0.5, seed: 17, fill: '#cf3a34', scrib: '#b32620', rows: 7, sw: 5, sop: 0.7, ink: '#7d1712', wob: 4, pad: 5, over: 3 });
  one('wide', { wx: 0.15, seed: 95, fill: '#fffefa', wob: 2.2, pad: 2.5, over: 0.6 }); 
  
  
  
  one('under', { seed: 74, ink: null, extra: P('M2 92Q30 88 52 93T98 90', { ink: INK, w: 2 }) }); one('box', { seed: 79, fill: PAPER, wob: 9, pad: 12, over: 9, w: 2 });
  V.rules = rules(28, '#8fb4d8'); V.margin = url(8, 100, '<path d="M4 0V100" stroke="#e58a9a" stroke-width="2"/>', true); V.corkdots = speckle(130, 260, ['#a9743a', '#e2b981', '#8d5a26', '#b98348'], 4);
  V.hole = url(24, 24, '<circle cx="12" cy="12" r="8.5" fill="#7c5636"/>');
  // real things: flat color, clean edges
  V.twill = url(8, 8, '<path d="M-1 5L5 -1M3 9L9 3" stroke="#fff" stroke-width="1.6" opacity=".09"/>'); V.ticks = url(50, 16, [0, 1, 2, 3, 4].map(i => `<path d="M${5 + i * 10} 0V${i === 2 ? 14 : 8}" stroke="#7a4f1c" stroke-width="2"/>`).join('')); { const teeth = []; for (let i = 0; i <= 8; i++) teeth.push([i % 2 ? 1.6 : 0.2, i * 12.5]); const T = c => url(100, 100, `<path d="M${teeth.map(p => p.join(' ')).join('L')}L${teeth.map(([x, y]) => [100 - x, 100 - y].join(' ')).join('L')}Z" fill="${c}"/>`, true); V.tape0 = T('#fff1b8'); V.tape1 = T('#cfe4f8'); V.tapeon = T('#ffe04f'); }
  V.ring = url(100, 100, P(thru(ringPts(12, 6, -1, 1.12)), { ink: INK, w: 2 }) + P(thru(ringPts(33, 6, 2, 0.6, 43)), { ink: INK, w: 1.2, op: 0.6 }), true); { const r = mulberry(19), p = ringPts(5, 5, 0, 1, 42); let d = ''; for (let i = 0; i < 9; i++) { const y = 12 + i * 9.5, h = Math.sqrt(Math.max(0, 1 - ((y - 50) / 44) ** 2)) * 42; d += `${i ? 'L' : 'M'}${f(50 + (i % 2 ? h : -h))} ${f(y)}L${f(50 + (i % 2 ? -h : h))} ${f(y + 3 + r() * 3)}`; } V.blob = url(100, 100, P(thru(p) + 'Z', { fill: '#000', op: 0.62 }) + P(d, { ink: '#000', w: 9, fix: false }), true); }
  V.line = url(100, 20, P('M1 10Q14 6 27 11T52 9T77 11T99 9', { ink: '#000', w: 4.6 }), true); V.thumb = url(20, 30, P('M4 2.6L15.6 3.4L15 19L10.4 27.4L4.8 19.4Z', { fill: '#dd4a40', ink: INK, w: 1.8, fix: false }) + P('M6 7L13 6M6 11L13.4 10.4M6 15L13 14.6', { ink: '#b32620', w: 2, fix: false }) + P('M4.6 19L15 19', { ink: INK, w: 1.4, fix: false }));
  V.pin = url(30, 30, '<path d="M15 16V28" stroke="#6b6f78" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="11" r="8.5" fill="#d8322c"/>'); V.fold = url(54, 54, '<path d="M54 0L0 54H54Z" fill="#e9dfc2"/><path d="M54 0L0 54L8 14Z" fill="#f7f1df"/>');
  V.zip = url(30, 60, '<rect x="10" y="4" width="11" height="32" rx="3" fill="#b9bec9"/><rect x="11.5" y="38" width="8" height="17" rx="4" fill="none" stroke="#8b919e" stroke-width="3"/>');
  { const c = new CrayonRenderer().pattern('#000000', 'body').c, t = document.createElement('canvas'); t.width = t.height = 256; const q = t.getContext('2d'); q.fillStyle = 'rgba(0,0,0,.74)'; q.fillRect(0, 0, 256, 256); q.drawImage(c, 0, 0, 512, 512, 0, 0, 512, 512); V.grain = `url(${t.toDataURL()})`; } // waxy gaps for words written in crayon
  for (const k in V) root.style.setProperty('--h-' + k, V[k]);
}
// The same doodle twice, both a bit shaky, from a tidy outline
const memo = {}; let probe;
export function shaky(d, amp = 0.38) {
  const key = d + amp; if (memo[key]) return memo[key]; probe ||= document.createElementNS('http://www.w3.org/2000/svg', 'path'); const out = ['', '']; let n = 0;
  for (const part of d.match(/M[^M]+/g) || []) { probe.setAttribute('d', part); let L; try { L = probe.getTotalLength(); } catch { return [d, d]; } if (L < 0.8) { out[0] += part; continue; } const closed = /z\s*$/i.test(part), m = Math.max(2, Math.ceil(L / 1.5)); for (let k = 0; k < 2; k++) { const sd = part.length * 3.1 + n * 7 + k * 41, o = []; for (let i = 0; i <= m; i++) { const q = probe.getPointAtLength(Math.min(L, L * i / m + (closed && k ? 0.6 : 0))); o.push([q.x + (noise1(i * 0.42, sd) - 0.5) * 2 * amp * (1 + k * 0.7), q.y + (noise1(i * 0.42, sd + 17) - 0.5) * 2 * amp * (1 + k * 0.7)]); } out[k] += o.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(''); } n++; }
  return memo[key] = out;
}
// A wax crayon: a clean wrapper with the name written on by hand
export function crayonDrawing(color, name, seed) {
  const dk = shade(color, -0.2), t = 118 - seed * 37 % 9, w = write(name, seed + 3), u = 0.86, x = 47 - w.w * u / 2;
  return `<svg preserveAspectRatio="none" viewBox="0 0 132 26" aria-hidden="true"><path d="M-2 3H97V23H-2Z" fill="${color}"/><path d="M97 5.4H104L${t} 9.6Q${t + 4} 13 ${t} 16.4L104 20.6H97Z" fill="${color}"/><path d="M97 5.4H104V20.6H97Z" fill="${dk}"/><path d="M-2 6.4H88V19.6H-2Z" fill="#fff8e8"/><path d="M4 3V23M92 3V23" stroke="${dk}" stroke-width="2.4"/><path d="${toPath(w.S)}" transform="translate(${f(x)} 8.4) scale(${u})" fill="none" stroke="#2c292f" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
