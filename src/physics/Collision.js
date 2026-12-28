import { hyp } from '../util.js';
// How far behind a one-sided line a point may already be and still count as "in front".
export const TOL = 3;

// Turns track strokes and static prop outlines into collision segments with joined ends.
export function addPath(out, pts, st, mat, str, two, stroke, tag, closed) {
  const first = out.length; let arc = 0;
  for (let i = st; i < pts.length; i += st) {
    let x1 = pts[i - st], y1 = pts[i - st + 1]; const x2 = pts[i], y2 = pts[i + 1], L = hyp(x2 - x1, y2 - y1); if (L < 0.01) continue;
    const n = Math.max(1, Math.ceil(L / 160)), tx = (x2 - x1) / L, ty = (y2 - y1) / L, l = L / n;
    for (let k = 0; k < n; k++) { out.push({ x1, y1, x2: x1 + tx * l, y2: y1 + ty * l, tx, ty, nx: ty, ny: -tx, len: l, mat, str, two: two ? 1 : 0, stroke, arc, ea: 0, eb: 0, tag, loop: 0 }); x1 += tx * l; y1 += ty * l; arc += l; }
  }
  const last = out.length; if (last === first) return; if (closed) for (let i = first; i < last; i++) out[i].loop = arc;
  // At convex joints the offset surface leaves a wedge; extending both neighbours closes it.
  const join = (a, b) => { const cr = a.tx * b.ty - a.ty * b.tx, d = a.tx * b.tx + a.ty * b.ty; const e = d > -0.2 ? Math.min(4, 3 * Math.abs(cr) / (1 + d)) : 0; if (cr > 0 || two) { a.eb = e; b.ea = e; } };
  for (let i = first + 1; i < last; i++) join(out[i - 1], out[i]);
  if (closed) join(out[last - 1], out[first]);
}

// Swept test of a round point against a segment. Returns the push distance along the
// normal (0 for no contact); the sign of `side.v` says which face was hit.
export const side = { v: 1 };
export function sweep(s, X, Y, RX, RY, r) {
  const dx = X - s.x1, dy = Y - s.y1; let s1 = dx * s.nx + dy * s.ny; if (!s.two && s1 >= r) return 0;
  const ex = RX - s.x1, ey = RY - s.y1; let s0 = ex * s.nx + ey * s.ny; side.v = 1;
  if (s.two) { if (s0 < 0) { s0 = -s0; s1 = -s1; side.v = -1; } if (s1 >= r) return 0; }
  else if (s0 < -TOL || (s0 < 0 && s1 > s0)) return 0;
  const t = dx * s.tx + dy * s.ty, a = -s.ea, b = s.len + s.eb, inside = t >= a && t <= b;
  if (s0 > r) {
    const f = (s0 - r) / (s0 - s1), t0 = ex * s.tx + ey * s.ty, tc = t0 + (t - t0) * f, within = tc >= a && tc <= b;
    if (!within) { if (!inside || s1 < -4) return 0; }
  } else if (!inside) return 0;
  return r - s1;
}
