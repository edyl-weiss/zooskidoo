// Pointer input: one finger or the mouse draws, two fingers pan and zoom.
import { inPaint } from '../content/goals.js'; import { hyp, segDist, clamp } from '../util.js';
import { shapePts, FUN, funCtrl } from './DrawingManager.js';
import { itemBox } from './Document.js';
import { PROPS } from '../physics/Props.js';
import { uid, newSeed } from '../util.js';
export class ToolManager {
  constructor(g, el) {
    this.g = g; this.el = el; this.tool = 'crayon'; this.ptr = new Map(); this.drag = null; this.cursor = null; this.shape = null; this.space = false; this.penSeen = 0; this.rubbed = -1e9; el.style.touchAction = 'none';
    const on = (t, f, o) => el.addEventListener(t, f, o); on('pointerdown', e => this.down(e)); on('pointermove', e => this.move(e)); on('pointerup', e => this.up(e)); on('pointercancel', e => this.up(e, true)); on('pointerleave', () => { if (!this.drag) this.cursor = null; }); on('contextmenu', e => e.preventDefault()); addEventListener('contextmenu', e => { if (this.drag?.k === 'erase' || performance.now() - this.rubbed < 400) e.preventDefault(); }, true); // letting go over a button should not open the browser's menu
    on('dblclick', e => this.dbl(e)); on('wheel', e => this.wheel(e), { passive: false });
  }
  set(t) { if (this.g.lockTools && !this.g.lockTools(t)) return; this.cancel(); this.tool = t; if (!['select', 'hand'].includes(t)) this.g.sel.clear(); this.g.ui.refresh(); this.g.audio.ui('pick'); }
  pos(e) { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cancel() { this.g.draw.cancel(); this.shape = null; this.drag = null; this.g.sel.lasso = this.g.sel.rect = null; if (this.g.sel.xf) { this.g.sel.xf = null; this.g.render.refreshHidden(); } this.g.audio.drawStop(); clearTimeout(this.hold); }
  wheel(e) { e.preventDefault(); const g = this.g, [x, y] = this.pos(e), u = e.deltaMode === 1 ? 24 : 1; g.userCam(); const pad = !e.ctrlKey && (Math.abs(e.deltaX) > 2 || (e.deltaMode === 0 && Math.abs(e.deltaY) < 40 && e.deltaY % 1 !== 0) || (g.opt.trackpad)); if (e.shiftKey && !e.deltaX) return g.cam.pan(-e.deltaY * u, 0); if (pad) g.cam.pan(-e.deltaX * u, -e.deltaY * u); else g.cam.zoomAt(x, y, Math.exp(-clamp(e.deltaY * u, -160, 160) * (e.ctrlKey ? 0.01 : 0.0018) * g.opt.camSens)); }
  down(e) {
    const g = this.g; g.wake(); if (g.view === 'show') return g.ui.showBar?.(); if (g.view === 'watch') { const s = this.pos(e); this.ptr.set(e.pointerId, s); this.sx = s; this.moved = 0; this.drag = { k: 'pan', s }; if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; this.pinch = { d: hyp(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; } g.follow = false; g.ui.watcher.poke(); return; } const s = this.pos(e); this.ptr.set(e.pointerId, s); try { this.el.setPointerCapture(e.pointerId); } catch {} if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (e.pointerType === 'pen') this.penSeen = Date.now(); if (this.ptr.size === 2) { this.cancel(); const [a, b] = [...this.ptr.values()]; this.pinch = { d: hyp(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; g.userCam(); return; } if (this.ptr.size > 2) return; if (g.ui.foldCard?.() && this.tool === 'prop') return; // that touch only put the card away
    if (e.pointerType === 'touch' && g.opt.palm && Date.now() - this.penSeen < 20000 && !['hand'].includes(this.tool)) { this.drag = { k: 'pan', s }; return; }
    const rub = e.button === 2 && !this.space; if (e.button === 1 || this.space || this.tool === 'hand' && !rub) { this.drag = { k: 'pan', s }; g.userCam(); this.el.style.cursor = 'grabbing'; return; } const w = g.cam.toWorld(...s), P = e.pressure || 0.5; this.sx = s; this.cursor = w;
    if (rub) { if (this.shape?.multi) { this.finishPoly(); return; } this.moved = 0; g.sel.clear(); g.ui.refresh(); this.rub(w); return; } // the right button always erases, then the old tool comes back
    if (e.pointerType === 'touch') { clearTimeout(this.hold); this.hold = setTimeout(() => { if (this.moved < 6) { this.cancel(); this.context(w); navigator.vibrate?.(12); } }, 560); } this.moved = 0; if (g.state === 'play') { if (this.tool === 'select') g.pause(); }
    this.start(w, P, e);
  }
  context(w) { const it = this.g.sel.pick(...w); if (this.g.opt.eyedrop !== false && it) { this.set('select'); this.g.sel.set([it.id]); this.g.ui.refresh(); } }
  start(w, P, e) {
    const g = this.g, [x, y] = w, t = this.tool; this.token = uid('m');
    if (t === 'crayon' || t === 'pencil' || t === 'marker') { g.draw.begin(t, x, y, e.pointerType === 'pen' ? P : 0.8); this.drag = { k: 'draw' }; g.audio.drawStart(t, g.opt.mat); return; }
    if (t === 'eraser') return this.rub(w);
    if (t === 'fill') return void (g.draw.fill(x, y) && g.audio.ui('scribble')); if (t === 'prop') return this.place(w);
    if (['line', 'curve', 'shape'].includes(t)) return this.shapeDown(w); if (t === 'select') return this.selDown(w, e);
  }
  rub(w) { const g = this.g; this.token = uid('m'); this.drag = { k: 'erase', p: w }; g.audio.drawStart('eraser'); if (g.draw.erase(...w, ...w, this.eraseR(), g.opt.eraseMode, this.token)) g.audio.crumb(); }
  eraseR() { const o = this.g.opt; return (o.eraseMode === 'precise' ? 2.6 : o.eraseSize / 2) / this.g.cam.z; }
  // ---- straight lines, curves and fun lines ----
  kind() { const o = this.g.opt; return this.tool === 'line' ? 'line' : this.tool === 'curve' ? o.curve : o.shape in FUN ? o.shape : 'curve'; }
  shapeDown(w) {
    const g = this.g, k = this.kind(), p = g.draw.snap(...w, true); g.audio.ui('ruler');
    if (k === 'poly') { if (!this.shape) this.shape = { t: 'poly', p: [...p, ...p], multi: true }; else { const q = this.shape.p, f = [q[0], q[1]], a = g.draw.snap(...w, false, [q[q.length - 4], q[q.length - 3]]); if (q.length > 6 && hyp(w[0] - f[0], w[1] - f[1]) < 14 / g.cam.z) { q[q.length - 2] = f[0]; q[q.length - 1] = f[1]; return this.finishPoly(true); } q[q.length - 2] = a[0]; q[q.length - 1] = a[1]; q.push(...a); } return; }
    if (this.shape?.bend) { this.drag = { k: 'bend' }; this.shapeMove(w); return; } this.shape = { t: k, p: [...p, ...p], from: p }; this.drag = { k: 'shape' };
  }
  shapeStroke() { const S = this.shape; if (!S) return null; const p = shapePts(S.t, S.p); return p.length >= 6 ? this.g.draw.make('crayon', p, { seed: 7 }) : null; }
  shapeMove(w) {
    const S = this.shape, g = this.g; if (!S) return; if (S.multi) { const q = S.p, n = q.length, a = g.draw.snap(...w, false, [q[n - 4], q[n - 3]]); q[n - 2] = a[0]; q[n - 1] = a[1]; return; }
    if (S.bend) { const p = S.p; if (S.t === 'quad') { const mx = (S.a[0] + S.b[0]) / 2, my = (S.a[1] + S.b[1]) / 2; S.p = [...S.a, mx + (w[0] - mx) * 2, my + (w[1] - my) * 2, ...S.b]; } else { if (S.bend === 1) S.c1 = w; else S.c2 = w; const c2 = S.bend === 1 ? S.b : S.c2; S.p = [...S.a, ...S.c1, ...c2, ...S.b]; } void p; return; }
    const q = g.draw.snap(...w, false, S.from); S.p = [...S.from, ...q]; S.b = q;
  }
  shapeUp(w) {
    const S = this.shape, g = this.g; if (!S || S.multi) return; this.drag = null; if (!S.bend) { this.shapeMove(w); if (hyp(S.p[2] - S.p[0], S.p[3] - S.p[1]) * g.cam.z < 5) { this.shape = null; return; } if (S.t === 'quad' || S.t === 'cubic') { S.a = S.from; S.bend = 1; S.c1 = S.a; g.hint(S.t === 'quad' ? 'Now drag it to make it bendy' : 'Now drag two times, one for each end'); return; } }
    else if (S.t === 'cubic' && S.bend === 1) { S.bend = 2; S.c2 = S.b; return; } this.commitShape();
  }
  finishPoly(closed) { const S = this.shape; if (!S) return; if (!closed) S.p = S.p.slice(0, -2); if (S.p.length < 4) { this.shape = null; return; } this.commitShape(); }
  commitShape() { const S = this.shape, g = this.g; this.shape = null; let pts = shapePts(S.t, S.p); if (pts.length < 6) return; const s = g.draw.make('crayon', pts, { ctrl: S.t in FUN ? funCtrl(S.t, S.p) : { t: S.t, p: S.p.slice() } }); g.draw.commit([s], 'Draw ' + ({ line: 'line', quad: 'curve', cubic: 'curve', poly: 'polygon' })[S.t] || FUN[S.t].toLowerCase()); g.audio.ui('scribble'); }
  place(w) { const g = this.g, o = g.opt, d = PROPS[o.prop]; if (g.challenge && !g.challenge.props?.includes(o.prop)) return g.toast('Hehe no fair, that one’s not allowed in this puzzle'); const [x, y] = o.snapGrid ? g.draw.snap(...w) : w; const it = { id: uid('p'), kind: 'prop', type: o.prop, x, y, rot: d.rot0 || 0, size: 1, str: d.str0 || 1, ch: o.prop === 'tune' ? o.tune || 1 : 1, dir: 0, range: 100, to: '', text: o.prop === 'note' ? 'hi' : '', color: null, layer: d.g === 'stickers' ? o.sceneLayer : 'track', group: null, locked: false, seed: newSeed() % 9999 }; if (inPaint(g.challenge, it)) return g.toast('That’s wet paint, put it somewhere else!'); const l = g.doc.layer(it.layer); if (l.locked || l.hidden) return g.toast('The “' + l.name + '” layer is ' + (l.locked ? 'locked, unlock it first' : 'hiding, show it first')); g.doc.apply('Place ' + d.name.toLowerCase(), [[it.id, it]]); it.type === 'tune' ? g.audio.event({ type: 'tune', v: 0, extra: it.ch }) : g.audio.ui('drop'); this.drag = { k: 'placed', id: it.id, p: w }; }
  // ---- selection ----
  selDown(w, e) {
    const g = this.g, S = g.sel, s = this.sx, ez = e.pointerType === 'touch' ? 24 : 13; if (S.nodes) { const K = S.knots(); for (let k = 0; k < K.length; k++) { const q = g.cam.toScreen(...K[k]); if (hyp(q[0] - s[0], q[1] - s[1]) < ez) { S.grabKnot(k); this.drag = { k: 'node' }; return; } } S.nodes = false; g.ui.refresh(); }
    if (S.size) { for (const h of S.handles()) if (hyp(h.x - s[0], h.y - s[1]) < ez) { const b = S.box(); this.drag = { k: h.k === 'rot' ? 'rot' : 'scale', h: h.k, b, w, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }; return; } }
    const an = S.items.find(q => q.anim), ez2 = ez / g.cam.z; if (this.pathing && an) { this.drag = { k: 'apath', p: [...w] }; return; } if (an) { const A = an.anim, d = (x, y) => hyp(w[0] - x, w[1] - y); if (A.when !== 'clock') { if (d(A.x, A.y) < ez2) { this.drag = { k: 'atrig' }; return; } } if (A.pivot && ['rotate', 'swing', 'grow', 'shrink', 'keys'].includes(A.kind) && d(...A.pivot) < ez2) { this.drag = { k: 'apiv' }; return; } }
    const rp = g.doc.p.riders.find(r => Math.abs(w[0] - r.x) < 32 && w[1] < r.y + 8 && w[1] > r.y - 66); const it = S.pick(...w); if (rp && (!it || it.kind !== 'prop' || it.type === 'mountain') && !g.challenge) { S.clear(); S.start = rp.id; this.drag = { k: 'start', w, o: { ...rp } }; g.ui.refresh(); return; }
    if (it) { if (e.shiftKey) { if (S.ids.has(it.id)) { S.ids.delete(it.id); g.ui.refresh(); return; } S.set([it.id], true); } else if (!S.ids.has(it.id)) S.set([it.id]); this.drag = { k: 'move', w }; return; } if (S.size && !e.shiftKey) { const b = S.box(); if (S.size > 1 && w[0] > b.x0 && w[0] < b.x1 && w[1] > b.y0 && w[1] < b.y1) { this.drag = { k: 'move', w }; return; } }
    if (!e.shiftKey) S.clear(); if (g.opt.selMode === 'lasso') { S.lasso = [...w]; this.drag = { k: 'lasso', add: e.shiftKey }; } else { S.rect = { x0: w[0], y0: w[1], x1: w[0], y1: w[1] }; this.drag = { k: 'rect', w, add: e.shiftKey }; }
  }
  selMove(w) {
    const D = this.drag, S = this.g.sel, g = this.g, sh = g.keys.shift; const xf = t => { if (!S.xf) { S.xf = t; g.render.refreshHidden(); } S.xf = t; };
    if (D.k === 'move') { let dx = w[0] - D.w[0], dy = w[1] - D.w[1]; if (!S.xf && hyp(dx, dy) * g.cam.z < 3) return; if (sh) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0; if (g.opt.snapGrid) { const s = g.opt.gridSize; dx = Math.round(dx / s) * s; dy = Math.round(dy / s) * s; } xf({ ox: 0, oy: 0, s: 1, a: 0, dx, dy }); }
    if (D.k === 'rot') { let a = Math.atan2(w[1] - D.cy, w[0] - D.cx) - Math.atan2(D.w[1] - D.cy, D.w[0] - D.cx); if (sh || g.opt.snapAngle) a = Math.round(a / (Math.PI / 12)) * Math.PI / 12; xf({ ox: D.cx, oy: D.cy, s: 1, a, dx: 0, dy: 0 }); }
    if (D.k === 'scale') { const b = D.b, ox = D.h.includes('w') ? b.x1 : b.x0, oy = D.h.includes('n') ? b.y1 : b.y0, d0 = hyp(D.w[0] - ox, D.w[1] - oy) || 1; xf({ ox, oy, s: clamp(hyp(w[0] - ox, w[1] - oy) / d0, 0.05, 20), a: 0, dx: 0, dy: 0 }); }
    if (D.k === 'rect') S.rect = { x0: Math.min(D.w[0], w[0]), y0: Math.min(D.w[1], w[1]), x1: Math.max(D.w[0], w[0]), y1: Math.max(D.w[1], w[1]) }; if (D.k === 'lasso') S.lasso.push(...w); if (D.k === 'node') { const p = g.opt.snapGrid || g.opt.snapEnds ? g.draw.snap(...w) : w; S.moveKnot(S.node, p[0], p[1], this.token); }
    if (D.k === 'start') { const o = g.opt.snapGrid ? g.draw.snap(...w) : w; g.doc.apply('Move a rider', [], { riders: g.doc.p.riders.map(r => r.id === D.o.id ? { ...r, x: D.o.x + o[0] - D.w[0], y: D.o.y + o[1] - D.w[1] } : r) }, this.token); }
    if (D.k === 'atrig') g.ui.tray.setAnim({ x: w[0], y: w[1] }, this.token); if (D.k === 'apiv') g.ui.tray.setAnim({ pivot: [w[0], w[1]] }, this.token); if (D.k === 'apath') { const p = D.p, n = p.length; if (hyp(w[0] - p[n - 2], w[1] - p[n - 1]) * g.cam.z > 7) { p.push(...w); g.ui.tray.setAnim({ path: p.slice() }, this.token); } }
  }
  move(e) {
    const g = this.g, s = this.pos(e); if (this.ptr.has(e.pointerId)) this.ptr.set(e.pointerId, s); if (this.pinch && this.ptr.size >= 2) { const [a, b] = [...this.ptr.values()], d = hyp(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; g.cam.pan(x - this.pinch.x, y - this.pinch.y); g.cam.zoomAt(x, y, d / (this.pinch.d || 1)); this.pinch = { d, x, y }; return; }
    this.cursor = g.cam.toWorld(...s); this.over = true; g.render.secrets.cursor(...this.cursor); const D = this.drag; if (this.sx) this.moved = Math.max(this.moved || 0, hyp(s[0] - this.sx[0], s[1] - this.sx[1])); if (this.shape && (this.shape.multi || (this.shape.bend && D))) this.shapeMove(this.cursor); if (!D) return; if (this.moved > 6) clearTimeout(this.hold);
    if (D.k === 'pan') { g.cam.pan(s[0] - D.s[0], s[1] - D.s[1]); D.s = s; return; }
    if (D.k === 'draw') { const ev = e.getCoalescedEvents?.(); for (const q of ev?.length ? ev : [e]) { const w = g.cam.toWorld(...this.pos(q)); g.draw.move(w[0], w[1], q.pressure || 0.5, q.pointerType === 'pen'); } g.audio.drawMove(hyp(e.movementX || 0, e.movementY || 0), e.pressure || 0.5); return; }
    const w = this.cursor; if (D.k === 'erase') { if (g.draw.erase(D.p[0], D.p[1], w[0], w[1], this.eraseR(), g.opt.eraseMode, this.token)) { g.audio.crumb(); g.render.secrets.erased(...w); } g.audio.drawMove(hyp(e.movementX || 0, e.movementY || 0), 0.6); D.p = w; return; } if (D.k === 'shape' || D.k === 'bend') return this.shapeMove(w);
    if (D.k === 'placed') { const it = g.doc.map.get(D.id); if (it && this.moved > 5) { const q = g.opt.snapGrid ? g.draw.snap(...w) : w; g.doc.apply('Place', [[it.id, { ...it, x: q[0], y: q[1] }]], null, this.token); } return; } this.selMove(w);
  }
  up(e, cancel) {
    const g = this.g; this.ptr.delete(e.pointerId); clearTimeout(this.hold); if (this.pinch) { if (this.ptr.size < 2) this.pinch = null; if (this.ptr.size) return; } const D = this.drag; this.drag = null; this.el.style.cursor = ''; if (!D || g.view === 'watch') return; if (cancel) return this.cancel(); const w = g.cam.toWorld(...this.pos(e)), S = g.sel; g.audio.drawStop();
    if (D.k === 'draw') g.draw.end(...w); if (D.k === 'erase') { this.rubbed = performance.now(); g.flushEdit(); } if (D.k === 'shape' || D.k === 'bend') this.shapeUp(w); if (D.k === 'rect') { const r = S.rect; S.rect = null; if (hyp(r.x1 - r.x0, r.y1 - r.y0) * g.cam.z > 4) S.set(S.inRect(r), D.add); } if (D.k === 'lasso') { const l = S.lasso; S.lasso = null; if (l.length > 8) S.set(S.inLasso(l), D.add); } if (['move', 'rot', 'scale'].includes(D.k)) S.commitXf({ move: 'Move', rot: 'Rotate', scale: 'Resize' }[D.k]); if (D.k === 'node' || D.k === 'start') g.flushEdit(); if (D.k === 'apath') this.pathing = false; if (['atrig', 'apiv', 'apath'].includes(D.k)) g.flushEdit(); if (D.k === 'placed' && g.doc.map.get(D.id)?.type === 'note') { this.set('select'); S.set([D.id]); g.ui.refresh(); return g.ui.tray.write(); } g.ui.refresh(); if (e.pointerType !== 'mouse') this.cursor = null;
  }
  dbl() { const S = this.g.sel; if (this.shape?.multi) { this.shape.p = this.shape.p.slice(0, -2); this.finishPoly(); return; } if (this.tool === 'select' && S.size === 1 && S.items[0].kind === 'stroke') { S.nodes = !S.nodes; this.g.ui.refresh(); } else if (this.tool === 'select' && S.start) this.g.ui.dress(S.start); else if (this.tool === 'select' && S.items[0]?.type === 'note') this.g.ui.tray.write(); }
}
export { segDist, itemBox };
