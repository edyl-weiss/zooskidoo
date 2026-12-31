// The music of The Long Way Home. There is really only one tune, the walk. It bounces along until December, breaks off after the accident,
// comes back a bit at a time, and always stops one step short. It only gets to its last note on the last page.
// Mom's moon has a waltz with half of it missing (until she finishes the moon), and the dog has a march.
const T = {
  walk: { b: 4, n: [[5, 1.5], [6, .5], [5, 1], [3, 1], [1, 1.5], [2, .5], [3, 2], [4, 1.5], [5, .5], [4, 1], [2, 1], [5, 3], [0, 1], [5, 1.5], [6, .5], [5, 1], [3, 1], [8, 1.5], [7, .5], [6, 2], [5, 1], [4, 1], [3, 1], [2, 1], [2, 3], [0, 1]], c: [1, 6, 2, 5, 1, 4, 5, 5], m: [1, 6, 4, 5, 1, 4, 5, 5] },
  moonA: { b: 3, n: [[3, 2], [5, 1], [8, 3], [7, 2], [6, 1], [5, 3], [4, 2], [6, 1], [5, 2], [3, 1], [2, 3], [0, 3]], c: [1, 6, 5, 1, 4, 1, 5, 5] },
  moon: { b: 3, n: [[3, 2], [5, 1], [8, 3], [7, 2], [6, 1], [5, 3], [4, 2], [6, 1], [5, 2], [3, 1], [2, 3], [2, 3], [3, 2], [5, 1], [8, 3], [9, 2], [8, 1], [6, 3], [5, 2], [7, 1], [9, 2], [7, 1], [8, 3], [8, 3]], c: [1, 6, 5, 1, 4, 1, 5, 5, 1, 6, 2, 4, 5, 5, 1, 1] },
  dog: { b: 4, n: [[1, 1], [1, .5], [1, .5], [5, 1], [5, 1], [6, 1], [5, 1], [3, 2], [4, 1], [4, .5], [4, .5], [3, 1], [3, 1], [2, 1], [2, 1], [5, 2]], c: [1, 6, 4, 5] },
  worry: { b: 4, n: [[5, 1], [4, .5], [5, .5], [3, 2], [0, 4], [5, 1], [4, .5], [5, .5], [8, 2], [0, 4], [6, 1], [5, 1], [4, 2], [0, 4], [5, 1], [4, 1], [2, 2], [0, 4]], c: [1, 1, 6, 6, 4, 4, 5, 5], m: [1, 1, 6, 6, 4, 4, 5, 5] },
  broken: { b: 4, n: [[5, 1.5], [6, .5], [5, 1], [3, 1], [1, 1.5], [2, .5], [0, 2], [0, 4], [0, 4], [5, 1.5], [6, .5], [5, 2], [0, 4], [0, 4], [0, 4]], c: [1, 6, 4, 4, 1, 4, 5, 5], m: [1, 6, 4, 4, 1, 4, 5, 5] },
};
T.home = { ...T.walk, n: [...T.walk.n.slice(0, -2), [1, 4]], c: [1, 6, 2, 5, 1, 4, 5, 1] };
// tune, beats a minute, home note, lead, second lead for when it comes round again, backing, and extras:
// min (sad scale), cut (bars played before it breaks off), pad, tap (shuffling feet), harm (a second voice), call (two people), rev (backward), rush (cranked too fast), v (loudness)
const Q = (t, bpm, root, lead, alt, acc, o = {}) => ({ t, bpm, root, lead, alt, acc, v: 1, ...o });
const DOG = Q('dog', 92, 43, 'tuba', 'tuba', 'oom', { v: 0.9 }), WARD = Q('broken', 58, 60, 'box', 'box', 'pad', { v: 0.8 }), PIGEON = Q('walk', 104, 62, 'pluck', 'whistle', 'arp', { call: 1 }), OPENING = Q('walk', 118, 60, 'whistle', 'glock', 'oom', { tap: 1, harm: 1 });
export const CUES = {
  book: Q('walk', 78, 60, 'box', 'pluck', 'pad', { v: 0.6 }), end: Q('home', 88, 60, 'whistle', 'glock', 'arp', { harm: 1, pad: 1 }),
  a1: Q('walk', 112, 60, 'glock', 'whistle', 'oom', { tap: 1 }), a2: DOG, a3: DOG, s1: Q('walk', 118, 60, 'whistle', 'glock', 'oom', { tap: 1 }),
  b1: Q('walk', 100, 65, 'box', 'pluck', 'arp'), b2: Q('moonA', 96, 62, 'box', 'whistle', 'waltz'), s2: Q('walk', 108, 65, 'pluck', 'glock', 'oom', { tap: 1 }), b3: Q('walk', 80, 65, 'whistle', 'box', 'arp', { v: 0.85 }),
  c1: Q('walk', 72, 57, 'box', 'box', 'drone', { min: 1, cut: 4, v: 0.75 }), c2: Q('worry', 84, 57, 'pluck', 'pluck', 'pulse', { min: 1, v: 0.8 }), s3: Q('walk', 92, 60, 'box', 'box', 'pulse', { radio: 1, v: 0.8 }), c3: Q('walk', 64, 60, 'box', 'whistle', 'pad', { v: 0.8 }),
  d1: Q('walk', 114, 60, 'whistle', 'glock', 'oom', { tap: 1 }), d2: Q('broken', 46, 57, 'none', 'none', 'drone', { min: 1, v: 0.7 }), s4: Q('broken', 66, 57, 'pluck', 'box', 'arp', { min: 1, v: 0.75 }), d3: Q('broken', 50, 57, 'box', 'box', 'drone', { min: 1, v: 0.7 }),
  e1: WARD, e2: WARD, s5: Q('broken', 66, 60, 'box', 'pluck', 'arp', { pad: 1, v: 0.8 }), e3: Q('walk', 66, 60, 'box', 'whistle', 'pad', { cut: 3, v: 0.8 }),
  f1: Q('walk', 92, 62, 'pluck', 'box', 'arp', { cut: 6 }), f2: PIGEON, s6: Q('walk', 110, 62, 'pluck', 'whistle', 'oom', { call: 1, tap: 1 }), f3: PIGEON,
  g1: Q('walk', 92, 62, 'whistle', 'pluck', 'arp', { cut: 6 }), g2: Q('broken', 56, 57, 'pluck', 'pluck', 'pad', { v: 0.75 }), s7: Q('walk', 82, 62, 'pluck', 'box', 'arp', { cut: 6, v: 0.85 }), g3: Q('walk', 70, 62, 'whistle', 'pluck', 'pad', { cut: 6, v: 0.85 }),
  h1: Q('worry', 92, 57, 'pluck', 'pluck', 'pulse', { min: 1, v: 0.85 }), h2: Q('broken', 48, 57, 'box', 'box', 'none', { min: 1, v: 0.7 }), s8: Q('walk', 84, 57, 'pluck', 'box', 'arp', { min: 1, v: 0.8 }), h3: Q('walk', 72, 60, 'box', 'whistle', 'pad', { v: 0.85 }),
  i1: Q('walk', 92, 67, 'box', 'box', 'none', { harm: 1 }), i2: Q('broken', 54, 60, 'box', 'whistle', 'pad', { v: 0.75 }), s9: Q('walk', 96, 67, 'box', 'glock', 'arp', { harm: 1 }), i3: Q('walk', 84, 67, 'box', 'whistle', 'pad'),
  j1: Q('walk', 112, 60, 'glock', 'glock', 'oom', { rev: 1 }), j2: Q('walk', 100, 62, 'pluck', 'glock', 'arp'), s10: Q('moonA', 104, 62, 'box', 'whistle', 'waltz', { pad: 1 }), j3: Q('moon', 92, 62, 'whistle', 'box', 'waltz', { harm: 1, pad: 1 }),
  k1: Q('walk', 104, 60, 'box', 'box', 'none', { rush: 1 }), k2: Q('dog', 108, 48, 'tuba', 'glock', 'oom', { tap: 1 }), s11: OPENING, k3: Q('walk', 72, 60, 'box', 'whistle', 'pad', { cut: 6 }),
  l1: Q('walk', 66, 62, 'pluck', 'whistle', 'arp', { cut: 7, v: 0.85 }), l2: Q('walk', 62, 60, 'box', 'box', 'pad', { cut: 4, v: 0.8 }), s12: Q('walk', 106, 60, 'whistle', 'glock', 'oom', { tap: 1, harm: 1, pad: 1 }), l3: Q('walk', 100, 67, 'glock', 'box', 'arp', { call: 1 }),
};
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], hz = m => 440 * 2 ** ((m - 69) / 12);
export const pitch = (q, deg, chord) => { const i = deg - 1, s = q.min ? MIN : MAJ, k = ((i % 7) + 7) % 7; return q.root + 12 * Math.floor(i / 7) + s[k] + (q.min && k === 6 && chord === 5 ? 1 : 0); };
// The notes of one time through, as [beat, degree, length], and how many bars that is
export function lay(q) {
  const t = T[q.t], N = []; let at = 0; for (const [d, l] of t.n) { if (d) N.push([at, d, l]); at += l; } const bars = Math.round(at / t.b); let L = N; if (q.rev) L = N.map(([a, d, l]) => [bars * t.b - a - l, d, l]).sort((a, b) => a[0] - b[0]); if (q.cut) L = L.filter(n => n[0] < q.cut * t.b); return { notes: L, bars, b: t.b, chords: (q.min && t.m) || (q.rev ? [...t.c].reverse() : t.c) };
}
export class Score {
  constructor(audio, alive = () => true) { this.a = audio; this.alive = alive; this.name = null; }
  get c() { return this.a.c; }
  gain(v, to) { const g = this.c.createGain(); g.gain.value = v; g.connect(to); return g; }
  level() { const s = this.a.s; return s.score === false ? 0 : s.vMusic * 1.5; }
  play(name) {
    if (this.name === name && this.on) return; const old = this.q; this.name = name; this.a.init?.(); this.a.hush?.(true); if (!this.c) return; const q = CUES[name] || null; if (q && q === old && this.on) return; this.fade(1.1); this.q = q; if (!q) return; this.start(q, this.c.currentTime + (old ? 0.9 : 0.35)); clearInterval(this.iv); this.iv = setInterval(() => this.tick(), 90);
  }
  start(q, t, to) { this.on = true; this.L = lay(q); this.bar = 0; this.pass = 0; this.t = t; this.top ||= this.gain(this.level(), to || this.a.master); this.out = this.gain(q.v, this.top); this.lead = this.gain(q.radio ? 0.3 : 1, this.out); this.back = this.gain(q.radio ? 0.75 : 1, this.out); }
  fade(d) { const g = this.out; if (!g || !this.on) return; this.on = false; const t = this.c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + d); setTimeout(() => g.disconnect(), d * 1000 + 100); this.out = null; }
  stop() { if (!this.c) return; clearInterval(this.iv); this.fade(0.9); this.name = this.q = null; this.a.hush?.(false); }
  near(v) { if (!this.on || !this.q?.radio) return; const t = this.c.currentTime; this.lead.gain.setTargetAtTime(v, t, 0.25); this.back.gain.setTargetAtTime(1.05 - v, t, 0.25); }
  tick() { if (!this.on) return; if (!this.alive()) return this.stop(); if (document.hidden || !this.q) return; this.top.gain.setTargetAtTime(this.level(), this.c.currentTime, 0.08); const now = this.c.currentTime; if (this.t < now) this.t = now + 0.06; while (this.on && this.t < now + 0.5) this.next(); }
  // Writes one bar. The second time round the tune moves to the softer lead and leaves gaps, so it doesn't nag while you draw.
  next() {
    const q = this.q0 || this.q, { notes, bars, b, chords } = this.L, i = this.bar % bars, pass = this.pass % 4, rushed = q.rush ? 1 + i * 0.16 : 1, B = 60 / q.bpm / rushed, t = this.t, ch = chords[i % chords.length], stopped = (q.cut && i >= q.cut) || (q.rush && i === bars - 1), gap = pass === 1 && i % 4 > 1 && !q.cut && q.t !== 'home', lead = pass % 2 ? q.alt : q.lead;
    if (pass !== 3 || q.t === 'home' || q.radio || q.t === 'broken' || q.t === 'moon') for (const [at, d, l] of notes) { if (at < i * b || at >= (i + 1) * b || gap || (q.rush && i === bars - 1)) continue; const w = t + (at - i * b) * B, low = q.call && i % 4 > 1, p = pitch(q, d, ch) + (low ? -12 : 0), v = at % b === 0 ? 1 : 0.84; this.voice(low ? 'pluck' : lead, p, w, l * B, v); if (q.harm && l >= 1 && !low) this.voice(lead === 'whistle' ? 'box' : lead, pitch(q, d - 2, ch), w, l * B, 0.42); }
    if (!stopped) this.backing(q, ch, t, B, b, i); else if (q.acc !== 'none' && i === (q.cut || bars - 1)) this.string(pitch(q, 1, 1) - 12, t, 2.4, 0.09, this.back);
    this.bar++; this.t += b * B; if (this.bar % bars === 0) { this.pass++; if (q.t === 'broken' || q.cut || q.rush) this.t += B * 2; }
  }
  backing(q, ch, t, B, b, i) {
    const K = [0, 2, 4].map(k => { let p = pitch(q, ch + k, ch) - 12; while (p > 62) p -= 12; while (p < 46) p += 12; return p; }), bass = (() => { let p = pitch(q, ch, ch); while (p > 47) p -= 12; while (p < 34) p += 12; return p; })(), O = this.back;
    if (q.acc === 'oom') for (let k = 0; k < b; k++) k % 2 ? K.forEach((p, j) => this.string(p, t + k * B + j * 0.008, 0.5, 0.05, O)) : this.low(k ? bass + (bass + 7 > 47 ? -5 : 7) : bass, t + k * B, B * 0.85, 0.17, O);
    if (q.acc === 'waltz') { this.low(bass, t, B * 1.2, 0.15, O); for (const k of [1, 2]) K.forEach((p, j) => this.string(p, t + k * B + j * 0.01, 0.7, 0.045, O)); }
    if (q.acc === 'arp') { this.low(bass, t, B * b * 0.8, 0.12, O); const S = [K[0], K[1], K[2], K[1] + 12, K[2], K[1], K[2], K[1]]; for (let k = 0; k < b * 2; k++) if (k || !q.min) this.string(S[k % 8], t + k * B / 2, 1.1, k % 2 ? 0.045 : 0.062, O); }
    if (q.acc === 'pulse') for (let k = 0; k < b * 2; k++) this.low(k === 7 && i % 2 ? bass + 1 : bass, t + k * B / 2, B * 0.34, k % 4 ? 0.075 : 0.13, O);
    if (q.acc === 'drone') { this.air(pitch(q, 1, 1) - 24, t, B * b * 1.08, 0.075, O); this.air(pitch(q, 5, 1) - 24, t, B * b * 1.08, 0.04, O); } if (q.acc === 'pad' || q.pad) K.forEach(p => this.air(p, t, B * b * 1.08, 0.026, O)); if (q.acc === 'pad') this.low(bass, t, B * b * 0.8, 0.09, O);
    if (q.tap) for (let k = 0; k < b; k++) { this.brush(t + k * B, k % 2 ? 0.05 : 0.024, O); if (k % 2) this.brush(t + (k + 0.66) * B, 0.014, O); }
  }
  // ---- instruments ----
  voice(kind, p, t, d, v) { const O = this.lead; if (kind === 'none') return; if (kind === 'pluck') return this.string(p, t, Math.max(1.2, d * 1.6), 0.21 * v, O); if (kind === 'tuba') return this.low(p, t, Math.max(0.16, d * 0.78), 0.2 * v, O, 1); if (kind === 'whistle') return this.whistle(p + 12, t, d * 0.94, 0.072 * v, O); if (kind === 'glock') return this.chime(p + 12, t, 1.1, 0.095 * v, O, 3.93, 0.28); this.chime(p + 12, t, 1.9, 0.105 * v, O, 5.02, 0.12); }
  osc(type, f, t, d, a, v, to, o = {}) { const c = this.c, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (o.hold) { g.gain.setValueAtTime(v, Math.max(t + a, t + d - o.hold)); g.gain.linearRampToValueAtTime(0, t + d); } else g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(g).connect(to); s.start(t); s.stop(t + d + 0.03); return s; }
  chime(p, t, d, v, O, part, pv) { this.osc('sine', hz(p), t, d, 0.003, v, O); this.osc('sine', hz(p) * part, t, d * 0.22, 0.002, v * pv, O); this.osc('sine', hz(p) * 2, t, d * 0.5, 0.003, v * 0.16, O); }
  whistle(p, t, d, v, O) { const c = this.c, s = this.osc('triangle', hz(p), t, d, Math.min(0.06, d * 0.3), v, O, { hold: Math.min(0.09, d * 0.35) }); if (d > 0.45) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = 5.1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hz(p) * 0.007, t + d * 0.6); l.connect(g).connect(s.frequency); l.start(t); l.stop(t + d); } }
  low(p, t, d, v, O, tuba) { this.osc('triangle', hz(p), t, d, tuba ? 0.03 : 0.01, v, O, tuba ? { hold: d * 0.3 } : {}); if (tuba) this.osc('sine', hz(p) * 2, t, d, 0.03, v * 0.45, O, { hold: d * 0.3 }); else this.osc('sine', hz(p) * 2, t, d * 0.8, 0.01, v * 0.35, O); } // the octave is what small phone speakers can play
  air(p, t, d, v, O) { for (const k of [-0.07, 0.07]) this.osc('triangle', hz(p + k), t, d, d * 0.3, v, O, { hold: d * 0.35 }); }
  string(p, t, d, v, O) {
    const c = this.c, f = hz(p), n = Math.max(2, Math.round(c.sampleRate / f)), key = n, S = (this.str ||= new Map()); let b = S.get(key); if (!b) { const len = (c.sampleRate * 2.6) | 0; b = c.createBuffer(1, len, c.sampleRate); const x = b.getChannelData(0); let r = n * 7919 % 233280; for (let i = 0; i < n; i++) { r = (r * 9301 + 49297) % 233280; x[i] = (r / 116640 - 1) * 0.6; } for (let i = n + 1; i < len; i++) x[i] = (x[i - n] + x[i - n - 1]) * 0.4985; S.set(key, b); }
    const s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2200; s.buffer = b; s.playbackRate.value = f * (n + 0.5) / c.sampleRate; d = Math.min(d, 2.3); g.gain.setValueAtTime(v * 2.4, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(l).connect(g).connect(O); s.start(t); s.stop(t + d);
  }
  brush(t, v, O) { const c = this.c, n = this.noise ||= (() => { const b = c.createBuffer(1, c.sampleRate / 2, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; })(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = 0.7; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); s.connect(f).connect(g).connect(O); s.start(t); s.stop(t + 0.1); }
  // The roll at the end is a music box: how far you've turned it decides which note is next
  crank(u) {
    if (!this.c || !this.alive()) return; if (!this.out) { this.top ||= this.gain(this.level(), this.a.master); this.out = this.gain(1, this.top); this.lead = this.back = this.out; this.on = true; this.q = null; this.ck = -1; } this.top.gain.setTargetAtTime(this.level(), this.c.currentTime, 0.08); const q = { ...CUES.end, root: 60 }, A = this.ckA ||= [lay({ ...CUES.book }), lay({ ...CUES.book }), lay(CUES.end)].flatMap(L => L.notes.map(n => [n[1], n[0] % L.b === 0, L.chords[Math.floor(n[0] / L.b)], L])), k = Math.min(A.length - 1, Math.floor(u * A.length)); if (k === this.ck) return; this.ck = k; const [d, down, ch] = A[k], t = this.c.currentTime + 0.01; this.chime(pitch(q, d, ch) + 12, t, 2, 0.11, this.out, 5.02, 0.12); if (down) { this.chime(pitch(q, ch, ch), t, 2, 0.06, this.out, 5.02, 0.1); this.chime(pitch(q, ch + 2, ch), t + 0.02, 1.8, 0.04, this.out, 5.02, 0.1); } if (k === A.length - 1) for (const [j, dd] of [[1, 3], [2, 5], [3, 8]]) this.chime(pitch(q, dd, 1) + 12, t + j * 0.16, 2.6, 0.07, this.out, 5.02, 0.12);
  }
}
