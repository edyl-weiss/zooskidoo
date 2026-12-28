// Cover pictures and the little moving preview, made by riding the course for real.
import { mk } from '../rendering/CrayonRenderer.js'; import { PhysicsEngine } from '../physics/PhysicsEngine.js'; import { isPhysical } from '../editor/Document.js'; import { physicsOpts } from '../animation/Animation.js'; import { DT } from '../config.js';
const rest = () => new Promise(r => setTimeout(r));
export async function flipbook(g, p, frames = 12, w = 240, h = 150, tell = () => {}) {
  const make = () => new PhysicsEngine(p.items.filter(isPhysical), p.riders, physicsOpts(p, p.items)), s = make(); let n = 0; const done = () => s.riders.every(r => r.S.finish || r.S.crash || r.S.lost || r.S.stuck); while (n < 120 * 90 && !done()) { s.step(); if ((++n & 511) === 0) await rest(); } const secs = Math.max(1, n * DT), span = Math.min(n + 60, 120 * 14), t = make(), out = mk(w * frames, h), x = out.getContext('2d');
  for (let f = 0; f < frames; f++) { const to = Math.round(span * f / (frames - 1)); while (t.S.step < to) t.step(); const [cx, cy] = t.center(0), W = 620, H = W * h / w; x.drawImage(g.render.still(p, { x0: cx - W * 0.42, y0: cy - H * 0.55, x1: cx + W * 0.58, y1: cy + H * 0.45 }, w, h, { sim: t }), f * w, 0); tell(f + 1, frames); await rest(); }
  return { secs, frames, strip: out.toDataURL('image/jpeg', 0.66) };
}
export function cover(g, p, now) { if (!now) return g.thumb(p, 480, 297).toDataURL('image/jpeg', 0.8); const v = g.cam.view(1), z = v.z; return g.render.still(p, { x0: v.x, y0: v.y, x1: v.x + v.w / z, y1: v.y + v.h / z }, 480, 297, g.rec?.step ? { sim: g.rec.sim } : {}).toDataURL('image/jpeg', 0.8); }
