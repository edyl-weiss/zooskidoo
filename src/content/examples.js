// The example tracks. Every one is ridden to its finish flag by the automated tests.
import { resetSeeds } from './builder.js'; import { DOODLES } from './doodles.js'; import { WONDERS } from './wonders.js';
import { cleanRiders } from '../editor/Riders.js'; import { newProject } from '../editor/Document.js';
// When each picture is being ridden, in seconds, so the camera can stand back and show all of it. `node tools/ride.mjs shots` prints these.
const SHOTS = [[[2.5, 10.3]], [[3, 9]], [[0, 5.8]], [[2.5, 5.2], [4.8, 7.8], [7.4, 9.4]], [[3.1, 10.5], [10.1, 14.2]], [[0, 4.3], [3.9, 9.8], [9.4, 14.4], [14, 15.7]], [[2.9, 6.6], [6.5, 9.8]], [[0, 7.1], [8.9, 13.1]], [[0, 7.6], [9, 13.7]], [[2.5, 9.3], [8.9, 11.8]], [[2.4, 8.7], [9, 16.3]], [[2.5, 7.8], [8, 11.7]]];
export const EXAMPLES = [...WONDERS, ...DOODLES];
const shots = (F, T) => F.flatMap(([x, y, w, h], i) => [{ t: Math.max(T[i][0], i ? T[i - 1][1] : 0), x, y, z: Math.min(1180 / w, 660 / h, 1.1), dur: 0.7, ease: 'smooth', follow: false, look: 0.4 }, { t: T[i][1], x: 0, y: 0, z: 0.9, dur: 0.7, ease: 'smooth', follow: true, look: 0.4 }]);
export function example(i) { resetSeeds(1000 * (i + 1)); const e = EXAMPLES[i](), seen = new Set(); for (const q of e.it) { while (seen.has(q.id)) q.id += 'x'; seen.add(q.id); } return newProject({ id: 'example' + i, name: e.name, author: 'Zoo Skidoo', items: e.it, ...(e.riders ? { riders: cleanRiders(e.riders) } : { start: e.start }), paper: e.paper || 'college', cine: SHOTS[i] ? shots(e.frames, SHOTS[i]) : [], note: e.note }); }
