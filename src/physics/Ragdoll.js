import { BUTT, SHO, HEAD, LH, RH, LF, RF } from './Rider.js';
// Loose joints that take over once Scribble lets go: ropes stop limbs over-stretching,
// spreaders (type 2) stop the body from folding into a knot.
export const RAG = [
  [SHO, LH, 0.8, 1, 23], [SHO, RH, 0.8, 1, 23], [BUTT, LF, 0.8, 1, 25], [BUTT, RF, 0.8, 1, 25],
  [LH, RH, 0.15, 2, 10], [LF, RF, 0.2, 2, 9], [SHO, LF, 0.2, 2, 20], [SHO, RF, 0.2, 2, 20], [HEAD, LH, 0.2, 2, 13], [HEAD, RH, 0.2, 2, 13],
];
// How hard a runner can hit before the ride ends. Square landings are forgiven most.
export const crashSpeed = align => 1350 * (0.74 + 0.26 * Math.max(0, align));
export const HEAD_CRASH = 860, TORSO_CRASH = 900;
