// Deterministic fixed-step simulation. Everything that moves is a set of points joined by
// distance constraints; every step reads only the stored state, so state + track = future.
import { DT, GRAVITY, MAX_SPEED, MU, BOUNCE, MATERIALS } from '../config.js';
import { hyp, clamp, mulberry } from '../util.js';
import { SpatialHash } from './SpatialHash.js';
import { SLED_PTS, SLED_RODS, SLED_EDGES } from './Sled.js';
import { RIDER_PTS, BODY, BINDS, BUTT, SHO, HEAD, HAT, N_VEH } from './Rider.js';
import { RAG, crashSpeed, HEAD_CRASH, TORSO_CRASH } from './Ragdoll.js';
import { initScarf, stepScarf, shiftScarf } from './Scarf.js';
import { addPath, sweep, side } from './Collision.js';
import { buildProp, PROPS, isDecor } from './Props.js';

const ITER = 10, G = GRAVITY * DT * DT, VMAX = MAX_SPEED * DT, DRAG = 1.0e-4 / DT * DT, RIDE_WINDOW = 170;
const REST = [...SLED_PTS, ...RIDER_PTS];
const C_ROCKET = 1, C_STICKY = 2, C_SPRING = 3, C_FLOAT = 5, C_MAGNET = 6, C_BREAK = 7;

// Collects collision segments for a page. Kept separate so the editor can preview them.
export function collectSegments(items) {
  const segs = []; let n = 0;
  for (const it of items) {
    if (it.kind === 'stroke' && it.mat && it.mat !== 'scenery' && it.pts.length >= 6) addPath(segs, it.pts, 3, MATERIALS[it.mat].code, it.str ?? 1, it.two, n++, null, hyp(it.pts[0] - it.pts[it.pts.length - 3], it.pts[1] - it.pts[it.pts.length - 2]) < 1);
  }
  return segs;
}

// How firmly the box levels itself: K pulls it flat, C stops it wobbling
const AIR_K = 60, AIR_C = 13, FLIP_SPIN = 4.2, FLIP_RATE = 6.6, SET_K = 220, SET_C = 14;
// The story's dog needs this many steps to stand up, and sits down again after this many
export const CUE_UP = 96, CUE_DOWN = 330;
// An elevator waits, goes up, tips its floor so you roll out, and comes back down. Gives [height, tilt].
// On the way down it is only a picture (`seen`), so nobody waiting underneath gets squashed.
export function liftAt(p, t, seen) { const H = p.range ?? 400, up = H / 280, wait = 4.6, top = 2.8, down = H / 420, L = wait + up + top + down; t = Math.max(0, t) % L; const s = u => u * u * (3 - 2 * u); if (t < wait) return [0, 0]; if ((t -= wait) < up) return [H * s(t / up), 0]; if ((t -= up) < top) return [H, 0.36 * s(Math.min(1, t / 0.7)) * (t > top - 0.4 ? s((top - t) / 0.4) : 1)]; return [seen ? H * (1 - s((t - top) / down)) : 0, 0]; }
export class PhysicsEngine {
  // riders: one start object, or a list. opts: pileup, trigs (animation triggers to watch)
  constructor(items, riders, opts = {}) {
    this.starts = (Array.isArray(riders) ? riders : [riders]).map((r, k) => ({ x: 0, y: 0, vx: 40, face: 1, delay: 0, wait: 'time', id: 'r' + k, ...r })); this.start = this.starts[0]; this.opts = opts; this.trigs = opts.trigs || [];
    this.nr = this.starts.length; this.nv = this.nr * N_VEH; this.nb = this.nr * 2;
    this.segs = collectSegments(items); this.hash = new SpatialHash();
    this.X = []; this.Y = []; this.W = []; this.R = []; this.body = []; this.rods = []; this.edges = []; this.bodies = []; this.props = [];
    this.events = []; this.hasMagnet = false;
    this.buildVehicle(); this.buildProps(items.filter(i => i.kind === 'prop' && !isDecor(i.type)));
    this.hash.build(this.segs); this.hasMagnet = this.segs.some(s => s.mat === C_MAGNET);
    const n = this.n = this.X.length;
    this.x = new Float64Array(n); this.y = new Float64Array(n); this.ox = new Float64Array(n); this.oy = new Float64Array(n); this.rx = new Float64Array(n); this.ry = new Float64Array(n);
    this.w = new Float64Array(n); this.r = Float64Array.from(this.R); this.rot = new Float64Array(n); this.vn = new Float64Array(n); this.cand = Array.from({ length: n }, () => []);
    this.brokenSet = new Uint8Array(this.segs.length); this.pairs = [];
    this.reset();
  }
  // ---- building ----
  addPt(x, y, m, r, body) { this.X.push(x); this.Y.push(y); this.W.push(m ? 1 / m : 0); this.R.push(r); this.body.push(body); return this.X.length - 1; }
  buildVehicle() {
    this.riders = this.starts.map((s, k) => { const o = k * N_VEH, d = s.face < 0 ? -1 : 1, c = Math.cos(s.rot || 0), n = Math.sin(s.rot || 0); REST.forEach((p, i) => this.addPt(s.x + p[0] * d * c - p[1] * n, s.y + p[0] * d * n + p[1] * c, p[2], p[3], k * 2 + (i < 5 ? 0 : 1)));
    const R = (a, b, k, t, f, l) => ({ a: a + o, b: b + o, k, t, f, len: l ?? hyp(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1]) });
    const sledRods = SLED_RODS.map(([a, b]) => R(a, b, 1, 0, 1)); const bodyRods = BODY.map(c => R(...c));
    const bindRods = BINDS.map(c => R(...c)); const ragRods = RAG.map(([a, b, k, t, l]) => R(a, b, k, t, 1, l));
    for (const [a, b] of SLED_EDGES) this.edges.push({ a: a + o, b: b + o, r: 2, body: k * 2 });
    this.edges.push({ a: BUTT + o, b: HEAD + o, r: 5, body: k * 2 + 1 });
    this.bodies.push([o, o + 5], [o + 5, o + N_VEH]); return { k, o, d, st: s, sledRods, bodyRods, bindRods, ragRods, S: null, con: null }; });
  }
  buildProps(list) {
    list.forEach((p, k) => {
      const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), z = p.size || 1, body = this.bodies.length, first = this.X.length, seg0 = this.segs.length;
      const T = (x, y) => [p.x + (x * c - y * s) * z, p.y + (x * s + y * c) * z], self = this;
      const rec = { p, k, first, last: first, seg0, seg1: seg0, body, w0: null };
      buildProp({
        s: z,
        pt(x, y, m, r) { const q = T(x, y); return self.addPt(q[0], q[1], m * z * z, r * z, body); },
        rod(a, b, kk, t = 0, l) { self.rods.push({ a, b, k: kk, t, f: 1, len: l ?? hyp(self.X[a] - self.X[b], self.Y[a] - self.Y[b]) }); },
        edge(a, b, r) { self.edges.push({ a, b, r: r * z, body }); },
        seg(x1, y1, x2, y2, mat, str = 1, two = 0) { addPath(self.segs, [...T(x1, y1), ...T(x2, y2)], 2, mat, str, two, -1 - k, k); },
        poly(q, mat, str = 1) { const f = []; for (const v of q) f.push(...T(v[0], v[1])); f.push(f[0], f[1]); addPath(self.segs, f, 2, mat, str, 0, -1 - k, k, true); },
      }, p);
      rec.last = this.X.length; rec.seg1 = this.segs.length; this.bodies.push([rec.first, rec.last]); this.props.push(rec);
    });
    for (const c of this.props) if (c.p.type === 'binder') { // clamps pin whatever they touch
      const rr = 30 * (c.p.size || 1);
      for (const q of this.props) for (let i = q.first; i < q.last; i++) if (hyp(this.X[i] - c.p.x, this.Y[i] - c.p.y) < rr) { this.W[i] = 0; c.clamped = true; }
    }
  }
  fresh(R) { return { step: 0, on: R.st.wait !== 'handoff' && !(R.st.delay > 0) ? 1 : 0, at: 0, crash: 0, float: 0, duck: 0, air: 0, spin: 0, turns: 0, lastA: R.st.rot || 0, airTurn: 0, aim: 0, airA: 0, flipping: 0, stroke: -9, arc: 0, launch: 0, port: 0, finish: 0, stars: 0, loops: 0, flips: 0, maxV: 0, maxAir: 0, hops: 0, airTotal: 0, dist: 0, inv: 0, still: 0, rest: 1e9, stuck: 0, lost: 0, bells: 0, rung: 0, fed: 0, pressed: 0, seen: 0, cued: 0, targets: 0, check: 0, checkId: -1, broke: 0, landV: 0, g: 0, hat: 0, mats: 0, boom: 0, wasStroke: -9, wasArc: 0, wasTill: 0, maxG: 0, hitV: 0, duckHold: 0, fins: null, crashes: 0 }; }
  push(R) { const s = R.st, v = (s.vx || 0) * DT * R.d, c = Math.cos(s.rot || 0), n = Math.sin(s.rot || 0); for (let i = R.o; i < R.o + N_VEH; i++) { this.ox[i] = this.x[i] - v * c; this.oy[i] = this.y[i] - v * n; } }
  reset() {
    for (let i = 0; i < this.n; i++) { this.x[i] = this.ox[i] = this.rx[i] = this.X[i]; this.y[i] = this.ry[i] = this.oy[i] = this.Y[i]; this.w[i] = this.W[i]; this.rot[i] = 0; }
    for (const R of this.riders) { R.S = this.fresh(R); R.scarf = initScarf(R.st.x - 10 * R.d, R.st.y - 40, R.d); if (R.S.on) this.push(R); }
    this.ps = new Float64Array(this.props.length * 4); this.tr = new Float64Array(this.trigs.length * 4); this.brokenSet.fill(0); this.broken = [];
    let b = -Infinity; for (const s of this.starts) b = Math.max(b, s.y); for (const q of this.segs) b = Math.max(b, q.y1, q.y2); this.floor = b + 2500; this.events.length = 0;
  }
  // Rider one's record also carries page-wide counters: stars, bells, smashed walls, finish order.
  get S() { return this.riders[0].S; }
  get scarf() { return this.riders[0].scarf; }
  snapshot() { return { x: this.x.slice(), y: this.y.slice(), ox: this.ox.slice(), oy: this.oy.slice(), w: this.w.slice(), rot: this.rot.slice(), scarf: this.riders.map(r => r.scarf.slice()), ps: this.ps.slice(), tr: this.tr.slice(), broken: this.broken.slice(), S: this.riders.map(r => ({ ...r.S })) }; }
  restore(q) {
    for (const k of ['x', 'y', 'ox', 'oy', 'w', 'rot', 'ps', 'tr']) this[k].set(q[k]); this.riders.forEach((r, k) => { r.scarf.set(q.scarf[k]); r.S = { ...q.S[k] }; }); this.rx.set(q.x); this.ry.set(q.y);
    this.brokenSet.fill(0); this.broken = q.broken.slice(); for (const i of this.broken) this.brokenSet[i] = 1; this.events.length = 0;
  }
  ev(type, x, y, v = 0, extra) { this.events.push({ type, x, y, v, extra, step: this.S.step, rider: this.cur ?? -1 }); }
  // ---- vehicle helpers ----
  rider(i) { return i < this.nv ? this.riders[i / N_VEH | 0] : null; }
  center(k = 0) { const R = this.riders[k], o = R.o, { x, y } = this; return R.S.crash ? [(x[o + BUTT] + x[o + SHO]) / 2, (y[o + BUTT] + y[o + SHO]) / 2] : [(x[o] + x[o + 2]) / 2, (y[o] + y[o + 2]) / 2 - 12]; }
  velocity(k = 0) { const R = this.riders[k], a = R.o + (R.S.crash ? BUTT : 1); return R.S.on ? [(this.x[a] - this.ox[a]) / DT, (this.y[a] - this.oy[a]) / DT] : [0, 0]; }
  // Lean of the sled measured so that 0 is always upright, whichever way it faces.
  angle(k = 0) { const R = this.riders[k], o = R.o; return Math.atan2((this.y[o + 2] - this.y[o]) * R.d, (this.x[o + 2] - this.x[o]) * R.d); }
  meanV(a, b) { let vx = 0, vy = 0, m = 0; for (let i = a; i < b; i++) if (this.w[i]) { const q = 1 / this.w[i]; vx += (this.x[i] - this.ox[i]) * q; vy += (this.y[i] - this.oy[i]) * q; m += q; } return [vx / m, vy / m]; }
  // Gives a whole body a target speed along (nx,ny) without changing its spin.
  launch(i, nx, ny, speed) {
    let a, b; const R = this.rider(i); if (R && !R.S.crash) { a = R.o; b = R.o + N_VEH; } else { [a, b] = this.bodies[this.body[i]]; }
    const [vx, vy] = this.meanV(a, b), dv = speed * DT - (vx * nx + vy * ny); if (dv <= 0) return false;
    for (let j = a; j < b; j++) if (this.w[j]) { this.ox[j] -= nx * dv; this.oy[j] -= ny * dv; } return true;
  }
  crash(R, why, v) {
    const S = R.S, o = R.o; if (S.crash) return; S.crash = S.step || 1; this.S.crashes++; const rnd = mulberry(S.step * 7919 + 13 + R.k * 101); S.hat = rnd() < 0.65 ? 1 : 0;
    if (S.hat) { this.ox[o + HAT] += (this.x[o + HAT] - this.ox[o + HAT]) * 0.4; this.oy[o + HAT] = this.y[o + HAT] + (2 + rnd() * 2.5); }
    for (let i = o + BUTT; i < o + N_VEH - 1; i++) this.oy[i] += 0.5 + rnd() * 0.5;
    this.cur = R.k; this.ev('crash', this.x[o + HEAD], this.y[o + HEAD], v, why);
  }
  release(R) { R.S.on = 1; R.S.at = this.S.step; this.push(R); this.cur = R.k; this.ev('go', R.st.x, R.st.y, 0); }
  // ---- main step ----
  step() {
    const { x, y, ox, oy, rx, ry, w, r, vn, n, nv } = this; this.events.length = 0; const now = this.S.step + 1;
    rx.set(x); ry.set(y); for (const R of this.riders) { const S = R.S; S.step = now; if (!S.on && R.st.wait !== 'handoff' && now > Math.round(R.st.delay * 120)) this.release(R); S.g = G * (S.float > 0 ? 0.3 : 1); if (S.float > 0) S.float--; }
    this.preProps();
    if (this.hasMagnet) for (const R of this.riders) if (R.S.on) this.magnets(R);
    for (let i = 0; i < n; i++) {
      if (!w[i]) continue; const R = i < nv ? this.riders[i / N_VEH | 0] : null; if (R && !R.S.on) continue; let vx = x[i] - ox[i], vy = y[i] - oy[i]; const v = hyp(vx, vy);
      const k = 1 - DRAG * v - 0.00004; vx *= k; vy *= k; if (v > VMAX) { vx *= VMAX / v; vy *= VMAX / v; }
      vy += R ? R.S.g : G; ox[i] = x[i]; oy[i] = y[i]; x[i] += vx; y[i] += vy;
    }
    for (const R of this.riders) if (R.S.on) this.airControl(R);
    // gather nearby lines once, using the swept path of each point
    for (const R of this.riders) R.con = { n: 0, mats: 0, roc: 0, tx: 0, ty: 0, stroke: -9, arc: 0, two: 0 };
    for (let i = 0; i < n; i++) {
      const c = this.cand[i]; c.length = 0; vn[i] = 0; if (!w[i] || r[i] <= 0) continue;
      const R = i < nv ? this.riders[i / N_VEH | 0] : null, S = R?.S, l = R ? i - R.o : 99, attached = R && !S.crash; if (R && !S.on) continue; if (attached && (l >= 8 || l === BUTT)) continue; if (l === HAT && !S.hat) continue;
      const ride = attached && S.air < 12 ? S.stroke : -9;
      const m = r[i] + 10, q = this.hash.query(Math.min(rx[i], x[i]) - m, Math.min(ry[i], y[i]) - m, Math.max(rx[i], x[i]) + m, Math.max(ry[i], y[i]) + m);
      for (let j = 0; j < q.length; j++) {
        const s = this.segs[q[j]]; if (this.brokenSet[q[j]]) continue;
        // Loops: while riding a stroke, parts of the same stroke far along it are "behind the page".
        if (attached && s.stroke >= 0) { const k = s.stroke === ride ? S.arc : s.stroke === S.wasStroke && S.step < S.wasTill ? S.wasArc : -1; if (k >= 0) { const d = Math.abs(s.arc - k); if (Math.min(d, s.loop ? s.loop - d : d) > RIDE_WINDOW) continue; } }
        c.push(q[j]);
      }
    }
    this.findPairs();
    for (let it = 0; it < ITER; it++) {
      for (const R of this.riders) { const S = R.S; if (!S.on) continue; const at = !S.crash, duck = at ? S.duck : 0; this.solve(R.sledRods, 0); this.solve(R.bodyRods, duck); this.solve(at ? R.bindRods : R.ragRods, duck); } this.solve(this.rods, 0);
      for (const R of this.riders) if (R.S.on && !R.S.hat) { const h = R.o + HEAD; x[R.o + HAT] = x[h]; y[R.o + HAT] = y[h] - 9; }
      this.solvePairs(it); this.solveTrack(it);
    }
    for (const R of this.riders) if (R.S.on) { this.cur = R.k; this.finishStep(R); }
    this.cur = -1; this.sensors(); this.watch();
  }
  solve(rods, duck) {
    const { x, y, w } = this;
    for (let i = 0; i < rods.length; i++) {
      const c = rods[i], a = c.a, b = c.b, ws = w[a] + w[b]; if (!ws) continue; const dx = x[b] - x[a], dy = y[b] - y[a], d = hyp(dx, dy) || 1e-9, L = c.len * (1 - (1 - c.f) * duck);
      if ((c.t === 1 && d <= L) || (c.t === 2 && d >= L)) continue; const e = (d - L) / d * c.k / ws; x[a] += dx * e * w[a]; y[a] += dy * e * w[a]; x[b] -= dx * e * w[b]; y[b] -= dy * e * w[b];
    }
  }
  solveTrack(it) {
    const { x, y, ox, oy, rx, ry, w, r, cand, segs, vn, nv, nb } = this;
    for (let i = 0; i < this.n; i++) {
      const c = cand[i]; if (!c.length) continue; const R = i < nv ? this.riders[i / N_VEH | 0] : null, S = R ? R.S : this.S, con = R?.con, l = R ? i - R.o : 99; this.cur = R ? R.k : -1;
      for (let j = 0; j < c.length; j++) {
        const id = c[j], s = segs[id]; if (this.brokenSet[id]) continue;
        const push = sweep(s, x[i], y[i], rx[i], ry[i], r[i]); if (!push) continue;
        const sg = side.v, nx = s.nx * sg, ny = s.ny * sg, v0 = -((x[i] - ox[i]) * nx + (y[i] - oy[i]) * ny) / DT;
        if (s.mat === C_BREAK && v0 > 260 * s.str && it < 3) { this.breakAt(id, i, v0); continue; }
        if (v0 > vn[i] && it === 0) { vn[i] = v0; if (R) this.impact(R, i, v0, nx, ny); }
        x[i] += nx * push; y[i] += ny * push;
        // Coulomb friction acts on the remembered position.
        let mu = MU[s.mat]; if (s.mat === C_STICKY) mu *= s.str; if (!R) mu = this.r[i] > 5 ? Math.min(mu, 0.006) : Math.max(mu, s.mat === 4 ? 0.01 : 0.35); else if (S.crash && l > 4) mu = Math.max(mu, 0.3);
        const vt = (x[i] - ox[i]) * s.tx + (y[i] - oy[i]) * s.ty, f = clamp(vt, -mu * push, mu * push); ox[i] += s.tx * f; oy[i] += s.ty * f;
        if (l < 5) { con.n++; con.mats |= 1 << s.mat; con.stroke = s.stroke; con.arc = s.arc; con.nx = nx; con.ny = ny; if (s.mat === C_ROCKET) { con.roc = Math.max(con.roc, s.str); con.tx = s.tx; con.ty = s.ty; } if (s.mat === C_FLOAT) S.float = Math.max(S.float, Math.round(130 * s.str)); if (s.mat === C_STICKY) con.stk = s.str; }
        else if (!R) {
          if (s.mat === C_ROCKET) { ox[i] -= s.tx * 1300 * s.str * DT * DT / 3; oy[i] -= s.ty * 1300 * s.str * DT * DT / 3; }
          if (this.r[i] > 5) this.rot[i] += vt / this.r[i] / ITER;
        }
        if ((s.mat === C_SPRING || s.mat === BOUNCE) && it === ITER - 1 && S.step > (R ? S.launch : this.ps[(this.body[i] - nb) * 4 + 3])) {
          const sp = s.mat === C_SPRING ? 620 * Math.sqrt(s.str) + vn[i] * 0.25 : vn[i] * 0.82 * Math.min(1.25, s.str) + 150 * s.str;
          if ((s.mat === C_SPRING || vn[i] > 60) && this.launch(i, nx, ny, sp)) { if (R) { S.launch = S.step + 8; if (s.mat === C_SPRING) S.mats |= 1 << C_SPRING; } else this.ps[(this.body[i] - nb) * 4 + 3] = S.step + 8; this.ev('spring', x[i], y[i], sp, s.tag); }
        }
        if (s.tag != null) this.touched(s.tag, i, vn[i]);
      }
    }
  }
  impact(R, i, v, nx, ny) {
    const S = R.S, l = i - R.o; this.cur = R.k; if (S.crash) { if (v > 160) this.ev('thud', this.x[i], this.y[i], v, l); return; }
    if (l < 5) {
      const a = this.angle(R.k), al = Math.sin(a) * nx - Math.cos(a) * ny; if (v > crashSpeed(al)) this.crash(R, al > 0.6 ? 'hard' : 'nose', v); else if (v > 90) this.ev('bump', this.x[i], this.y[i], v, al);
      if (v > S.hitV) S.hitV = v;
    } else if ((l === HEAD && v > HEAD_CRASH) || (l === SHO && v > TORSO_CRASH)) this.crash(R, 'head', v);
  }
  breakAt(id, i, v) {
    const s = this.segs[id], doomed = [];
    for (let k = id; k >= 0 && this.segs[k].stroke === s.stroke && (s.tag != null || s.arc - this.segs[k].arc < 34); k--) doomed.push(k);
    for (let k = id + 1; k < this.segs.length && this.segs[k].stroke === s.stroke && (s.tag != null || this.segs[k].arc - s.arc < 34); k++) doomed.push(k);
    for (const k of doomed) if (this.segs[k].mat === C_BREAK && !this.brokenSet[k]) { this.brokenSet[k] = 1; this.broken.push(k); }
    this.S.broke++; const R = this.rider(i); if (!R) this.S.boom++; if (s.tag != null) this.ps[s.tag * 4] = 1;
    const [a, b] = R && !R.S.crash ? [R.o, R.o + N_VEH] : this.bodies[this.body[i]]; for (let j = a; j < b; j++) { this.ox[j] += (this.x[j] - this.ox[j]) * 0.12; this.oy[j] += (this.y[j] - this.oy[j]) * 0.12; }
    this.ev('break', this.x[i], this.y[i], v, { seg: id });
  }
  // ---- moving things against moving things ----
  findPairs() {
    const { x, y, rx, ry, r, w, pairs, edges, nv, nb: rb } = this, pile = !!this.opts.pileup; pairs.length = 0; const nb = this.bodies.length; if (nb < 3 && !(pile && rb > 2)) return; const on = k => k >= rb || this.riders[k >> 1].S.on;
    const bx = this.bb ||= []; for (let k = 0; k < nb; k++) { const [a, b] = this.bodies[k]; let q = bx[k] ||= [0, 0, 0, 0]; q[0] = q[1] = Infinity; q[2] = q[3] = -Infinity; for (let i = a; i < b; i++) { if (r[i] <= 0 || (i < nv && i % N_VEH === HAT && !this.riders[i / N_VEH | 0].S.hat)) continue; const m = r[i] + 6; q[0] = Math.min(q[0], x[i] - m, rx[i] - m); q[1] = Math.min(q[1], y[i] - m, ry[i] - m); q[2] = Math.max(q[2], x[i] + m, rx[i] + m); q[3] = Math.max(q[3], y[i] + m, ry[i] + m); } }
    for (let e = 0; e < edges.length; e++) {
      const E = edges[e]; if (!on(E.body)) continue; const a = E.a, b = E.b, m = E.r + 4, x0 = Math.min(x[a], x[b], rx[a], rx[b]) - m, x1 = Math.max(x[a], x[b], rx[a], rx[b]) + m, y0 = Math.min(y[a], y[b], ry[a], ry[b]) - m, y1 = Math.max(y[a], y[b], ry[a], ry[b]) + m;
      for (let k = 0; k < nb; k++) {
        if (k === E.body || !on(k) || (k < rb && E.body < rb && (!pile || k >> 1 === E.body >> 1))) continue; const q = bx[k]; if (q[0] > x1 || q[2] < x0 || q[1] > y1 || q[3] < y0) continue;
        const [s, t] = this.bodies[k], loose = k < rb && this.riders[k >> 1].S.crash;
        for (let i = s; i < t; i++) {
          if (r[i] <= 0 || (!w[i] && !w[a] && !w[b])) continue; if (k < rb) { const l = i % N_VEH; if (l === HAT || (!loose && (l === BUTT || l >= 8))) continue; } const g = r[i];
          if (Math.min(x[i], rx[i]) - g < x1 && Math.max(x[i], rx[i]) + g > x0 && Math.min(y[i], ry[i]) - g < y1 && Math.max(y[i], ry[i]) + g > y0) pairs.push(i, e, 0);
        }
      }
    }
    for (let k = rb; k < nb; k++) for (let l = k + 1; l < nb; l++) { const p = bx[k], q = bx[l]; if (p[0] > q[2] || p[2] < q[0] || p[1] > q[3] || p[3] < q[1]) continue; for (let i = this.bodies[k][0]; i < this.bodies[k][1]; i++) for (let j = this.bodies[l][0]; j < this.bodies[l][1]; j++) if (r[i] > 6 && r[j] > 6 && (w[i] || w[j])) pairs.push(i, j, 1); }
  }
  solvePairs(it) {
    const { x, y, ox, oy, rx, ry, r, w, pairs, edges, nv, nb } = this;
    for (let q = 0; q < pairs.length; q += 3) {
      const i = pairs[q];
      if (pairs[q + 2]) { const j = pairs[q + 1], dx = x[j] - x[i], dy = y[j] - y[i], d = hyp(dx, dy) || 1e-9, m = r[i] + r[j]; if (d >= m) continue; const e = (m - d) / d / (w[i] + w[j]); x[i] -= dx * e * w[i]; y[i] -= dy * e * w[i]; x[j] += dx * e * w[j]; y[j] += dy * e * w[j]; if (!it) this.knock(i, j, x[i], y[i]); continue; }
      const E = edges[pairs[q + 1]], a = E.a, b = E.b, ex = x[b] - x[a], ey = y[b] - y[a], L2 = ex * ex + ey * ey || 1e-9; let t = ((x[i] - x[a]) * ex + (y[i] - y[a]) * ey) / L2; const tc = t < 0 ? 0 : t > 1 ? 1 : t, m = r[i] + E.r;
      let nx, ny, d; const cx = x[a] + ex * tc, cy = y[a] + ey * tc;
      if (t > 0 && t < 1) {
        const L = Math.sqrt(L2); nx = ey / L; ny = -ex / L; const qx = rx[b] - rx[a], qy = ry[b] - ry[a], s0 = (rx[i] - rx[a]) * qy - (ry[i] - ry[a]) * qx; if (s0 < 0) { nx = -nx; ny = -ny; } d = (x[i] - cx) * nx + (y[i] - cy) * ny;
      } else { nx = x[i] - cx; ny = y[i] - cy; d = hyp(nx, ny) || 1e-9; nx /= d; ny /= d; }
      if (d >= m) continue; const wa = w[a] * (1 - tc), wb = w[b] * tc, ws = w[i] + wa * (1 - tc) + wb * tc; if (!ws) continue;
      const vix = x[i] - ox[i], viy = y[i] - oy[i], evx = (x[a] - ox[a]) * (1 - tc) + (x[b] - ox[b]) * tc, evy = (y[a] - oy[a]) * (1 - tc) + (y[b] - oy[b]) * tc;
      const p = (m - d) / ws; const push = Math.min(p, 14 / ws); x[i] += nx * push * w[i]; y[i] += ny * push * w[i]; x[a] -= nx * push * wa; y[a] -= ny * push * wa; x[b] -= nx * push * wb; y[b] -= ny * push * wb;
      const tx = -ny, ty = nx, rel = (vix - evx) * tx + (viy - evy) * ty, isVeh = i < nv, mu = isVeh ? 0.03 : r[i] > 6 ? 0.02 : 0.4, f = clamp(rel, -mu * (m - d), mu * (m - d)) / ws;
      ox[i] += tx * f * w[i]; oy[i] += ty * f * w[i]; ox[a] -= tx * f * wa; oy[a] -= ty * f * wa; ox[b] -= tx * f * wb; oy[b] -= ty * f * wb;
      if (r[i] > 6 && !isVeh) this.rot[i] += rel / r[i] / ITER;
      const v = -((vix - evx) * nx + (viy - evy) * ny) / DT, eb = E.body;
      if (it === 0) {
        this.cur = -1; const er = eb < nb ? this.riders[eb >> 1] : null; if (isVeh) { const soft = w[a] || w[b] ? 0.45 : 1; this.impact(this.riders[i / N_VEH | 0], i, v * soft, nx, ny); } if (er && eb % 2 === 1 && v > 700 && !er.S.crash) this.crash(er, 'hit', v);
        this.knock(i, a, x[i], y[i], v);
        if (eb >= nb) this.touched(eb - nb, i, v); if (!isVeh) this.touched(this.body[i] - nb, a, v);
      }
      if (isVeh && i % N_VEH < 5) { const con = this.riders[i / N_VEH | 0].con; con.n++; con.stroke = -9; con.nx = nx; con.ny = ny; }
    }
  }
  knock(i, j, px, py, v) { if (v === undefined) v = hyp((this.x[i] - this.ox[i]) - (this.x[j] - this.ox[j]), (this.y[i] - this.oy[i]) - (this.y[j] - this.oy[j])) / DT; if (v > 90) this.ev('knock', px, py, v); }
  // ---- prop behaviour. ps[k*4..]: [0] state, [1] timer, [2] value, [3] bounce cooldown ----
  touched(k, i, v) {
    const p = this.props[k]; if (!p) return; const R = this.rider(i), t = p.p.type, a = k * 4, S = R ? R.S : this.S, isVeh = !!R;
    if (t === 'falling' && !this.ps[a]) { this.ps[a] = 1; this.ps[a + 1] = S.step + 36; }
    if (t === 'plane' && !this.ps[a] && isVeh) { this.ps[a] = 1; this.ps[a + 1] = S.step; this.ev('whoosh', p.p.x, p.p.y, 200); }
    if (t === 'target' && isVeh && i - R.o < 5 && !S.crash && !this.ps[a] && S.air > 24) { this.ps[a] = 1; this.S.targets++; this.ev('target', p.p.x, p.p.y, v); }
    if (t === 'sharpener' && isVeh && S.step % 6 === 0) this.ev('shave', this.x[i], this.y[i], 100);
  }
  preProps() {
    const { S, ps, x, y, ox, oy, w } = this; const T = S.step * DT;
    for (const q of this.props) {
      const p = q.p, a = q.k * 4;
      if (p.type === 'lift') { const n = liftAt(p, T), v = liftAt(p, T - DT), u = Math.abs(v[0] - n[0]) > 60 ? n : v, at = (f, i) => { const c = Math.cos(f[1]), s = Math.sin(f[1]), X = this.X[i] - p.x, Y = this.Y[i] - p.y; return [p.x + X * c - Y * s, p.y - f[0] + X * s + Y * c]; }; for (let i = q.first; i < q.last; i++) { [x[i], y[i]] = at(n, i); [ox[i], oy[i]] = at(u, i); if (u === n) { this.rx[i] = x[i]; this.ry[i] = y[i]; } } continue; }
      if (p.type === 'gate' && p.dir > 0 && !ps[a] && T >= p.dir) this.openGate(q); // a curtain that goes up by itself
      if (p.type === 'mover' && !(this.W[q.first] === 0 && q.clamped)) {
        const f = u => Math.sin(u * 1.4 * (p.str ?? 1)) * (p.range ?? 100), d = p.dir || 0, now = f(T), was = f(T - DT);
        for (let i = q.first; i < q.last; i++) { x[i] = this.X[i] + Math.cos(d) * now; y[i] = this.Y[i] + Math.sin(d) * now; ox[i] = this.X[i] + Math.cos(d) * was; oy[i] = this.Y[i] + Math.sin(d) * was; }
      } else if (p.type === 'plane' && ps[a]) {
        const t = (S.step - ps[a + 1]) * DT, sp = 300 * (p.str ?? 1) * Math.min(1, t * 1.5) * DT, d = p.dir || 0; for (let i = q.first; i < q.last; i++) { ox[i] = x[i]; oy[i] = y[i]; x[i] += Math.cos(d) * sp; y[i] += Math.sin(d) * sp + Math.cos(t * 2.2) * 0.12; }
      } else if (p.type === 'falling' && ps[a] === 1 && S.step >= ps[a + 1]) { ps[a] = 2; for (let i = q.first; i < q.last; i++) { w[i] = 0.8; ox[i] = x[i]; oy[i] = y[i]; } this.ev('creak', p.x, p.y, 100); }
      else if (p.type === 'fan') {
        const z = p.size || 1, c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), H = 260 * z, W = 34 * z, F = 1900 * (p.str ?? 1) * DT * DT;
        for (let i = 0; i < this.n; i++) { if (!w[i] || (i < this.nv && !this.riders[i / N_VEH | 0].S.on)) continue; const dx = x[i] - p.x, dy = y[i] - p.y, u = dx * c + dy * s, v = dx * s - dy * c; if (u > -W && u < W && v > 0 && v < H) { const k = F * (1 - v / H * 0.75); ox[i] -= s * k; oy[i] += c * k; } }
      }
    }
  }
  sensors() {
    const G = this.S, { ps, x, y, ox, oy } = this, T = G.step;
    for (const q of this.props) {
      const p = q.p, a = q.k * 4, z = p.size || 1; if (p.type === 'portal') { this.portal(q); continue; }
      if (p.type === 'bell') { if (T < ps[a + 1]) continue; for (let i = 0; i < this.n; i++) if (this.r[i] > 0 && !(i < this.nv && (i % N_VEH === HAT || !this.rider(i).S.on)) && hyp(x[i] - p.x, y[i] - p.y) < 20 * z + this.r[i]) { if (!ps[a]) G.rung++; ps[a] = 1; ps[a + 1] = T + 90; G.bells++; if (i >= this.nv) G.boom++; this.ev('bell', p.x, p.y, 0, i >= this.nv); break; } continue; }
      if (p.type === 'button') { if (!ps[a]) for (let i = 0; i < this.n; i++) if (this.r[i] > 0 && !(i < this.nv && (i % N_VEH === HAT || !this.rider(i).S.on)) && Math.abs(x[i] - p.x) < 30 * z + this.r[i] && Math.abs(y[i] - p.y) < 16 * z + this.r[i]) { this.press(q); break; } continue; }
      // A hungry monster eats the first ball that comes near its mouth, and the ball stays in there
      if (p.type === 'mouth') { if (!ps[a]) for (const b of this.props) { const i = b.first; if (b.p.type !== 'ball' || ps[b.k * 4] || hyp(x[i] - p.x, y[i] - (p.y - 42 * z)) > 44 * z) continue; ps[a] = 1; ps[a + 1] = T; ps[b.k * 4] = 9; this.w[i] = 0; x[i] = ox[i] = p.x; y[i] = oy[i] = p.y - 42 * z; G.fed++; this.ev('munch', p.x, p.y - 40 * z); break; } continue; }
      // A music note plays the moment somebody (or a ball) passes over or under it. It only listens, it never pushes.
      if (p.type === 'tune') {
        let near = false; const by = (X, Y, X0) => Math.abs(Y - p.y) < 130 * z && (Math.abs(X - p.x) < 10 || (X - p.x) * (X0 - p.x) < 0);
        for (const R of this.riders) if (R.S.on) { const [cx, cy] = this.center(R.k); if (by(cx, cy, cx - this.velocity(R.k)[0] * DT)) near = true; }
        for (const b of this.props) if (b.p.type === 'ball' && by(x[b.first], y[b.first], ox[b.first])) near = true;
        if (near) { if (T >= ps[a + 1]) { ps[a] = T; this.ev('tune', p.x, p.y, 0, p.ch || 1); } ps[a + 1] = T + 36; } continue;
      }
      if (p.type === 'cue') { if (!ps[a]) for (const R of this.riders) { if (!R.S.on) continue; const [cx, cy] = this.center(R.k), b = cx - this.velocity(R.k)[0] * DT; if (Math.abs(cy - p.y) < 170 && (Math.abs(cx - p.x) < 6 || (cx - p.x) * (b - p.x) < 0)) { ps[a] = 1; ps[a + 1] = T; G.cued = T; this.ev('cue', p.x, p.y); break; } } continue; }
      // Something worth seeing. `to` can ask for one rider, or for the cue to have gone off just before.
      if (p.type === 'look') { if (!ps[a]) for (const R of this.riders) { if (!R.S.on) continue; const [cx, cy] = this.center(R.k); if (hyp(cx - p.x, cy - p.y) > 34 * z) continue; if (p.to === 'cue' ? !(G.cued && T - G.cued >= CUE_UP && T - G.cued <= CUE_DOWN) : p.to && p.to !== R.st.id) continue; ps[a] = 1; ps[a + 1] = T; G.seen |= 1 << (p.ch || 1); this.ev('look', p.x, p.y, 0, p.ch || 1); break; } continue; }
      if (p.type === 'home') { for (const R of this.riders) { const S = R.S; if (!S.on || S.finish || S.crash || (p.to && p.to !== R.st.id)) continue; const [cx, cy] = this.center(R.k); if (hyp(cx - p.x, cy - p.y) < 34 * z) { S.finish = T; if (!ps[a]) ps[a + 1] = T; ps[a] = 1; G.fins = [...(G.fins || []), [R.k, T]]; this.ev('home', p.x, p.y, 0, G.fins.length); } } continue; }
      if (!['star', 'flag', 'checkpoint', 'cannon', 'handoff'].includes(p.type)) continue;
      for (const R of this.riders) {
        const S = R.S, o = R.o; if (!S.on) continue; const [cx, cy] = this.center(R.k), d = hyp(cx - p.x, cy - p.y); this.cur = R.k;
        switch (p.type) {
          case 'star': if (!ps[a] && Math.min(d, hyp(x[o + HEAD] - p.x, y[o + HEAD] - p.y)) < 34 * z) { ps[a] = 1; G.stars++; this.ev('star', p.x, p.y, G.stars); } break;
          case 'flag': if (!S.finish && Math.abs(cx - p.x) < 32 * z && cy < p.y + 30 && cy > p.y - 110 * z && !S.crash) { S.finish = T; ps[a] = 1; G.fins = [...(G.fins || []), [R.k, T]]; this.ev('finish', p.x, p.y - 60 * z, 0, G.fins.length); } break;
          case 'checkpoint': if (!S.crash && G.checkId !== q.k && Math.abs(cx - p.x) < 24 && Math.abs(cy - p.y + 25) < 80 * z && !ps[a]) { ps[a] = 1; G.check = T; G.checkId = q.k; this.ev('checkpoint', p.x, p.y, 0); } break;
          case 'handoff': if (!ps[a] && !S.crash && Math.abs(cx - p.x) < 26 * z && Math.abs(cy - p.y + 25) < 90 * z) { const N = this.riders.find(r => r.st.id === p.to && !r.S.on) || (!p.to && this.riders.find(r => !r.S.on && r.st.wait === 'handoff')); if (N && N !== R) { ps[a] = 1; this.ev('handoff', p.x, p.y, 0, N.k); this.release(N); } } break;
          case 'cannon': {
            const go = 46; if (S.crash) break;
            if (!ps[a] && d < 34 * z && T > ps[a + 1]) { ps[a] = R.k + 1; ps[a + 1] = T + go; this.ev('load', p.x, p.y, 0); }
            if (ps[a] === R.k + 1) {
              S.air = 0; const fire = T >= ps[a + 1], ang = p.rot || 0, back = Math.cos(ang) * R.d < 0, tilt = back ? ang + Math.PI : ang, base = R.d < 0 ? tilt + Math.PI : tilt, c = Math.cos(base), s = Math.sin(base), out = fire ? 40 * z : 0, vx = fire ? Math.cos(ang) * 900 * (p.str ?? 1) * DT : 0, vy = fire ? Math.sin(ang) * 900 * (p.str ?? 1) * DT : 0;
              for (let i = 0; i < N_VEH; i++) { const u = REST[i][0] * R.d, v = REST[i][1] + 14, X = p.x + u * c - v * s + Math.cos(ang) * out, Y = p.y + u * s + v * c + Math.sin(ang) * out, j = o + i; if (fire || T === ps[a + 1] - go) { this.rx[j] = X; this.ry[j] = Y; } x[j] = X; y[j] = Y; this.ox[j] = X - vx; this.oy[j] = Y - vy; }
              if (fire) { ps[a] = 0; ps[a + 1] = T + 120; S.air = 20; S.lastA = Math.atan2(s, c); S.spin = S.lastA; S.turns = 0; this.ev('cannon', p.x, p.y, 900, ang); }
            } break;
          }
        }
      }
    } this.cur = -1;
  }
  // A button opens every gate of its own color for good. An open gate counts as broken, so rewinding puts it back.
  press(q) {
    const a = q.k * 4; this.ps[a] = 1; this.ps[a + 1] = this.S.step; this.S.pressed++; this.ev('press', q.p.x, q.p.y);
    for (const g of this.props) if (g.p.type === 'gate' && (g.p.ch || 1) === (q.p.ch || 1) && !this.ps[g.k * 4]) this.openGate(g);
  }
  openGate(g) { this.ps[g.k * 4] = 1; this.ps[g.k * 4 + 1] = this.S.step; for (let i = g.seg0; i < g.seg1; i++) if (!this.brokenSet[i]) { this.brokenSet[i] = 1; this.broken.push(i); } this.ev('gate', g.p.x, g.p.y - 60);
  }
  portal(q) {
    const { ps, x, y, nb } = this, T = this.S.step, p = q.p, z = p.size || 1, to = this.props.find(o => o !== q && o.p.type === 'portal' && (o.p.ch || 1) === (p.ch || 1)); if (!to) return; const da = (to.p.rot || 0) - (p.rot || 0), c = Math.cos(da), s = Math.sin(da), rng = 26 * z;
    for (let k = 0; k < this.bodies.length; k++) {
      const R = k < nb ? this.riders[k >> 1] : null, S = R?.S, sled = R && !(k & 1); if (R && (!S.on || (!sled && !S.crash))) continue; const [f, l0] = this.bodies[k], whole = sled && !S.crash, l = whole ? f + N_VEH : l0; if (l <= f || !this.w[f]) continue;
      let mx = 0, my = 0; const m = whole ? f + 5 : l; for (let i = f; i < m; i++) { mx += x[i]; my += y[i]; } mx /= m - f; my /= m - f; if (whole) my -= 10;
      const u = (mx - p.x) * Math.cos(p.rot || 0) + (my - p.y) * Math.sin(p.rot || 0), v = -(mx - p.x) * Math.sin(p.rot || 0) + (my - p.y) * Math.cos(p.rot || 0);
      const cd = R ? S.port : ps[(k - nb) * 4 + 1]; if (Math.abs(u) > rng || Math.abs(v) > 46 * z || T < cd) continue;
      if (R) S.port = T + 70; else ps[(k - nb) * 4 + 1] = T + 70; const mv = (X, Y) => { const e = X - p.x, g = Y - p.y; return [to.p.x + e * c - g * s, to.p.y + e * s + g * c]; };
      for (let i = f; i < l; i++) { const A = mv(x[i], y[i]), B = mv(this.ox[i], this.oy[i]); x[i] = this.rx[i] = A[0]; y[i] = this.ry[i] = A[1]; this.ox[i] = B[0]; this.oy[i] = B[1]; }
      this.cur = R ? R.k : -1; if (R && !(sled && S.crash)) shiftScarf(R.scarf, mv); if (R) { S.stroke = -9; S.lastA = Math.atan2(Math.sin(S.lastA + da), Math.cos(S.lastA + da)); } this.ev('portal', p.x, p.y, 0); this.ev('portal', to.p.x, to.p.y, 0);
    }
  }
  // Animation triggers. tr[k*4..]: [0] step it fired (0 = not yet), [1] rider, [2,3] where that rider was.
  watch() {
    const { tr, trigs } = this, T = this.S.step;
    for (let k = 0; k < trigs.length; k++) {
      const t = trigs[k], a = k * 4; if (tr[a] && (!t.repeat || T - tr[a] < Math.max(12, t.len * 120))) continue;
      for (const R of this.riders) {
        if (!R.S.on || (t.rider && t.rider !== 'any' && t.rider !== R.st.id)) continue; const [cx, cy] = this.center(R.k); let go = false;
        if (t.when === 'pass') { const [vx] = this.velocity(R.k), was = cx - vx * DT; go = (was - t.x) * (cx - t.x) <= 0 && was !== cx && Math.abs(cy - t.y) < t.r; }
        else if (t.when === 'near') go = hyp(cx - t.x, cy - t.y) < t.r;
        else if (t.when === 'land') go = this.events.some(e => e.type === 'land' && e.rider === R.k && hyp(e.x - t.x, e.y - t.y) < t.r) && !R.S.crash;
        if (go) { tr[a] = T; tr[a + 1] = R.k; tr[a + 2] = cx; tr[a + 3] = cy; break; }
      }
    }
  }
  magnets(V) {
    const { x, y, ox, oy } = this, S = V.S, o = V.o, R = 62; let ax = 0, ay = 0;
    for (let i = o; i < o + 3; i++) {
      const q = this.hash.query(x[i] - R, y[i] - R, x[i] + R, y[i] + R); let best = R, bx = 0, by = 0, bs = 1;
      for (const j of q) { const s = this.segs[j]; if (s.mat !== C_MAGNET) continue; const dx = x[i] - s.x1, dy = y[i] - s.y1, t = clamp(dx * s.tx + dy * s.ty, 0, s.len), d = dx * s.nx + dy * s.ny; if (!s.two && d < -2) continue; const px = s.x1 + s.tx * t - x[i], py = s.y1 + s.ty * t - y[i], D = hyp(px, py); if (D < best) { best = D; bx = px / (D || 1); by = py / (D || 1); bs = s.str; } }
      if (best < R) { const f = 2100 * bs * (1 - best / R * 0.8) / 3; ax += bx * f; ay += by * f; }
    }
    if (ax || ay) { const e = o + (S.crash ? 5 : N_VEH); for (let i = o; i < e; i++) { ox[i] -= ax * DT * DT; oy[i] -= ay * DT * DT; } }
  }
  // Gentle rotational drag in the air, so long jumps stay readable instead of tumbling.
  airControl(R) {
    const S = R.S, o = R.o, e = o + N_VEH - 1; if (S.crash || S.air < 8) return; const { x, y, ox, oy, w } = this; let cx = 0, cy = 0, vx = 0, vy = 0, m = 0;
    for (let i = o; i < e; i++) { const q = 1 / w[i]; cx += x[i] * q; cy += y[i] * q; vx += (x[i] - ox[i]) * q; vy += (y[i] - oy[i]) * q; m += q; } cx /= m; cy /= m; vx /= m; vy /= m; let L = 0, I = 0;
    for (let i = o; i < e; i++) { const q = 1 / w[i], a = x[i] - cx, b = y[i] - cy; L += q * (a * (y[i] - oy[i] - vy) - b * (x[i] - ox[i] - vx)); I += q * (a * a + b * b); }
    // It flies like a box somebody is sitting in: flat, and turning to match the ground it is about to land on.
    // Shooting nearly straight up off a really curly ramp, or leaving with a fast spin, is a flip on purpose: go all the way round, then land flat.
    const v = hyp(vx, vy) / DT, om = L / I / DT, a = this.angle(R.k), turn = q => Math.atan2(Math.sin(q), Math.cos(q)); if (S.air % 6 === 2) S.aim = this.landing(cx, cy, vx / DT, vy / DT, S.g / DT / DT) ?? clamp(Math.atan2(vy * R.d, Math.abs(vx) + 1e-9), -0.45, 0.45) * Math.min(1, v / 500);
    if (S.air === 9) { const lean = Math.abs(turn(a)); S.flipping = lean > 1.1 && lean < 2.6 && vy / DT < -330 ? Math.sign(turn(a)) : Math.abs(om) > FLIP_SPIN ? Math.sign(om) : 0; S.airA = 0; } else S.airA += om * DT; if (S.flipping && Math.abs(S.airA) > 4.3) S.flipping = 0;
    const off = turn((S.aim || 0) - a), flip = S.flipping, dw = flip ? (flip * Math.max(FLIP_RATE, Math.abs(om)) - om) * 9 * DT * DT : (clamp(off, -1.2, 1.2) * AIR_K - om * AIR_C) * DT * DT; for (let i = o; i < e; i++) { const a = x[i] - cx, b = y[i] - cy; ox[i] += b * dw; oy[i] -= a * dw; }
  }
  // The tilt of the first line this flight will come down on, up to 0.8 seconds ahead
  landing(x, y, vx, vy, g) {
    for (let t = 0; t < 0.8; t += 0.1) { const x1 = x + vx * 0.1, y1 = y + (vy + g * 0.05) * 0.1, q = this.hash.query(Math.min(x, x1), Math.min(y, y1), Math.max(x, x1), Math.max(y, y1)); let best = 2, out = null;
      for (const j of q) { const s = this.segs[j]; if (this.brokenSet[j]) continue; const d0 = (x - s.x1) * s.nx + (y - s.y1) * s.ny, d1 = (x1 - s.x1) * s.nx + (y1 - s.y1) * s.ny; if (d0 * d1 > 0 || d0 === d1 || (!s.two && d0 < 0)) continue; const f = d0 / (d0 - d1), k = (x + (x1 - x) * f - s.x1) * s.tx + (y + (y1 - y) * f - s.y1) * s.ty, sg = d0 < 0 ? -1 : 1; if (k < -2 || k > s.len + 2 || f >= best || -s.ny * sg < 0.35) continue; best = f; out = Math.atan2(s.nx * sg, -s.ny * sg); }
      if (out !== null) return out; x = x1; y = y1; vy += g * 0.1; }
    return null;
  }
  // Touching down on a corner? The weight in the bottom of the box pulls it flat again.
  settle(R) {
    const { x, y, ox, oy } = this, S = R.S, o = R.o, e = o + N_VEH - 1, a = this.angle(R.k), off = Math.atan2(R.con.nx, -R.con.ny) - a, d = Math.atan2(Math.sin(off), Math.cos(off)); if (Math.abs(d) < 0.22 || Math.abs(d) > 2.4) return;
    let da = a - S.lastA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const om = da / DT, dw = (clamp(d, -1, 1) * SET_K - om * SET_C) * DT * DT, px = (x[o] + x[o + 2]) / 2, py = (y[o] + y[o + 2]) / 2; for (let i = o; i < e; i++) { const u = x[i] - px, v = y[i] - py; ox[i] += v * dw; oy[i] -= u * dw; }
  }
  // Looks a third of a second ahead: something at head height but not at seat height means duck.
  wantDuck(R) {
    const { x, y, ox, oy } = this, o = R.o, h0 = o + SHO, vx = (x[h0] - ox[h0]) * 40, vy = (y[h0] - oy[h0]) * 40; if (hyp(vx, vy) < 40) return 0; const ux = Math.sin(this.angle(R.k)), uy = -Math.cos(this.angle(R.k));
    const bx = (x[o] + x[o + 2]) / 2, by = (y[o] + y[o + 2]) / 2; const blocked = h => { const X = bx + ux * h, Y = by + uy * h, q = this.hash.query(Math.min(X, X + vx), Math.min(Y, Y + vy), Math.max(X, X + vx), Math.max(Y, Y + vy)); for (const j of q) { const s = this.segs[j]; if (this.brokenSet[j] || s.mat === C_BREAK) continue; const d0 = (X - s.x1) * s.nx + (Y - s.y1) * s.ny, d1 = d0 + vx * s.nx + vy * s.ny; if (d0 * d1 >= 0 && !(d0 > 0 && d0 < 6)) continue; if (!s.two && d0 < 0) continue; const f = d0 / (d0 - d1 || 1e-9), t = (X + vx * f - s.x1) * s.tx + (Y + vy * f - s.y1) * s.ty; if (t >= -3 && t <= s.len + 3) return true; } return false; };
    return (blocked(58) || blocked(48)) && !blocked(33) && !blocked(16) ? 1 : 0;
  }
  finishStep(R) {
    const { x, y, ox, oy } = this, S = R.S, con = R.con, o = R.o, e = o + N_VEH, k1 = o + 1, att = !S.crash;
    if (att) {
      if (con.n) {
        if (con.roc) { const [vx, vy] = this.meanV(o, e), v = (vx * con.tx + vy * con.ty) / DT, a = 1300 * con.roc * Math.max(0, 1 - v / 2000) * DT * DT; for (let i = o; i < e; i++) { ox[i] -= con.tx * a; oy[i] -= con.ty * a; } if (S.step % 4 === 0) this.ev('rocket', x[o], y[o], v); }
        if (con.stk) { const k = 0.006 * con.stk; for (let i = o; i < e; i++) { ox[i] += (x[i] - ox[i]) * k; oy[i] += (y[i] - oy[i]) * k; } }
        if (S.air > 14) { const airT = S.air * DT; S.maxAir = Math.max(S.maxAir, airT); this.ev('land', x[k1], y[k1], S.hitV || 0, { air: airT }); S.landV = S.step; }
        S.air = 0; if (con.stroke !== S.stroke && S.stroke >= 0) { S.wasStroke = S.stroke; S.wasArc = S.arc; S.wasTill = S.step + 100; } S.maxG = Math.max(S.maxG, hyp(x[k1] - ox[k1], y[k1] - oy[k1]) / DT); S.stroke = con.stroke; S.arc = con.arc; S.mats |= con.mats;
      } else { S.air++; S.airTotal++; if (S.air > 60 && S.stroke !== -9) S.stroke = -9; if (S.air === 40) this.ev('jump', x[k1], y[k1], hyp(x[k1] - ox[k1], y[k1] - oy[k1]) / DT); }
      S.con = con.n ? 1 : 0; S.hitV = 0;
      if (con.n) this.settle(R);
      const a = this.angle(R.k); let da = a - S.lastA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; S.lastA = a; S.spin += da; if (!con.n) S.airTurn += Math.abs(da); 
      if (Math.abs(S.spin - S.turns * 2 * Math.PI) > 5.6) { S.turns += Math.sign(S.spin - S.turns * 2 * Math.PI); if (S.airTurn > 3.6) { S.flips++; this.ev('flip', x[k1], y[k1], 0); } else { S.loops++; this.ev('loop', x[k1], y[k1], 0); } S.airTurn = 0; } else if (con.n && Math.abs(S.spin - S.turns * 2 * Math.PI) < 0.9) S.airTurn = 0;
      // On its side or its head: touching something, but not with the bottom of the box. Riding round a loop doesn't count.
      const up = Math.cos(a), flat = con.n ? Math.sin(a) * con.nx - up * con.ny > 0.5 : 0, down = up < 0.35 && !flat && (con.n || this.vn[o + HEAD] > 0 || this.vn[o + SHO] > 0) && hyp(x[k1] - ox[k1], y[k1] - oy[k1]) < 2.6; if (up > 0.8 && con.n && S.hops) S.hops = 0; S.inv = down ? S.inv + 1 : Math.max(0, S.inv - 2); if (S.inv > 50) this.hop(R, a);
      const wd = this.wantDuck(R); S.duckHold = wd ? 30 : Math.max(0, (S.duckHold || 0) - 1); S.duck += clamp((S.duckHold ? 1 : 0) - S.duck, -0.03, 0.12);
    }
    const [vx, vy] = this.velocity(R.k), v = hyp(vx, vy); if (att) { S.maxV = Math.max(S.maxV, v); S.dist += v * DT; }
    if (v < 9) { if (S.still === 60) S.rest = x[k1]; if (++S.still === 300 && !S.stuck) { S.stuck = S.step; this.ev('still', x[k1], y[k1], 0); } } else S.still = 0;
    if (!S.lost && this.center(R.k)[1] > this.floor) { S.lost = S.step; this.ev('lost', x[k1], y[k1], 0); }
    stepScarf(R.scarf, x[o + SHO] * 0.7 + x[o + HEAD] * 0.3, y[o + SHO] * 0.7 + y[o + HEAD] * 0.3, S.g, S.step);
  }
  // Tipped over? Kick up and turn back onto the box. Only a hopeless tangle gives up.
  hop(R, a) {
    const { x, y, ox, oy } = this, S = R.S, o = R.o, e = o + N_VEH; S.inv = 0; if (++S.hops > 6) return this.crash(R, 'tip', 0); let cx = 0, cy = 0; for (let i = o; i < o + 5; i++) { cx += x[i] / 5; cy += y[i] / 5; }
    const turn = Math.atan2(Math.sin(-a), Math.cos(-a)) / 62, up = 300 * DT; for (let i = o; i < e; i++) { ox[i] = x[i] + (y[i] - cy) * turn; oy[i] = y[i] - (x[i] - cx) * turn + up; } this.ev('hop', x[o + 1], y[o + 1], 0);
  }
  // Box around everything that can move or feel the page right now.
  bounds() { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const { x, y, w } = this; for (let i = 0; i < this.n; i++) { if (!w[i] || (i < this.nv && !this.riders[i / N_VEH | 0].S.on)) continue; if (x[i] < a) a = x[i]; if (x[i] > c) c = x[i]; if (y[i] < b) b = y[i]; if (y[i] > d) d = y[i]; } return { x0: a, y0: b, x1: c, y1: d }; }
}
export { PROPS };
