// Looks at how a puzzle got solved and gives that way a name. Different ideas make different names.
import { MATERIALS } from '../config.js'; import { inkUsed } from './goals.js'; import { ANSWERS } from './answers.js';
const MAT = { rocket: 'Zoomy', spring: 'Boingy', sticky: 'Gooey', ice: 'Slippy', float: 'Floaty', magnet: 'Buggy', breakaway: 'Crunchy', charcoal: 'Smudgy' }, TOY = { trampoline: 'Bouncy', cannon: 'Kaboom', block: 'Bonky', ball: 'Rolly', domino: 'Tippy' };
// S is the list of every rider's state when the puzzle was won
// `path` holds x, y, vx, vy per step for each rider. Toys nobody went near don't count.
const near = (i, paths) => !paths || paths.some(p => { const r = ['ball', 'domino', 'block'].includes(i.type) ? 450 : 130; for (let k = 0; k < p.length; k += 16) if (Math.abs(p[k] - i.x) < r && Math.abs(p[k + 1] - i.y) < r) return true; return false; });
export function wayOf(c, S, items, paths) {
  const mine = items.filter(i => !i.locked), rode = S.reduce((a, s) => a | (s.mats || 0), 0), out = [], goal = t => c.goals.some(g => g.t === t), any = k => S.some(s => s[k] > 0);
  for (const m in MAT) if (rode & (1 << MATERIALS[m].code) && mine.some(i => i.kind === 'stroke' && i.mat === m)) out.push(MAT[m]); for (const t in TOY) if (mine.some(i => i.type === t && near(i, paths))) out.push(TOY[t]);
  if (!goal('loop') && any('loops')) out.push('Loopy'); if (!goal('flip') && any('flips')) out.push('Flippy'); if (!goal('air') && S.some(s => s.maxAir >= 2)) out.push('Sky-High'); return out.length ? out.join(' ') : 'Plain Blue';
}
// The bonus star: a little extra something for show-offs
export const dareText = d => ({ ink: d.v ? `Only use ${d.v} crayon.` : 'Don’t draw anything, just use toys!', flip: 'Do a flip on the way.', loop: 'Do a loop on the way.', air: `Fly for ${d.v} whole seconds.`, no: `Don’t use any ${MATERIALS[d.m]?.name.toLowerCase()} crayon.`, toys: d.n ? `Only use ${d.n} toy.` : 'Don’t use any toys.', stars: `Get ${d.n === 1 ? 'the star' : 'all the stars'} too.` })[d.t];
export function dareMet(d, S, items) {
  const mine = items.filter(i => !i.locked); switch (d.t) { case 'ink': return inkUsed(items) <= d.v; case 'flip': return S.some(s => s.flips > 0); case 'loop': return S.some(s => s.loops > 0); case 'air': return S.some(s => s.maxAir >= d.v); case 'no': return !mine.some(i => i.mat === d.m); case 'toys': return mine.filter(i => i.kind === 'prop').length <= d.n; case 'stars': return S.some(s => s.stars >= d.n); } return false;
}
export const known = c => ANSWERS[c.id].keys;
