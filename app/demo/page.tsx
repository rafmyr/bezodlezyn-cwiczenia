import { notFound } from "next/navigation"
import { DemoSeed } from "@/app/demo/seed"

// Strona tylko do zrzutów ekranu i ręcznych prób: wpisuje przykładowy program
// i potwierdzenia do tego urządzenia. Działa wyłącznie w buildzie z flagą
// NEXT_PUBLIC_DEMO=1; bez niej (produkcja, CI) zwraca 404.
export default function DemoPage() {
  if (process.env.NEXT_PUBLIC_DEMO !== "1") notFound()
  return <DemoSeed />
}
