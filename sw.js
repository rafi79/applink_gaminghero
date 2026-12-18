/* GamingHero service worker: always fresh when online (network first), works offline after the first visit. */
const V = 'gh-v37';
const CORE = ['./', 'index.html', 'app.css', 'app.js', 'config.js', 'briefs.js', 'quiz.js', 'games/bgmap.js', 'games/arcade.js', 'games/arcade.css',
  'games/cyber-survivors.html', 'games/data-crush.html', 'games/prompt-rush.html', 'games/guardrail-defense.html', 'games/hero-quest.html', 'games/minikit.js', 'games/advkit.css', 'games/catcher.html', 'games/whack.html', 'games/snake.html', 'games/brick.html', 'games/flappy.html', 'games/memory.html', 'games/slice.html', 'games/shooter.html', 'games/smart-home.html', 'games/robot-race.html', 'games/ai-studio.html', 'games/red-blue.html', 'games/story.js', 'games/story.css', 'games/story-meta.js', 'games/story-zombie.html', 'games/story-farm.html', 'games/story-grave.html', 'games/story-hero.html', 'intro.js','icons.js', 'assets/intro/moon.webp', 'assets/adv/tiles.webp', 'assets/adv/background_0.webp', 'assets/adv/background_1.webp', 'assets/adv/grass_background_1.webp', 'assets/adv/grass_background_2.webp', 'assets/adv/salt.webp', 'assets/adv/brush.webp', 'manifest.webmanifest', 'assets/icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes('/api/') || url.pathname.includes('/applink/')) return;   // never cache the backend
  // Network first for EVERYTHING (pages, scripts, images, sounds), so phones always get the newest version after an update.
  // The cache is only used when the phone is offline or the network is very slow (4 s).
  e.respondWith(new Promise(resolve => {
    let done = false; const fallback = () => caches.match(req).then(h => h || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
    const timer = setTimeout(() => fallback().then(h => { if (h && !done) { done = true; resolve(h); } }), 4000);
    fetch(req).then(res => {
      clearTimeout(timer);
      if (res.ok && res.status === 200 && !url.pathname.endsWith('.mp3')) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); }
      if (!done) { done = true; resolve(res); }
    }).catch(() => { clearTimeout(timer); fallback().then(h => { if (!done) { done = true; resolve(h || Response.error()); } }); });
  }));
});
