// node tools/trace.mjs s6 k p...   prints where the riders go (k=-1: nothing drawn)
import { byId, setup, answer, wait } from '../src/story/levels.js'; import { PhysicsEngine } from '../src/physics/PhysicsEngine.js'; import { isPhysical } from '../src/editor/Document.js'; import { cleanRiders } from '../src/editor/Riders.js';
const [id, k, p, ev] = process.argv.slice(2), c = byId(id), q = p ? JSON.parse(p) : undefined, it = +k < 0 ? [] : answer(c, +k, q);
const R = c.riders ? cleanRiders(structuredClone(c.riders)).map(r => r.id === c.delay && +k >= 0 ? { ...r, delay: wait(c, +k, q) } : r) : c.start, s = new PhysicsEngine([...setup(c).filter(i => i.group !== 'loose'), ...it].filter(isPhysical), R);
const L = s.riders.map(() => []); const old = s.ev.bind(s); s.ev = (n, x, y, ...r) => { if (/look|home|press|gate|hand|cue|star|crash|button/.test(n)) console.log('  ', (s.S.step / 120).toFixed(2), n, x | 0, y | 0, ...r); return old(n, x, y, ...r); };
for (let i = 0; i < 2600; i++) { s.step(); if (i % 40 === 0) s.riders.forEach((r, j) => { if (r.S.on) { const [x, y] = s.center(j); L[j].push(`${x | 0},${y | 0}${r.S.crash ? 'X' : ''}`); } }); }
L.forEach((l, j) => console.log('R' + j, l.slice(0, 70).join(' '))); console.log({ seen: s.S.seen, fins: s.S.fins, still: s.S.still });
