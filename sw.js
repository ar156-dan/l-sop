const CACHE = 'stemmer';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method === 'POST'){
    e.respondWith((async () => {
      const form = await e.request.formData();
      const tekst = [form.get('text'), form.get('url')].filter(Boolean).join('\n');
      const mål = new URL('./index.html', self.registration.scope);
      mål.searchParams.set('tekst', tekst);
      return Response.redirect(mål.href, 303);
    })());
    return;
  }

  const req = e.request;
  const erSide = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (erSide){
    e.respondWith(
      fetch(req)
        .then(r => { caches.open(CACHE).then(c => c.put(req, r.clone())); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(r => r || fetch(req).then(res => {
      caches.open(CACHE).then(c => c.put(req, res.clone()));
      return res;
    }))
  );
});
