import { ImageResponse } from 'next/og'

// Ikona dla ekranu początkowego iOS (panel pacjenta). Safari nie czyta
// ikon z manifestu, więc potrzebuje osobnej trasy /apple-icon. Bez zaokrągleń
// i przezroczystości: iOS sam przycina i dokłada róg.

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

const PRIMARY = '#0069c6'
const ON_PRIMARY = '#fafafa'

export default function AppleIcon() {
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
          fontSize: 112,
          fontWeight: 700,
          letterSpacing: '-4px',
        }}
      >
        Ć
      </div>
    ),
    { ...size },
  )
}
