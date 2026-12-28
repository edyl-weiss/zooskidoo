// The sled: three runner contacts, a curled nose and a rear deck, braced into a rigid frame.
export const S0 = 0, S1 = 1, S2 = 2, S3 = 3, S4 = 4;
export const SLED_PTS = [ // x, y, mass, radius
  [-20, 0, 1.0, 2.5], [0, 0, 1.0, 2.5], [20, 0, 1.0, 2.5], [28, -9, 0.6, 2.5], [-18, -9, 0.6, 2],
];
export const SLED_RODS = [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 0], [1, 4], [1, 3], [0, 3], [2, 4]];
export const SLED_EDGES = [[0, 2], [2, 3], [4, 3]];
