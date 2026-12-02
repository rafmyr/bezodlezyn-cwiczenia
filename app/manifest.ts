import type { MetadataRoute } from 'next'

// Manifest PWA, serwowany przez Next pod /manifest.webmanifest.
// Panel pacjenta jest tym, po co instaluje się aplikację na telefonie lub
// tablecie, więc start_url prowadzi od razu do /pacjent. Kolory z motywu (app/globals.css):
// tło oklch(0.985 0.002 250), primary oklch(0.52 0.17 252), w sRGB poniżej.

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Program ćwiczeń',
    short_name: 'Ćwiczenia',
    description:
      'Program ćwiczeń od fizjoterapeuty i panel pacjenta. Narzędzie wspierające, nie zastępuje porady fizjoterapeuty.',
    lang: 'pl',
    dir: 'ltr',
    start_url: '/pacjent',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fafafa',
    theme_color: '#fafafa',
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // Znak jest wyśrodkowany i zajmuje mniej niż 80% kadru, więc ta sama
      // grafika bezpiecznie znosi maskę Androida.
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
