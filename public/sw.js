/*
 * Service worker panelu pacjenta (z Karty). Bez bibliotek, bez zewnętrznych
 * zapytań. Cel: po pierwszym otwarciu program i jego rysunki działają bez
 * internetu. Dane pacjenta nigdy nie idą do sieci, więc cache trzyma
 * wyłącznie pliki aplikacji.
 *
 * Podnieś CACHE_VERSION po zmianie strategii albo listy plików wstępnych:
 * stare cache kasujemy przy aktywacji.
 */

const CACHE_VERSION = 'pc-pacjent-v1'
// Rysunki kart wstępnie, nie dopiero przy pierwszym obejrzeniu: pacjent
// może otworzyć kartę pierwszy raz już bez sieci.
const EXERCISE_IDS = ['c001', 'c002', 'c003', 'c004', 'c005', 'c006', 'c007', 'c008', 'c009', 'c010']
const MIRRORED = ['c001', 'c002', 'c005', 'c007', 'c009']
const PRECACHE_URLS = [
  '/',
  '/pacjent',
  ...EXERCISE_IDS.flatMap((id) => [`/exercises/${id}-a.svg`, `/exercises/${id}-b.svg`]),
  ...MIRRORED.flatMap((id) => [`/exercises/${id}-a-p.svg`, `/exercises/${id}-b-p.svg`]),
]

// Zasoby niezmienne albo zmieniane razem z wersją buildu: najpierw cache.
const CACHE_FIRST_PREFIXES = ['/_next/static/', '/exercises/', '/ui/', '/icon/']
const CACHE_FIRST_PATHS = ['/icon', '/apple-icon', '/favicon.ico']

function isCacheFirst(pathname) {
  if (CACHE_FIRST_PATHS.includes(pathname)) return true
  return CACHE_FIRST_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isCacheable(response) {
  // "basic" odsiewa odpowiedzi nieprzezroczyste; 206 nie nadaje się do cache.
  return Boolean(response) && response.ok && response.type === 'basic' && response.status === 200
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION)
      // Pojedynczo, nie addAll: brak jednej strony nie może wywrócić instalacji.
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' })
            if (isCacheable(response)) await cache.put(url, response)
          } catch {
            // Instalacja offline albo strona jeszcze nie istnieje: pomijamy.
          }
        }),
      )
      // Bez skipWaiting: nowa wersja czeka, aż użytkownik ją przyjmie.
      // Pierwsza instalacja aktywuje się od razu, bo nie ma kogo zastąpić.
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((name) => name !== CACHE_VERSION).map((name) => caches.delete(name)))
      await self.clients.claim()
    })(),
  )
})

// Nowa wersja czeka, aż strona sama poprosi o przejęcie (components/pwa-register.tsx).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_VERSION)
  try {
    const response = await fetch(request)
    if (isCacheable(response)) cache.put(request, response.clone())
    return response
  } catch (error) {
    const cached = await cache.match(request)
    if (cached) return cached
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl)
      if (fallback) return fallback
    }
    throw error
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_VERSION)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (isCacheable(response)) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Nawigacje: zawsze najpierw sieć. Offline wracamy do kopii, a gdy jej
  // nie ma, do panelu pacjenta.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, '/pacjent'))
    return
  }

  if (isCacheFirst(url.pathname)) {
    event.respondWith(cacheFirst(request))
    return
  }

  event.respondWith(networkFirst(request, null))
})
