// Talks to the optional Zoo Skidoo server. No address means the online parts explain themselves.
import { hyp } from '../util.js'; void hyp;
export class NetError extends Error { constructor(m, s) { super(m); this.status = s; } }
export class Api {
  constructor() { const m = document.querySelector('meta[name="after-class-api"]')?.content?.trim() || ''; this.base = m ? m.replace(/\/$/, '') : null; this.me = null; this.stickers = {}; this.ready = this.on ? this.hello() : Promise.resolve(); }
  get on() { return this.base !== null && location.protocol !== 'file:'; }
  async hello() { try { const r = await this.get('/api/me'); this.me = r.me; this.stickers = r.stickers; } catch { /* offline: tried again when needed */ } }
  async call(m, p, b) {
    if (!this.on) throw new NetError('This copy of the game isn’t hooked up to the internet part.', -1); let r; try { r = await fetch(this.base + p, { method: m, credentials: 'include', headers: m === 'GET' ? {} : { 'content-type': 'application/json', 'x-after-class': '1' }, body: b === undefined ? (m === 'GET' ? undefined : '{}') : JSON.stringify(b), signal: AbortSignal.timeout(m === 'GET' ? 20000 : 60000) }); } catch { throw new NetError('I can’t reach the internet right now.', 0); }
    let d = {}; try { d = await r.json(); } catch { throw new NetError('The server said something I don’t understand.', r.status); } if (!r.ok) { if (r.status === 401 && this.me && !p.includes('login')) this.me = null; throw new NetError(d.error || 'That didn’t work.', r.status); } return d;
  }
  get(p) { return this.call('GET', p); } post(p, b) { return this.call('POST', p, b); } put(p, b) { return this.call('PUT', p, b); } patch(p, b) { return this.call('PATCH', p, b); } del(p) { return this.call('DELETE', p); }
  image(c, kind = 'thumb') { return `${this.base}/api/image/${c.slug}/${c.rev}/${kind}`; }
}
