// Records a run as sparse snapshots plus a light path, and can jump to any step by
// restoring the nearest snapshot and re-simulating from there.
import { SNAP_EVERY, DT } from '../config.js';
import { hit, union } from '../util.js';
import { PhysicsEngine } from './PhysicsEngine.js';
export class Recorder {
  constructor(items, riders, opts) { this.load(items, riders, opts); }
  load(items, riders, opts) { this.sim = new PhysicsEngine(items, riders, opts); this.snaps = [this.sim.snapshot()]; this.boxes = []; this.paths = this.sim.riders.map(() => []); this.marks = []; this.end = 0; this.box = null; }
  get path() { return this.paths[0]; }
  get step() { return this.sim.S.step; }
  advance() {
    const s = this.sim; s.step(); const n = s.S.step;
    if (n > this.end) {
      this.end = n; if (n % 4 === 0) for (let k = 0; k < s.nr; k++) { const c = s.center(k), v = s.velocity(k); this.paths[k].push(c[0], c[1], v[0], v[1]); }
      for (const e of s.events) if (['land', 'crash', 'finish', 'loop', 'flip', 'checkpoint', 'star', 'bell', 'press', 'munch', 'target', 'go', 'handoff'].includes(e.type)) this.marks.push({ type: e.type, step: n, x: e.x, y: e.y, v: e.v, rider: e.rider });
      this.box = union(this.box, s.bounds()); if (n % SNAP_EVERY === 0) { this.snaps.push(s.snapshot()); this.boxes.push(this.box); this.box = null; }
    }
    return s.events;
  }
  seek(step) { step = Math.max(0, Math.round(step)); const k = Math.min(Math.floor(step / SNAP_EVERY), this.snaps.length - 1); if (step < this.step || k * SNAP_EVERY > this.step) this.sim.restore(this.snaps[k]); while (this.step < step) this.advance(); this.sim.events.length = 0; }
  // Track changed inside `box`: keep every snapshot taken before anything came near it.
  edit(items, riders, box, moved, opts) {
    const at = this.step, old = this.snaps, boxes = this.boxes, ends = this.end; let keep = 0; const grown = box && { x0: box.x0 - 190, y0: box.y0 - 190, x1: box.x1 + 190, y1: box.y1 + 190 };
    const was = this.sim; const next = new PhysicsEngine(items, riders, opts); const same = was.n === next.n && was.nr === next.nr && was.trigs.length === next.trigs.length && was.props.length === next.props.length && !moved;
    if (same && grown) { while (keep < boxes.length && !hit(boxes[keep], grown)) keep++; }
    // Break state is stored by segment index, which an edit can shift, so stop before the first break.
    let good = 0; while (good < keep && !old[good + 1].broken.length) good++; keep = good;
    this.sim = next; const paths = this.paths, marks = this.marks; this.snaps = keep ? old.slice(0, keep + 1) : [next.snapshot()]; this.boxes = boxes.slice(0, keep); this.box = null; this.end = keep * SNAP_EVERY; this.paths = next.riders.map((_, k) => keep ? paths[k].slice(0, this.end) : []); this.marks = marks.filter(m => m.step <= this.end);
    if (keep) { const memo = new Map(), fix = q => q >= 0 ? this.remap(was, next, q, memo) : q; this.snaps = this.snaps.map((s, i) => i ? { ...s, S: s.S.map(S => ({ ...S, stroke: fix(S.stroke), wasStroke: fix(S.wasStroke) })) } : next.snapshot()); next.restore(this.snaps[keep]); }
    this.seek(Math.min(at, ends)); return { kept: this.end ? keep * SNAP_EVERY * DT : 0 };
  }
  remap(a, b, stroke, memo) { if (memo.has(stroke)) return memo.get(stroke); const s = a.segs.find(q => q.stroke === stroke); let r = -9; if (s) { const t = b.segs.find(q => q.x1 === s.x1 && q.y1 === s.y1 && q.x2 === s.x2 && q.y2 === s.y2 && q.arc === s.arc); if (t) r = t.stroke; } memo.set(stroke, r); return r; }
}
