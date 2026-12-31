// Wax on paper. Each stroke becomes a set of cached Path2D bristles in world units, painted
// with a grain pattern that is anchored to the page, so texture never moves or shimmers.
import { mulberry, noise1, hash2, hyp, clamp, rgb, bboxOf, inPoly } from '../util.js';
import { MATERIALS } from '../config.js';
const N = 512, TEX = 1.6; // texels, texels per world unit
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// Tileable multi-octave value noise
function field(cells, seed) {
  const g = new Float32Array(cells * cells), r = mulberry(seed); for (let i = 0; i < g.length; i++) g[i] = r(); const o = new Float32Array(N * N), k = cells / N;
  for (let y = 0; y < N; y++) { const fy = y * k, y0 = fy | 0, ty = fy - y0, uy = ty * ty * (3 - 2 * ty), a = (y0 % cells) * cells, b = ((y0 + 1) % cells) * cells; for (let x = 0; x < N; x++) { const fx = x * k, x0 = fx | 0, tx = fx - x0, ux = tx * tx * (3 - 2 * tx), c = x0 % cells, d = (x0 + 1) % cells; const p = g[a + c] + (g[a + d] - g[a + c]) * ux, q = g[b + c] + (g[b + d] - g[b + c]) * ux; o[y * N + x] = p + (q - p) * uy; } }
  return o;
}
let F = null;
function fields() {
  if (F) return F; const a = field(256, 11), b = field(128, 23), c = field(48, 37), d = field(9, 51), e = field(180, 67), tooth = new Float32Array(N * N), fine = new Float32Array(N * N), low = d;
  for (let i = 0; i < N * N; i++) { tooth[i] = a[i] * 0.42 + b[i] * 0.38 + c[i] * 0.2; fine[i] = a[i] * 0.6 + e[i] * 0.4; }
  // paper fibres: short curved ridges
  const r = mulberry(5); for (let k = 0; k < 520; k++) { let x = r() * N, y = r() * N, t = r() * 6.28; const s = r() < 0.5 ? 0.13 : -0.12, l = 10 + r() * 26; for (let j = 0; j < l; j++) { t += (r() - 0.5) * 0.35; x += Math.cos(t); y += Math.sin(t); tooth[((y | 0) & 511) * N + ((x | 0) & 511)] += s; } }
  return F = { tooth, fine, low, mid: c };
}
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KINDS = {
  body: (t, f, m) => 0.16 + 0.84 * ss(0.33, 0.58, t + (m - 0.5) * 0.12),
  streak: (t, f, m) => ss(0.36, 0.56, f * 0.45 + t * 0.55 + (m - 0.5) * 0.15),
  pencil: (t, f) => 0.1 + 0.9 * ss(0.34, 0.6, f * 0.5 + t * 0.5),
  marker: (t, f, m) => 0.86 + 0.14 * m,
  charcoal: (t, f, m) => ss(0.4, 0.55, t + (m - 0.5) * 0.3) * 0.95 + 0.05,
};
export class CrayonRenderer {
  constructor() { this.pats = new Map(); this.geo = new WeakMap(); this.fills = new WeakMap(); this.ctx = mk(1, 1).getContext('2d'); this.dark = false; this.flat = false; this.halo = false; }
  pattern(color, kind) {
    const key = color + kind; let p = this.pats.get(key); if (p) { this.pats.delete(key); this.pats.set(key, p); return p; }
    const { tooth, fine, low, mid } = fields(), c = mk(N, N), x = c.getContext('2d'), im = x.createImageData(N, N), d = im.data, [r, g, b] = rgb(color), fn = KINDS[kind];
    for (let i = 0; i < N * N; i++) { const t = tooth[i], v = (low[i] - 0.5) * 26 + (t - 0.5) * 34; d[i * 4] = clamp(r + v, 0, 255); d[i * 4 + 1] = clamp(g + v, 0, 255); d[i * 4 + 2] = clamp(b + v, 0, 255); d[i * 4 + 3] = clamp(fn(t, fine[i], mid[i]), 0, 1) * 255; }
    x.putImageData(im, 0, 0); p = { p: this.ctx.createPattern(c, 'repeat'), c }; p.p.setTransform(new DOMMatrix([1 / TEX, 0, 0, 1 / TEX, 0, 0])); this.pats.set(key, p); if (this.pats.size > 90) this.pats.delete(this.pats.keys().next().value); return p;
  }
  // sc: how much the drawing is being enlarged, so the wax grain can stay the same size
  fill(color, kind, seed = 0, sc = 1) { const p = this.pattern(color, kind).p, q = 1 / (TEX * sc); p.setTransform(new DOMMatrix([q, 0, 0, q, seed ? (seed * 37) % 320 : 0, seed ? (seed * 91) % 320 : 0])); return p; }
  colorOf(s) { let c = s.color || (MATERIALS[s.mat] || MATERIALS.scenery).color; if (this.contrast && s.mat !== 'scenery') { const [r, g, b] = rgb(c); c = '#' + [r, g, b].map(v => Math.round(this.dark ? 255 - (255 - v) * 0.7 : v * 0.6).toString(16).padStart(2, '0')).join(''); } if (this.dark) { const [r, g, b] = rgb(c), l = (r * 2 + g * 3 + b) / 6; if (l < 120) { const k = (120 - l) / 255 + 0.22; c = '#' + [r, g, b].map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); } } return c; }

  // Precomputes the organic outline. Uses arc length + seed only, so it is identical forever.
  build(s) {
    let G = this.geo.get(s) || (s.fill && this.fills.get(s.pts)); if (G) return G; const tex = s.tex || 'crayon', W = s.width; G = { chunks: [], tex, W };
    const add = (pts, off, seed, W, lite) => this.strokeGeo(G.chunks, pts, off, seed, W, tex, lite);
    if (s.fill) {
      const b = bboxOf(s.pts, 4), poly = new Path2D(); for (let i = 0; i < s.pts.length; i += 3) i ? poly.lineTo(s.pts[i], s.pts[i + 1]) : poly.moveTo(s.pts[0], s.pts[1]); poly.closePath(); G.poly = poly; G.bbox = b;
      const r = mulberry(s.seed), an = -0.7 + r() * 0.5, ca = Math.cos(an), sa = Math.sin(an), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R = hyp(b.x1 - b.x0, b.y1 - b.y0) / 2 + 6, w = clamp(R / 14, 5, 13), gap = w * 0.8;
      // zigzag across the shape, only where it is inside
      let k = 0; for (let v = -R; v <= R; v += gap, k++) { let run = []; const flush = () => { if (run.length > 6) add(run, 0, s.seed + k * 13, w, true); run = []; }; for (let u = -R; u <= R; u += 9) { const j = (noise1(u / 40 + k * 7, s.seed) - 0.5) * gap * 0.9, X = cx + u * ca - (v + j) * sa, Y = cy + u * sa + (v + j) * ca; if (inPoly(s.pts, X, Y) || inPoly(s.pts, X + ca * 9, Y + sa * 9) || inPoly(s.pts, X - ca * 9, Y - sa * 9)) run.push(X, Y, 0.45 + 0.4 * noise1(u / 60 + k, s.seed + 5)); else flush(); } flush(); }
    } else { add(s.pts, s.off || 0, s.seed, W); G.bbox = bboxOf(s.pts, W * 1.2 + 4); }
    this.geo.set(s, G); if (s.fill) this.fills.set(s.pts, G); return G;
  }
  strokeGeo(chunks, P, off, seed, W, tex, lite) {
    // resample to an even step with smoothed normals
    const step = lite ? 8 : tex === 'pencil' ? 4 : 4.5, q = []; let arc = 0;
    if (P.length < 6) { const x = P[0], y = P[1]; P = [x - 0.6, y, P[2], x + 0.6, y + 0.2, P[2]]; }
    for (let i = 0; i < P.length; i += 3) {
      if (i) { const dx = P[i] - P[i - 3], dy = P[i + 1] - P[i - 2], d = hyp(dx, dy), n = Math.max(1, Math.round(d / step)); for (let k = 1; k <= n; k++) { const t = k / n; q.push([P[i - 3] + dx * t, P[i - 2] + dy * t, P[i - 1] + (P[i + 2] - P[i - 1]) * t, arc + d * t]); } arc += d; } else q.push([P[0], P[1], P[2], 0]);
    }
    const n = q.length, nx = new Float32Array(n), ny = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = hyp(dx, dy) || 1; nx[i] = -dy / d; ny[i] = dx / d; }
    const pen = tex === 'pencil', mark = tex === 'marker', char = tex === 'charcoal', cp = tex === 'cpencil', B = pen ? Math.max(2, Math.round(W * 0.9)) : mark ? 0 : clamp(Math.round(W * (cp ? 1.1 : 0.85)), 3, lite ? 6 : 18);
    const half = i => { const s = q[i][3] + off; return W / 2 * (mark ? 0.95 : (0.84 + 0.3 * noise1(s / 26, seed) - 0.08 + 0.16 * noise1(s / 7, seed + 3))) * (0.72 + 0.46 * q[i][2]); };
    const H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = half(i);
    const per = Math.max(8, Math.floor(900 / step));
    for (let s0 = 0; s0 < n - 1; s0 += per) {
      const e = Math.min(n - 1, s0 + per), core = new Path2D(), lv = [new Path2D(), new Path2D(), new Path2D()], light = new Path2D(), dots = new Path2D(), mid = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const edge = (i, sg) => { const s = q[i][3] + off, h = H[i] * (0.9 + (mark ? 0 : 0.26) * (noise1(s / 3.1, seed + 40 + sg) - 0.4)), end = !mark && (i === 0 || i === n - 1) ? 0.55 : 1; return [q[i][0] + nx[i] * h * sg * end, q[i][1] + ny[i] * h * sg * end]; };
      for (let i = s0; i <= e; i++) { const p = edge(i, 1); i === s0 ? core.moveTo(p[0], p[1]) : core.lineTo(p[0], p[1]); const c = q[i]; i === s0 ? mid.moveTo(c[0], c[1]) : mid.lineTo(c[0], c[1]); x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0]); y1 = Math.max(y1, c[1]); }
      for (let i = e; i >= s0; i--) { const p = edge(i, -1); core.lineTo(p[0], p[1]); } core.closePath();
      for (let b = 0; b < B; b++) {
        const u = B === 1 ? 0 : (b / (B - 1)) * 2 - 1, k = 11 + 16 * hash2(b, 1, seed), e4 = u * u * u * u; let last = -1;
        for (let i = s0; i <= e; i++) {
          const s = q[i][3] + off, slow = q[i][2], v = noise1(s / k, seed + b * 17) * 0.75 + noise1(s / 4, seed + b * 31) * 0.25 + (slow - 0.5) * 0.3 - e4 * (char ? 0.34 : 0.22) - (cp ? 0.1 : 0);
          const nearEnd = Math.min(q[i][3], arc - q[i][3]) < 2 + 5 * hash2(b, 9, seed); let L = nearEnd ? -1 : v < 0.2 ? -1 : v < 0.42 ? 0 : v < 0.62 ? 1 : 2;
          const o = u * H[i] * 0.94 + (noise1(s / 11, seed + b * 7) - 0.5) * (pen ? 0.9 : 1.2), X = q[i][0] + nx[i] * o, Y = q[i][1] + ny[i] * o;
          if (L >= 0) { if (last === L) lv[L].lineTo(X, Y); else { if (last >= 0) lv[last].lineTo(X, Y); lv[L].moveTo(X, Y); if (i === e) lv[L].lineTo(X + 0.1, Y); } } else if (last >= 0) lv[last].lineTo(X, Y); last = L;
          if (!pen && !lite && b % 4 === 2 && noise1(s / 19, seed + 900 + b) > 0.74 && i < e) { light.moveTo(X, Y); light.lineTo(q[i + 1][0] + nx[i + 1] * o, q[i + 1][1] + ny[i + 1] * o); }
        }
      }
      if (!mark && !lite) for (let i = s0; i < e; i++) { const s = Math.round((q[i][3] + off) * 2), c = pen ? 0.05 : char ? 0.8 : 0.3; if (hash2(s, 2, seed) < c) { const sg = hash2(s, 3, seed) * 2 - 1, o = Math.sign(sg) * H[i] * (0.85 + Math.abs(sg) * (char ? 0.75 : 0.42)), r = 0.3 + hash2(s, 4, seed) * (char ? 0.85 : 0.65), X = q[i][0] + nx[i] * o, Y = q[i][1] + ny[i] * o; dots.moveTo(X + r, Y); dots.ellipse(X, Y, r, r * 0.7, s, 0, 6.3); } }
      const m = W + 3; chunks.push({ core, lv, light, dots, mid, bw: B ? Math.max(pen ? 0.7 : 1.1, W / B * (cp ? 0.8 : 1.25)) : 0, x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m });
    }
  }
  // On a photo every drawing gets a pale edge like a cut-out sticker, tucked under the wax, so it shows up on dark parts too
  edge(ctx, s, G, al) { ctx.save(); ctx.globalCompositeOperation = this.flat ? 'source-over' : 'destination-over'; ctx.globalAlpha = 0.9 * al; ctx.strokeStyle = ctx.fillStyle = '#fffdf4'; if (s.fill) { ctx.lineWidth = 7; ctx.stroke(G.poly); ctx.globalAlpha = 0.6 * al; ctx.fill(G.poly); } else { const p = s.pts; ctx.lineWidth = s.width + 8; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 3; i < p.length; i += 3) ctx.lineTo(p[i], p[i + 1]); if (p.length < 6) ctx.lineTo(p[0] + 0.01, p[1]); ctx.stroke(); } ctx.restore(); }
  // Paints one stroke. `ctx` is already in world units; `box` is the visible world area.
  draw(ctx, s, scale, box, layer) {
    if (s.fill && s.cut?.length) { // rubbed-out coloured shape: paint aside, wipe the holes, then lay it down
      const W = ctx.canvas.width, H = ctx.canvas.height, c = this.side ||= mk(W, H); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'), m = ctx.getTransform(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.setTransform(m); const { cut, ...whole } = s; this.draw(x, whole, scale, box, layer);
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); for (let i = 0; i < cut.length; i += 3) { const r = cut[i + 2] * (0.92 + 0.14 * hash2(i, 3, s.seed)); x.moveTo(cut[i] + r, cut[i + 1]); x.arc(cut[i], cut[i + 1], r, 0, 6.3); } x.fill(); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = this.dark || layer === 'fg' ? 'source-over' : 'multiply'; ctx.drawImage(c, 0, 0); ctx.restore(); return;
    }
    const G = this.build(s), col = this.colorOf(s), al = s.opacity ?? 1, sd = 1 + s.seed % 89, tex = s.tex || 'crayon', mul = this.dark || this.flat ? 'source-over' : 'multiply'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (this.halo) this.edge(ctx, s, G, al);
    if (s.fill) {
      if (layer === 'fg') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.93 * al; const [r, g, b] = rgb(col), m = this.dark ? 0.35 : 0.72, to = this.dark ? 40 : 250; ctx.fillStyle = `rgb(${r + (to - r) * m | 0},${g + (to - g) * m | 0},${b + (to - b) * m | 0})`; ctx.fill(G.poly); }
      ctx.globalCompositeOperation = mul; ctx.globalAlpha = 0.5 * al; ctx.fillStyle = scale < 0.3 ? col : this.fill(col, tex === 'marker' ? 'marker' : 'body'); ctx.fill(G.poly);
      if (scale < 0.18) { ctx.globalAlpha = 1; return; }
      ctx.save(); ctx.clip(G.poly);
    }
    ctx.globalCompositeOperation = mul;
    for (const c of G.chunks) {
      if (box && (c.x0 > box.x1 || c.x1 < box.x0 || c.y0 > box.y1 || c.y1 < box.y0)) continue;
      if (scale < 0.3) { ctx.globalAlpha = 0.85 * al; ctx.strokeStyle = col; ctx.lineWidth = Math.max(G.W * 0.9, 1.3 / scale); ctx.stroke(c.mid); continue; }
      if (tex === 'marker') { ctx.globalAlpha = 0.82 * al; ctx.fillStyle = this.fill(col, 'marker'); ctx.fill(c.core); continue; }
      if (tex === 'pencil') { ctx.strokeStyle = this.fill(col, 'pencil'); ctx.lineWidth = c.bw; for (let k = 0; k < 3; k++) { ctx.globalAlpha = al * [0.5, 0.75, 0.95][k]; ctx.stroke(c.lv[k]); } ctx.globalAlpha = 0.35 * al; ctx.lineWidth = Math.max(0.8, G.W * 0.8); ctx.stroke(c.mid); continue; }
      const ch = tex === 'charcoal', cp = tex === 'cpencil'; ctx.globalAlpha = al * (ch ? 0.6 : cp ? 0.35 : 0.78); ctx.fillStyle = this.fill(col, ch ? 'charcoal' : 'body');
      // part of the wax covers, part of it stains: layers build up without going black
      const ga = ctx.globalAlpha; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = ga * 0.72; ctx.fill(c.core); ctx.globalCompositeOperation = mul; ctx.globalAlpha = ga * 0.3; ctx.fill(c.core);
      if (scale < 0.6) { ctx.globalAlpha = 0.5 * al; ctx.strokeStyle = this.fill(col, 'body', sd); ctx.lineWidth = G.W * 0.6; ctx.stroke(c.mid); continue; }
      ctx.strokeStyle = this.fill(col, ch ? 'charcoal' : cp ? 'pencil' : 'streak', sd); ctx.lineWidth = c.bw; for (let k = 0; k < 3; k++) { ctx.globalAlpha = al * [0.26, 0.42, 0.58][k]; ctx.stroke(c.lv[k]); }
      ctx.globalAlpha = 0.65 * al; ctx.fillStyle = col; ctx.fill(c.dots);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.3 * al; ctx.strokeStyle = this.dark ? '#ffffff' : '#fff8ea'; ctx.lineWidth = 0.7; ctx.stroke(c.light); ctx.globalCompositeOperation = mul;
    }
    if (s.fill) ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
