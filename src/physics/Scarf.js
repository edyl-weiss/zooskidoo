import { hyp } from '../util.js';
export const SCARF_N = 9, LINK = 6;
// A light chain hung from the neck. State is one flat array: x,y,ox,oy per knot.
export function initScarf(x, y, d = 1) { const s = new Float64Array(SCARF_N * 4); for (let i = 0; i < SCARF_N; i++) { s[i * 4] = s[i * 4 + 2] = x - i * LINK * 0.7 * d; s[i * 4 + 1] = s[i * 4 + 3] = y + i * LINK * 0.7; } return s; }
export function shiftScarf(s, f) { for (let i = 0; i < SCARF_N; i++) { const a = f(s[i * 4], s[i * 4 + 1]), b = f(s[i * 4 + 2], s[i * 4 + 3]); s[i * 4] = a[0]; s[i * 4 + 1] = a[1]; s[i * 4 + 2] = b[0]; s[i * 4 + 3] = b[1]; } }
export function stepScarf(s, ax, ay, g, step) {
  const flap = Math.sin(step * 0.19) * 0.035;
  for (let i = 1; i < SCARF_N; i++) {
    const k = i * 4; let vx = (s[k] - s[k + 2]) * 0.955, vy = (s[k + 1] - s[k + 3]) * 0.955; const v = hyp(vx, vy); if (v > 24) { vx *= 24 / v; vy *= 24 / v; }
    s[k + 2] = s[k]; s[k + 3] = s[k + 1]; s[k] += vx - vy * flap * (i / SCARF_N); s[k + 1] += vy + vx * flap * (i / SCARF_N) + g * 0.55;
  }
  s[2] = s[0]; s[3] = s[1]; s[0] = ax; s[1] = ay;
  for (let it = 0; it < 6; it++) for (let i = 1; i < SCARF_N; i++) {
    const a = i * 4 - 4, b = i * 4; let dx = s[b] - s[a], dy = s[b + 1] - s[a + 1]; const d = hyp(dx, dy) || 1e-6, e = (d - LINK) / d; if (d < LINK * 0.6) continue;
    if (i === 1) { s[b] -= dx * e; s[b + 1] -= dy * e; } else { s[a] += dx * e * 0.4; s[a + 1] += dy * e * 0.4; s[b] -= dx * e * 0.6; s[b + 1] -= dy * e * 0.6; }
  }
}
