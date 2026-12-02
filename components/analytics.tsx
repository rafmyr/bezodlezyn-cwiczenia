"use client"

import { Analytics } from "@vercel/analytics/next"

// Cały program pacjenta siedzi w części adresu po "#". Skrypt statystyk
// wysyła pełny adres strony, więc przed wysyłką obcinamy fragment: program
// nie może trafić na serwer (specyfikacja, rozdz. 2).
export function SafeAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("#")[0] })} />
}
