// Command history. Entries hold before/after references, never copies of the page.
export class History {
  constructor(doc) { this.doc = doc; this.max = 500; this.clear(); }
  clear() { this.a = []; this.i = 0; }
  push(c) {
    const last = this.a[this.i - 1];
    if (c.merge && last && last.merge === c.merge && this.i === this.a.length) { // one gesture, one step
      const b = new Map(last.before), a = new Map(last.after); for (const [id, o] of c.before) if (!b.has(id)) b.set(id, o); for (const [id, o] of c.after) a.set(id, o); for (const [id, o] of b) if (!o && !a.get(id)) { b.delete(id); a.delete(id); } last.before = [...b]; last.after = [...a]; last.mb = { ...c.mb, ...last.mb }; last.ma = { ...last.ma, ...c.ma }; return;
    }
    this.a.length = this.i; this.a.push(c); if (this.a.length > this.max) this.a.shift(); this.i = this.a.length;
  }
  get canUndo() { return this.i > 0; } get canRedo() { return this.i < this.a.length; }
  undo() { if (!this.canUndo) return null; const c = this.a[--this.i]; this.doc.write(c.before, c.mb); return c.label; }
  redo() { if (!this.canRedo) return null; const c = this.a[this.i++]; this.doc.write(c.after, c.ma); return c.label; }
}
