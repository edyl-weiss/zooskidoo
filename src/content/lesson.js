// The quick tutorial: one hill, one red ramp, one big jump. The second half is built from wherever the first line ended.
import { pen, prop, stroke, resetSeeds } from './builder.js'; import { newProject } from '../editor/Document.js';
const lock = a => a.map(i => ({ ...i, locked: true }));
export const LEDGE = [60, 2], FLAG1 = [570, 182];
const floor = x => 318 + Math.sin(x * 0.0125) * 7 + 230 * Math.min(1, Math.max(0, (x - 700) / 800)); // grass under everything
export function lessonPage() {
  resetSeeds(7700); const S = (t, x, y, o) => prop(t, x, y, { locked: true, ...o }), ground = Array.from({ length: 80 }, (_, i) => [-300 + i * 40, floor(-300 + i * 40), 0.5]).flat();
  return newProject({ name: 'My very first track!', items: [...lock(pen(-70, -8, { mat: 'charcoal' }).line(130, 10).end()), S('flag', FLAG1[0], FLAG1[1] - 26, { layer: 'track' }), S('sun', 770, -20, { size: 0.9 }), S('cloud', 950, 20, { size: 0.8 }), S('cloud', 1420, 60, { size: 0.7 }), ...[['tree', 40, 0.75], ['pine', 150, 0.7], ['pine', 205, 0.55], ['tree', 1010, 0.7], ['pine', 1100, 0.7], ['tree', 1900, 0.8]].map(([t, x, size], i) => S(t, x, floor(x) + 2, { size, ch: 1 + i % 2 })), { ...stroke(ground, { mat: 'scenery', color: '#3f9a3c', width: 9 }), locked: true }], riders: null, start: { x: -10, y: -5, vx: 90 } });
}
// What to trace. Just points for the dotted line; the player's own line is what gets ridden.
export const hillGuide = () => pen(...LEDGE).ease(430, 180).line(180, 0).end()[0].pts;
export const rampGuide = (x, y) => pen(x, y).line(110, 0).curve(50, 0, 78, -10, 120, -20).end()[0].pts;
export function farSide(x, y, o = {}) { resetSeeds(7800); const { dx = 330, dy = 8, len = 640, k = 0.36 } = o, X = x + dx, d = len * k; return lock([prop('star', X + 40, y - 62, {}), ...pen(X, y + dy).curve(120, 30, 200, 200 * k, len * 0.5, d * 0.5).curve(len * 0.25, d * 0.28, len * 0.34, d * 0.5, len * 0.5, d * 0.5).line(620, 6).end(), prop('flag', X + len + 170, y + dy + d - 24, {})]); }
