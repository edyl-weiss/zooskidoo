// Scribble's body points and how they hold on to the sled.
export const BUTT = 5, SHO = 6, HEAD = 7, LH = 8, RH = 9, LF = 10, RF = 11, HAT = 12, N_VEH = 13;
export const RIDER_PTS = [
  [-7, -13, 1.2, 4], [-8, -33, 0.8, 5], [-7, -47, 0.35, 8], [14, -21, 0.12, 2.5], [16, -19, 0.12, 2.5], [15, -12, 0.15, 3], [18, -11, 0.15, 3], [-7, -56, 0.05, 4],
];
// a, b, stiffness, type (0 rod, 1 rope), crouched length factor
export const BODY = [[BUTT, SHO, 0.9, 0, 0.62], [SHO, HEAD, 0.9, 0, 0.9], [BUTT, HEAD, 0.35, 0, 0.66]];
export const BINDS = [
  [BUTT, 4, 0.9, 0, 1], [BUTT, 1, 0.9, 0, 1], [BUTT, 0, 0.8, 0, 1], [BUTT, 2, 0.5, 0, 1],
  [SHO, 0, 0.35, 0, 0.7], [SHO, 3, 0.35, 0, 1.0], [LH, 3, 0.6, 0, 1], [RH, 3, 0.6, 0, 1], [LF, 3, 0.6, 0, 1], [RF, 3, 0.6, 0, 1], [LH, 2, 0.4, 0, 1], [RH, 2, 0.4, 0, 1], [LF, 1, 0.4, 0, 1], [RF, 1, 0.4, 0, 1],
];
