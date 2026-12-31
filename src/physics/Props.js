// Physical definition of every placeable object. Drawing lives in rendering/PropRenderer.js.
import { rot } from '../util.js';
import { MATERIALS, BOUNCE } from '../config.js';
const M = n => MATERIALS[n].code;
const D = Math.PI / 180;

// f: what can be changed after placing. g: toolbox drawer. how: the tip. `old` toys left the box, but pages that have them keep them.
export const PROPS = {
  tune:      { name: 'Music note', how: 'Put it over your track and it plays when Scribble rides past! Use a whole bunch to make a song', g: 'physics', w: 40, h: 56, f: ['size'] },
  ramp:      { name: 'Wooden ramp', how: 'Ride up it and jump off the end!', g: 'physics', w: 130, h: 60, f: ['size'] },
  trampoline:{ name: 'Trampoline', how: 'Land on it and bounce! If you fall from higher you bounce higher', g: 'physics', w: 100, h: 34, f: ['size', 'str'] },
  spring:    { name: 'Spring', how: 'It goes boing when you roll over it', g: 'physics', w: 44, h: 40, f: ['size', 'str'] },
  seesaw:    { name: 'Seesaw', how: 'It tips when you ride over it, like at the playground', g: 'physics', w: 170, h: 60, f: ['size'] },
  swing:     { name: 'Swing', how: 'It swings when you land on it', g: 'physics', w: 110, h: 130, cy: -55, f: ['size'] },
  ball:      { name: 'Rolling ball', how: 'It rolls down your track and Scribble can push it too!', g: 'physics', w: 34, h: 34, f: ['size', 'str'], strName: 'How heavy' },
  pendulum:  { name: 'Swingy weight', how: 'It swings down and bonks you! Turn it to pick where it starts', g: 'physics', w: 50, h: 160, cy: 60, f: ['size', 'str'], strName: 'How heavy', rot0: 60 * D },
  block:     { name: 'Pushy block', how: 'Crash into it and push it', g: 'physics', w: 40, h: 40, f: ['size', 'str'], strName: 'How heavy' },
  domino:    { name: 'Domino', how: 'Line up a whole bunch and knock them all over, it’s the best!', g: 'physics', w: 14, h: 54, f: ['size'] },
  falling:   { name: 'Uh-oh platform', how: 'It falls down after you land on it so go go go!', g: 'physics', w: 100, h: 16, f: ['size'] },
  mover:     { name: 'Slidey platform', how: 'It slides back and forth and you have to jump at the right time', g: 'physics', w: 100, h: 16, f: ['size', 'str', 'dir', 'range'], strName: 'How fast' },
  fan:       { name: 'Fan', how: 'It blows you around, and if you point it up you can float over a hole', g: 'physics', w: 60, h: 50, f: ['size', 'str'] },
  boost:     { name: 'Boost pad', how: 'Put it on your track and it zooms you forward', g: 'physics', w: 84, h: 14, f: ['size', 'str'] },
  barrier:   { name: 'Smashy wall', how: 'Go really fast and you smash right through it! If you’re too slow you go bonk', g: 'physics', w: 24, h: 84, f: ['size', 'str'], strName: 'How tough' },
  bumper:    { name: 'Bumper', how: 'It bounces you away like in pinball', g: 'physics', w: 48, h: 48, f: ['size', 'str'] },
  cannon:    { name: 'Cannon', how: 'Ride into it and it shoots you out! Turn it to aim', g: 'physics', w: 90, h: 60, f: ['size', 'str'], rot0: -40 * D },
  portal:    { name: 'Portal', how: 'You need two that are the same color, and then you go in one and come out the other one! It’s magic', g: 'physics', w: 40, h: 90, f: ['size', 'ch'] },
  ruler:     { name: 'Ruler bridge', how: 'Put it over a hole and ride across, it’s a bridge', g: 'school', w: 240, h: 18, f: ['size'] },
  rubber:    { name: 'Rubber band', how: 'Put it over a hole and it bounces you back up', g: 'school', w: 100, h: 30, f: ['size', 'str'], str0: 1.4 },
  eraser:    { name: 'Bouncy eraser', how: 'Land on it and bounce!', g: 'school', w: 64, h: 32, f: ['size', 'str'] },
  pencil:    { name: 'Pencil ramp', how: 'It’s a long pointy ramp, turn it to make it steeper', g: 'school', w: 170, h: 14, f: ['size'], rot0: -14 * D },
  binder:    { name: 'Binder clip', how: 'Clip it on a toy that moves and then it can’t move anymore', g: 'school', w: 44, h: 44, f: ['size'] },
  paperclip: { name: 'Paper clip rail', how: 'It’s so slippery you just go wheeee!', g: 'school', w: 170, h: 26, f: ['size'] },
  sticky:    { name: 'Sticky note', how: 'It’s a teeny tiny place to land, I bet you can do it!', g: 'school', w: 74, h: 70, cy: 30, f: ['size'] },
  book:      { name: 'Book', how: 'It’s a big heavy step and you can ride on top', g: 'school', w: 120, h: 76, f: ['size'] },
  sharpener: { name: 'Pencil sharpener', how: 'It’s sticky on top so it slows you down', g: 'school', w: 56, h: 38, f: ['size', 'str'], strName: 'How sticky' },
  crayonbox: { name: 'Crayon box', how: 'It’s heavy so go fast if you want to push it over', g: 'school', w: 52, h: 66, f: ['size', 'str'], strName: 'How heavy' },
  plane:     { name: 'Paper airplane', how: 'It flies back and forth, land on it and get a ride!', g: 'school', w: 120, h: 30, f: ['size', 'str', 'dir'], strName: 'How fast' },
  flag:      { name: 'Finish flag', how: 'Get here and you win!', g: 'goals', w: 50, h: 80, cy: -40, f: ['size'] },
  star:      { name: 'Star', how: 'Touch it to get it, and put it somewhere really hard to reach', g: 'goals', w: 34, h: 34, f: ['size'] },
  target:    { name: 'Bullseye', how: 'Try to land right in the middle, bullseye!', g: 'goals', w: 130, h: 14, f: ['size'] },
  bell:      { name: 'School bell', how: 'Bonk it and it goes ding', g: 'goals', w: 40, h: 46, f: ['size'] },
  checkpoint:{ name: 'Checkpoint', old: true, g: 'goals', w: 30, h: 60, cy: -30, f: ['size'] },
  // Only puzzles use these three, so they aren't in the toolbox
  button:    { name: 'Big button', old: true, g: 'physics', w: 60, h: 24, f: ['ch'] },
  gate:      { name: 'Gate', old: true, g: 'physics', w: 24, h: 150, cy: -75, f: ['ch'] },
  mouth:     { name: 'Hungry monster', old: true, g: 'goals', w: 150, h: 150, cy: -75, f: ['size'] },
  // The story uses these
  look:      { name: 'Something to see', old: true, g: 'goals', w: 90, h: 90, f: [] },
  home:      { name: 'The end', old: true, g: 'goals', w: 90, h: 90, f: [] },
  cue:       { name: 'Paw sign', old: true, g: 'goals', w: 44, h: 90, cy: -30, f: [] },
  lift:      { name: 'Elevator', old: true, g: 'physics', w: 130, h: 20, f: [] },
  handoff:   { name: 'Tag', how: 'Ride past it and your friend who’s waiting gets to go', g: 'goals', w: 30, h: 60, cy: -30, f: ['size', 'to'] },
  sun:       { name: 'Sun', g: 'stickers', w: 130, h: 130, f: ['size'] },
  cloud:     { name: 'Cloud', g: 'stickers', w: 130, h: 60, f: ['size'] },
  tree:      { name: 'Tree', g: 'stickers', w: 70, h: 110, cy: -55, f: ['size', 'ch'], chName: 'Look' },
  pine:      { name: 'Pine tree', g: 'stickers', w: 64, h: 110, cy: -55, f: ['size', 'ch'], chName: 'Look' },
  house:     { name: 'House', g: 'stickers', w: 110, h: 100, cy: -50, f: ['size', 'ch'], chName: 'Look' },
  school:    { name: 'School', g: 'stickers', w: 230, h: 130, cy: -65, f: ['size'] },
  mountain:  { name: 'Mountain', g: 'stickers', w: 260, h: 170, cy: -85, f: ['size', 'ch'], chName: 'Look' },
  spectator: { name: 'Cheering kid', g: 'stickers', w: 40, h: 64, cy: -32, f: ['size', 'ch'], chName: 'Look' },
  bird:      { name: 'Bird', g: 'stickers', w: 40, h: 20, f: ['size'] },
  monster:   { name: 'Monster', g: 'stickers', w: 110, h: 110, cy: -55, f: ['size', 'ch'], chName: 'Look' },
  glider:    { name: 'Floaty airplane', g: 'stickers', w: 60, h: 30, f: ['size'] },
  arrow:     { name: 'Arrow', g: 'stickers', w: 80, h: 30, f: ['size'] },
  crumbs:    { name: 'Eraser crumbs', g: 'stickers', w: 70, h: 24, f: ['size', 'ch'], chName: 'Look' },
  note:      { name: 'Handwriting', g: 'stickers', w: 160, h: 30, f: ['size', 'text'] },
};
export const DRAWERS = { physics: 'Playground', school: 'School supplies', goals: 'Flags and stars', stickers: 'Doodles' };
export const isDecor = t => PROPS[t].g === 'stickers';

const box = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

// `b` is a builder supplied by the engine. All coordinates are local; it applies size, rotation and position.
export function buildProp(b, p) {
  const str = p.str ?? 1;
  const block = (w, h, m) => {
    const c = box(w, h).map(q => b.pt(q[0], q[1], m / 4, 2));
    for (let i = 0; i < 4; i++) { b.rod(c[i], c[(i + 1) % 4], 1); b.edge(c[i], c[(i + 1) % 4], 1.5); }
    b.rod(c[0], c[2], 1); b.rod(c[1], c[3], 1);
  };
  const plank = (w, m, r = 5) => { const a = b.pt(-w / 2, 0, m / 2, r), c = b.pt(w / 2, 0, m / 2, r); b.rod(a, c, 1); b.edge(a, c, r); return [a, c]; };
  switch (p.type) {
    case 'ramp': b.poly([[-65, 28], [65, -28], [65, 30], [-65, 30]], 0); break;
    case 'pencil': b.poly([[-85, -6], [70, -6], [85, 0], [70, 6], [-85, 6]], 0); break;
    case 'ruler': b.poly(box(240, 16), 0); break;
    case 'book': b.poly(box(120, 76), 0); break;
    case 'sticky': b.poly([[-36, -4], [36, -4], [36, 6], [-36, 6]], 0); break;
    case 'eraser': b.poly(box(64, 32), BOUNCE, str * 0.95); break;
    case 'trampoline': b.seg(-46, -12, 46, -12, BOUNCE, 1.15 * str); b.poly([[-50, -10], [-46, -10], [-40, 16], [-46, 16]], 0); b.poly([[46, -10], [50, -10], [46, 16], [40, 16]], 0); break;
    case 'spring': b.seg(-20, -16, 20, -16, M('spring'), str); break;
    case 'rubber': b.seg(-46, 0, 46, 0, M('spring'), str, 1); break;
    case 'bumper': { const q = []; for (let i = 0; i < 16; i++) q.push([Math.cos(i * Math.PI / 8) * 22, Math.sin(i * Math.PI / 8) * 22]); b.poly(q, BOUNCE, 1.6 * str); break; }
    case 'boost': b.seg(-42, 0, 42, 0, M('rocket'), 1.6 * str); break;
    case 'paperclip': b.seg(-72, 0, 72, 0, M('ice'), 1, 1); break;
    case 'sharpener': b.poly(box(56, 38), M('sticky'), str); break;
    case 'barrier': b.seg(0, 40, 0, 0, M('breakaway'), 0.6 * str, 1); b.seg(0, 0, 0, -42, M('breakaway'), 0.6 * str, 1); break;
    case 'gate': b.seg(0, 0, 0, -150, M('charcoal'), 1, 1); break;
    case 'target': b.seg(-60, 0, 60, 0, 8, 1); break;
    case 'ball': b.pt(0, 0, 1.6 * str, 16); break;
    case 'pendulum': { const a = b.pt(0, 0, 0, 0), c = b.pt(0, 120, 2.6 * str, 18); b.rod(a, c, 1); break; }
    case 'block': block(38, 38, 2 * str); break;
    case 'domino': block(12, 52, 0.8); break;
    case 'crayonbox': block(50, 64, 4 * str); break;
    case 'seesaw': {
      const [a, c] = plank(160, 2.2), o = b.pt(0, 0, 0, 0); b.rod(a, o, 1); b.rod(c, o, 1);
      const la = b.pt(-80, 0, 0, 0), lc = b.pt(80, 0, 0, 0), lim = 40 * b.s; b.rod(a, la, 0.8, 1, lim); b.rod(c, lc, 0.8, 1, lim); break;
    }
    case 'swing': { const [a, c] = plank(96, 2), l = b.pt(-48, -115, 0, 0), r = b.pt(48, -115, 0, 0); b.rod(a, l, 1); b.rod(c, r, 1); break; }
    case 'falling': case 'mover': case 'plane': case 'lift': plank(p.type === 'plane' ? 104 : 90, 0, 5); break;
  }
}
export { rot };
