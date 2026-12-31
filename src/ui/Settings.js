import { phone } from './Phone.js'; import { hw } from '../rendering/Lettering.js';
import { h, slider, check } from './dom.js';
export const keyName = c => ({ Space: 'Space', Enter: 'Enter', Escape: 'Esc' })[c] || c.replace(/^Key|^Digit/, '');
export function settingsBody(g) {
  const s = g.set, set = k => v => { s[k] = v; g.applySettings(); }, pc = v => Math.round(v * 100) + '%';
  return [h('h3', null, hw('Sound')), check('Turn off all the sounds', s.mute, set('mute')), check('Music while you draw', s.music, set('music')), check('Music in the story', s.score, set('score')), h('div.cols', null, slider('How loud everything is', s.vMaster, 0, 1, 0.05, set('vMaster'), pc), slider('How loud the music is', s.vMusic, 0, 1, 0.05, set('vMusic'), pc)),
    h('h3', null, hw('Riding')), check('The camera follows Scribble', s.follow, set('follow')), check('Show a pencil ghost of my last try', s.ghost, set('ghost')), check('Little words that pop up, like “woohoo!”', s.reactions, set('reactions')),
    h('h3', null, hw('Make it easier')), check('Less moving around (reduce motion)', s.reduced, set('reduced')), check('Extra dark tracks (high contrast)', s.contrast, set('contrast')), check('Put little symbols on the tracks too', s.colorblind, set('colorblind')), check('Plain letters that are easy to read', s.plainFont, set('plainFont')), check('Ignore my hand when I draw with a stylus', g.opt.palm, v => { g.opt.palm = v; g.prefsSave(); }), h('div.cols', null, phone() ? null : slider('How big the tools are', s.uiScale, 0.75, 1.5, 0.05, set('uiScale'), pc), slider('How big the words are', s.textScale, 0.85, 1.5, 0.05, set('textScale'), pc))];
}
