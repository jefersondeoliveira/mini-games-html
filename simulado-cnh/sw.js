// Service worker: deixa o simulado funcionar offline depois de instalado.
// Os arquivos do jogo vêm da rede quando há internet, então as atualizações chegam sozinhas.
const CACHE = 'simulado-cnh-v1';
const SHELL = ['./', './index.html', './questoes.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Apaga só versões antigas deste jogo: os outros jogos do site dividem o mesmo armazenamento.
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('simulado-cnh-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const pagina = req.mode === 'navigate';
  const local = new URL(req.url).origin === location.origin;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const chave = pagina ? './index.html' : req;
    // Fontes: cache primeiro.
    if (!local) {
      const hit = await c.match(req);
      if (hit) return hit;
    }
    try {
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') e.waitUntil(c.put(chave, res.clone()));
      return res;
    } catch (err) {
      const hit = await c.match(chave);
      if (hit) return hit;
      throw err;
    }
  })());
});
