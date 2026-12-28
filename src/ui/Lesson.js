import { hw } from '../rendering/Lettering.js';
// A quick first track with Scribble cheering you on: trace a hill, push play, then a red ramp and one big jump.
import { h, icon } from './dom.js'; import { PosePreview } from './DressUp.js'; import { lessonPage, hillGuide, rampGuide, farSide, FLAG1 } from '../content/lesson.js'; import { isTrack } from '../editor/Document.js'; import { reversePts, uid, hyp } from '../util.js'; import { CHALLENGES } from '../content/challenges.js'; import { prefs } from '../storage/SaveManager.js';
export class Lesson {
  constructor(ui) { this.ui = ui; this.g = ui.g; this.on = false; }
  // first: came here from Start Drawing, so afterwards there's a real page to open
  start(first) {
    const g = this.g, ui = this.ui; ui.menus.close(true); this.end(); if (g.dirty && !g.example) g.save(); ui.menus.leaveMenu(); const p = lessonPage(); p.id = 'lesson'; g.mode = 'free'; g.openPage(p, { temp: true, fit: false }); g.example = true; this.on = true; this.first = !!first; this.ride = false; this.t = 0; this.mark = 0; ui.first = false; g.lesson = this; this.tail = null; document.body.classList.add('lesson');
    if (!this.el) { this.cv = h('canvas', { 'aria-hidden': 'true' }); this.words = h('p'); this.extra = h('div'); this.el = h('section.talk', { role: 'status', 'aria-live': 'polite' }, this.cv, h('div', null, this.words, this.extra)); this.skip = h('button.skip', { onclick: () => this.leave() }, 'Skip this'); document.body.append(this.el, this.skip); this.pv = new PosePreview(g, this.cv); }
    this.box = { x0: -90, y0: -60, x1: FLAG1[0] + 260, y1: FLAG1[1] + 130 }; this.frame(0); this.go(0);
  }
  end() { if (!this.on) return; this.on = false; this.g.lesson = null; this.g.opt.mat = 'classic'; document.body.classList.remove('lesson', 'l-crayons', 'l-talk'); }
  leave() { const g = this.g, first = this.first; prefs.set('taught', true); this.end(); g.example = false; if (first) this.ui.menus.start(true); else this.ui.menus.main(); }
  frame(ms) { // keep the track clear of Scribble's note on top and the play button below
    const c = this.g.cam, b = this.box, i = c.inset, L = i ? i.l > 50 ? 92 : 8 : 95, R = i ? i.l > 50 ? 20 : 8 : 95, T = i ? i.l > 50 ? 84 : 150 + i.t - 58 : c.w < 760 ? 190 : 150, B = i ? i.l > 50 ? 76 : 150 : 110, z = Math.min((c.w - L - R) / (b.x1 - b.x0), (c.h - T - B) / (b.y1 - b.y0), 1.5); c.go((b.x0 + b.x1) / 2 + (R - L) / 2 / z - (i ? 0 : 50 / z), (b.y0 + b.y1) / 2 + (B - T) / 2 / z, z, ms);
  }
  say(t, pose = 'idle') { this.words.replaceChildren(t ? hw(t) : ''); this.extra.replaceChildren(); document.body.classList.toggle('l-talk', !!t); if (this.pv.pose !== pose) this.pv.set(pose); }
  mine() { return this.g.doc.list.filter(i => !i.locked && i.kind === 'stroke' && isTrack(i)); }
  tip(L) { let b = null; for (const i of L) for (const k of [0, i.pts.length - 3]) if (!b || i.pts[k] > b[0]) b = [i.pts[k], i.pts[k + 1]]; return b; }
  // 0 draw the hill, 1 push play, 2 get the red crayon, 3 draw the ramp, 4 push play
  go(n) {
    const g = this.g; this.step = n; this.t = 0; this.seen = -1; this.path = null; document.body.classList.toggle('l-crayons', n >= 2); g.tools.set('crayon'); g.opt.decor = false;
    if (n === 0) { g.opt.mat = 'classic'; this.path = hillGuide(); this.say('Hi I’m Scribble! I want to go down there, can you draw on the dots for me?'); }
    if (n === 1) this.say('Yay you made a hill! Now push the green triangle');
    if (n === 2) { this.say('Again but faster this time! Get the red crayon'); }
    if (n === 3) { this.path = rampGuide(...this.tail); this.say('That one’s like a rocket! Draw on the red dots and make me a ramp'); }
    if (n === 4) this.say('Whoa that’s a really big jump, this is going to be so fun! Push the green triangle'); if ([1, 4].includes(n)) g.audio.event({ type: 'star', v: 0 }); this.ui.refresh();
  }
  get wantsPlay() { return this.on && !this.ride && (this.step === 1 || this.step === 4); }
  // The page changed: is the line done yet?
  look() {
    const g = this.g, L = this.mine().filter(i => this.step === 3 ? i.mat === 'rocket' : true); if (!L.length) return;
    const back = L.filter(i => i.pts[0] > i.pts[i.pts.length - 3] + 20); if (back.length) { this.seen = -1; return g.doc.apply('Flip it', back.map(i => [i.id, { ...i, pts: reversePts(i.pts), ctrl: null }]), null); } // only the top of a line drawn left to right is solid
    const e = this.tip(L), x0 = Math.min(...L.map(i => Math.min(i.pts[0], i.pts[i.pts.length - 3])));
    if (this.step === 0) { if (e[0] < FLAG1[0] - 40) this.say('Keep going, you got it! All the way to the flag'); else if (x0 > 130) this.say('Wait there’s a hole! Start right next to my box'); else { this.tail = e; this.go(1); } }
    if (this.step === 3) { if (e[0] < this.tail[0] + 130) this.say('Almost there! Go to the end of the dots'); else if (x0 > this.tail[0] + 45) this.say('Wait there’s a hole! Start at the end of your blue line'); else this.go(4); }
  }
  part2() { const g = this.g, flag = g.doc.list.find(i => i.type === 'flag'), [x, y] = this.tail; g.doc.apply('Big jump', [...(flag ? [[flag.id, null]] : []), ...farSide(x, y).map(i => { const q = { ...i, id: uid('l') }; return [q.id, q]; })], null); this.box = innerWidth <= 700 ? { x0: x - 170, y0: y - 150, x1: x + 440, y1: y + 200 } : { x0: x - 330, y0: y - 190, x1: x + 1180, y1: y + 300 }; this.frame(700); this.go(2); }
  wipe() { const g = this.g, red = this.step >= 3, L = this.mine().filter(i => !red || i.mat === 'rocket'); if (L.length) g.doc.apply('Wipe', L.map(i => [i.id, null]), null); }
  over(S) { // the ride ended, one way or the other
    const g = this.g, big = this.step === 4; g.stop(); g.ghost = null; this.ride = false; if (S.finish && this.step < 2) { this.tail = this.tip(this.mine()); return this.part2(); } if (S.finish && this.step >= 2) return this.party();
    this.frame(400); if (this.step === 1 || big) { this.wipe(); this.go(big ? 3 : 0); this.say(big ? 'Hehe I went splat! Let’s do it again, draw me another red ramp' : 'Hehe I went splat! Let’s do it again, and stay on the dots this time', 'crash'); } else this.go(this.step);
  }
  party() {
    const g = this.g, m = this.ui.menus, first = this.first, off = f => () => { m.close(true); this.end(); g.example = false; f(); }; prefs.set('taught', true); this.say(''); g.audio.event({ type: 'win', v: 0 });
    m.sheet('You made a track!', [h('p.gold', null, icon('star', 84)), h('p', null, 'And you did a giant jump, you’re really good at this! What do you want to do now?'), h('div.acts.end', null, h('button', { onclick: off(() => this.start(first)) }, icon('restart', 18), 'Again'), h('button', { onclick: off(() => m.play(CHALLENGES[0])) }, icon('star', 18), 'Try a puzzle'), h('button.go', { onclick: off(() => m.start(first)) }, icon('crayon', 18), 'Make my own track'))], { cls: 'small', stay: true });
  }
  tick(dt) {
    const g = this.g; if (!this.on) return; if (g.view !== 'edit') return this.end(); this.t += dt; if (document.body.classList.contains('l-talk') && !this.ui.menus.cur) this.pv.tick(dt, g.doc.p.riders[0].look);
    if (g.state === 'play' && !this.ride) { this.ride = true; this.say(''); this.ui.refresh(); }
    if (this.ride) { if (g.state === 'edit') { this.ride = false; this.go(this.step); return; } const S = g.rec?.sim.S, end = S && (S.finish || S.crash || S.lost || S.stuck); if (end && g.rec.step > end + (S.finish ? 110 : S.crash ? 150 : 20)) this.over(S); return; }
    if (this.step === 2 && g.opt.mat === 'rocket') return this.go(3); if (this.step === 3 && g.opt.mat !== 'rocket' && !g.tools.drag) { this.go(2); return; }
    if ((this.step === 0 || this.step === 3) && !g.tools.drag) { const L = this.mine(), k = L.length + ':' + (L[L.length - 1]?.id || ''); if (k !== this.seen) { this.seen = k; if (L.length) this.look(); } }
  }
  // The dots, and a crayon that shows how it's done
  paint(ctx, px) {
    const P = this.path; if (!P || this.g.state !== 'edit') return; const red = this.step === 3, c = red ? '#d8322c' : '#2c62c9'; let len = 0; ctx.save(); ctx.fillStyle = c; ctx.globalAlpha = 0.5; const D = [0];
    for (let i = 3; i < P.length; i += 3) { len += hyp(P[i] - P[i - 3], P[i + 1] - P[i - 2]); D.push(len); } const at = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const u = (d - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1]), k = i * 3; return [P[k - 3] + (P[k] - P[k - 3]) * u, P[k - 2] + (P[k + 1] - P[k - 2]) * u]; };
    const gap = 17 * px; for (let d = 0; d <= len; d += gap) { const [x, y] = at(d); ctx.beginPath(); ctx.arc(x, y, 3.4 * px, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.9; ctx.lineWidth = 3 * px; ctx.strokeStyle = c; const [sx, sy] = at(0), still = this.g.set.reduced, pul = still ? 0 : (this.t * 0.9) % 1; ctx.globalAlpha = 0.9 - pul * 0.8; ctx.beginPath(); ctx.arc(sx, sy, (8 + pul * 16) * px, 0, 7); ctx.stroke();
    if (!this.g.tools.drag) { const T = 2.6, u = still ? 0 : Math.min(1, (this.t % (T + 0.9)) / T), e = u * u * (3 - 2 * u), [x, y] = at(len * e); ctx.globalAlpha = 0.75; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); for (let d = 0; d <= len * e; d += 6) ctx.lineTo(...at(d)); if (e > 0) ctx.stroke(); ctx.globalAlpha = 1; ctx.translate(x, y); ctx.scale(px, px); ctx.rotate(-0.75); ctx.fillStyle = c; ctx.strokeStyle = '#37353d'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(17, -8); ctx.lineTo(74, -8); ctx.lineTo(74, 8); ctx.lineTo(17, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fffaf0'; ctx.fillRect(27, -7, 38, 14); }
    ctx.restore();
  }
}
