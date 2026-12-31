// Thorkel i fickan utan täckning. Gäller bara sidorna under /ombord/, aldrig resten av svalla.se.
// Nätet går alltid först. Bara när det inte svarar används det som sparades tillsammans med turen, se ficka/utannat.ts.
const LADA = 'ob-ficka-v1'
/** Till havs svarar nätet ibland aldrig, fast telefonen har en stapel. Så länge väntar vi, i millisekunder. */
const TALAMOD = 5000

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // När sidan sparas ska den komma från nätet, aldrig från det som redan är sparat.
  if (request.headers.has('x-ob-spara')) return
  const sida = request.mode === 'navigate'
  // Next hämtar sidor även som data. De får aldrig blandas ihop med den färdiga sidan.
  if (sida ? url.pathname !== '/ombord/ficka' : request.headers.has('RSC')) return
  const nat = fetch(request)
  const sparat = async () => (await caches.open(LADA)).match(sida ? '/ombord/ficka' : request, { ignoreSearch: sida, ignoreVary: true })
  e.respondWith(
    Promise.race([nat, new Promise(klar => setTimeout(klar, TALAMOD))])
      .then(async svar => svar ?? await sparat() ?? nat)
      .catch(async () => await sparat() ?? Response.error()),
  )
})
