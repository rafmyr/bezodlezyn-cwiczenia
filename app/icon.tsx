import { ImageResponse } from 'next/og'

// Ikona aplikacji generowana w czasie budowania (bez plików binarnych w repo).
// Prosty znak: litera "Ć" na tle w kolorze primary z motywu. Rozmiary 192 i 512
// to te, których wymaga manifest PWA; trasy to /icon/192 i /icon/512.

export const contentType = 'image/png'

// Kolor primary z app/globals.css, oklch(0.52 0.17 252) zapisany w sRGB.
const PRIMARY = '#0069c6'
const ON_PRIMARY = '#fafafa'

const SIZES = [192, 512] as const

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType,
  }))
}

// W Next 16 trasa metadanych dostaje `id` jako obietnicę, tak samo jak `params`.
export default async function Icon({ id }: { id: Promise<string> }) {
  const size = Number(await id) === 512 ? 512 : 192
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: PRIMARY,
          color: ON_PRIMARY,
          // Znak zajmuje ok. 60% kadru, więc mieści się w polu bezpiecznym
          // ikony maskowalnej na Androidzie.
          fontSize: Math.round(size * 0.62),
          fontWeight: 700,
          letterSpacing: `-${Math.round(size * 0.02)}px`,
        }}
      >
        Ć
      </div>
    ),
    { width: size, height: size },
  )
}
