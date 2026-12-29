// The little paper tray over the ruler. It only shows up when there is something to pick:
// colors, fun lines, toys, or what to do with the thing you grabbed.
import { h, icon } from './dom.js';
import { PROPS, DRAWERS } from '../physics/Props.js'; import { isTrack } from '../editor/Document.js'; import { shapePts, FUN } from '../editor/DrawingManager.js'; import { bboxOf } from '../util.js'; import { KINDS, mkAnim } from '../animation/Animation.js';
import { TUNES } from '../rendering/PropRenderer.js'; import { howTo } from './Demo.js'; import { prefs } from '../storage/SaveManager.js';
export const SWATCH = ['#2c62c9', '#58b7dd', '#2f9447', '#8cc152', '#f2c21c', '#ee7d1a', '#d8322c', '#e8609c', '#7d46b8', '#8a5a33', '#f3cda5', '#8d929c', '#2d2b2e', '#fdfaf0'];
const MOVES = ['rotate', 'swing', 'bounce', 'float', 'shake'];
export class Tray {
  constructor(g, ui) { this.g = g; this.ui = ui; this.drawer = 'physics'; this.el = h('section.tray', { 'aria-label': 'Things to pick' }); }
  set(k, v) { this.g.opt[k] = v; this.g.prefsSave(); this.draw(); }
  draw() {
    const kids = this.g.view === 'edit' ? [this.rows()].flat(9).filter(Boolean) : [], old = this.el.querySelector('.toys'), x = old ? old.scrollLeft : 0, was = old?.dataset.d; this.el.replaceChildren(...kids);
    const on = kids.length > 0, toys = this.el.querySelector('.toys'); document.body.classList.toggle('hastray', on); if (toys && toys.dataset.d === was) toys.scrollLeft = x; document.documentElement.style.setProperty('--tray', on ? this.el.offsetHeight + 12 + 'px' : '0px');
  }
  btns(L) { return h('div.tacts', null, L.filter(Boolean).map(([i, t, f, on]) => h('button' + (on === 'del' ? '.del' : on ? '.on' : ''), { onclick: f, 'aria-pressed': on === true ? 'true' : null }, icon(i, 20), t))); }
  colors(now, f) { return h('div.sw', { role: 'group', 'aria-label': 'Colors' }, SWATCH.map(c => h('button' + (now === c ? '.on' : ''), { style: '--c:' + c, 'aria-label': 'Color ' + c, 'aria-pressed': now === c, onclick: () => f(c) }))); }
  rows() {
    const g = this.g, o = g.opt, t = g.tools.tool; if (t === 'select') return this.grabbed(); if (t === 'prop') return this.toys(); if (t === 'fill') return this.colors(o.color, c => this.set('color', c));
    if (!['crayon', 'line', 'shape'].includes(t)) return []; const scenery = o.mat === 'scenery' || o.decor; return [this.lesson(o.mat), t === 'shape' && h('div.toys.fun', { role: 'group', 'aria-label': 'Fun lines', 'data-d': 'fun' }, Object.entries(FUN).map(([k, n]) => { const on = g.tools.kind() === k; return h('button' + (on ? '.on' : ''), { 'aria-pressed': on, onclick: () => { g.audio.ui('pick'); this.set('shape', k); } }, this.squiggle(k), h('span', null, n)); })), scenery && this.colors(o.color, c => this.set('color', c))];
  }
  // The first time you pick a special crayon, it shows you how it works. It goes away when you use it.
  lesson(m) { if (m === 'classic' || this.ui.lesson?.on || prefs.get('how', []).includes(m)) { this.card = null; return null; } if (this.card?.m !== m) this.card = { m, el: h('div.firsthow', null, howTo(this.g, m), h('button', { onclick: () => this.knows(m) }, 'Got it!')) }; return this.card.el; }
  knows(m) { if (this.card?.m !== m) return; prefs.set('how', [...prefs.get('how', []), m]); this.card = null; this.draw(); }
  // A little picture of the line, made by the same code that draws the real one
  squiggle(k) { const p = shapePts(k, [0, 0, ...({ stairs: [200, 130], loop: [230, 0], curls: [420, 0], circle: [150, 0], spiral: [180, 0] }[k] || [260, 0])]), b = bboxOf(p), m = Math.max(b.x1 - b.x0, (b.y1 - b.y0) * 1.5) * 0.09, d = []; for (let i = 0; i < p.length; i += 3) d.push(p[i].toFixed(1) + ' ' + p[i + 1].toFixed(1)); const e = h('span.sq', { 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="${b.x0 - m} ${b.y0 - m} ${b.x1 - b.x0 + 2 * m} ${b.y1 - b.y0 + 2 * m}" width="60" height="40"><path d="M${d.join('L')}" fill="none" stroke="#2c62c9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`; return e; }
  thumb(t) { const c = h('canvas', { width: 104, height: 84 }), d = PROPS[t], x = c.getContext('2d'), s = Math.min(92 / d.w, 72 / d.h, 1.6); x.translate(52, 42); x.scale(s, s); x.translate(0, -(d.cy || 0)); try { this.g.render.props.draw(x, { type: t, x: 0, y: 0, rot: ['cannon', 'pencil'].includes(t) ? d.rot0 || 0 : 0, size: 1, str: 1, ch: 1, dir: 0, range: 0, text: 'Abc', seed: 3 }, s, 0, null, { playing: true, time: 0 }); } catch { /* fonts still loading */ } return c; }
  toys() {
    const g = this.g, only = g.challenge?.props, L = Object.keys(PROPS).filter(t => only ? only.includes(t) : PROPS[t].g === this.drawer && !PROPS[t].old), how = L.includes(g.opt.prop) && PROPS[g.opt.prop].how;
    return [!only && h('div.tacts', { role: 'group', 'aria-label': 'Drawer' }, Object.entries(DRAWERS).map(([k, n]) => h('button' + (this.drawer === k ? '.on' : ''), { 'aria-pressed': this.drawer === k, onclick: () => { this.drawer = k; g.audio.ui('press'); this.draw(); } }, n))), L.length ? h('div.toys', { 'data-d': this.drawer }, L.map(t => h('button' + (g.opt.prop === t ? '.on' : ''), { 'aria-pressed': g.opt.prop === t, 'aria-label': PROPS[t].name + (PROPS[t].how ? '. ' + PROPS[t].how : ''), 'data-tip': PROPS[t].how || null, onclick: () => { g.audio.ui('pick'); this.set('prop', t); } }, this.thumb(t), h('span', null, PROPS[t].name)))) : h('p', null, 'No toys in this puzzle, just crayons'), L.includes('tune') && g.opt.prop === 'tune' && this.notes(g.opt.tune || 1, n => this.set('tune', n)), how && h('p.toyhow', null, how)];
  }
  // Do re mi, like a toy xylophone. Every key plays its sound when you pick it.
  notes(now, f) { return h('div.notes', { role: 'group', 'aria-label': 'Which note?' }, ['do', 're', 'mi', 'fa', 'so', 'la', 'ti', 'do!'].map((n, i) => h('button' + (now === i + 1 ? '.on' : ''), { style: `--c:${TUNES[i]};--k:${i}`, 'aria-pressed': now === i + 1, onclick: () => { this.g.audio.init(); this.g.audio.event({ type: 'tune', v: 0, extra: i + 1 }); f(i + 1); } }, n))); }
  grabbed() {
    const g = this.g, S = g.sel, I = S.items.filter(i => !i.locked); if (S.start) return this.rider(S.start); if (!I.length) return [];
    const one = I.length === 1 ? I[0] : null, tracks = I.filter(isTrack), art = g.challenge ? [] : I.filter(i => !isTrack(i) && (i.kind === 'stroke' || PROPS[i.type].g === 'stickers')), strokes = art.filter(i => i.kind === 'stroke'), F = one?.kind === 'prop' ? PROPS[one.type].f : [], A = art.find(i => i.anim)?.anim;
    const edit = (k, v, label, merge) => { g.doc.apply(label, [[one.id, { ...g.doc.map.get(one.id), [k]: v }]], null, merge === true ? undefined : merge); if (merge === true) this.draw(); }; if (this.moveFor !== [...S.ids].join()) { this.moveFor = [...S.ids].join(); this.moving = false; }
    const T = I.every(i => i.type === 'tune');
    return [T && this.notes(one ? one.ch : 0, n => { g.doc.apply('Change the note', I.map(i => [i.id, { ...g.doc.map.get(i.id), ch: n }])); this.draw(); }), F.includes('text') && h('label.tx', null, 'What should it say?', h('input', { value: one.text, maxlength: 200, oninput: e => edit('text', e.target.value, 'Write', 'txt' + one.id) })),
      this.btns([tracks.length && ['flip', 'Flip it', () => S.reverse()], F.includes('dir') && ['restart', 'Go another way', () => edit('dir', (((one.dir || 0) + Math.PI / 4 + Math.PI) % (2 * Math.PI)) - Math.PI, 'Change direction', true)], F.includes('ch') && ['fill', one.type === 'portal' ? 'Change color' : 'Change look', () => edit('ch', one.ch % 4 + 1, 'Change look', true)], art.length && ['spark', 'Make it move', () => { this.moving = !this.moving; this.draw(); }, this.moving || !!A], ['copy', 'Make another', () => S.paste(S.items)], ['trash', 'Throw away', () => S.remove(), 'del']]),
      art.length > 0 && this.moving && h('div.tacts', { role: 'group', 'aria-label': 'How should it move?' }, MOVES.map(k => h('button' + (A?.kind === k ? '.on' : ''), { 'aria-pressed': A?.kind === k, onclick: () => this.move(art, k, A) }, KINDS[k].name)), A && h('button', { onclick: () => this.move(art, null) }, 'Hold still')),
      strokes.length > 0 && this.colors(strokes[0].color, c => { S.edit('Change color', i => strokes.some(s => s.id === i.id) ? { ...i, color: c } : null); this.draw(); })];
  }
  rider(id) {
    const g = this.g, R = g.doc.p.riders, r = R.find(q => q.id === id); if (!r) { g.sel.start = false; return []; } const set = (k, v) => { g.doc.apply('Change rider', [], { riders: g.doc.p.riders.map(q => q.id === id ? { ...q, [k]: v } : q) }); this.draw(); }, tag = R.length > 1 && (r.wait === 'handoff' || g.doc.list.some(i => i.type === 'handoff'));
    return this.btns([['shirt', 'Change animal', () => this.ui.dress(id)], ['flip', 'Turn around', () => set('face', -r.face)], ['users', 'Add a friend', () => g.addRider()], tag && ['flag', 'Wait for a tag', () => set('wait', r.wait === 'handoff' ? 'time' : 'handoff'), r.wait === 'handoff'], R.length > 1 && ['trash', 'Send home', () => g.dropRider(id), 'del']]);
  }
  // Same move for everything grabbed, turning around the middle of it all. Any trigger it had stays.
  move(I, k, A) {
    const g = this.g; let b = null; for (const i of I) { const q = g.itemBox(i); b = b ? { x0: Math.min(b.x0, q.x0), y0: Math.min(b.y0, q.y0), x1: Math.max(b.x1, q.x1), y1: Math.max(b.y1, q.y1) } : q; } const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], keep = A ? { id: A.id, when: A.when, rider: A.rider, x: A.x, y: A.y, r: A.r, repeat: A.repeat, pivot: A.pivot } : { pivot: c, x: c[0], y: c[1] }, n = k && mkAnim(k, keep);
    g.doc.apply(k ? 'Make it move' : 'Hold still', I.map(i => { const q = { ...g.doc.map.get(i.id) }; if (n) q.anim = n; else delete q.anim; return [i.id, q]; })); g.animPreview = null; if (n) { if (g.state !== 'edit') g.stop(); g.animPreview = { t: 0, ids: new Set(I.map(i => i.id)), end: Math.max(3, n.dur * 3) }; } this.moving = true; this.draw();
  }
  // Dragging the dots on the page changes the animation that is already there.
  setAnim(patch, merge) { const g = this.g, I = g.sel.items.filter(i => i.anim && !i.locked); if (I.length) g.doc.apply('Change animation', I.map(i => [i.id, { ...i, anim: { ...i.anim, ...patch } }]), null, merge); }
  write() { this.draw(); const i = this.el.querySelector('input'); i?.focus(); i?.select(); }
}
