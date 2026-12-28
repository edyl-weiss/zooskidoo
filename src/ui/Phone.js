// Phones: which layout to use, how much of the page the tools cover, and the note that asks to turn it sideways.
import { h } from './dom.js'; import { hw } from '../rendering/Lettering.js'; import { prefs } from '../storage/SaveManager.js';
const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && !/range|checkbox/.test(document.activeElement.type);
// 'l' sideways, 'p' upright, '' for everything bigger
export const phone = () => { const w = innerWidth, H = innerHeight; return H <= 500 && w > H ? 'l' : w <= 560 ? 'p' : ''; };
export function layout(g) {
  const d = document.documentElement, was = d.dataset.ph ?? '', now = typing() ? was : phone(); d.dataset.ph = now; // the on-screen keyboard is not a new shape
  const s = document.createElement('i'); s.style.cssText = 'position:fixed;visibility:hidden;padding:var(--st) var(--sr) var(--sb) var(--sl)'; document.body.append(s); const c = getComputedStyle(s), T = parseFloat(c.paddingTop) || 0, R = parseFloat(c.paddingRight) || 0, B = parseFloat(c.paddingBottom) || 0, L = parseFloat(c.paddingLeft) || 0; s.remove();
  g.cam.inset = now === 'l' ? { l: 100 + L, r: 100 + R, t: 50 + T, b: 68 + B } : now === 'p' ? { l: 6, r: 6, t: 58 + T, b: 186 + B } : null; return was !== now;
}
export class Turn {
  constructor(ui) { this.ui = ui; }
  // Only on a phone held upright, and never again once somebody says they like it that way
  check() {
    const want = phone() === 'p' && !typing() && matchMedia('(pointer:coarse)').matches && !prefs.get('upright') && !document.body.classList.contains('watch'); if (!want) { this.el?.remove(); this.el = null; return; } if (this.el) return;
    const can = !!(screen.orientation?.lock && document.documentElement.requestFullscreen), off = () => { prefs.set('upright', true); this.check(); };
    const spin = async () => { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch { document.exitFullscreen?.().catch?.(() => {}); this.say.textContent = 'Hmm it won’t let me, can you turn it with your hands?'; } };
    this.say = h('p', null, 'You get way more room to draw and the hills can be super long!');
    this.el = h('div.turn', { role: 'dialog', 'aria-label': 'Turn your phone sideways' }, h('div.turncard', null, h('div.turnpic', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 160 130" fill="none" stroke-linecap="round" stroke-linejoin="round"><g class="ph"><path d="M58 22 C70 19 90 20 103 22 C106 48 105 82 103 109 C88 112 72 111 57 109 C55 82 56 48 58 22 Z" fill="#fffdf4" stroke="#37353d" stroke-width="4"/><path d="M75 28 L87 28.4" stroke="#37353d" stroke-width="3"/><path d="M64 52 C72 54 80 78 98 80" stroke="#2c62c9" stroke-width="4.5"/><path d="M66 95 L97 94" stroke="#2f9447" stroke-width="4"/></g><path d="M124 34 C142 48 146 72 134 92 M145 82 L133 94 L125 79" stroke="#d8322c" stroke-width="4"/></svg>' }), h('h2', null, hw('Turn your phone sideways!')), this.say, h('div.acts', null, can && h('button.go', { onclick: spin }, 'Turn it for me'), h('button', { onclick: off }, 'I like it this way')))); document.body.append(this.el);
  }
}
