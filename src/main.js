import { Game } from './Game.js'; import { UI } from './ui/UI.js';
import { linkIn } from './storage/TrackLink.js'; import { paintUI } from './rendering/Handmade.js'; paintUI();
const canvas = document.getElementById('page'), g = new Game(canvas), ui = new UI(g); window.afterClass = g;
g.render.resize();
const fonts = Promise.race([Promise.all(['20px "Gochi Hand"', '20px "Patrick Hand"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
(async () => {
  await Promise.all([fonts, g.saver.open()]); g.applySettings();
  const link = /\/play\/([A-Za-z0-9]{3,12})(?:\/(\d+))?\/?$/.exec(location.pathname) || /^#play-([A-Za-z0-9]{3,12})(?:-(\d+))?$/.exec(location.hash); if (link) { g.view = 'none'; document.body.className = 'watch'; await ui.watcher.open(link[1].toUpperCase(), link[2]); } else { const code = linkIn(location.hash); if (!code || !await ui.menus.fromLink(code)) await ui.menus.main(); }
  document.getElementById('boot')?.remove(); let t = performance.now(); const loop = n => { requestAnimationFrame(loop); const dt = (n - t) / 1000; t = n; if (dt > 0) try { g.tick(dt); } catch (e) { if (!loop.err) { loop.err = 1; console.error(e); } } }; requestAnimationFrame(loop);
})();
// A link pasted into a tab that already has the game open
addEventListener('hashchange', () => { const c = linkIn(location.hash); if (c) ui.menus.fromLink(c); });
setInterval(() => { if (g.dirty && g.state !== 'play' && !g.tools.drag) g.save(); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (g.state === 'play' && !g.recording) g.pause(); if (g.dirty) g.save(); } }); addEventListener('pagehide', () => { if (g.dirty) g.save(); });
// Works with no internet once it has been opened one time from a website
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(() => {});
