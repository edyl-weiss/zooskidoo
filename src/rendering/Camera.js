import { clamp, lerp, hyp } from '../util.js';
export const ZMIN = 0.05, ZMAX = 8;
export class Camera {
  constructor() { this.x = 0; this.y = 0; this.z = 1; this.w = 800; this.h = 600; this.anim = null; this.vx = 0; this.vy = 0; this.sp = 0; this.shake = 0; this.smooth = null; this.inset = null; }
  view(dpr = 1) { return { x: this.x - this.w / 2 / this.z, y: this.y - this.h / 2 / this.z, z: this.z * dpr, w: this.w * dpr, h: this.h * dpr }; }
  toWorld(sx, sy) { return [this.x + (sx - this.w / 2) / this.z, this.y + (sy - this.h / 2) / this.z]; }
  toScreen(x, y) { return [(x - this.x) * this.z + this.w / 2, (y - this.y) * this.z + this.h / 2]; }
  pan(dx, dy) { this.anim = null; this.x -= dx / this.z; this.y -= dy / this.z; }
  zoomAt(sx, sy, f) { this.anim = null; const [wx, wy] = this.toWorld(sx, sy); this.z = clamp(this.z * f, ZMIN, ZMAX); this.x = wx - (sx - this.w / 2) / this.z; this.y = wy - (sy - this.h / 2) / this.z; }
  go(x, y, z, ms = 420) { if (!ms) { this.anim = null; this.x = x; this.y = y; this.z = clamp(z, ZMIN, ZMAX); return; } this.anim = { x0: this.x, y0: this.y, z0: this.z, x, y, z: clamp(z, ZMIN, ZMAX), t: 0, ms }; }
  fit(b, pad = 90, ms = 420, zmax = 1.6) { if (!b || !isFinite(b.x0)) return; const i = this.inset || { l: 0, r: 0, t: 0, b: 0 }; if (this.inset) pad = Math.min(pad, 10); // on a phone the tools cover the edges, so fit into what's left
    const z = Math.min((this.w - pad * 2 - i.l - i.r) / Math.max(40, b.x1 - b.x0), (this.h - pad * 2 - i.t - i.b) / Math.max(40, b.y1 - b.y0), zmax); this.go((b.x0 + b.x1) / 2 + (i.r - i.l) / 2 / z, (b.y0 + b.y1) / 2 + (i.b - i.t) / 2 / z, z, ms); }
  tick(dt) { const a = this.anim; if (!a) return; a.t = Math.min(1, a.t + dt * 1000 / a.ms); const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - (2 - 2 * a.t) ** 2 / 2; this.z = Math.exp(lerp(Math.log(a.z0), Math.log(a.z), e)); this.x = lerp(a.x0, a.x, e); this.y = lerp(a.y0, a.y, e); if (a.t >= 1) this.anim = null; }
  // Looks ahead along a slowly filtered velocity and widens with speed.
  follow(x, y, vx, vy, dt, o = {}) {
    this.anim = null; const sens = o.sens ?? 1, k = 1 - Math.exp(-dt * 2.4 * sens), ks = 1 - Math.exp(-dt * 0.9 * sens); this.vx = lerp(this.vx, vx, k); this.vy = lerp(this.vy, vy, k); this.sp = lerp(this.sp, hyp(vx, vy), ks); const base = o.zoom || 1.25, narrow = clamp(this.w / 1100, 0.55, 1);
    const tz = clamp(base * narrow / (1 + this.sp / 1150), 0.3, 4), look = o.look ?? 0.42, lx = clamp(this.vx * look, -this.w * 0.27 / this.z, this.w * 0.27 / this.z), ly = clamp(this.vy * look * 0.75, -this.h * 0.2 / this.z, this.h * 0.24 / this.z);
    const kp = 1 - Math.exp(-dt * 6.5 * sens), s = this.smooth || (this.smooth = { x: this.x, y: this.y }); this.z = Math.exp(lerp(Math.log(this.z), Math.log(tz), 1 - Math.exp(-dt * 1.3 * sens))); this.x = lerp(this.x, x + lx, kp); this.y = lerp(this.y, y + ly, kp);
  }
  reset() { this.vx = this.vy = this.sp = 0; }
}
