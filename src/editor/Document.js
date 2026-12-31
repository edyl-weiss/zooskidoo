// The page being edited. Items are treated as immutable: every change swaps in a new
// object, so history entries only keep references and textures stay cached.
import { SCHEMA, MATERIALS, PAPERS, HZ } from '../config.js';
import { uid, bboxOf, pathLen, clamp, union } from '../util.js';
import { PROPS } from '../physics/Props.js';
import { History } from './History.js';
import { defaultLayers } from './Layers.js';
import { mkRider, cleanRiders } from './Riders.js'; import { cleanAnim, physicsOpts } from '../animation/Animation.js';

export const newProject = (o = {}) => { const { start, ...q } = o, p = { v: SCHEMA, id: uid('n'), name: 'Untitled page', author: '', created: Date.now(), edited: Date.now(), paper: 'college', riders: null, pileup: false, layers: defaultLayers(), items: [], marks: [], cine: [], fav: false, folder: '', secs: 0, ...q }; if (!p.riders) p.riders = [mkRider({ id: 'r0', x: 0, y: 0, vx: 40, ...start })]; return p; };
export const itemBox = it => {
  if (it.kind === 'stroke') return it._b || Object.defineProperty(it, '_b', { value: bboxOf(it.pts, (it.width || 6) * 0.8 + 3), enumerable: false })._b;
  const d = PROPS[it.type], z = it.size || 1; let w = d.w / 2, h = d.h / 2, cy = d.cy || 0; if (it.type === 'note') { const l = (it.text || 'hello').split('\n'); w = Math.max(...l.map(s => s.length)) * 5.6 + 6; h = l.length * 13; }
  const c = Math.cos(it.rot || 0), s = Math.sin(it.rot || 0); let b = null; for (const [x, y] of [[-w, cy - h], [w, cy - h], [w, cy + h], [-w, cy + h]]) { const X = it.x + (x * c - y * s) * z, Y = it.y + (x * s + y * c) * z; b = union(b, { x0: X, y0: Y, x1: X, y1: Y }); } return b;
};
export const isTrack = it => it.kind === 'stroke' && it.mat !== 'scenery';
export const isPhysical = it => isTrack(it) || (it.kind === 'prop' && PROPS[it.type].g !== 'stickers');

// Only a real picture that's already inside the page. Never an address to load from somewhere.
const cleanPhoto = f => f && typeof f.src === 'string' && f.src.length < 4e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(f.src) && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(f[k]) && Math.abs(f[k]) < 1e6) && f.w > 10 && f.h > 10 ? { photo: { src: f.src, x: f.x, y: f.y, w: f.w, h: f.h } } : {};
export const photoBox = f => f ? { x0: f.x, y0: f.y, x1: f.x + f.w, y1: f.y + f.h } : null;
export function validate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Hmm that file isn’t a Zoo Skidoo page'); if (raw.app && raw.app !== 'after-class') throw new Error('Hmm that file is from some other app');
  const p = raw.project || raw; if (!Array.isArray(p.items)) throw new Error('There aren’t any drawings in there'); if ((p.v || 0) > SCHEMA) throw new Error('That page is from a newer Zoo Skidoo, it’s from the future!');
  const num = (v, d, a = -1e7, b = 1e7) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : d, str = (v, d = '', n = 200) => typeof v === 'string' ? v.slice(0, n) : d, hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null, seen = new Set(), items = [];
  p.items.slice(0, 60000).forEach((i, n) => {
    if (!i || typeof i !== 'object') return; let id = str(i.id, '', 60) || uid(); if (seen.has(id)) id = uid(); seen.add(id); const base = { id, z: num(i.z, n), layer: ['bg', 'track', 'fg'].includes(i.layer) ? i.layer : 'track', group: str(i.group, '', 60) || null, locked: !!i.locked, seed: Math.floor(num(i.seed, 1, 0, 1e9)) }; const an = cleanAnim(i.anim); if (an) base.anim = an;
    if (i.kind === 'stroke' && Array.isArray(i.pts) && i.pts.length >= 3 && i.pts.length % 3 === 0 && i.pts.every(v => Number.isFinite(v) && Math.abs(v) < 1e7)) { const mat = MATERIALS[i.mat] ? i.mat : 'classic'; items.push({ ...base, kind: 'stroke', mat, tex: ['crayon', 'pencil', 'cpencil', 'marker', 'charcoal'].includes(i.tex) ? i.tex : 'crayon', color: hex(i.color), width: num(i.width, 6, 0.5, 120), opacity: num(i.opacity, 1, 0.05, 1), pts: i.pts.slice(), str: num(i.str, 1, 0.1, 4), two: !!i.two, fill: !!i.fill, off: num(i.off, 0), ...(Array.isArray(i.cut) && i.cut.length % 3 === 0 && i.cut.every(Number.isFinite) ? { cut: i.cut.slice() } : {}), ctrl: i.ctrl && Array.isArray(i.ctrl.p) && i.ctrl.p.every(Number.isFinite) && ['line', 'quad', 'cubic', 'ellipse', 'rect', 'poly'].includes(i.ctrl.t) ? { t: i.ctrl.t, p: i.ctrl.p.slice() } : null }); }
    else if (i.kind === 'prop' && PROPS[i.type]) items.push({ ...base, kind: 'prop', type: i.type, x: num(i.x, 0), y: num(i.y, 0), rot: num(i.rot, 0, -100, 100), size: num(i.size, 1, 0.2, 6), str: num(i.str, 1, 0.1, 4), ch: Math.floor(num(i.ch, 1, 1, i.type === 'tune' ? 8 : 4)), dir: num(i.dir, 0, -100, 100), range: num(i.range, 100, 0, 2000), text: str(i.text, '', 300), to: str(i.to, '', 60), color: hex(i.color) });
  });
  const L = defaultLayers(); if (Array.isArray(p.layers)) { const o = p.layers.filter(l => l && L.some(q => q.id === l.id)).map(l => ({ id: l.id, name: str(l.name, L.find(q => q.id === l.id).name, 40), hidden: !!l.hidden, locked: !!l.locked })); if (new Set(o.map(l => l.id)).size === 3) p.layers = o; else p.layers = L; } else p.layers = L; 
  return newProject({ id: str(p.id, '', 60) || uid('n'), name: str(p.name, 'Untitled page', 80), author: str(p.author, '', 60), created: num(p.created, Date.now(), 0, 1e14), edited: num(p.edited, Date.now(), 0, 1e14), paper: PAPERS[p.paper] ? p.paper : 'college', riders: cleanRiders(p.riders, p.start), ...cleanPhoto(p.photo), pileup: !!p.pileup, layers: p.layers, items, marks: (Array.isArray(p.marks) ? p.marks : []).slice(0, 40).map(m => ({ name: str(m?.name, 'Spot', 40), x: num(m?.x, 0), y: num(m?.y, 0), z: num(m?.z, 1, 0.05, 8) })), cine: (Array.isArray(p.cine) ? p.cine : []).slice(0, 200).map(k => ({ t: num(k?.t, 0, 0, 7200), x: num(k?.x, 0), y: num(k?.y, 0), z: num(k?.z, 1, 0.05, 8), dur: num(k?.dur, 1, 0, 60), ease: ['smooth', 'linear', 'snap'].includes(k?.ease) ? k.ease : 'smooth', follow: k?.follow !== false, who: str(k?.who, '', 60), look: num(k?.look, 0.42, 0, 2) })), fav: !!p.fav, folder: str(p.folder, '', 40), secs: num(p.secs, 0, 0, 1e5), ...(p.shared && /^[A-Z0-9]{3,12}$/.test(p.shared.slug) ? { shared: { slug: p.shared.slug, rev: num(p.shared.rev, 1, 1, 1e4) } } : {}), challenge: str(p.challenge, '', 20) || undefined, ...(/^s\d{1,2}$/.test(p.scene) ? { scene: p.scene } : {}), thumb: typeof p.thumb === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(p.thumb) ? p.thumb : undefined });
}

export class Document {
  constructor() { this.on = new Set(); this.history = new History(this); this.load(newProject()); }
  load(p) { this.p = p; this.map = new Map(); let z = 0; for (const i of p.items) { if (i.z === undefined) i.z = z; z = Math.max(z, i.z) + 1; this.map.set(i.id, i); } this.top = z; this.cache = null; this.history.clear(); this.emit({ all: true, physics: true }); }
  emit(e) { for (const f of this.on) f(e); }
  get list() { return this.cache ||= [...this.map.values()].sort((a, b) => a.z - b.z || (a.id < b.id ? -1 : 1)); }
  layer(id) { return this.p.layers.find(l => l.id === id); }
  editable(it) { const l = this.layer(it.layer); return !it.locked && !l.hidden && !l.locked; }
  // changes: array of [id, newItem | null]; meta: {key: value} on the project itself
  apply(label, changes, meta, merge) {
    const before = [], after = [], mb = {}, ma = {}; for (const [id, it] of changes || []) { const o = this.map.get(id) || null; if (o === it) continue; if (it && it.z === undefined) it.z = this.top++; before.push([id, o]); after.push([id, it]); } if (meta) for (const k in meta) { mb[k] = this.p[k]; ma[k] = meta[k]; }
    if (!after.length && !meta) return; this.history.push({ label, before, after, mb, ma, merge }); this.write(after, ma);
  }
  write(ch, meta) {
    const e = { added: [], removed: [], box: null, pbox: null, physics: false, propsMoved: false, meta: Object.keys(meta || {}) };
    for (const [id, it] of ch) { const o = this.map.get(id); for (const q of [o, it]) if (q) { const b = itemBox(q); e.box = union(e.box, b); if (q.anim && q.anim.when !== 'clock' && !(o && it && o.anim === it.anim)) { e.physics = e.propsMoved = true; } if (isPhysical(q)) { e.physics = true; e.pbox = union(e.pbox, b); if (q.kind === 'prop') e.propsMoved = true; } } if (it) { this.map.set(id, it); e.added.push(it); } else this.map.delete(id); if (o) e.removed.push(o); }
    for (const k in meta) { this.p[k] = meta[k]; if (k === 'riders' || k === 'pileup') { e.physics = e.propsMoved = true; } } this.cache = null; this.p.edited = Date.now(); this.emit(e);
  }
  get opts() { return physicsOpts(this.p, this.list); }
  physicsItems() { return this.list.filter(i => isPhysical(i)); }
  bounds(f) { let b = null; for (const i of this.list) if (!f || f(i)) b = union(b, itemBox(i)); return b; }
  toJSON() { const p = { ...this.p, items: this.list }; return p; }
  stats() { let len = 0, n = 0; for (const i of this.list) if (i.kind === 'stroke') { n++; if (isTrack(i)) len += pathLen(i.pts); } return { len, strokes: n, props: this.map.size - n }; }
}
export const steps = s => Math.round(s * HZ);
