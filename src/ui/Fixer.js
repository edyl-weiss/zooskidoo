// When a ride goes wrong, one tap takes you to that spot with the rider waiting just before it.
// Draw, press play, and it carries on from there. Also counts tries, so a puzzle knows when to offer a hint.
import { h, icon } from './dom.js'; import { clamp } from '../util.js';
const BACK = 170, NEAR = 330, ENOUGH = 4; // most steps before the spot, how far away that may be, and tries before a hint is offered
export class Fixer {
  constructor(ui) { this.ui = ui; this.g = ui.g; this.last = []; this.bad = []; this.ext = []; this.tries = {}; this.say = h('span'); this.el = h('button.fixit', { hidden: true, onclick: () => this.go() }, icon('crayon', 22), this.say); }
  stuck(c) { return (this.tries[c.id] || 0) >= ENOUGH; }
  clear() { this.done = false; this.ext = []; this.last = []; this.bad = []; this.spot = null; this.el.hidden = true; }
  tick() {
    const g = this.g, R = g.rec; if (g.view !== 'edit' || g.state === 'edit' || !R || g.won || g.recording || this.ui.lesson.on) { if (this.spot || this.last.length) this.clear(); return; } if (g.state !== 'play') return; const s = R.sim, T = R.step; if (T < (this.at || 0)) this.clear(); this.at = T;
    const c = g.challenge, slow = !c || !c.goals.some(q => q.t === 'bell' || q.t === 'feed') && !c.waits; // those wait for a ball to do its thing
    if (c && !this.done && s.riders.every(r => r.S.finish && T > r.S.finish + 180)) { this.done = true; this.failed(); } // got to the flag but not the rest of it
    let open = false, worst = null; for (const { S, k } of s.riders) {
      if (!S.on) continue; const [x, y] = s.center(k), bad = this.bad[k]; if (S.finish) continue; const far = this.rocking(k, x, y, T); if (S.con && !S.crash && !S.lost) this.last[k] = { step: T, x, y: y + 12 };
      if (!bad) { const L = this.last[k] || { step: 0, x: g.doc.p.riders[k].x, y: g.doc.p.riders[k].y }; if (S.crash || (S.stuck && !c?.waits)) this.bad[k] = { step: S.crash || S.stuck, k, x, y: y + 12, t: 'Fix it right here' }; else if (slow && far) this.bad[k] = { step: far.step, k, x: far.x, y: far.y + 12, t: 'Fix it right here' }; else if (S.lost || (T - L.step > 90 && y > s.floor - 2240 && s.velocity(k)[1] > 300)) this.bad[k] = { ...L, k, t: 'Keep drawing from here' }; }
      if (this.bad[k]) { if (!worst || this.bad[k].step > worst.step) worst = this.bad[k]; } else open = true;
    }
    if (open || !worst) { if (open && !this.el.hidden) this.el.hidden = true; return; } if (this.spot) return; this.spot = worst; this.say.textContent = worst.t; this.el.hidden = false; this.failed(); if (c?.story) this.ui.story.missed();
  }
  // Nowhere new for a few seconds, like when it bonks a shut gate and rolls around. Gives back the farthest place it got to.
  rocking(k, x, y, T) { const e = this.ext[k] ||= { x0: x, x1: x, y0: y, y1: y, step: T, x, y }; if (x < e.x0 - 6 || x > e.x1 + 6 || y < e.y0 - 6 || y > e.y1 + 6) { Object.assign(e, { x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y), step: T, x, y }); } return T - e.step > 420 ? e : null; }
  failed() { const c = this.g.challenge; if (!c || this.g.won) return; const n = this.tries[c.id] = (this.tries[c.id] || 0) + 1; if (n % ENOUGH === 0 && !c.peek && !c.quiet) this.g.toast('Psst if you want a hint there’s one on the puzzle card'); this.ui.goals(true); }
  // Pressing stop halfway through a real try counts as a try too
  stopped() { const g = this.g; if (g.challenge && g.state === 'play' && !this.spot && !g.won && g.rec?.step > 240) this.failed(); this.clear(); }
  go() {
    const g = this.g, m = this.spot; if (!m) return; g.keepGhost(); const c = g.cam, i = c.inset || { l: 90, r: 0, t: 40, b: 80 }, w = c.w - i.l - i.r, z = c.inset ? 0.75 : clamp(c.z, 0.75, 1.15), right = w > 480 ? w * 0.1 : 0, near = Math.min(NEAR, (w / 2 - right - 48) / z);
    const P = g.rec.paths[m.k || 0], far = q => { const n = (q >> 2) * 4 - 4; return n >= 0 && Math.abs(P[n] - m.x) + Math.abs(P[n + 1] - m.y) > near; }; let back = m.step - 20; while (back > m.step - BACK && !far(back)) back -= 4; back = Math.max(0, Math.round(back));
    this.clear(); g.won = false; g.render.resetActs(); g.seek(back < 40 ? 0 : back); g.follow = false; g.fixMark = { x: m.x, y: m.y }; c.go(m.x + ((i.r - i.l) / 2 + right) / z, m.y + (i.b - i.t) / 2 / z, z, g.set.reduced ? 0 : 320);
    if (!['crayon', 'line', 'shape', 'prop'].includes(g.tools.tool)) g.tools.set('crayon'); this.ui.refresh(); if (!g.fixTold) { g.fixTold = true; g.toast('Draw it better, then press play and he’ll keep going!'); }
  }
}
