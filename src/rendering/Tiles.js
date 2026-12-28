// Level-of-detail tile cache for one drawing layer.
import { mk } from './CrayonRenderer.js';
import { hit } from '../util.js';
import { itemBox } from '../editor/Document.js';
// Doodles that never move are baked into the page together with the wax, in drawing order.
export const BAKED = new Set(['tree', 'pine', 'house', 'school', 'mountain', 'arrow', 'crumbs', 'note']);
const T = 512;
export class Tiles {
  constructor(crayon, id, props) { this.cr = crayon; this.id = id; this.props = props; this.t = new Map(); this.items = []; this.clock = 0; this.max = 150; }
  setItems(list) { this.items = list; }
  clear() { this.t.clear(); }
  level(scale) { return Math.max(-6, Math.min(3, Math.ceil(Math.log2(scale) - 0.15))); }
  dirty(box) { if (!box) return this.clear(); for (const [k, t] of this.t) if (hit(t.b, box)) { t.bad = true; if (!t.vis) this.t.delete(k); } }
  // New stroke on top: paint straight into every cached tile it touches.
  box(s) { return s.kind === 'prop' ? itemBox(s) : this.cr.build(s).bbox; }
  stamp(s) { const b = this.box(s); for (const t of this.t.values()) if (!t.bad && hit(t.b, b)) { if (t.empty) this.alloc(t); this.paint(t, [s]); } }
  alloc(t) { t.c = mk(T, T); t.x = t.c.getContext('2d'); t.empty = false; }
  paint(t, list) { const x = t.x, s = t.s; x.setTransform(s, 0, 0, s, -t.b.x0 * s, -t.b.y0 * s); for (const q of list) if (q.kind === 'prop') { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; this.props.draw(x, q, s, 0, null, {}); } else this.cr.draw(x, q, s, t.b, this.id); }
  render(t, hidden) {
    const list = []; for (const s of this.items) if (!(hidden && hidden.has(s.id)) && hit(this.box(s), t.b)) list.push(s);
    t.bad = false; if (!list.length) { t.empty = true; t.c = t.x = null; return; } if (!t.c) this.alloc(t); else { t.x.setTransform(1, 0, 0, 1, 0, 0); t.x.clearRect(0, 0, T, T); t.empty = false; } this.paint(t, list);
  }
  get(L, tx, ty) { const k = L + '|' + tx + '|' + ty; let t = this.t.get(k); if (!t) { const s = 2 ** L, w = T / s; t = { s, bad: true, fresh: true, empty: true, c: null, b: { x0: tx * w, y0: ty * w, x1: tx * w + w, y1: ty * w + w } }; this.t.set(k, t); } t.used = this.clock; return t; }
  // view: {x,y (top-left world), z (device px per world unit), w, h}
  draw(ctx, v, budget, hidden, op) {
    if (!this.items.length) return true; this.clock++; const L = this.level(v.z), s = 2 ** L, w = T / s, x0 = Math.floor(v.x / w), x1 = Math.floor((v.x + v.w / v.z) / w), y0 = Math.floor(v.y / w), y1 = Math.floor((v.y + v.h / v.z) / w); let done = true; const start = performance.now();
    for (const t of this.t.values()) t.vis = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; const k = v.z / s;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = this.get(L, tx, ty); t.vis = true; if (t.bad) { if (!t.fresh || performance.now() - start < budget) { this.render(t, hidden); t.fresh = false; } else { done = false; this.fallback(ctx, v, L, t); continue; } }
      if (t.c) { const X = Math.round((t.b.x0 - v.x) * v.z), Y = Math.round((t.b.y0 - v.y) * v.z), X2 = Math.round((t.b.x1 - v.x) * v.z), Y2 = Math.round((t.b.y1 - v.y) * v.z); ctx.drawImage(t.c, X, Y, X2 - X, Y2 - Y); }
    }
    ctx.globalCompositeOperation = 'source-over'; if (this.t.size > this.max) this.evict(); return done;
  }
  fallback(ctx, v, L, t) { for (let d = 1; d < 4; d++) { const s = 2 ** (L - d), w = T / s, tx = Math.floor((t.b.x0 + 1) / w), ty = Math.floor((t.b.y0 + 1) / w), p = this.t.get((L - d) + '|' + tx + '|' + ty); if (p && !p.bad) { if (p.c) { const f = p.s; ctx.drawImage(p.c, (t.b.x0 - p.b.x0) * f, (t.b.y0 - p.b.y0) * f, (t.b.x1 - t.b.x0) * f, (t.b.y1 - t.b.y0) * f, (t.b.x0 - v.x) * v.z, (t.b.y0 - v.y) * v.z, (t.b.x1 - t.b.x0) * v.z, (t.b.y1 - t.b.y0) * v.z); } return; } } }
  evict() { const a = [...this.t.entries()].filter(e => !e[1].vis).sort((p, q) => p[1].used - q[1].used); for (let i = 0; i < a.length && this.t.size > this.max * 0.75; i++) this.t.delete(a[i][0]); }
}
