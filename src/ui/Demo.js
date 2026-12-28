// A crayon tip: a tiny live ride, what the crayon does, and how to use it.
import { h } from './dom.js'; import { MATERIALS } from '../config.js'; import { DEMOS } from '../content/demos.js'; import { PhysicsEngine } from '../physics/PhysicsEngine.js'; import { isPhysical } from '../editor/Document.js';
import { Acting } from '../rendering/CharacterRenderer.js'; import { cleanLook } from '../editor/Riders.js'; import { getBuddy } from '../editor/Riders.js'; import { mk } from '../rendering/CrayonRenderer.js'; import { clamp } from '../util.js';
const W = 280, H = 168;
class Demo {
  constructor(g, m) { this.g = g; this.D = DEMOS[m]; this.items = this.D.items(); this.cv = h('canvas', { width: W * 2, height: H * 2, 'aria-hidden': 'true' }); this.look = cleanLook({ animal: getBuddy() }); this.again(); requestAnimationFrame(() => this.run()); }
  again() { this.sim = new PhysicsEngine(this.items.filter(isPhysical), [{ ...this.D.at }]); this.act = new Acting(); this.acc = 0; }
  run() {
    if (this.g.set.reduced) { while (this.sim.S.step < this.D.end * 60) this.sim.step(); return this.paint(0); } let t = performance.now(), seen = false; // reduced motion: one still picture from the middle
    const loop = n => { if (!this.cv.isConnected) { if (seen) return; } else seen = true; requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (n - t) / 1000)); t = n; this.acc += dt; while (this.acc > 1 / 120) { this.acc -= 1 / 120; this.sim.step(); for (const e of this.sim.events) this.act.event(e, this.sim.riders[0].S); } if (this.sim.S.step > this.D.end * 120) this.again(); this.paint(dt); }; requestAnimationFrame(loop);
  }
  paint(dt) {
    const r = this.g.render, x = this.cv.getContext('2d'), [vx, vy, vw, far] = this.D.view, z = W * 2 / vw, cx = clamp(this.sim.center(0)[0] - vw * 0.4, vx, (far || vw) - vw), dark = r.cr.dark; r.cr.dark = false;
    try {
      if (!this.bg) { const w = (far || vw) - vx, c = mk(Math.ceil(w * z), H * 2), q = c.getContext('2d'); q.setTransform(z, 0, 0, z, -vx * z, -vy * z); for (const i of this.items) r.cr.draw(q, i, z, null, i.layer); this.bg = c; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, W * 2, H * 2); x.drawImage(this.bg, (vx - cx) * z, 0); this.act.tick(dt, this.sim, true, null, {}); const P = r.pose(this.sim, 1); x.setTransform(z, 0, 0, z, -cx * z, -vy * z); r.char.draw(x, P.P, P.sc, this.sim.riders[0].S, this.act, z, this.look);
    } finally { r.cr.dark = dark; x.setTransform(1, 0, 0, 1, 0, 0); }
  }
}
export const howTo = (g, m) => { const M = MATERIALS[m]; return h('div.howto', null, new Demo(g, m).cv, h('div', null, h('b', { style: 'color:' + ({ float: '#9a7204', magnet: '#c93f7c', sticky: '#b0560b' }[m] || M.color) }, M.name), h('p', null, M.help), h('p', null, M.how))); };
