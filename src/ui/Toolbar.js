// Pencil case, crayon box, wooden ruler and the row of page buttons.
import { hw } from '../rendering/Lettering.js'; import { h, btn, icon } from './dom.js';
import { MATERIALS, MAT_LIST } from '../config.js';
import { crayonDrawing } from '../rendering/Handmade.js'; import { portrait } from './DressUp.js'; import { matIcon } from '../rendering/Renderer.js';
export const SPEEDS = [0.25, 0.5, 1, 2, 4];
export const crayonSVG = (m, i) => crayonDrawing(MATERIALS[m].color, MATERIALS[m].name, i);
export const TOOLS = [['crayon', 'crayon', 'Crayon', 'crayon'], ['eraser', 'eraser', 'Eraser (or hold the right mouse button)', 'eraser'], ['line', 'line', 'Straight line', 'line'], ['shape', 'shape', 'Fun lines! Zigzags and loops and more', ''], ['prop', 'prop', 'Toy box! There’s so much stuff in here', ''], ['fill', 'fill', 'Color in a shape', ''], ['select', 'select', 'Grab stuff and move it', 'select'], ['hand', 'hand', 'Slide the paper', 'hand']];
export function buildCase(g, ui) {
  const grid = h('div.tools', { role: 'toolbar', 'aria-label': 'Drawing tools' }); for (const [id, ic, tip, key] of TOOLS) { const b = btn(ic, tip, () => g.tools.set(id)); b.dataset.tool = id; if (key) b.dataset.key = key; grid.append(b); }
  const box = h('div.crayons', { role: 'radiogroup', 'aria-label': 'Crayon box' }); MAT_LIST.forEach((m, i) => { const M = MATERIALS[m], b = h('button.cr', { role: 'radio', 'aria-label': M.name + ' crayon. ' + M.help + ' ' + M.how, 'data-howto': m, 'data-mat': m, html: crayonSVG(m, i), onclick: () => ui.pickCrayon(m) }); const c = h('canvas.mi', { width: 40, height: 40 }), x = c.getContext('2d'); x.translate(20, 20); x.scale(1.7, 1.7); matIcon(x, M.icon, ['float', 'sticky', 'magnet'].includes(m) ? '#2c292f' : '#fff8e8'); b.append(c, h('i.nm', { 'aria-hidden': 'true' }, M.name)); box.append(b); });
  return h('aside.case', { id: 'case', 'aria-label': 'Pencil case' }, h('button.zip', { 'aria-label': 'Open or shut the pencil case', 'data-tip': 'Open or shut the pencil case', onclick: () => ui.toggleCase() }, h('i'), h('b')), h('div.pocket', null, grid, null), h('div.cbox', { id: 'cbox' }, h('button.lid', { 'aria-label': 'Open or shut the crayon box', 'data-tip': 'Open or shut the crayon box', onclick: () => ui.toggleBox() }, hw('Wax Crayons')), box));
}
export function buildTop(g, ui) {
  const logo = h('button.logo', { 'aria-label': 'Back to the notebook cover', 'data-tip': 'Back to the cover', onclick: () => ui.menus.main() }); logo.append(portrait(g, { animal: 'fox' }), h('span', null, hw('Zoo Skidoo')));
  return h('header.top', null, logo, h('nav.scrap', { 'aria-label': 'Page' }, btn('page', 'New page', () => ui.menus.newPage()), btn('photo', 'Draw on a photo', () => ui.photos.button(), 'photob'), btn('open', 'My Notebook', () => ui.menus.notebook()), btn('save', 'Save', () => g.save(true), 'sv'), btn('export', 'Share your page, or save a picture or movie', () => ui.menus.exportSheet()), ui.api.on && btn('send', 'Pass the notebook (share a link)', () => ui.online.share(), 'snd'), ui.api.on && btn('board', 'Bulletin Board', () => ui.board.open(), 'opt2'), btn('gear', 'Settings', () => ui.menus.settings()), btn('help', 'How to play', () => ui.menus.help())), h('nav.scrap.two', { 'aria-label': 'Undo' }, btn('undo', 'Undo', () => ui.undo(), 'un'), btn('redo', 'Redo', () => ui.redo(), 're')));
}
export function buildRuler(g, ui) {
  const sp = h('div.speed', { role: 'group', 'aria-label': 'Playback speed' }, h('button', { 'aria-label': 'Slower', 'data-tip': 'Turtle speed', onclick: () => ui.speed(-1) }, '−'), h('output', { id: 'spd' }, '1x'), h('button', { 'aria-label': 'Faster', 'data-tip': 'Cheetah speed', onclick: () => ui.speed(1) }, '+'));
  const play = btn('play', 'Play', () => g.toggle(), 'play'); play.dataset.key = 'play'; const K = (b, k) => (b.dataset.key = k, b);
  return h('footer.ruler', { 'aria-label': 'Playback' }, h('div.row', null, K(btn('restart', 'Start over', () => g.restart(true)), 'restart'), play, K(btn('stop', 'Stop and go back to the start', () => g.stop()), 'stop'), h('span.div'), sp, h('span.div'), btn('eye', 'Who should the camera follow?', () => ui.follow(), 'fw'), btn('fit', 'See the whole page', () => g.cam.fit(g.courseBox()), 'opt'), btn('full', 'Make it really big (fullscreen)', () => ui.full(), 'opt fs')));
}
export { icon };
