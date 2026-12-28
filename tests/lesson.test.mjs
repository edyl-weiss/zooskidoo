import test from 'node:test'; import assert from 'node:assert/strict';
import { lessonPage, hillGuide, rampGuide, farSide } from '../src/content/lesson.js'; import { stroke, pen } from '../src/content/builder.js'; import { PhysicsEngine } from '../src/physics/PhysicsEngine.js'; import { isPhysical } from '../src/editor/Document.js';
const ride = items => { const s = new PhysicsEngine(items.filter(isPhysical), lessonPage().riders); for (let i = 0; i < 2400; i++) { s.step(); const S = s.S; if (S.finish) return 'finish'; if (S.crash || S.lost || S.stuck) return 'splat'; } return 'slow'; };
// a wobbly small hand: slow drift plus a little shake, sometimes stretched
const hand = (pts, seed, amt) => { const o = []; for (let i = 0; i < pts.length; i += 3) { const u = i / pts.length, f = Math.min(1, u * 8); o.push(pts[i] + f * Math.sin(u * 7 + seed) * amt, pts[i + 1] + f * (Math.sin(u * 9 + seed * 2.3) * amt + Math.sin(u * 37 + seed) * amt * 0.12), 0.6); } return o; };
const score = (amt, o) => { let a = 0, b = 0; const N = 40; for (let s = 1; s <= N; s++) { const base = lessonPage().items, hill = stroke(hand(hillGuide(), s, amt)), e = hill.pts.slice(-3); if (ride([...base, hill]) === 'finish') a++; const r2 = stroke(hand(rampGuide(e[0], e[1]), s + 9, amt * 0.6), { mat: 'rocket' }); if (ride([...base.filter(i => i.type !== 'flag'), hill, r2, ...farSide(e[0], e[1], o)]) === 'finish') b++; } return [a / N, b / N]; };
test('tracing the dots works both times', () => { assert.deepEqual(score(0), [1, 1]); });
test('so does a wobbly little hand', () => { const [a, b] = score(12); assert.ok(a >= 0.9, "hill " + a); assert.ok(b >= 0.85, 'ramp ' + b); });
test('doing nothing does not win', () => { assert.notEqual(ride(lessonPage().items), 'finish'); assert.ok(pen); });
