// Crayon dust, pencil impact marks and handwritten reactions. Pooled and capped.
import { INK, Sketch } from './Sketch.js';
export class ParticleSystem {
  constructor(cr) { this.cr = cr; this.a = []; this.pool = []; this.words = []; this.lastWord = 0; this.t = 0; }
  add(o) { if (this.a.length > 420) this.pool.push(this.a.shift()); const p = this.pool.pop() || {}; Object.assign(p, { k: 'dust', x: 0, y: 0, vx: 0, vy: 0, r: 2, life: 0.6, t: 0, col: '#888', g: 200, a: 0 }, o); this.a.push(p); return p; }
  dust(x, y, n, col, sp = 80) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * sp; this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, r: 0.8 + Math.random() * 2.2, life: 0.35 + Math.random() * 0.5, col }); } }
  puff(x, y, n, col) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.add({ k: 'puff', x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40 - 20, r: 5 + Math.random() * 8, life: 0.7, g: -20, col }); } }
  impact(x, y, n = 7, R = 24) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.4; this.add({ k: 'mark', x, y, a, r: R * (0.7 + Math.random() * 0.6), life: 0.5, g: 0 }); } }
  chips(x, y, n, cols) { for (let i = 0; i < n; i++) this.add({ k: 'chip', x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220, r: 2 + Math.random() * 4, life: 1.1, g: 620, a: Math.random() * 6, col: cols[i % cols.length] }); }
  word(t, x, y) { if (this.t - this.lastWord < 2.2) return; this.lastWord = this.t; this.words.push({ t, x, y, n: 0, a: (Math.random() - 0.5) * 0.3 }); if (this.words.length > 4) this.words.shift(); }
  clear() { this.a.length = 0; this.words.length = 0; }
  tick(dt) { this.t += dt; for (let i = this.a.length - 1; i >= 0; i--) { const p = this.a[i]; p.t += dt; if (p.t > p.life) { this.pool.push(p); this.a.splice(i, 1); continue; } p.vy += p.g * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; } for (const w of this.words) w.n += dt; this.words = this.words.filter(w => w.n < 1.9); }
  // Little uneven scraps, never neat squares
  bit(ctx, r, n) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + n, q = r * (0.7 + ((n * 7.3 + i * 2.7) % 1) * 0.6); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.8); } ctx.closePath(); ctx.fill(); }
  draw(ctx) {
    const k = new Sketch(ctx, this.cr, 9);
    for (const p of this.a) { const q = 1 - p.t / p.life; ctx.globalAlpha = q; if (p.k === 'dust') { ctx.fillStyle = this.cr.fill(p.col, 'body'); ctx.save(); ctx.translate(p.x, p.y); this.bit(ctx, p.r * 0.62, p.life * 9); ctx.restore(); } else if (p.k === 'puff') { ctx.globalAlpha = q * 0.85; ctx.save(); ctx.translate(p.x, p.y); const R = p.r * (1.6 - q * 0.8); k.n = 3; k.fill(k.blob(0, 0, R, R * 0.9, 0.12), p.col, { hatch: 0, solid: false }); ctx.restore(); } else if (p.k === 'mark') { const a = 1 - q, c = Math.cos(p.a), s = Math.sin(p.a); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); k.n = 5; k.pen([p.r * (0.4 + a * 0.5), 0, p.r * (0.7 + a * 0.6), 0], INK, 1.9); ctx.restore(); } else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + p.t * 9); ctx.fillStyle = this.cr.fill(p.col, 'body'); ctx.scale(1.2, 0.7); this.bit(ctx, p.r, p.life * 5 + p.r); ctx.restore(); } }
    for (const w of this.words) { ctx.globalAlpha = Math.min(1, w.n * 7, (1.9 - w.n) * 2.2); ctx.save(); ctx.translate(w.x, w.y - w.n * 9); ctx.rotate(w.a); const s = 1 + Math.max(0, 0.16 - w.n) * 2; ctx.scale(s, s); ctx.font = '30px "Gochi Hand", cursive'; ctx.textAlign = 'center'; const al = ctx.globalAlpha; ctx.fillStyle = this.cr.dark ? '#f3efe4' : '#3a383f'; ctx.globalAlpha = al * 0.45; ctx.fillText(w.t, 0, 0); ctx.globalAlpha = al; ctx.fillStyle = this.cr.fill(this.cr.dark ? '#f3efe4' : '#3a383f', 'body', 3); ctx.fillText(w.t, 0, 0); ctx.fillText(w.t, 0.5, 0.3); ctx.restore(); } ctx.globalAlpha = 1;
  }
}
