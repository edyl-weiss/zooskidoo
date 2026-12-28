// Endless notebook page. Everything is a function of world position, so it holds still.
import { mk } from './CrayonRenderer.js';
import { mulberry, hash2, clamp } from '../util.js';
import { PAPERS } from '../config.js';
const noiseTile = (n, seed, fn) => { const c = mk(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), r = mulberry(seed); fn(im.data, n, r); x.putImageData(im, 0, 0); return c; };
export class PaperRenderer {
  constructor() { this.set('college'); this.t = {}; }
  set(id) { this.id = PAPERS[id] ? id : 'college'; this.p = PAPERS[this.id]; this.cache = null; }
  textures(ctx) {
    if (this.cache) return this.cache; const dk = this.p.dark, amp = dk ? 20 : 11;
    const grain = (n, seed, fibres) => noiseTile(n, seed, (d, n, r) => {
      const v = new Float32Array(n * n); for (let i = 0; i < n * n; i++) v[i] = (r() - 0.5); const b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x + 1) % n, Y = (y + 1) % n; b[y * n + x] = (v[y * n + x] + v[y * n + X] + v[Y * n + x] + v[Y * n + X]) / 2; }
      for (let k = 0; k < fibres; k++) { let x = r() * n, y = r() * n, a = r() * 6.28; const s = r() < 0.6 ? -1.1 : 1, l = 8 + r() * 26; for (let j = 0; j < l; j++) { a += (r() - 0.5) * 0.4; x += Math.cos(a); y += Math.sin(a); b[((Math.floor(y) % n + n) % n) * n + (Math.floor(x) % n + n) % n] += s * 0.55; } }
      for (let i = 0; i < n * n; i++) { const q = b[i] * amp; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q > 0 ? 255 : (dk ? 0 : 70); d[i * 4 + 3] = Math.min(60, Math.abs(q) * (dk ? 1.3 : 1.7)); }
    });
    const blotch = noiseTile(64, 9, (d, n, r) => { const g = 8, v = Array.from({ length: g * g }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / n * g, fy = y / n * g, a = fx | 0, b = fy | 0, tx = fx - a, ty = fy - b, u = tx * tx * (3 - 2 * tx), w = ty * ty * (3 - 2 * ty), A = v[b * g + a], B = v[b * g + (a + 1) % g], C = v[((b + 1) % g) * g + a], D = v[((b + 1) % g) * g + (a + 1) % g], q = (A + (B - A) * u) * (1 - w) + (C + (D - C) * u) * w, i = (y * n + x) * 4; d[i] = dk ? 200 : 146; d[i + 1] = dk ? 215 : 122; d[i + 2] = dk ? 225 : 78; d[i + 3] = q * (dk ? 22 : 11); } });
    const pat = (c, s) => { const p = ctx.createPattern(c, 'repeat'); return m => (p.setTransform(m.scale(s)), p); };
    return this.cache = { a: pat(grain(512, 3, 340), 0.62), b: pat(grain(389, 8, 150), 1.13), c: pat(blotch, 23) };
  }
  // Bare sheet: colour, blotches, grain and old marks.
  sheet(ctx, v) {
    const P = this.p, z = v.z, w = v.w, h = v.h, [r, g, b] = P.base; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(0, 0, w, h);
    const T = this.textures(ctx), m = new DOMMatrix([z, 0, 0, z, -v.x * z, -v.y * z]);
    ctx.fillStyle = T.c(m); ctx.fillRect(0, 0, w, h); if (z > 0.22) { ctx.globalAlpha = clamp((z - 0.22) * 2.2, 0, 1); ctx.fillStyle = T.a(m); ctx.fillRect(0, 0, w, h); ctx.globalAlpha *= 0.65; ctx.fillStyle = T.b(m); ctx.fillRect(0, 0, w, h); }
    ctx.globalAlpha = 1; this.marks(ctx, v);
  }
  // The sheet is the most expensive thing on screen and never changes, so it is kept as tiles.
  sheetTiles(ctx, v) {
    const N = 512, L = Math.max(-5, Math.min(2, Math.ceil(Math.log2(v.z) - 0.3))), s = 2 ** L, w = N / s, C = this.sheets ||= new Map(), key = this.id; if (this.sheetId !== key) { C.clear(); this.sheetId = key; } const [r, g, b] = this.p.base; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; const t0 = performance.now(); let made = 0;
    for (let j = Math.floor(v.y / w); j * w < v.y + v.h / v.z; j++) for (let i = Math.floor(v.x / w); i * w < v.x + v.w / v.z; i++) {
      const k = L + '|' + i + '|' + j; let c = C.get(k); const X = Math.round((i * w - v.x) * v.z), Y = Math.round((j * w - v.y) * v.z), W = Math.round(((i + 1) * w - v.x) * v.z) - X, H = Math.round(((j + 1) * w - v.y) * v.z) - Y;
      if (!c && (made < 1 || performance.now() - t0 < 14)) { c = mk(N, N); this.sheet(c.getContext('2d', { alpha: false }), { x: i * w, y: j * w, z: s, w: N, h: N }); made++; } if (c) { C.delete(k); C.set(k, c); ctx.drawImage(c, X, Y, W, H); } else { ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(X, Y, W, H); }
    }
    const max = Math.max(48, Math.ceil(v.w / 256 + 1) * Math.ceil(v.h / 256 + 1) * 1.5); while (C.size > max) C.delete(C.keys().next().value);
  }
  draw(ctx, v, opt = {}) {
    const P = this.p, z = v.z, w = v.w, h = v.h, X = -v.x * z, Y = -v.y * z; if (opt.tiles) this.sheetTiles(ctx, v); else this.sheet(ctx, v); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (P.rule) {
      let st = P.rule; while (st * z < 7) st *= 4; const f = clamp((st * z - 5) / 14, 0.25, 1); ctx.fillStyle = P.line; const lw = Math.max(1, 1.15 * z), y0 = Math.floor(v.y / st);
      for (let i = y0; i * st < v.y + h / z; i++) { ctx.globalAlpha = f * (0.62 + 0.2 * hash2(i, 5, 1)); ctx.fillRect(0, Math.round(i * st * z + Y - lw / 2), w, Math.round(lw)); }
      if (P.grid) for (let i = Math.floor(v.x / st); i * st < v.x + w / z; i++) { ctx.globalAlpha = f * (0.62 + 0.2 * hash2(i, 6, 1)); ctx.fillRect(Math.round(i * st * z + X - lw / 2), 0, Math.round(lw), h); }
    }
    ctx.globalAlpha = 1;
    if (P.margin) { ctx.globalAlpha = 0.7; ctx.fillStyle = P.margin; for (const o of P.double ? [0, 5] : [0]) ctx.fillRect(Math.round(X + o * z), 0, Math.max(1, Math.round(1.4 * z)), h); ctx.globalAlpha = 1; }
    if (!opt.noHoles && P.rule && !P.grid) for (const hy of [-300, 160, 620]) {
      const hx = X - 62 * z, y = Y + hy * z, R = 13 * z; if (hx < -R * 2 || hx > w + R * 2 || y < -R * 2 || y > h + R * 2) continue;
      ctx.beginPath(); ctx.arc(hx, y, R, 0, 7); ctx.fillStyle = '#6d4a2e'; ctx.fill(); ctx.save(); ctx.clip(); ctx.beginPath(); ctx.arc(hx, y, R + 3 * z, 0, 7); ctx.lineWidth = 6 * z; ctx.strokeStyle = 'rgba(30,16,6,.45)'; ctx.arc(hx + 2 * z, y + 3 * z, R + 3 * z, 0, 7); ctx.stroke(); ctx.restore(); ctx.beginPath(); ctx.arc(hx, y, R + z * 0.6, 0, 7); ctx.lineWidth = Math.max(0.6, z * 0.8); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
    }
  }
  // Creases, smudges, rubbed-out patches and dents from earlier pages: one possible mark per 760-unit cell.
  marks(ctx, v) {
    const z = v.z, C = 760; if (z < 0.16) return; const dk = this.p.dark, x0 = Math.floor(v.x / C) - 1, x1 = Math.floor((v.x + v.w / z) / C) + 1, y0 = Math.floor(v.y / C) - 1, y1 = Math.floor((v.y + v.h / z) / C) + 1;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const k = hash2(i, j, 77); if (k > 0.62) continue; const r = mulberry((i * 73856093) ^ (j * 19349663)), x = (i + r()) * C, y = (j + r()) * C, a = r() * 6.28; ctx.setTransform(z, 0, 0, z, (x - v.x) * z, (y - v.y) * z); ctx.rotate(a);
      if (k < 0.16) { const L = 220 + r() * 300; for (const [o, c] of [[-1.2, dk ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.75)'], [0.9, 'rgba(90,70,40,.10)']]) { const g = ctx.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-L, o + 8); ctx.quadraticCurveTo(0, o - 12, L, o + 5); ctx.stroke(); } }
      else if (k < 0.32) { ctx.scale(1, 0.4); const R = 50 + r() * 60, g = ctx.createRadialGradient(0, 0, 4, 0, 0, R); g.addColorStop(0, dk ? 'rgba(255,255,255,.05)' : 'rgba(70,70,80,.075)'); g.addColorStop(1, 'rgba(70,70,80,0)'); ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); }
      else if (k < 0.45) { ctx.strokeStyle = dk ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.3)'; ctx.lineCap = 'round'; ctx.lineWidth = 13; ctx.beginPath(); for (let q = 0; q < 7; q++) ctx.lineTo((q % 2 ? 42 : -42) + r() * 12, q * 9 - 26); ctx.stroke(); ctx.fillStyle = dk ? 'rgba(220,200,200,.2)' : 'rgba(190,130,130,.35)'; for (let q = 0; q < 6; q++) { ctx.save(); ctx.translate(r() * 90 - 45, r() * 60 - 20); ctx.rotate(r() * 6); ctx.fillRect(0, 0, 3 + r() * 4, 1.1); ctx.restore(); } }
      else { // dents from a drawing on the page before
        const draw = () => { const q = (k * 1e4 | 0) % 3; ctx.beginPath(); if (q === 0) for (let n = 0; n < 70; n++) ctx.lineTo(Math.cos(n * 0.32) * n * 0.6, Math.sin(n * 0.32) * n * 0.6); else if (q === 1) for (let n = 0; n <= 5; n++) ctx.lineTo(Math.cos(n * 2.513) * 34, Math.sin(n * 2.513) * 34); else for (let n = 0; n < 60; n++) ctx.lineTo(n * 3 - 90, Math.sin(n * 0.6) * 9 - (n > 30 ? 6 : 0)); ctx.stroke(); };
        ctx.rotate(-a * 0.93); ctx.lineWidth = 1.7; ctx.strokeStyle = dk ? 'rgba(0,0,0,.12)' : 'rgba(110,95,70,.075)'; draw(); ctx.translate(1.2, 1.4); ctx.strokeStyle = dk ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.55)'; draw();
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
