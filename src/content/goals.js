import { pathLen } from '../util.js';
import { MATERIALS } from '../config.js';
import { PROPS } from '../physics/Props.js';
export const goalText = g => ({ finish: 'Get to the flag!', stars: g.n === 1 ? 'Get the star!' : `Get all ${g.n} stars!`, loop: g.n > 1 ? `Do ${g.n} loops!` : 'Go all the way around a loop!', flip: 'Do a flip in the air!', speed: `Hit a speed of ${g.v} while you’re on a track!`, air: `Fly for ${g.v} whole seconds.`, target: 'Land on the red dot!', bell: 'Ring the bell, but not with Scribble’s box!', ring: 'Ring the bell!', break: 'Smash the wall!', park: 'Stop in the parking spot!', sync: `Everybody finishes at the same time. (${g.v} seconds apart is okay)` })[g.t];
export const goalMet = (g, S) => { switch (g.t) { case 'finish': return !!S.finish; case 'stars': return S.stars >= g.n; case 'loop': return S.loops >= (g.n || 1) && !S.crash; case 'flip': return S.flips >= 1 && !S.crash; case 'speed': return S.maxG >= g.v; case 'air': return S.maxAir >= g.v && !S.crash; case 'target': return S.targets >= 1; case 'bell': return S.bells > 0 && S.boom > 0; case 'ring': return S.bells > 0; case 'sync': return !!S.fins && S.fins.length >= 2 && Math.abs(S.fins[1][1] - S.fins[0][1]) <= g.v * 120; case 'break': return S.broke > 0; case 'park': return !S.crash && S.still > 60 && S.rest >= g.x0 && S.rest <= g.x1; } return false; };
export const goalsMet = (c, S) => c.goals.map(g => goalMet(g, S));
export const inkUsed = items => { let n = 0; for (const i of items) if (!i.locked && i.kind === 'stroke' && i.mat !== 'scenery') n += pathLen(i.pts); return n; };
// Wet paint: nobody can draw or put toys in these boxes, but Scribble can fly right over them.
export function inPaint(c, i) {
  if (!c?.paint || i.locked || i.mat === 'scenery') return false; if (i.kind === 'prop') return PROPS[i.type].g !== 'stickers' && c.paint.some(([a, b, d, e]) => i.x > a && i.x < d && i.y > b && i.y < e);
  const P = i.pts; for (const [a, b, d, e] of c.paint) for (let k = 0; k < P.length; k += 3) { const x = P[k], y = P[k + 1], n = k + 3 < P.length ? Math.ceil(Math.hypot(P[k + 3] - x, P[k + 4] - y) / 6) : 1; for (let q = 0; q < n; q++) { const X = x + (P[k + 3] - x || 0) * q / n, Y = y + (P[k + 4] - y || 0) * q / n; if (X > a + 1 && X < d - 1 && Y > b + 1 && Y < e - 1) return true; } } return false;
}
// Returns a sentence describing the first broken rule, or null when the page is allowed to run.
export function checkRules(c, items) {
  const ink = inkUsed(items); if (c.ink && ink > c.ink) return `That’s too much crayon! You used ${Math.round(ink)} and you only get ${c.ink}. Erase some.`;
  for (const i of items) { if (i.locked) continue; if (inPaint(c, i)) return 'Something’s in the wet paint! Move it out of there.'; if (i.kind === 'stroke' && i.mat !== 'scenery' && c.mats && !c.mats.includes(i.mat)) return `Hey, no fair! The ${MATERIALS[i.mat].name} crayon isn’t allowed in this puzzle.`; if (i.kind === 'prop' && PROPS[i.type].g !== 'stickers' && !c.props?.includes(i.type)) return `Hey, no fair! The ${PROPS[i.type].name.toLowerCase()} isn’t allowed in this puzzle.`; }
  for (const t of new Set(c.props || [])) { const max = c.props.filter(p => p === t).length, n = items.filter(i => !i.locked && i.kind === 'prop' && i.type === t).length; if (n > max) return `You only get to use the ${PROPS[t].name.toLowerCase()} ${max === 1 ? 'one time' : max + ' times'} here.`; } return null;
}
