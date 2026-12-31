// IndexedDB for pages, localStorage for small preferences, memory when neither is allowed.
import { validate } from '../editor/Document.js';
const DB = 'after-class', wait = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
export const prefs = { mem: {}, get(k, d) { try { const v = localStorage.getItem('ac.' + k); return v === null ? this.mem[k] ?? d : JSON.parse(v); } catch { return this.mem[k] ?? d; } }, set(k, v) { this.mem[k] = v; try { localStorage.setItem('ac.' + k, JSON.stringify(v)); } catch { /* private mode: kept for this visit */ } } };
export class SaveManager {
  constructor() { this.mem = new Map(); this.ok = false; }
  async open() { try { const r = indexedDB.open(DB, 2); r.onupgradeneeded = () => { for (const [n, k] of [['pages', 'id'], ['backups', 'key'], ['chars', 'id']]) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: k }); }; this.db = await Promise.race([wait(r), new Promise((_, n) => setTimeout(() => n(new Error('timeout')), 3000))]); this.ok = true; } catch { this.ok = false; } return this.ok; }
  store(n, m = 'readonly') { return this.db.transaction(n, m).objectStore(n); }
  // The new copy and the backup of the old one land in the same transaction, so a failed
  // write can never leave a page half saved.
  async save(p) { const rec = JSON.parse(JSON.stringify(p)); if (!this.ok) { this.mem.set(p.id, rec); return false; } const t = this.db.transaction(['pages', 'backups'], 'readwrite'), S = t.objectStore('pages'), B = t.objectStore('backups'), old = await wait(S.get(p.id)); if (old) { const b1 = await wait(B.get(p.id + ':1')); if (!b1 || rec.edited - b1.at > 90000) { if (b1) B.put({ ...b1, key: p.id + ':2' }); B.put({ key: p.id + ':1', at: old.edited, page: old }); } } S.put(rec); await new Promise((a, b) => { t.oncomplete = a; t.onerror = t.onabort = () => b(t.error); }); return true; }
  async get(id) { if (!this.ok) { const m = this.mem.get(id); return m ? validate(structuredClone(m)) : null; } for (const f of [() => this.store('pages').get(id), () => this.store('backups').get(id + ':1'), () => this.store('backups').get(id + ':2')]) { try { const r = await wait(f()); if (r) return validate(r.page || r); } catch { /* damaged copy: try the one before it */ } } return null; }
  async list() { const a = this.ok ? await wait(this.store('pages').getAll()) : [...this.mem.values()]; return a.filter(p => p && Array.isArray(p.items) && !String(p.id).startsWith('story-')).sort((a, b) => (b.fav - a.fav) || b.edited - a.edited); }
  // Saved characters live beside the pages. Pages embed their own copy of every look.
  async listChars() { const a = this.ok ? await wait(this.store('chars').getAll()) : [...(this.chars ||= new Map()).values()]; return a.sort((p, q) => q.at - p.at); }
  async putChar(c) { if (!this.ok) return void (this.chars ||= new Map()).set(c.id, c); await wait(this.store('chars', 'readwrite').put(c)); }
  async dropChar(id) { if (!this.ok) return void this.chars?.delete(id); await wait(this.store('chars', 'readwrite').delete(id)); }
  async remove(id) { if (!this.ok) return void this.mem.delete(id); const t = this.db.transaction(['pages', 'backups'], 'readwrite'); t.objectStore('pages').delete(id); t.objectStore('backups').delete(id + ':1'); t.objectStore('backups').delete(id + ':2'); await new Promise((a, b) => { t.oncomplete = a; t.onerror = () => b(t.error); }); }
}
