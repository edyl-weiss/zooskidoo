// Riders and how they look. Pure data and validation, shared with the publishing server.
import { uid, clamp } from '../util.js';
export const FLAG_COLORS = ['#d8322c', '#2c62c9', '#2f9447', '#ee7d1a', '#7d46b8', '#e8609c', '#58b7dd', '#8a5a33', '#efb810', '#2d2b2e'];
export const MAX_RIDERS = 20;
export const LOOK_CHOICES = {
  animal: [['fox', 'Fox'], ['dog', 'Dog'], ['cat', 'Cat'], ['mouse', 'Mouse'], ['bird', 'Bird'], ['fish', 'Fish']],
  hat: [['none', 'No hat'], ['party', 'Party hat'], ['crown', 'Crown'], ['cap', 'Ball cap'], ['bucket', 'Bucket'], ['helmet', 'Helmet']],
  acc: [['none', 'Nothing'], ['glasses', 'Glasses'], ['shades', 'Sunglasses'], ['bow', 'Bow']],
  deco: [['stars', 'Stars'], ['stripes', 'Racing stripes'], ['flames', 'Flames'], ['hearts', 'Hearts'], ['dots', 'Dots'], ['none', 'Plain']],
};
export const LOOK_COLORS = { hatC: '#e8609c', accC: '#d8322c', boxC: '#c9965a', decoC: '#d8322c' };
export const DEFAULT_LOOK = Object.freeze({ animal: 'fox', hat: 'none', acc: 'none', deco: 'stars', fur: '', ...LOOK_COLORS });
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
// The animal this player picked. New pages, puzzles and older pages from before the animals all start with it.
let buddy = 'fox'; export const setBuddy = a => { if (LOOK_CHOICES.animal.some(c => c[0] === a)) buddy = a; }; export const getBuddy = () => buddy;
// Somebody different to ride along
export const friendOf = used => LOOK_CHOICES.animal.map(c => c[0]).find(a => !used.includes(a)) || LOOK_CHOICES.animal[used.length % 6][0];
export function cleanLook(q) { const o = {}; q = q && typeof q === 'object' ? q : {}; for (const k in LOOK_CHOICES) o[k] = LOOK_CHOICES[k].some(c => c[0] === q[k]) ? q[k] : k === 'animal' ? buddy : DEFAULT_LOOK[k]; for (const k in LOOK_COLORS) o[k] = hex(q[k], LOOK_COLORS[k]); o.fur = hex(q.fur, ''); return o; }
export const mkRider = (o = {}, k = 0) => ({ id: uid('r'), name: k ? 'Rider ' + (k + 1) : 'Scribble', x: 0, y: 0, vx: 40, face: 1, delay: 0, wait: 'time', color: FLAG_COLORS[k % 10], ...o, look: cleanLook(o.look) });
export function cleanRiders(a, start) {
  const n = (v, d, x, y) => Number.isFinite(+v) && v !== null ? clamp(+v, x, y) : d; if (!Array.isArray(a) || !a.length) a = [{ ...(start || {}), id: 'r0' }]; const seen = new Set();
  return a.slice(0, MAX_RIDERS).map((r, k) => { r = r && typeof r === 'object' ? r : {}; let id = typeof r.id === 'string' && /^[\w-]{1,60}$/.test(r.id) ? r.id : uid('r'); if (seen.has(id)) id = uid('r'); seen.add(id); return { id, name: typeof r.name === 'string' && r.name.trim() ? r.name.slice(0, 40) : k ? 'Rider ' + (k + 1) : 'Scribble', x: n(r.x, 0, -1e7, 1e7), y: n(r.y, 0, -1e7, 1e7), vx: n(r.vx, 40, -2000, 2000), face: r.face < 0 ? -1 : 1, delay: n(r.delay, 0, 0, 600), wait: r.wait === 'handoff' ? 'handoff' : 'time', color: hex(r.color, FLAG_COLORS[k % 10]), look: cleanLook(r.look) }; });
}
