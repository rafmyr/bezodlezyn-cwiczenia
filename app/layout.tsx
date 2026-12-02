import { SafeAnalytics } from '@/components/analytics'
import type { Metadata, Viewport } from 'next'
import {
  LegacyBrowserDetect,
  LegacyBrowserNotice,
} from '@/components/legacy-browser-notice'
import './globals.css'

export const metadata: Metadata = {
  title: 'Program ćwiczeń',
  description:
    'Narzędzie do układania programu ćwiczeń dla pacjenta leżącego lub na wózku i przekazania go kodem QR, wydrukiem albo plikiem.',
  generator: 'v0.app',
  manifest: '/manifest.webmanifest',
  // Panel pacjenta bywa dodany do ekranu początkowego i ma się otwierać
  // na pełnym ekranie. Pasek stanu zostaje jasny, jak tło aplikacji.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ćwiczenia',
  },
  icons: {
    icon: [{ url: '/icon/192', sizes: '192x192', type: 'image/png' }],
    apple: '/apple-icon',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  // Kolory tła z motywu (app/globals.css) w sRGB: w trybie standalone
  // pasek systemowy ma być tego samego koloru co strona.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pl" className="bg-background" suppressHydrationWarning>
      <head>
        <LegacyBrowserDetect />
      </head>
      <body className="antialiased">
        <LegacyBrowserNotice />
        {children}
        {process.env.NODE_ENV === 'production' && <SafeAnalytics />}
      </body>
    </html>
  )
}
