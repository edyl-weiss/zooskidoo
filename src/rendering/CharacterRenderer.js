// Scribble and the cardboard box. Physics gives the skeleton; this adds the animal, a hat and some acting.
import { Sketch, INK } from './Sketch.js';
import { mk } from './CrayonRenderer.js';
import { clamp, lerp, hyp } from '../util.js';
import { BUTT, SHO, HEAD, LH, RH, LF, RF, HAT } from '../physics/Rider.js';
import { SCARF_N } from '../physics/Scarf.js';
import { DEFAULT_LOOK } from '../editor/Riders.js'; import { SPECIES, furOf, shade, animalFace, drawTail, drawBowl } from './Animals.js';

export class Acting { // chooses faces and poses; purely visual
  constructor(k = 0, d = 1) { this.k = k; this.d = d; this.face = 'neutral'; this.hold = 0; this.blink = 0; this.nextBlink = 2; this.up = 0; this.lean = 0; this.squash = 0; this.wob = 0; this.look = [1, 0]; this.idle = null; this.idleT = 4; this.quiet = 0; this.t = 0; }
  say(face, s) { this.face = face; this.hold = s; }
  event(e, S) {
    if (e.type === 'land') { this.squash = Math.min(1, e.v / 420); if (e.extra.air > 1) this.say(e.v > 420 ? 'relieved' : 'happy', 1.3); if (e.v > 260) this.wob = 0.7; }
    if (e.type === 'loop' || e.type === 'flip') this.say('excited', 1.6); if (e.type === 'spring' || e.type === 'cannon') this.say('surprised', 0.9); if (e.type === 'crash') this.say('dizzy', 99); if (e.type === 'finish' || e.type === 'star' || e.type === 'target') this.say('happy', 2); if (e.type === 'portal') this.say('confused', 1.2); if (e.type === 'knock' && e.v > 250) this.wob = 0.5; if (e.type === 'break') this.say('surprised', 0.7);
  }
  tick(dt, sim, playing, cursor, o) {
    this.t += dt; const S = sim.riders[this.k].S, [vx, vy] = sim.velocity(this.k), v = hyp(vx, vy), an = sim.angle(this.k), c = Math.cos(an), s = Math.sin(an), along = (vx * c + vy * s) * this.d; const acc = clamp((along - (this.pv ?? along)) / Math.max(dt, 0.004), -2200, 2200); this.pv = along; const k = 1 - Math.exp(-dt * 6);
    this.squash *= Math.exp(-dt * 5); this.wob *= Math.exp(-dt * 1.6); this.blink = Math.max(0, this.blink - dt); if ((this.nextBlink -= dt) < 0) { this.blink = 0.13; this.nextBlink = 2 + Math.abs(Math.sin(this.t * 91)) * 4; }
    if (playing && !S.crash && S.on) {
      this.quiet = 0; this.idle = null; this.lean = lerp(this.lean, clamp(acc / 900, -1, 1), k * 0.7); this.up = lerp(this.up, S.air > 45 ? clamp((S.air - 45) / 60, 0, 1) : 0, k);
      if ((this.hold -= dt) < 0) this.face = S.air > 150 && vy > 500 ? 'nervous' : S.air > 60 ? 'excited' : v > 1100 ? 'surprised' : v > 480 ? 'happy' : 'neutral'; this.look = [1, clamp(vy / 700, -0.6, 0.8)];
    } else if (S.crash) { this.up = lerp(this.up, 0, k); this.face = this.hold > 90 || S.step - S.crash < 700 ? 'dizzy' : 'confused'; }
    else {
      this.up = lerp(this.up, 0, k); this.lean = lerp(this.lean, 0, k); this.quiet += dt; if (S.step === 0 || !S.on) this.idleTick(dt, cursor, sim, o); else if ((this.hold -= dt) < 0) this.face = 'neutral';
    }
  }
  idleTick(dt, cursor, sim, o = {}) {
    this.hold = 0; this.face = this.quiet > 70 ? 'sleepy' : o.steep ? 'nervous' : 'neutral'; const hx = sim.x[sim.riders[this.k].o + HEAD], hy = sim.y[sim.riders[this.k].o + HEAD]; if (cursor && !this.idle) { const dx = cursor[0] - hx, dy = cursor[1] - hy, d = hyp(dx, dy) || 1; this.look = [lerp(this.look[0], dx / d * this.d, 0.08), lerp(this.look[1], dy / d, 0.08)]; }
    if (o.still) return; if (this.idle) { this.idle.t += dt; if (this.idle.t > this.idle.d) { this.idle = null; this.idleT = 5 + Math.abs(Math.sin(this.t * 37)) * 6; } return; }
    if ((this.idleT -= dt) < 0) { const r = Math.abs(Math.sin(this.t * 53.7)), L = ['around', 'hat', 'feet', 'rub', 'examine']; this.idle = { n: this.quiet > 24 && r > 0.4 ? 'wave' : L[(r * 997 | 0) % 5], t: 0, d: 2.2 }; if (this.idle.n === 'wave') this.quiet = 30; }
  }
}
const joint = (ax, ay, bx, by, l, dir) => { const dx = bx - ax, dy = by - ay, d = Math.min(hyp(dx, dy), l * 2 - 0.1) || 0.1, h = Math.sqrt(Math.max(0, l * l - d * d / 4)); return [(ax + bx) / 2 - dy / d * h * dir, (ay + by) / 2 + dx / d * h * dir]; };

export class CharacterRenderer {
  constructor(cr) { this.cr = cr; this.sp = new Map(); this.keys = new WeakMap(); this.names = new Map(); }
  clear() { this.sp.clear(); }
  key(L) { let k = this.keys.get(L); if (!k) { const j = JSON.stringify(L); k = this.names.get(j); if (!k) this.names.set(j, k = 'L' + this.names.size + '|'); this.keys.set(L, k); } return k; }
  sprite(n, z, f, R = 44) { const L = Math.max(0, Math.min(4, Math.ceil(Math.log2(z)))), key = this.K + n + L; let s = this.sp.get(key); if (s) return s; const k = 2 ** L, c = mk(R * 2 * k, R * 2 * k), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, R * k, R * k); const q = new Sketch(x, this.cr, n.length * 5); f(q); s = { c, R }; this.sp.set(key, s); if (this.sp.size > 420) this.sp.delete(this.sp.keys().next().value); return s; }
  stamp(ctx, n, z, x, y, a, f, sx = 1) { const s = this.sprite(n, z, f); ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (sx !== 1) ctx.scale(sx, 1); ctx.drawImage(s.c, -s.R, -s.R, s.R * 2, s.R * 2); ctx.restore(); }
  // The box is drawn in two halves so somebody can sit in it.
  boxAt(P) { return [Math.atan2(P[2][1] - P[0][1], P[2][0] - P[0][0]), (P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]; }
  boxBack(ctx, P, z) { const [a, x, y] = this.boxAt(P); this.stamp(ctx, 'boxb', z, x, y, a, k => { const c = this.L.boxC; k.shape(k.poly([-26, -21, 27, -18.6, 27, 1, -24, 1], true, 0.4), shade(c, -0.42), 1.3, { gap: 3 }); k.shape(k.poly([-25, -21, -33.5, -27, -35, -23, -25.4, -16.4], true, 0.4), shade(c, 0.12), 1.3, { gap: 2.4 }); }); }
  boxFront(ctx, P, z) {
    const [a, x, y] = this.boxAt(P), L = this.L; this.stamp(ctx, 'boxf', z, x, y, a, k => {
      const c = L.boxC, d = L.decoC, w = k.poly([-25.6, -19, 27, -16, 26.4, 2, -23.4, 2], true, 0.5); k.shape(k.poly([26.4, -16.4, 34.6, -24, 37.6, -20.6, 27.4, -9.6], true, 0.4), shade(c, 0.12), 1.3, { gap: 2.4 }); k.fill(w, c, { hatch: 0.03, gap: 2.8 }); k.pen([-24.6, -17.2, 26.4, -14.4], shade(c, -0.25), 0.8); k.pen([-23, 0.4, 26, 0.4], shade(c, -0.35), 1.5);
      const st = (X, Y, r) => { const p = []; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.44 : r, t = i * Math.PI / 5 - 1.57; p.push(X + Math.cos(t) * q, Y + Math.sin(t) * q); } k.shape(k.poly(p, true, 0.2), d, 0.8, { hatch: 0 }); };
      if (L.deco === 'stars') { st(-13, -7.6, 5.4); st(1.4, -7, 6.2); st(15.6, -6.4, 5.2); } if (L.deco === 'stripes') { k.pen([-24, -12, 26, -9.6], d, 2.6); k.pen([-23.6, -6, 26, -4], d, 2.6); } if (L.deco === 'flames') k.shape(k.poly([26, -13, 8, -13.4, 14, -10, -5, -10.6, 3, -7, -14, -5.4, 4, -3.2, 26, -2], true, 0.4), d, 1, { hatch: 0 }); if (L.deco === 'hearts') for (const X of [-13, 1, 15]) k.shape(k.curve([X, -2.6, X - 5, -7.4, X - 3, -11, X, -8.6, X + 3, -11, X + 5, -7.4, X, -2.6], 0.2), d, 0.9, { hatch: 0 }); if (L.deco === 'dots') for (const X of [-17, -8, 1, 10, 19]) k.shape(k.blob(X, -7.4 + (X % 2 ? 1.6 : -1.6), 2.8), d, 0.8, { hatch: 0 });
      k.line(w, INK, 1.5, { pencil: true });
    });
  }
  // Bent through the joint. Drawn along its own length, so the crayon goes with the arm and never slides about on it.
  limb(k, a, j, b, w, col, n) { const c = k.c, t = Math.atan2(b[1] - a[1], b[0] - a[0]), cs = Math.cos(t), sn = Math.sin(t), L = ([x, y]) => [(x - a[0]) * cs + (y - a[1]) * sn, -(x - a[0]) * sn + (y - a[1]) * cs], J = L(j), E = L(b), p = []; for (let i = 0; i <= 8; i++) { const u = i / 8, v = 1 - u; p.push([2 * u * v * J[0] + u * u * E[0], 2 * u * v * J[1] + u * u * E[1]]); } c.save(); c.translate(...a); c.rotate(t); k.n = n; k.shape(k.noodle(p, u => (w + 0.9) / 2 * Math.min(1, 0.8 + u * 3), 0.42, 0, 1, true, true), col, 1.35, { gap: 2.3, hatch: 1.1, box: [-34, -34, 34, 34] }); c.restore(); }
  // Faces keep their own ink on dark paper, because fur is still pale there
  face(ctx, z, n, x, y, f, raw = true) { this.stamp(ctx, n, z, x, y, 0, q => { q.raw = raw; f(q); }); }
  hat(ctx, z, x, y, a) {
    const L = this.L; if (L.hat === 'none') return; this.stamp(ctx, 'hat', z, x, y, a, k => {
      const c = L.hatC, dk = shade(c, -0.22), lt = shade(c, 0.35); switch (L.hat) {
        case 'cap': k.shape(k.curve([-9.4, 3, -8.6, -5, 0, -9, 8, -5.6, 9, 3], 0.2), c, 1.3, { gap: 2.4 }); k.shape(k.poly([4, 1.2, 17, 2.2, 17.4, 4.6, 3, 4.4], true, 0.3), dk, 1.2, { hatch: 0 }); k.fill(k.blob(0, -9, 1.4), dk, { hatch: 0 }); break;
        case 'party': k.shape(k.poly([-8, 3, 0.6, -20, 9, 3], true, 0.4), c, 1.3, { gap: 2.4 }); for (const [u, v] of [[-3, -1], [3, -3], [0, -9]]) k.fill(k.blob(u, v, 1.5), '#ffffff', { hatch: 0 }); k.shape(k.blob(0.6, -21, 3, 3, 0.2), '#fff6dc', 1, { hatch: 0 }); break;
        case 'crown': k.shape(k.poly([-9, 3, -10, -9, -4.6, -4, 0, -12, 4.6, -4, 10, -9, 9, 3], true, 0.3), c, 1.3, { gap: 2.4 }); k.fill(k.blob(0, -1.4, 1.7), '#d8322c', { hatch: 0 }); break;
        case 'bucket': k.shape(k.poly([-7.4, 1, -9.4, -13, 9.4, -13, 7.4, 1], true, 0.3), c, 1.3, { hatch: 1.5, gap: 2.4 }); k.pen([-9.8, -12.6, 9.8, -12.6], dk, 2); k.line(k.blob(0, 0, 9.4, 11, 0.02, 0.3, 2.84), '#8d929c', 1); break;
        case 'helmet': k.shape(k.curve([-11, 5, -11.6, -3, -7, -10, 0, -12, 7, -10, 11.4, -3, 10.6, 5], 0.2), c, 1.4, { gap: 2.4 }); k.pen([0, -12, 0, 1], lt, 2.4); k.line(k.curve([-10.6, 5, -7, 13, 0, 15]), '#4a4852', 1.1); break;
        default: { const q = k.curve([-9, 4, -9.4, -2, -6, -8, 0, -10, 6, -8, 9.4, -2, 9, 4], 0.2); k.fill(q, c, { hatch: 1.3, gap: 2.2 }); k.line(q, INK, 1.3); for (const u of [-5, 0, 5]) k.pen([u, 1, u * 0.75, -8], dk, 0.9); k.shape(k.poly([-10.4, 1, 10.4, 1, 10.2, 5.4, -10.2, 5.4], true, 0.3), lt, 1.2, { hatch: 1.57, gap: 2 }); k.shape(k.blob(0.5, -12.5, 4.4, 4.2, 0.12), '#fff6dc', 1.2, { hatch: 0.5, gap: 2 }); }
      } });
  }
  headAcc(ctx, z, H, ha, act) { const a = act.shades ? 'shades' : this.L.acc; if (a === 'none') return; ctx.save(); ctx.translate(...H); ctx.rotate(ha); ctx.scale(1.3, 1.3); this.stamp(ctx, 'acc-' + a, z, 0, 0, 0, k => { const c = this.L.accC; if (a === 'glasses') { k.line(k.blob(-3.1, -1, 3.7, 3.8, 0.02), c, 1.4); k.line(k.blob(5.9, -1, 3.5, 3.8, 0.02), c, 1.4); k.pen([0.6, -1.4, 2.4, -1.4], c, 1.3); k.pen([-6.8, -1.4, -10, -2], c, 1.2); } if (a === 'shades') { k.shape(k.curve([-7, -3.8, 0.8, -3.8, 0.4, 1.4, -3, 2.8, -6.6, 1.4, -7, -3.8], 0.1), INK, 1, { hatch: 0 }); k.shape(k.curve([2.4, -3.8, 9.8, -3.8, 9.2, 1.4, 6, 2.8, 2.8, 1.4, 2.4, -3.8], 0.1), INK, 1, { hatch: 0 }); k.pen([-10, -3.4, 9.8, -3.6], INK, 1.5); } if (a === 'bow') { k.shape(k.poly([-8, -9, -15, -13.6, -14.6, -4.4], true, 0.4), c, 1.1, { hatch: 0 }); k.shape(k.poly([-8, -9, -1, -13.4, -1.6, -4.8], true, 0.4), c, 1.1, { hatch: 0 }); k.shape(k.blob(-8, -9, 2), c, 1, { hatch: 0 }); } }); ctx.restore(); }
  // P: interpolated points, sc: scarf points, d: facing. A left-facing rider is drawn in a mirrored page.
  draw(ctx, P, sc, S, act, z, look, d = 1) {
    this.L = look || DEFAULT_LOOK; this.K = this.key(this.L); if (d < 0) { ctx.save(); ctx.scale(-1, 1); const f = p => [-p[0], p[1]]; this.body(ctx, P.map(f), sc.map(f), S, act, z); ctx.restore(); } else this.body(ctx, P, sc, S, act, z);
  }
  body(ctx, P, sc, S, act, z) {
    const L = this.L, k = new Sketch(ctx, this.cr, 4), crashed = !!S.crash, sa = Math.atan2(P[2][1] - P[0][1], P[2][0] - P[0][0]), up = [Math.sin(sa), -Math.cos(sa)], fw = [Math.cos(sa), Math.sin(sa)]; const W = (o, f, u) => [o[0] + fw[0] * f + up[0] * u, o[1] + fw[1] * f + up[1] * u];
    let B = P[BUTT], H = P[HEAD], N = P[SHO], lh = P[LH], rh = P[RH], lf = P[LF], rf = P[RF]; ctx.lineJoin = 'round';
    if (!crashed) {
      const dip = act.squash * 6 + S.duck * 2, ln = act.lean * 5 + (act.wob ? Math.sin(act.t * 17) * act.wob * 4 : 0), I = act.idle, bob = S.step === 0 || !S.on ? Math.sin(act.t * 2) * 0.35 : 0; B = W(B, 0, -act.squash * 1.5); N = W(N, ln * 0.7, -dip + bob); H = W(H, ln, -dip * 1.15 + bob);
      if (S.duck > 0.05) { N = W(N, S.duck * 7, 0); H = W(H, S.duck * 11, 0); }
      const u = act.up; if (u > 0.01) { const w = Math.sin(act.t * 13) * 2.4 * u; lh = [lerp(lh[0], W(N, -9, 19 + w)[0], u), lerp(lh[1], W(N, -9, 19 + w)[1], u)]; rh = [lerp(rh[0], W(N, 15, 17 - w)[0], u), lerp(rh[1], W(N, 15, 17 - w)[1], u)]; }
      if (I) { const e = Math.sin(clamp(I.t / I.d, 0, 1) * Math.PI), m = (p, q) => [lerp(p[0], q[0], Math.min(1, e * 1.6)), lerp(p[1], q[1], Math.min(1, e * 1.6))]; if (I.n === 'wave') rh = m(rh, W(N, 13 + Math.sin(I.t * 11) * 4, 19)); if (I.n === 'hat') { rh = m(rh, W(H, 9, 7)); lh = m(lh, W(H, -7, 8)); } if (I.n === 'rub') { const w = Math.sin(I.t * 16) * 1.6; lh = m(lh, W(N, 12 + w, -8)); rh = m(rh, W(N, 14 - w, -10)); } if (I.n === 'feet') { lf = W(lf, Math.sin(I.t * 6) * 3 * e, Math.abs(Math.sin(I.t * 6)) * 2.5); rf = W(rf, Math.sin(I.t * 6 + 2) * 3 * e, Math.abs(Math.cos(I.t * 6)) * 2.5); } if (I.n === 'examine') { H = W(H, 4 * e, -2 * e); N = W(N, 2.4 * e, -1 * e); } if (I.n === 'doodle') { rh = m(rh, W(N, 21 + Math.cos(I.t * 9) * 3, -14 + Math.sin(I.t * 9) * 3)); H = W(H, 3 * e, -1 * e); } }
    }
    const kind = L.animal, A = SPECIES[kind], fur = furOf(L), ta = Math.atan2(N[1] - B[1], N[0] - B[0]) + Math.PI / 2, ha = Math.atan2(H[1] - N[1], H[0] - N[0]) + Math.PI / 2, len = hyp(N[0] - B[0], N[1] - B[1]); H = [lerp(N[0], H[0], 0.82), lerp(N[1], H[1], 0.82)]; // a big head sitting low looks cuter
    const O = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], hatAt = (h, a, up2) => { if (L.hat === 'none') return; if (S.hat) this.hat(ctx, z, P[HAT][0], P[HAT][1], S.step * 0.02 % 6.28); else this.hat(ctx, z, h[0] + Math.sin(a) * up2, h[1] - Math.cos(a) * up2, a - 0.1 + (act.idle?.n === 'hat' ? Math.sin(act.idle.t * 9) * 0.12 : 0)); };
    if (A.tail) this.tail(ctx, sc, crashed ? [B[0] - Math.cos(ta) * 8, B[1] - Math.sin(ta) * 8] : W(O, -23, 17), crashed ? ta : sa, A.tail, A.tail.color || fur, act);
    this.boxBack(ctx, P, z); if (crashed) this.boxFront(ctx, P, z);
    if (kind === 'fish') { const C = [lerp(B[0], H[0], 0.6), lerp(B[1], H[1], 0.6)], tilt = (ta + ha) / 2; drawBowl(k, (n, x, y, f) => this.face(ctx, z, n, x, y, f, n.startsWith('fishe') || n.startsWith('fishl')), C, 16.5, tilt, act, fur, crashed); const a = act.shades ? 'shades' : L.acc; if (a !== 'none') this.headAcc(ctx, z, [C[0] - 2.6, C[1] + 2.4], tilt * 0.6, act); hatAt(C, tilt, 17.5); }
    else {
      const paw = shade(A.paw, 0), arm = (h, back) => { if (kind === 'bird') { const a = Math.atan2(h[1] - N[1], h[0] - N[0]); return this.stamp(ctx, back ? 'wingb' : 'wing', z, N[0], N[1] + 3, a, q => q.shape(q.curve([-3, -5, 9, -6.4, 21, -1, 16, 2.4, 11, 6, 3, 6.4, -4, 3, -3, -5], 0.3), shade(fur, back ? -0.28 : -0.12), 1.3, { gap: 2.4 }), clamp(hyp(h[0] - N[0], h[1] - N[1]) / 24, 0.6, 1.1)); } this.limb(k, [N[0], N[1] + 2], joint(N[0], N[1] + 2, ...h, 12.5, -1), h, 5.4, back ? shade(fur, -0.2) : fur, back ? 20 : 24); this.stamp(ctx, back ? 'pawb' : 'paw', z, h[0], h[1], ta, q => q.shape(q.blob(0, 0, 4.3, 3.9, 0.05), paw, 1.2, { gap: 2 })); };
      if (crashed) for (const f of [lf, rf]) { this.limb(k, B, joint(...B, ...f, 13.5, 1), f, kind === 'bird' ? 2 : 6, kind === 'bird' ? A.paw : fur, f === lf ? 28 : 32); this.stamp(ctx, 'foot', z, f[0], f[1], ta, q => q.shape(q.blob(1, 0, 5, 3.8, 0.05), paw, 1.2, { gap: 2 })); }
      arm(lh, true); const sy = clamp(len / 20, 0.6, 1.15); ctx.save(); ctx.translate(...B); ctx.rotate(ta); ctx.scale(1 + (1 - sy) * 0.4, sy); this.stamp(ctx, 'tum', z, 0, 0, 0, q => { q.shape(q.curve([-9, 6, -11.6, -4, -8.4, -18, 0, -23, 8.4, -18, 12, -4, 9.6, 6, 0, 8, -9, 6], 0.3), fur, 1.5, { gap: 2.8 }); q.fill(q.blob(3, -6, 6.8, 11, 0.04), A.light, { hatch: 0 }); }); ctx.restore();
      const ear = (x, y, m, n) => this.stamp(ctx, n, z, H[0] + Math.cos(ha) * x - Math.sin(ha) * y, H[1] + Math.sin(ha) * x + Math.cos(ha) * y, ha + m * (0.2 + act.up * 0.9 + clamp(Math.abs(act.pv || 0) / 1500, 0, 0.6)) + Math.sin(act.t * 15) * 0.09 * act.up, q => A.ear(q, fur));
      if (A.ear) ear(11, -6, -0.5, 'earb'); this.stamp(ctx, 'ahead', z, H[0], H[1], ha, q => A.head(q, fur)); ctx.save(); ctx.translate(...H); ctx.rotate(ha); animalFace((n, x, y, f) => this.face(ctx, z, n, x, y, f), act, A, kind); ctx.restore(); if (A.ear) ear(-10.5, -6, 1, 'ear');
      this.headAcc(ctx, z, H, ha, act); hatAt(H, ha, kind === 'mouse' ? 11 : 12); if (!crashed) this.boxFront(ctx, P, z); arm(rh, false);
    }
    if (kind === 'fish' && !crashed) this.boxFront(ctx, P, z);
    if (crashed) { const t = act.t * 3, X = H[0], Y = H[1] - 15; for (let i = 0; i < 4; i++) { const a = t + i * 1.57, x = X + Math.cos(a) * 15, y = Y + Math.sin(a) * 4.5; this.stamp(ctx, 'dizzy', z, x, y, a * 0.3, q => { const p = []; for (let j = 0; j < 10; j++) { const r = j % 2 ? 1.8 : 4.1, b = j * Math.PI / 5 - 1.57; p.push(Math.cos(b) * r, Math.sin(b) * r); } q.shape(q.poly(p, true, 0.25), '#f6cb2b', 1, { hatch: 0 }); }); } }
  }
  // Curls up when nothing is happening, streams out behind when the box is moving. The physics chain does the streaming.
  tail(ctx, sc, T, sa, A, col, act) { const m = clamp((Math.abs(act.pv || 0) - 60) / 320, 0, 0.85), c = Math.cos(sa), s = Math.sin(sa), wag = (A.wag && m < 0.5 ? Math.sin(act.t * 11) * 0.42 : Math.sin(act.t * 2.2) * 0.1), pts = []; for (let i = 0; i < SCARF_N; i++) { const t = i / (SCARF_N - 1), [rx, ru] = A.rest(t), a = wag * t, x = rx * Math.cos(a) - ru * Math.sin(a), u = rx * Math.sin(a) + ru * Math.cos(a); pts.push([T[0] + lerp(c * x + s * u, (sc[i][0] - sc[0][0]) * A.len, m), T[1] + lerp(s * x - c * u, (sc[i][1] - sc[0][1]) * A.len, m)]); } drawTail(new Sketch(ctx, this.cr, 4), pts, A, col, sa); }
}
