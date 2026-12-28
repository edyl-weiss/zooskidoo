// Uniform grid over static line segments. Query results are always sorted by segment
// index so that collision order never depends on how the page was edited.
export class SpatialHash {
  constructor(cell = 48) { this.c = cell; this.m = new Map(); this.stamp = new Uint32Array(0); this.q = 0; this.out = []; }
  key(cx, cy) { return (cx + 1e6) * 4194304 + (cy + 1e6); }
  build(segs) {
    this.m.clear(); this.stamp = new Uint32Array(segs.length); this.q = 0; const c = this.c;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], pad = 4;
      const x0 = Math.floor((Math.min(s.x1, s.x2) - pad) / c), x1 = Math.floor((Math.max(s.x1, s.x2) + pad) / c);
      const y0 = Math.floor((Math.min(s.y1, s.y2) - pad) / c), y1 = Math.floor((Math.max(s.y1, s.y2) + pad) / c);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const k = this.key(cx, cy); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(i); }
    }
  }
  query(x0, y0, x1, y1) {
    const o = this.out, c = this.c; o.length = 0; const q = ++this.q;
    const a0 = Math.floor(x0 / c), a1 = Math.floor(x1 / c), b0 = Math.floor(y0 / c), b1 = Math.floor(y1 / c);
    for (let cx = a0; cx <= a1; cx++) for (let cy = b0; cy <= b1; cy++) {
      const a = this.m.get(this.key(cx, cy)); if (!a) continue;
      for (let i = 0; i < a.length; i++) { const s = a[i]; if (this.stamp[s] !== q) { this.stamp[s] = q; o.push(s); } }
    }
    if (o.length > 1) o.sort((a, b) => a - b);
    return o;
  }
}
