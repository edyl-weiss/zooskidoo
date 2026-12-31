// Builds strokes from pointer input: smoothing, shapes, snapping, mirroring, filling, erasing.
import { uid, pathLen, newSeed, hyp, resample, smoothPath, simplify, clamp, distToPath, bboxOf, hit, segDist } from '../util.js';
import { itemBox, isTrack } from './Document.js'; import { inPaint } from '../content/goals.js';
// Keeps only the parts of a stroke that miss the wet paint.
function dodge(c, s) { if (!inPaint(c, s)) return [s]; const P = resample(s.pts, 5), runs = []; let r = null; for (let i = 0; i < P.length; i += 3) { if (c.paint.some(([a, b, d, e]) => P[i] > a && P[i] < d && P[i + 1] > b && P[i + 1] < e)) r = null; else { if (!r) runs.push(r = []); r.push(P[i], P[i + 1], P[i + 2]); } } return runs.filter(q => q.length > 9).map((q, i) => ({ ...s, id: i ? uid('s') : s.id, pts: simplify(q, 0.16, 40), ctrl: null })); }
const round = p => p.map((v, i) => i % 3 === 2 ? Math.round(v * 100) / 100 : Math.round(v * 100) / 100);
// Fun lines: one drag from a to b, and the pattern runs between them, always left to right so the riding side is up.
export const FUN = { curve: 'Curve', hill: 'Hill', wave: 'Wavy', zigzag: 'Zigzag', stairs: 'Stairs', loop: 'Loop', curls: 'Curly', circle: 'Circle', spiral: 'Spiral' };
const bend = (p, k) => { const [a, b, c, d] = p[2] < p[0] ? [p[2], p[3], p[0], p[1]] : p; return [a, b, (a + c) / 2 - (d - b) * k, (b + d) / 2 + (c - a) * k, c, d]; };
// Curves and hills keep three points you can grab later
export const funCtrl = (t, p) => t === 'curve' ? { t: 'quad', p: bend(p, 0.45) } : t === 'hill' ? { t: 'quad', p: bend(p, -0.42) } : null;
function funPts(t, p) {
  const c = funCtrl(t, p); if (c) return shapePts(c.t, c.p); let [ax, ay, bx, by] = p; if (bx < ax) [ax, ay, bx, by] = [bx, by, ax, ay]; const L = hyp(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, o = [], at = (u, v) => o.push(ax + ux * u - uy * v, ay + uy * u + ux * v, 0.6); // u runs along the drag, v points down from it
  if (t === 'wave') { const n = Math.max(1, Math.round(L / 170)), A = Math.min(15, L * 0.1), m = Math.ceil(L / 6); for (let i = 0; i <= m; i++) at(L * i / m, Math.sin(i / m * n * 2 * Math.PI) * A); }
  if (t === 'zigzag') { const n = Math.max(2, Math.round(L / 45)), w = L / n, A = Math.min(26, w * 0.55); at(0, 0); for (let i = 0; i < n; i++) at((i + 0.5) * w, i % 2 ? A / 2 : -A / 2); at(L, 0); }
  if (t === 'stairs') { const w = bx - ax, d = Math.abs(by - ay) < w * 0.12 ? w * 0.4 : by - ay, n = clamp(Math.round(Math.max(w / 60, Math.abs(d) / 60)), 2, 80); o.push(ax, ay, 0.6); for (let i = 1; i <= n; i++) o.push(ax + w * i / n, ay + d * (i - 1) / n, 0.6, ax + w * i / n, ay + d * i / n, 0.6); }
  if (t === 'loop' || t === 'curls') { const k = t === 'loop' ? 1 : Math.max(2, Math.round(L / 220)), r = Math.max(45, t === 'loop' ? L * 0.24 : Math.min(70, L / k * 0.3)), S = Math.max(L, k * (r * 1.7 + 36)), lead = (S / k - 36) / 2, n = Math.ceil(2 * Math.PI * r / 6); at(0, 0); for (let j = 0; j < k; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; at(j * S / k + lead + Math.sin(a) * r + 36 * i / n, -(1 - Math.cos(a)) * r); } at(S, 0); }
  if (t === 'circle' || t === 'spiral') { const R = L / 2, turns = t === 'circle' ? 1 : clamp(Math.round(R / 30), 2, 6), n = clamp(Math.ceil(R * turns * 0.8), 20, 900), cx = (ax + bx) / 2, cy = (ay + by) / 2; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * turns * 2 * Math.PI, q = t === 'circle' ? R : R * (1 - 0.88 * i / n); o.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0.6); } }
  return o;
}
export function shapePts(t, p) {
  if (t in FUN) return funPts(t, p);
  const o = [], P = 0.6; const add = (x, y) => o.push(x, y, P);
  if (t === 'line') { const [a, b, c, d] = p, n = Math.max(1, Math.ceil(hyp(c - a, d - b) / 50)); for (let i = 0; i <= n; i++) add(a + (c - a) * i / n, b + (d - b) * i / n); }
  else if (t === 'quad' || t === 'cubic') { const q = t === 'quad' ? [p[0], p[1], p[0] + (p[2] - p[0]) * 2 / 3, p[1] + (p[3] - p[1]) * 2 / 3, p[4] + (p[2] - p[4]) * 2 / 3, p[5] + (p[3] - p[5]) * 2 / 3, p[4], p[5]] : p, L = hyp(q[2] - q[0], q[3] - q[1]) + hyp(q[4] - q[2], q[5] - q[3]) + hyp(q[6] - q[4], q[7] - q[5]), n = clamp(Math.ceil(L / 7), 8, 900); for (let i = 0; i <= n; i++) { const s = i / n, u = 1 - s, a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s; add(a * q[0] + b * q[2] + c * q[4] + d * q[6], a * q[1] + b * q[3] + c * q[5] + d * q[7]); } }
  else if (t === 'ellipse') { const [x0, y0, x1, y1] = p, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2, n = clamp(Math.ceil((rx + ry) * 0.5), 16, 700); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * 2 * Math.PI; add(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } }
  else if (t === 'rect') { const x0 = Math.min(p[0], p[2]), x1 = Math.max(p[0], p[2]), y0 = Math.min(p[1], p[3]), y1 = Math.max(p[1], p[3]); for (const q of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) o.push(...shapePts('line', q).slice(o.length ? 3 : 0)); }
  else if (t === 'poly') for (let i = 0; i + 3 < p.length; i += 2) o.push(...shapePts('line', p.slice(i, i + 4)).slice(o.length ? 3 : 0));
  return o;
}
export class DrawingManager {
  constructor(game) { this.g = game; }
  get o() { return this.g.opt; }
  style(tool) {
    const o = this.o; if (tool === 'pencil') return { mat: 'scenery', tex: 'pencil', color: o.pencilColor, width: o.pencilWidth, opacity: 1, layer: o.sceneLayer }; if (tool === 'marker') return { mat: 'scenery', tex: 'marker', color: o.color, width: o.markerWidth, opacity: o.opacity, layer: o.sceneLayer };
    const scen = o.mat === 'scenery' || o.decor; return scen ? { mat: 'scenery', tex: o.mat === 'charcoal' ? 'charcoal' : o.tex, color: o.color, width: o.width, opacity: o.opacity, layer: o.sceneLayer } : { mat: o.mat, tex: o.mat === 'charcoal' ? 'charcoal' : 'crayon', color: null, width: o.width, opacity: 1, layer: 'track', str: o.str[o.mat] ?? 1, two: o.two };
  }
  make(tool, pts, extra) { return { id: uid('s'), kind: 'stroke', str: 1, two: false, fill: false, off: 0, locked: false, group: null, ctrl: null, seed: newSeed(), ...this.style(tool), pts: round(pts), ...extra }; }
  commit(strokes, label = 'Draw') {
    const g = this.g, lay = g.doc.layer(strokes[0].layer); if (lay.locked) { g.toast('The “' + lay.name + '” layer is locked, unlock it first'); return null; } if (lay.hidden) { g.toast('The “' + lay.name + '” layer is hiding, show it first'); return null; }
    if (g.challenge?.paint) { const L = strokes.flatMap(s => dodge(g.challenge, s)); if (L.length !== strokes.length || L.some((s, i) => s !== strokes[i])) g.toast(L.length ? g.challenge.story ? 'The rain washed that part off' : 'Uh oh the wet paint ate that part' : g.challenge.story ? 'That street is all rainy, go through the arcade' : 'Careful, that’s wet paint! You can’t draw there'); strokes = L; if (!strokes.length) return null; }
    if (this.o.mirror) strokes = strokes.concat(strokes.map(s => { const m = 2 * this.o.mirrorX, pts = s.pts.slice(); for (let i = 0; i < pts.length; i += 3) pts[i] = m - pts[i]; const t = { ...s, id: uid('s'), seed: newSeed(), pts: isTrack(s) ? rev(pts) : pts, ctrl: null }; return t; }));
    g.doc.apply(label, strokes.map(s => [s.id, s])); if (!strokes[0].fill) g.render.secrets?.drew(strokes[0].mat, pathLen(strokes[0].pts)); return strokes;
  }
  // ---- freehand ----
  begin(tool, x, y, p) { if (tool === 'crayon') [x, y] = this.snap(x, y, true); this.live = { tool, raw: [x, y, p], sx: x, sy: y, p, seed: newSeed(), len: 0 }; this.preview = this.make(tool, [x, y, p], { seed: this.live.seed }); }
  move(x, y, p, pen) {
    const L = this.live; if (!L) return; const o = this.o, f = 1 - o.smooth * 0.72, z = this.g.cam.z, d0 = hyp(x - L.sx, y - L.sy); L.sx += (x - L.sx) * f; L.sy += (y - L.sy) * f; const n = L.raw.length, d = hyp(L.sx - L.raw[n - 3], L.sy - L.raw[n - 2]); if (d < 1.1 / z) return;
    const target = pen ? 0.25 + p * 0.75 : clamp(0.95 - d0 * z / 60, 0.3, 0.9); L.p += (target - L.p) * 0.22; L.raw.push(L.sx, L.sy, L.p); L.len += d; this.preview = { ...this.preview, pts: L.raw.slice() };
  }
  end(x, y) {
    const L = this.live, pv = this.preview; this.live = this.preview = null; if (!L) return; let r = L.raw; if (hyp(x - L.sx, y - L.sy) * this.g.cam.z > 1) r.push(x, y, L.p); const z = Math.max(0.35, this.g.cam.z);
    if (L.len * z < 3) { if (pv.mat !== 'scenery') return; return this.commit([this.make(L.tool, [r[0], r[1], 0.8], { seed: L.seed })]); }
    if (L.tool === 'crayon') { const e = this.snap(r[r.length - 3], r[r.length - 2]); r[r.length - 3] = e[0]; r[r.length - 2] = e[1]; }
    const step = 2.6 / Math.min(z, 2.5); let q = resample(r, step); if (this.o.auto) q = smoothPath(q, this.o.smooth); q = simplify(q, 0.16 / Math.min(z, 3), 40); return this.commit([this.make(L.tool, q, { seed: L.seed })]);
  }
  cancel() { this.live = this.preview = null; }
  // ---- snapping ----
  snap(x, y, starting, from) {
    const o = this.o, z = this.g.cam.z; this.snapped = null;
    if (o.snapEnds || o.connect) { let best = (o.connect ? 18 : 11) / z, hitp = null; for (const s of this.g.doc.list) { if (!isTrack(s) || s.pts.length < 6) continue; const b = itemBox(s); if (x < b.x0 - 20 / z || x > b.x1 + 20 / z || y < b.y0 - 20 / z || y > b.y1 + 20 / z) continue; const n = s.pts.length; for (const k of [0, n - 3]) { const d = hyp(s.pts[k] - x, s.pts[k + 1] - y); if (d < best) { best = d; hitp = [s.pts[k], s.pts[k + 1]]; } } } if (hitp) { this.snapped = hitp; return hitp; } }
    if (from && (this.g.keys?.shift || o.snapAngle)) { const a = Math.atan2(y - from[1], x - from[0]), st = Math.PI / 12, q = Math.round(a / st) * st, d = hyp(x - from[0], y - from[1]); return [from[0] + Math.cos(q) * d, from[1] + Math.sin(q) * d]; }
    if (o.snapGrid) { const s = o.gridSize; return [Math.round(x / s) * s, Math.round(y / s) * s]; } return [x, y];
  }
  // ---- eraser ----
  erase(x0, y0, x1, y1, R, mode, merge) {
    const doc = this.g.doc, ch = [], box = { x0: Math.min(x0, x1) - R, y0: Math.min(y0, y1) - R, x1: Math.max(x0, x1) + R, y1: Math.max(y0, y1) + R };
    for (const it of doc.list) {
      if (!doc.editable(it) || !hit(itemBox(it), box)) continue; if (this.o.eraseOnly === 'track' && !isTrack(it)) continue; if (this.o.eraseOnly === 'scenery' && (it.kind !== 'stroke' || isTrack(it))) continue;
      if (it.kind === 'prop') { const b = itemBox(it); if (segDist((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, x0, y0, x1, y1) < R + Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.35) ch.push([it.id, null]); continue; }
      const near = (x, y) => segDist(x, y, x0, y0, x1, y1) < R + it.width * 0.3; if (it.fill) {
        if (!(distToPath(it.pts, x1, y1) < R || insideFill(it, x1, y1))) continue; if (mode === 'whole') { ch.push([it.id, null]); continue; }
        const cut = (it.cut || []).slice(), d = hyp(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (R * 0.45))), k0 = cut.length; for (let k = 0; k <= n; k++) { const x = Math.round((x0 + (x1 - x0) * k / n) * 10) / 10, y = Math.round((y0 + (y1 - y0) * k / n) * 10) / 10, l = cut.length; if (l && hyp(cut[l - 3] - x, cut[l - 2] - y) < R * 0.2 && cut[l - 1] >= R) continue; cut.push(x, y, Math.round(R * 10) / 10); }
        if (cut.length > k0) ch.push([it.id, wiped(it, cut) ? null : { ...it, cut }]); continue;
      }
      const p = resampleNear(it.pts, box, Math.max(0.5, R / 5)); const runs = []; let run = null, arc = 0, cut = false; for (let i = 0; i < p.length; i += 3) { if (i) arc += hyp(p[i] - p[i - 3], p[i + 1] - p[i - 2]); if (near(p[i], p[i + 1])) { cut = true; run = null; } else { if (!run) runs.push(run = { a: arc, p: [] }); run.p.push(p[i], p[i + 1], p[i + 2]); } } if (!cut) continue; ch.push([it.id, null]); if (mode === 'whole') continue;
      runs.forEach((r, k) => { if (r.p.length < 6) return; const n = { ...it, id: uid('s'), pts: round(simplify(r.p, 0.05, 60)), off: (it.off || 0) + r.a, z: it.z + k * 1e-6, ctrl: null }; ch.push([n.id, n]); });
    }
    if (ch.length) { doc.apply('Erase', ch, null, merge); return true; } return false;
  }
  // ---- fill: flood the visible page, then trace the edge of the puddle ----
  fill(wx, wy) {
    const g = this.g, W = 520, v = g.cam.view(1), s = W / v.w, H = Math.round(v.h * s), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), k = v.z * s; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); x.strokeStyle = '#000'; x.lineCap = x.lineJoin = 'round'; const vb = { x0: v.x, y0: v.y, x1: v.x + v.w / v.z, y1: v.y + v.h / v.z };
    for (const it of g.doc.list) if (it.kind === 'stroke' && !it.fill && hit(itemBox(it), vb) && !g.doc.layer(it.layer).hidden) { x.lineWidth = Math.max(it.width * 0.7, 2.6 / k); x.beginPath(); for (let i = 0; i < it.pts.length; i += 3) x.lineTo(it.pts[i], it.pts[i + 1]); x.stroke(); }
    const d = x.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H), px = Math.round((wx - v.x) * k), py = Math.round((wy - v.y) * k); if (px < 1 || py < 1 || px >= W - 1 || py >= H - 1) return; if (d[(py * W + px) * 4] < 128) return g.toast('Tap the empty part inside a shape');
    const st = [py * W + px]; m[st[0]] = 1; let n = 0; while (st.length) { const i = st.pop(), X = i % W, Y = (i / W) | 0; n++; if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) return g.toast('The color would leak out! Close up the hole first or zoom out so I can see the whole thing'); for (const j of [i - 1, i + 1, i - W, i + W]) if (!m[j] && d[j * 4] > 128) { m[j] = 1; st.push(j); } } if (n < 12) return g.toast('That’s so tiny! Zoom in first');
    let sx = -1, sy = 0; outer: for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (m[Y * W + X]) { sx = X; sy = Y; break outer; } const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let X = sx, Y = sy, dir = 0; const out = [], in_ = (a, b) => a >= 0 && b >= 0 && a < W && b < H && m[b * W + a];
    for (let q = 0; q < 20000; q++) { out.push(X, Y, 0.6); let f = false; for (let i = 0; i < 8; i++) { const nd = (dir + 6 + i) % 8, a = X + D[nd][0], b = Y + D[nd][1]; if (in_(a, b)) { X = a; Y = b; dir = nd; f = true; break; } } if (!f || (X === sx && Y === sy)) break; }
    const b = bboxOf(out), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; for (let i = 0; i < out.length; i += 3) { out[i] = (out[i] + 0.5 + Math.sign(out[i] - cx) * 0.9) / k + v.x; out[i + 1] = (out[i + 1] + 0.5 + Math.sign(out[i + 1] - cy) * 0.9) / k + v.y; }
    const pts = simplify(smoothPath(resample(out, 2.4 / k), 0.1), 0.5 / k, 400); const st2 = this.style('crayon'), scen = { mat: 'scenery', tex: this.o.tex, color: this.o.color, opacity: this.o.opacity, layer: this.o.sceneLayer, width: 6 }; void st2; const s1 = this.make('crayon', pts, { ...scen, str: 1, two: false, fill: true }); return this.commit([s1], 'Fill');
  }
}
// True once nothing of a coloured shape is left to see.
const wiped = (it, cut) => { const b = itemBox(it), N = 14; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = b.x0 + (b.x1 - b.x0) * i / N, y = b.y0 + (b.y1 - b.y0) * j / N; if (!insideFill(it, x, y)) continue; let hitIt = false; for (let k = 0; k < cut.length && !hitIt; k += 3) hitIt = hyp(cut[k] - x, cut[k + 1] - y) < cut[k + 2]; if (!hitIt) return false; } return true; };
const rev = p => { const o = []; for (let i = p.length - 3; i >= 0; i -= 3) o.push(p[i], p[i + 1], p[i + 2]); return o; };
const insideFill = (it, x, y) => { let c = false; const p = it.pts; for (let i = 0, j = p.length - 3; i < p.length; j = i, i += 3) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
function resampleNear(p, b, st) { const o = [p[0], p[1], p[2]]; for (let i = 3; i < p.length; i += 3) { const x0 = p[i - 3], y0 = p[i - 2], x1 = p[i], y1 = p[i + 1]; if (Math.min(x0, x1) <= b.x1 && Math.max(x0, x1) >= b.x0 && Math.min(y0, y1) <= b.y1 && Math.max(y0, y1) >= b.y0) { const n = Math.ceil(hyp(x1 - x0, y1 - y0) / st); for (let k = 1; k < n; k++) o.push(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, p[i - 1] + (p[i + 2] - p[i - 1]) * k / n); } o.push(x1, y1, p[i + 2]); } return o; }
