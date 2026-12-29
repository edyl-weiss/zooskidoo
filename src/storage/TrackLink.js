// A whole page squeezed into the end of a web address. Nothing is uploaded: the part after # never leaves the browser.
import { validate } from '../editor/Document.js'; import { SCHEMA } from '../config.js';
const MARK = '#t=', MAX_OUT = 12e6; // a tiny link could unpack into something enormous, so stop there
export const MAX_LINK = 60000, LONG_LINK = 4000;
const b64 = b => { let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// Points become small whole-number steps, but only when that loses nothing. The ride has to come out exactly the same.
const TRY = [10, 100, 1000], packPts = p => { const k = TRY.find(k => p.every(v => Math.round(v * k) / k === v)); if (!k) return p; const out = [k]; for (let i = 0; i < p.length; i++) out.push(Math.round(p[i] * k) - (i < 3 ? 0 : Math.round(p[i - 3] * k))); return { d: out }; };
const openPts = q => { if (Array.isArray(q)) return q; const d = q?.d; if (!Array.isArray(d) || !TRY.includes(d[0])) return null; const n = [], out = []; for (let i = 1; i < d.length; i++) { const j = i - 1; n.push(d[i] + (j < 3 ? 0 : n[j - 3])); out.push(n[j] / d[0]); } return out; };
const BASE = { stroke: { layer: 'track', mat: 'classic', tex: 'crayon', width: 6, opacity: 1, str: 1, two: false, fill: false, off: 0, locked: false, group: null, ctrl: null, color: null }, prop: { layer: 'track', rot: 0, size: 1, str: 1, ch: 1, dir: 0, range: 100, text: '', to: '', locked: false, group: null, color: null } };
const slim = i => { const o = {}, B = BASE[i.kind]; for (const k in i) if (!['id', 'z', 'ctrl', 'pts'].includes(k) && i[k] !== undefined && !(k in B && B[k] === i[k])) o[k] = i[k]; if (i.pts) o.pts = packPts(i.pts); return o; };
// Photos stay home, and so does everything that's only about the sender's own notebook.
export function packPage(p) { return { v: SCHEMA, name: p.name, paper: p.paper, riders: p.riders, pileup: p.pileup, cine: p.cine, items: [...p.items].sort((a, b) => (a.z ?? 0) - (b.z ?? 0)).map(slim) }; }
export function openPage(o) { if (!o || !Array.isArray(o.items)) throw new Error('empty'); return validate({ v: o.v, name: o.name, paper: o.paper, riders: o.riders, pileup: o.pileup, cine: o.cine, items: o.items.map(i => i && i.kind === 'stroke' ? { ...i, pts: openPts(i.pts) } : i) }); }
export async function makeLink(p, base) { const s = new Blob([JSON.stringify(packPage(p))]).stream().pipeThrough(new CompressionStream('deflate-raw')); return base + MARK + b64(new Uint8Array(await new Response(s).arrayBuffer())); }
export const linkIn = hash => hash.startsWith(MARK) ? hash.slice(MARK.length) : null;
export async function readLink(code) {
  try { const b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > MAX_OUT) { r.cancel(); throw new Error('big'); } parts.push(value); } const p = openPage(JSON.parse(await new Blob(parts).text())); p.id = 'n' + await tagOf(code); return p; } catch (e) { if (/from the future/.test(e.message)) throw e; throw new Error('Aw that link is broken, maybe some of it got chopped off. Ask your friend to send it again'); }
}
// The same link always lands on the same notebook page, so opening it twice doesn't make two copies
async function tagOf(code) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < code.length; i++) { const c = code.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return 'link' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
// Where links should open. A saved copy of the game or one shown inside another site has no address of its own.
export function siteBase() { const m = document.querySelector('meta[name="zoo-skidoo-site"]')?.content?.trim(); if (/^https?:\/\//.test(m || '')) return m.replace(/#.*$/, ''); let top = false; try { top = window.top === window; } catch { /* inside another site */ } return top && /^https?:$/.test(location.protocol) && !window.claude ? location.origin + location.pathname.replace(/play\/[^/]*\/?.*$/, '') : null; }
