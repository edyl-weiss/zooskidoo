// Shared constants. World units are CSS pixels at 100% zoom.
export const VERSION = '2.8.0';
export const SCHEMA = 2;           // 2: riders list, scenery animation
export const PHYSICS = 2;            // stored with published courses
export const HZ = 120;
export const DT = 1 / HZ;
export const GRAVITY = 700;          // units / s²
export const MAX_SPEED = 2600;       // units / s
export const RULE = 28;              // college-ruled line spacing
export const SNAP_EVERY = 60;        // steps between simulation snapshots

// Rideable materials. `code` is used by the physics engine.
export const MATERIALS = {
  classic:   { code: 0, key: '1', name: 'Classic',   color: '#2c62c9', mu: 0.003, icon: 'line',   help: 'My favorite! Scribble can ride on it!' },
  rocket:    { code: 1, key: '2', name: 'Rocket',    color: '#d8322c', mu: 0.003, icon: 'chev',   help: 'ZOOOOM! Super fast! It goes the way you draw it!', strength: true },
  scenery:   { code: -1, key: '3', name: 'Scenery',  color: '#2f9447', mu: 0,     icon: 'leaf',   help: 'Just for pretend! Scribble goes right through, like a ghost! Boo!' },
  sticky:    { code: 2, key: '4', name: 'Sticky',    color: '#ee7d1a', mu: 0.35,  icon: 'dots',   help: 'Eww, it’s like gum! It makes you go sloooow!', strength: true },
  spring:    { code: 3, key: '5', name: 'Spring',    color: '#7d46b8', mu: 0.003, icon: 'zig',    help: 'BOING! BOING! BOING! It throws you way up high!', strength: true },
  ice:       { code: 4, key: '6', name: 'Ice',       color: '#58b7dd', mu: 0.0001, icon: 'star6', help: 'Super duper slippery! Wheee!' },
  float:     { code: 5, key: '7', name: 'Float',     color: '#efb810', mu: 0.003, icon: 'bubble', help: 'You get all floaty like an ASTRONAUT!', strength: true },
  magnet:    { code: 6, key: '8', name: 'Magnet',    color: '#e8609c', mu: 0.003, icon: 'horse',  help: 'It sticks to you, even UPSIDE DOWN!!!', strength: true },
  breakaway: { code: 7, key: '9', name: 'Breakaway', color: '#8a5a33', mu: 0.005, icon: 'crack',  help: 'Bonk it really hard and it goes CRACK!', strength: true },
  charcoal:  { code: 8, key: '0', name: 'Charcoal',  color: '#2d2b2e', mu: 0.007, icon: 'rough',  help: 'It’s all smudgy! It gets on your fingers! Hee hee!' },
};
export const MAT_LIST = Object.keys(MATERIALS);
export const BOUNCE = 9;             // internal: bouncy props
export const MU = [];
for (const m of Object.values(MATERIALS)) if (m.code >= 0) MU[m.code] = m.mu;
MU[BOUNCE] = 0.02;

export const PAPERS = {
  college: { name: 'College ruled', base: [251, 248, 238], rule: 28, line: '#8fb4d8', margin: '#e58a9a' },
  wide:    { name: 'Wide ruled',    base: [251, 248, 238], rule: 40, line: '#8fb4d8', margin: '#e58a9a' },
  graph:   { name: 'Graph paper',   base: [250, 250, 244], rule: 24, line: '#9cc7bd', grid: true },
  blank:   { name: 'Sketchbook',    base: [249, 246, 239], rule: 0 },
  legal:   { name: 'Yellow legal pad', base: [252, 240, 158], rule: 32, line: '#7fa6cf', margin: '#dd7b84', double: true },
  dark:    { name: 'Construction paper', base: [43, 54, 64], rule: 0, dark: true },
};

export const DEFAULT_KEYS = {
  play: 'Space', restart: 'Enter', stop: 'Escape', crayon: 'KeyD', line: 'KeyL', curve: 'KeyC', eraser: 'KeyE',
  hand: 'KeyH', select: 'KeyV', pencil: 'KeyP', grid: 'KeyG', focus: 'KeyF', box: 'KeyB', checkpoint: 'KeyK',
  reverse: 'KeyR', prev: 'ArrowLeft', next: 'ArrowRight', ui: 'Tab', full: 'F11',
};
export const KEY_LABELS = {
  play: 'Go! (or pause)', restart: 'Start over', stop: 'Stop or cancel', crayon: 'Crayon', line: 'Straight line', curve: 'Curve',
  eraser: 'Eraser', hand: 'Hand', select: 'Select', pencil: 'Pencil', grid: 'Show grid', focus: 'Find Scribble',
  box: 'Open or shut the crayon box', checkpoint: 'Place checkpoint', reverse: 'Flip the track around',
  prev: 'Back a teeny bit', next: 'Forward a teeny bit', ui: 'Hide all the tools (or bring them back)', full: 'Fullscreen',
};
