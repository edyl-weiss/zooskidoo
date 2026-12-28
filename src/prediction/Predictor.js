// "Show Your Work": rides a private copy of the simulation a few seconds ahead. It works in
// small slices, starts over when the page changes, and never touches the live run.
import { DT } from '../config.js'; import { PhysicsEngine } from '../physics/PhysicsEngine.js'; import { isTrack } from '../editor/Document.js'; import { hyp } from '../util.js';
export const HORIZON = 9; // seconds
export class Predictor {
  constructor(g) { this.g = g; this.out = null; this.job = null; this.at = 0; this.trials = 0; }
  items() { // the page as it would be if you let go right now
    const g = this.g, S = g.sel, L = g.doc.physicsItems(), moving = S.xf ? new Set(S.items.filter(i => !i.locked).map(i => i.id)) : null, out = moving ? L.map(i => moving.has(i.id) ? S.apply(i, S.xf) : i) : L.slice(), pv = g.draw.preview; if (pv && isTrack(pv) && pv.pts.length > 9) out.push(pv); if (g.tools.shape) { const s = g.tools.shapeStroke?.(); if (s && isTrack(s)) out.push(s); } return out;
  }
  dirty() { this.want = true; }
  clear() { this.job = this.out = null; this.want = false; }
  begin() {
    const g = this.g, base = g.rec && g.rec.step > 0 && g.state === 'pause' ? g.rec.sim.snapshot() : null, sim = new PhysicsEngine(this.items(), g.doc.p.riders, g.doc.opts); if (base && base.x.length === sim.n && base.broken.every(i => i < sim.segs.length)) sim.restore(base);
    this.job = predict(sim, Math.max(0, g.doc.p.riders.findIndex(r => r.id === g.opt.predRider))); this.want = false;
  }
  tick(ms = 4) {
    const g = this.g; if (!g.opt.predict || g.state === 'play' || g.view !== 'edit') { if (this.out) this.clear(); return; } const now = performance.now(), live = g.draw.preview || g.sel.xf || g.tools.shape; if (live && now - this.at > 110) this.want = true;
    if (this.want || !this.out && !this.job) { this.at = now; this.begin(); } if (!this.job) return; while (performance.now() - now < ms) { const r = this.job.next(); if (r.done) { this.out = r.value; this.job = null; break; } }
  }
}
// Generator: yields every few steps so the caller decides how long to work.
export function* predict(sim, k, secs = HORIZON) {
  const R = sim.riders[k], o = { rider: k, from: sim.S.step, path: [], air: [], lands: [], crash: null, launch: null, finish: null, end: null }; const n = Math.round(secs / DT); let vx = 0, vy = 0, rode = R.S.stroke >= 0 || R.S.landV > 0;
  for (let i = 0; i < n; i++) {
    [vx, vy] = sim.velocity(k); sim.step(); const S = R.S, c = sim.center(k); if (i % 3 === 0) { o.path.push(c[0], c[1]); o.air.push(S.air > 5 ? 1 : 0); }
    if (S.con) rode = true; if (S.air === 14 && !o.launch && rode && S.on) { const v = sim.velocity(k); o.launch = { x: c[0], y: c[1], vx: v[0], vy: v[1], step: S.step - 14 }; }
    for (const e of sim.events) { if (e.rider !== k) continue; if (e.type === 'land' && o.launch && o.lands.length < 5) { const q = R.con, v = hyp(vx, vy) || 1; o.lands.push({ x: e.x, y: e.y, step: e.step, v: Math.round(v), angle: Math.round(Math.asin(Math.min(1, Math.abs(vx * q.nx + vy * q.ny) / v)) * 57.3), hit: Math.round(e.v) }); } if (e.type === 'crash' && !o.crash) o.crash = { x: e.x, y: e.y, step: e.step, why: e.extra }; if (e.type === 'finish') o.finish = { x: e.x, y: e.y, step: e.step }; }
    if (S.lost || S.stuck || (S.crash && S.step - S.crash > 24)) break; if ((i & 7) === 7) yield i;
  }
  o.end = sim.S.step; return o;
}
// Smallest entry speed that gets a sled all the way round this one stroke, by bisection.
export function loopSpeed(stroke) {
  const p = stroke.pts; let turn = 0; for (let i = 6; i < p.length; i += 3) { const a = Math.atan2(p[i - 2] - p[i - 5], p[i - 3] - p[i - 6]), b = Math.atan2(p[i + 1] - p[i - 2], p[i] - p[i - 3]); let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn += d; } if (Math.abs(turn) < 5) return { loop: false };
  const a = Math.atan2(p[4] - p[1], p[3] - p[0]), c = Math.cos(a), s = Math.sin(a), lead = { ...stroke, id: 'lead', mat: 'ice', pts: [p[0] - c * 160, p[1] - s * 160, 0.5, p[0], p[1], 0.5] }; let trials = 0;
  const ok = v => { trials++; const sim = new PhysicsEngine([lead, stroke], { x: p[0] - c * 60 + s * 3, y: p[1] - s * 60 - c * 3, rot: a, vx: v }); for (let i = 0; i < 900; i++) { sim.step(); if (sim.S.crash) return false; if (sim.S.loops) return true; } return false; };
  let hi = 0; for (let v = 200; v <= 2200; v += 200) if (ok(v)) { hi = v; break; } if (!hi) return { loop: true, speed: null, trials }; let lo = Math.max(0, hi - 200); for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; } return { loop: true, speed: Math.ceil(hi / 10) * 10, trials };
}
