// Shared constants. World units are CSS pixels at 100% zoom.
export const VERSION = '2.15.0';
export const SCHEMA = 2;           // 2: riders list, scenery animation
export const PHYSICS = 4;            // stored with published courses
export const HZ = 120;
export const DT = 1 / HZ;
export const GRAVITY = 700;          // units / s²
export const MAX_SPEED = 2600;       // units / s
export const RULE = 28;              // college-ruled line spacing
export const SNAP_EVERY = 60;        // steps between simulation snapshots

// Rideable materials. `code` is used by the physics engine.
// help: what it does. how: how to use it. `old` crayons are out of the box, but pages, puzzles and toys made with them still work.
export const MATERIALS = {
  classic:   { code: 0, key: '1', name: 'Classic',   color: '#2c62c9', mu: 0.003, icon: 'line',   help: 'This is the main one and you ride on it, it’s my favorite!', how: 'Draw it going down and Scribble goes faster and faster and faster!' },
  rocket:    { code: 1, key: '2', name: 'Rocket',    color: '#d8322c', mu: 0.003, icon: 'chev',   help: 'This one pushes you and it’s so fast!', how: 'It pushes whichever way you draw it so you can even go up hills', strength: true },
  spring:    { code: 3, key: '3', name: 'Spring',    color: '#7d46b8', mu: 0.003, icon: 'zig',    help: 'It’s bouncy and it throws you way up in the air!', how: 'Draw a little bit right before a hole and you’ll fly right over it!', strength: true },
  magnet:    { code: 6, key: '4', name: 'Magnet',    color: '#e8609c', mu: 0.003, icon: 'horse',  help: 'It sticks to you even when you’re upside down!', how: 'Draw a track that curls up over your head and you won’t fall off, I tried it! The little arrows show the sticky side', strength: true },
  float:     { code: 5, key: '5', name: 'Float',     color: '#efb810', mu: 0.003, icon: 'bubble', help: 'It makes you floaty like on the moon!', how: 'Put it at the end of a ramp and you get floaty for one second and go way way farther!', strength: true },
  sticky:    { code: 2, key: '6', name: 'Sticky',    color: '#ee7d1a', mu: 0.35,  icon: 'dots',   help: 'It’s like gum! It makes you go really slow', how: 'Put it where you want to stop, like before a big cliff', strength: true },
  scenery:   { code: -1, key: '7', name: 'Scenery',  color: '#2f9447', mu: 0,     icon: 'leaf',   help: 'This one’s just pretend! Scribble goes right through it like a ghost', how: 'Draw trees and monsters and stuff, you can pick any color' },
  ice:       { code: 4, name: 'Ice',       color: '#58b7dd', mu: 0.0001, icon: 'star6', help: '', old: true },
  breakaway: { code: 7, name: 'Breakaway', color: '#8a5a33', mu: 0.005, icon: 'crack',  help: '', strength: true, old: true },
  charcoal:  { code: 8, name: 'Charcoal',  color: '#2d2b2e', mu: 0.007, icon: 'rough',  help: '', old: true },
};
export const MAT_LIST = Object.keys(MATERIALS).filter(m => !MATERIALS[m].old);
export const BOUNCE = 9;             // internal: bouncy props
export const MU = [];
for (const m of Object.values(MATERIALS)) if (m.code >= 0) MU[m.code] = m.mu;
MU[BOUNCE] = 0.02;

export const PAPERS = {
  college: { name: 'College ruled', base: [251, 248, 238], rule: 28, line: '#8fb4d8', margin: '#e58a9a' },
  wide:    { name: 'Wide ruled',    base: [251, 248, 238], rule: 40, line: '#8fb4d8', margin: '#e58a9a', old: true }, // only on pages that already use it
  graph:   { name: 'Graph paper',   base: [250, 250, 244], rule: 24, line: '#9cc7bd', grid: true },
  blank:   { name: 'Sketchbook',    base: [249, 246, 239], rule: 0 },
  legal:   { name: 'Yellow legal pad', base: [252, 240, 158], rule: 32, line: '#7fa6cf', margin: '#dd7b84', double: true },
  dark:    { name: 'Construction paper', base: [43, 54, 64], rule: 0, dark: true },
};

export const KEYS = {
  play: 'Space', restart: 'Enter', stop: 'Escape', crayon: 'KeyD', line: 'KeyL', eraser: 'KeyE', select: 'KeyV', hand: 'KeyH', reverse: 'KeyR', focus: 'KeyF',
};
export const KEY_LABELS = {
  play: 'Go (or pause)', restart: 'Start over', stop: 'Stop or cancel', crayon: 'Crayon', line: 'Straight line', eraser: 'Eraser', select: 'Grab stuff', hand: 'Slide the paper', reverse: 'Flip the track around', focus: 'Find Scribble',
};
