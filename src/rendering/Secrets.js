// Little secrets: rare, cosmetic, only ever drawn over the editor. Nothing here is saved
// into a course, touches the simulation, or shows up in an export.
import { hash2, hyp, clamp } from '../util.js'; import { prefs } from '../storage/SaveManager.js'; import { itemBox } from '../editor/Document.js';
const HAND = '"Gochi Hand",cursive';
export class Secrets {
  constructor(g, r) { this.g = g; this.r = r; this.t = 0; this.cool = {}; this.crashes = new Map(); this.worn = []; this.doodles = []; this.dizzy = 0; this.trail = []; this.flip = 0; this.ink = prefs.get('wear', {}); }
  get on() { const s = this.g.set; return s.secrets !== false && this.g.view === 'edit'; }
  ready(k, s) { if (this.t < (this.cool[k] ?? 0)) return false; this.cool[k] = this.t + s; return true; }
  reset() { this.crashes.clear(); this.worn = []; this.doodles = []; }
  crash(e) { const k = Math.round(e.x / 70) + ',' + Math.round(e.y / 70), c = this.crashes.get(k) || { n: 0, x: e.x, y: e.y }; c.n++; this.crashes.set(k, c); }
  erased(x, y) { if (!this.on) return; const q = this.worn.find(w => hyp(w.x - x, w.y - y) < 46); if (q) q.n++; else { this.worn.push({ x, y, n: 1 }); if (this.worn.length > 40) this.worn.shift(); } }
  drew(mat, len) { this.ink[mat] = (this.ink[mat] || 0) + len; prefs.set('wear', this.ink); }
  tip(mat) { return this.g.set.secrets === false ? 0 : clamp((this.ink[mat] || 0) / 60000, 0, 1) * 9; }
  cursor(x, y) { if (!this.on || this.g.tools.drag || this.g.set.reduced) return; this.trail.push([this.t, x, y]); while (this.trail.length && this.trail[0][0] < this.t - 0.9) this.trail.shift(); const s = this.g.doc.p.riders[0]; if (this.trail.length < 14 || hyp(x - s.x, y - s.y + 30) > 240) return; let turn = 0; for (let i = 2; i < this.trail.length; i++) { const a = this.trail[i - 2], b = this.trail[i - 1], c = this.trail[i]; const d = Math.atan2(c[2] - b[2], c[1] - b[1]) - Math.atan2(b[2] - a[2], b[1] - a[1]); turn += Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); } if (turn > 11 && this.ready('dizzy', 20)) this.dizzy = 2.2; }
  tick(dt) {
    const g = this.g; if (!this.on) return; this.t += dt; const act = this.r.acts[0], idle = g.state === 'edit'; if (!act) return; if (this.dizzy > 0 && idle) { this.dizzy -= dt; act.face = 'dizzy'; } if ((this.chk = (this.chk || 0) - dt) < 0) { this.chk = 1; const r = g.doc.p.riders[0]; this.sun = g.doc.list.some(i => !i.anim && (i.type === 'sun' && hyp(i.x - r.x, i.y - r.y) < 420 || i.kind === 'stroke' && i.mat === 'scenery' && sunny(i) && hyp((itemBox(i).x0 + itemBox(i).x1) / 2 - r.x, itemBox(i).y0 - r.y) < 420)); } act.shades = idle && this.sun && this.t % 40 > 24;
    if (idle && act.idle?.n === 'doodle' && !this.doodles.length) { const r = g.doc.p.riders[0]; this.doodles.push({ x: r.x + 62 * r.face, y: r.y - 6, k: Math.floor(hash2(r.x, r.y, Math.floor(this.t)) * 3), t: 0 }); } for (const d of this.doodles) d.t += dt; this.doodles = this.doodles.filter(d => d.t < 9 && idle);
  }
  draw(ctx, box, dt) {
    this.tick(dt); if (!this.on || this.g.state === 'play') return; const dk = this.r.cr.dark, ink = dk ? 'rgba(240,238,228,' : 'rgba(74,72,82,'; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const w of this.worn) if (w.n > 14) { const a = Math.min(0.5, (w.n - 14) / 40), G = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, 34); G.addColorStop(0, dk ? `rgba(120,130,140,${a * 0.5})` : `rgba(255,255,255,${a})`); G.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = G; ctx.fillRect(w.x - 34, w.y - 34, 68, 68); }
    for (const c of this.crashes.values()) if (c.n >= 3 && c.x > box.x0 && c.x < box.x1) { ctx.save(); ctx.translate(c.x + 6, c.y - 96); ctx.rotate(-0.05); ctx.strokeStyle = ink + '.6)'; ctx.fillStyle = dk ? '#3a4650' : '#fffbe8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.rect(-54, -17, 108, 35); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, 44); ctx.stroke(); ctx.fillStyle = ink + '.85)'; ctx.textAlign = 'center'; ctx.font = '15px ' + HAND; ctx.fillText('WATCH OUT!!', 0, -2); ctx.font = '12px ' + HAND; ctx.fillText(`${c.n} BONKS!!!`, 0, 12); ctx.restore(); }
    for (const d of this.doodles) { ctx.globalAlpha = Math.min(1, 9 - d.t) * 0.7; ctx.strokeStyle = ink + '.9)'; ctx.lineWidth = 1.3; ctx.beginPath(); const n = Math.min(1, d.t / 2.2) * 30; for (let i = 0; i < n; i++) { const a = i / 29 * 6.283; let r = 6; if (d.k === 1) r = i % 6 < 3 ? 7 : 3.4; const X = d.x + Math.cos(a) * r * (d.k === 2 ? 1.1 : 1), Y = d.y + Math.sin(a) * r - (d.k === 2 ? Math.abs(Math.cos(a)) * 3 : 0); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); if (d.k === 0 && d.t > 2.2) { ctx.beginPath(); ctx.arc(d.x, d.y, 2.8, 0.4, 2.7); ctx.moveTo(d.x - 2, d.y - 2); ctx.lineTo(d.x - 2, d.y - 1); ctx.moveTo(d.x + 2, d.y - 2); ctx.lineTo(d.x + 2, d.y - 1); ctx.stroke(); } ctx.globalAlpha = 1; }
    // a note from whoever had this desk last year, sideways in the far left margin
    if (this.r.paper.p.margin && box.x0 < -120) { ctx.save(); ctx.translate(-190, 520); ctx.rotate(-Math.PI / 2); ctx.fillStyle = ink + '.34)'; ctx.font = '17px ' + HAND; ctx.fillText('hi!!! if u can read this u r NOT doing ur homework!!', 0, 0); ctx.fillText('me neither!! hee hee!   KATIE  room 12', 40, 24); ctx.restore(); } ctx.restore();
  }
}
// A yellow ring with rays or a yellow round scribble counts as a sun.
const memo = new WeakMap();
export function sunny(s) { if (memo.has(s)) return memo.get(s); let ok = false; const c = s.color || '', r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); if (r > 200 && g > 140 && b < 120 && s.pts.length > 30) { const q = itemBox(s), w = q.x1 - q.x0, h = q.y1 - q.y0, n = s.pts.length; if (w > 24 && w < 260 && Math.abs(w / h - 1) < 0.35 && hyp(s.pts[0] - s.pts[n - 3], s.pts[1] - s.pts[n - 2]) < w * 0.4) ok = true; } memo.set(s, ok); return ok; }
