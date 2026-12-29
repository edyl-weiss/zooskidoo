import { readFileSync } from 'node:fs'; import { gzipSync, gunzipSync } from 'node:zlib'; import { validate } from '../src/editor/Document.js'; import { PROPS } from '../src/physics/Props.js';
export class Refuse extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
export const LIMITS = { items: 20000, numbers: 700000, props: 500, anims: 800, riders: 20 };
// Drawing data only: every field is rebuilt from a whitelist, so nothing unexpected is stored.
export function cleanCourse(raw) {
  let p; try { p = validate(raw); delete p.photo; } catch (e) { throw new Refuse(400, e.message); } let n = 0, props = 0, an = 0; if (p.items.length > LIMITS.items || (raw.project || raw).items.length > LIMITS.items) throw new Refuse(413, 'That page has too many drawings to share.');
  for (const i of p.items) { if (i.pts) n += i.pts.length + (i.cut?.length || 0); else if (PROPS[i.type].g !== 'stickers') props++; if (i.anim) an++; } if (n > LIMITS.numbers) throw new Refuse(413, 'That page has too many scribbles to share.'); if (props > LIMITS.props) throw new Refuse(413, 'That page has too many toys to share.'); if (an > LIMITS.anims) throw new Refuse(413, 'That page has too many moving things to share.');
  for (const k of ['thumb', 'fav', 'folder', 'challenge', 'id', 'shared']) delete p[k]; p.id = 'shared'; return p;
}
export const pack = p => gzipSync(JSON.stringify(p)), unpack = b => JSON.parse(gunzipSync(b));
export function picture(dataUrl, max) { // checks the bytes, not the label
  if (typeof dataUrl !== 'string') throw new Refuse(400, 'The picture is missing.'); const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl); if (!m) throw new Refuse(400, 'That picture is not a JPEG, PNG or WebP.'); const b = Buffer.from(m[1], 'base64'); if (b.length > max) throw new Refuse(413, 'That picture is too big.');
  const type = b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.subarray(0, 4).toString('latin1') === '\x89PNG' ? 'image/png' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null; if (!type) throw new Refuse(400, 'That picture is damaged.'); return { b, type };
}
const BASE = ['fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut', 'rape', 'porn', 'penis', 'vagina', 'dildo', 'kys', 'killyourself']; let words = BASE;
export const loadWords = f => { if (f) words = BASE.concat(readFileSync(f, 'utf8').split(/\r?\n/).map(s => s.trim().toLowerCase()).filter(s => s && !s.startsWith('#'))); };
const flat = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');
export function rude(s) { const t = flat(s), tokens = t.split(/[^a-z]+/).filter(Boolean), spaced = t.replace(/\b([a-z])[^a-z]+(?=[a-z]\b)/g, '$1'); return words.some(w => tokens.some(k => k === w || k === w + 's' || (w.length > 4 && k.includes(w)) || (w.length === 4 && ['fuck', 'shit', 'cunt'].includes(w) && k.includes(w))) || spaced.split(/[^a-z]+/).includes(w)); }
const LINK = /https?:|www\.|[\w.+-]+@[\w-]+\.\w|\b[a-z0-9-]{2,}\.(?:com|net|org|io|ru|xyz|info|co|gg|me|tv|link|shop|top|app|ly)\b/i;
export function text(v, max, what, need) { const s = typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max) : ''; if (need && !s) throw new Refuse(400, `The ${what} is empty.`); if (s && rude(s)) throw new Refuse(422, `Let’s keep the ${what} friendly. Try different words.`); if (s && LINK.test(s)) throw new Refuse(422, `Please leave links and email addresses out of the ${what}.`); return s; }
// Words drawn onto the page as handwriting are checked too.
export function checkWords(p) { for (const i of p.items) if (i.text) text(i.text, 300, 'handwriting on the page'); for (const r of p.riders) text(r.name, 40, 'rider names'); for (const l of p.layers) text(l.name, 40, 'layer names'); }
export class Limiter { constructor(scale = 1) { this.m = new Map(); this.scale = scale; } hit(key, n, secs) { const now = Date.now(), k = this.m.get(key) || []; while (k.length && k[0] < now - secs * 1000) k.shift(); if (k.length >= n * this.scale) throw new Refuse(429, 'Slow down a little. Try again in a bit.', { retry: Math.ceil((k[0] + secs * 1000 - now) / 1000) }); k.push(now); this.m.set(key, k); if (this.m.size > 50000) for (const [q, v] of this.m) if (!v.length || v[v.length - 1] < now - 36e5) this.m.delete(q); } }
