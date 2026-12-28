// Scenery motion. A pure function of course time and recorded triggers, so scrubbing,
// slow motion, prediction and export always agree.
import { DT } from '../config.js'; import { uid, clamp, lerp } from '../util.js';
const S = Math.sin, PI = Math.PI;
export const KINDS = {
  rotate: { name: 'Spin', amt: 360, unit: '°', min: -1080, max: 1080, dur: 3, loop: 1, ease: 'steady' }, swing: { name: 'Swing', amt: 25, unit: '°', min: 1, max: 180, dur: 1.6, loop: 1, wave: 1 }, bounce: { name: 'Bounce', amt: 30, min: 1, max: 400, dur: 0.8, loop: 1, wave: 1 }, float: { name: 'Float', amt: 12, min: 1, max: 300, dur: 3, loop: 1, wave: 1 }, shake: { name: 'Shake', amt: 5, min: 1, max: 60, dur: 0.8, wave: 1 },
  path: { name: 'Follow a path', dur: 4 }, follow: { name: 'Follow a rider', dur: 1 }, fade: { name: 'Fade out', dur: 1.2 }, appear: { name: 'Appear', dur: 0.4 }, disappear: { name: 'Poof! Gone', dur: 0.05 }, color: { name: 'Change color', dur: 1.2 }, grow: { name: 'Grow', amt: 2, unit: '×', min: 1.05, max: 6, step: 0.05, dur: 1.2 }, shrink: { name: 'Shrink', amt: 0.3, unit: '×', min: 0, max: 0.95, step: 0.05, dur: 1.2 }, keys: { name: 'My own moves', dur: 2 },
};
export const EASES = { smooth: u => u * u * (3 - 2 * u), steady: u => u, zip: u => 1 - (1 - u) ** 3, boing: u => u === 0 || u === 1 ? u : 1 + 2 ** (-9 * u) * S((u * 9 - 0.75) * 2 * PI / 3) };
export const mkAnim = (kind, o = {}) => ({ id: uid('a'), kind, amt: KINDS[kind].amt ?? 0, dur: KINDS[kind].dur, delay: 0, ease: KINDS[kind].ease || 'smooth', loop: !!KINDS[kind].loop, pong: false, when: 'clock', rider: 'any', x: 0, y: 0, r: 80, repeat: false, pivot: null, color: '#d8322c', path: [], keys: [], follow: '', ...o });
export function cleanAnim(q) {
  if (!q || typeof q !== 'object' || !KINDS[q.kind]) return null; const n = (v, d, a, b) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : d, D = KINDS[q.kind], hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : null, s = (v, d) => typeof v === 'string' && /^[\w-]{0,60}$/.test(v) ? v : d;
  return { id: s(q.id, '') || uid('a'), kind: q.kind, amt: n(q.amt, D.amt ?? 0, -5000, 5000), dur: n(q.dur, D.dur, 0.05, 600), delay: n(q.delay, 0, 0, 3600), ease: EASES[q.ease] ? q.ease : 'smooth', loop: !!q.loop, pong: !!q.pong, when: ['clock', 'pass', 'near', 'land'].includes(q.when) ? q.when : 'clock', rider: s(q.rider, 'any') || 'any', x: n(q.x, 0, -1e7, 1e7), y: n(q.y, 0, -1e7, 1e7), r: n(q.r, 80, 5, 5000), repeat: !!q.repeat, pivot: Array.isArray(q.pivot) && q.pivot.length === 2 && q.pivot.every(Number.isFinite) ? q.pivot.slice() : null, color: hex(q.color) || '#d8322c', path: Array.isArray(q.path) && q.path.length % 2 === 0 && q.path.every(Number.isFinite) ? q.path.slice(0, 4000) : [], keys: (Array.isArray(q.keys) ? q.keys : []).slice(0, 60).map(k => ({ t: n(k?.t, 0, 0, 1), x: n(k?.x, 0, -1e5, 1e5), y: n(k?.y, 0, -1e5, 1e5), a: n(k?.a, 0, -3600, 3600), s: n(k?.s, 1, 0, 20), o: n(k?.o, 1, 0, 1), c: hex(k?.c) })).sort((a, b) => a.t - b.t), follow: s(q.follow, '') };
}
// What the engine has to watch for. Items sharing one animation share one trigger.
export function physicsOpts(p, items) {
  const ids = new Set(p.riders.map(r => r.id)), seen = new Set(), trigs = []; for (const i of items) { const a = i.anim; if (!a || a.when === 'clock' || seen.has(a.id)) continue; seen.add(a.id); trigs.push({ id: a.id, when: a.when, x: a.x, y: a.y, r: a.r, rider: ids.has(a.rider) ? a.rider : 'any', repeat: a.repeat, len: a.dur + a.delay }); } return { pileup: !!p.pileup, trigs };
}
const REST = { dx: 0, dy: 0, a: 0, s: 1, o: 1, mix: 0, col: null };
// time in seconds. sim may be null (rest pose or preview); pre = force triggers to have fired at time 0.
export function evalAnim(A, time, sim, pre) {
  let t0 = 0, k = -1, on = true; if (A.when !== 'clock' && !pre) { k = sim ? sim.trigs.findIndex(t => t.id === A.id) : -1; const st = k >= 0 ? sim.tr[k * 4] : 0; on = !!st && st * DT <= time + 1e-9; t0 = st * DT; }
  let u = on ? (time - t0 - A.delay) / A.dur : 0; const started = on && u >= 0; if (u < 0) u = 0; const D = KINDS[A.kind];
  if (D.wave) { if (!started || (!A.loop && u >= 1)) return REST; const w = 2 * PI * u; if (A.kind === 'swing') return { ...REST, a: S(w) * A.amt * PI / 180 }; if (A.kind === 'bounce') return { ...REST, dy: -Math.abs(S(PI * u)) * A.amt }; if (A.kind === 'float') return { ...REST, dy: S(w) * A.amt, dx: S(w * 0.5) * A.amt * 0.3 }; const q = A.loop ? 1 : 1 - u; return { ...REST, dx: S(u * A.dur * 47) * A.amt * q, dy: S(u * A.dur * 61 + 1) * A.amt * 0.5 * q }; }
  if (A.kind === 'follow') { if (!started || !sim) return REST; const R = sim.riders.find(r => r.st.id === A.follow) || (k >= 0 ? sim.riders[sim.tr[k * 4 + 1]] : null) || sim.riders[0], c = sim.center(R.k), b = k >= 0 && R.k === sim.tr[k * 4 + 1] ? [sim.tr[k * 4 + 2], sim.tr[k * 4 + 3]] : [R.st.x, R.st.y - 12]; const f = Math.min(1, u * A.dur * 3); return { ...REST, dx: (c[0] - b[0]) * f, dy: (c[1] - b[1]) * f }; }
  if (A.loop) { u = A.pong ? 1 - Math.abs(u % 2 - 1) : u % 1; } else if (A.pong) u = u >= 2 ? 0 : 1 - Math.abs(u - 1); else u = Math.min(1, u); const e = EASES[A.ease](u);
  switch (A.kind) {
    case 'rotate': return { ...REST, a: e * A.amt * PI / 180 }; case 'fade': return { ...REST, o: 1 - clamp(e, 0, 1) }; case 'appear': return { ...REST, o: clamp(e, 0, 1) }; case 'disappear': return { ...REST, o: started ? 1 - clamp(e, 0, 1) : 1 }; case 'color': return { ...REST, mix: clamp(e, 0, 1), col: A.color }; case 'grow': case 'shrink': return { ...REST, s: Math.max(0, 1 + (A.amt - 1) * e) };
    case 'path': { const p = A.path, n = p.length / 2; if (n < 2) return REST; const f = clamp(e, 0, 1) * (n - 1), i = Math.min(n - 2, f | 0), v = f - i; return { ...REST, dx: lerp(p[i * 2], p[i * 2 + 2], v) - p[0], dy: lerp(p[i * 2 + 1], p[i * 2 + 3], v) - p[1] }; }
    case 'keys': { const K = A.keys; if (!K.length) return REST; let i = 0; while (i < K.length - 1 && K[i + 1].t <= u) i++; const a = K[i], b = K[Math.min(K.length - 1, i + 1)], d = b.t - a.t, v = d > 0 ? EASES[A.ease](clamp((u - a.t) / d, 0, 1)) : 0, L = q => lerp(a[q], b[q], v); return { dx: L('x'), dy: L('y'), a: L('a') * PI / 180, s: Math.max(0, L('s')), o: clamp(L('o'), 0, 1), mix: b.c ? (a.c === b.c ? 1 : a.c ? 1 : v) : a.c ? 1 - v : 0, col: b.c || a.c }; }
  } return REST;
}
