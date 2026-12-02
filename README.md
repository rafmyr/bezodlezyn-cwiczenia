# Program ćwiczeń

Narzędzie, w którym fizjoterapeuta układa program ćwiczeń dla pacjenta leżącego lub na wózku i przekazuje go kodem QR, wydrukiem albo plikiem. Pacjent otwiera program w przeglądarce, ćwiczy i potwierdza wykonanie. Aplikacja siostrzana wobec Karty pozycjonowania pacjenta: ten sam stos, motyw, komponenty i sposób przekazania przez link.

Stan: prototyp (etap 1). Karty ćwiczeń, rysunki, schematy i komunikat bezpieczeństwa są **zastępcze** do czasu dostarczenia treści przez eksperta klinicznego. Zakres i kryteria odbioru: [docs/SPECYFIKACJA.md](docs/SPECYFIKACJA.md).

## Dla kogo

Dla fizjoterapeutów (kreator programu) i ich pacjentów oraz opiekunów (panel pacjenta). Aplikacja nie diagnozuje i nie dobiera ćwiczeń: za dobór odpowiada fizjoterapeuta, za wykonanie pacjent.

## Jak to działa

Kreator (`/`) ma cztery kroki w pasku kroków:

1. **Program**: biblioteka kart z filtrami (miejsce i pozycja, rodzaj wózka, obszar ciała, strona, rodzaj ćwiczenia, przybory, zadanie terapeutyczne) i wyszukiwaniem. Kartę dodaje się dotknięciem albo przeciągnięciem. Do tego gotowe schematy i ćwiczenie własne.
2. **Sesje i dawkowanie**: ćwiczenia w sesjach dnia (poranna, zasadnicza, wieczorna, aktywność dodatkowa), kolejność przeciąganiem, panel dawkowania (powtórzenia, serie, oddychanie, odpoczynek, tempo, zalecenie do 150 znaków). Wskaźnik pojemności kodu QR jest stale widoczny.
3. **Harmonogram**: data rozpoczęcia, „ważny do” (domyślnie 14 dni), dni tygodnia, godziny sesji, opcjonalne oznaczenie programu i nazwa gabinetu.
4. **Podgląd i wydruk**: strony A4, harmonogram z kodem QR i karty ćwiczeń z dwoma rysunkami; komunikat bezpieczeństwa i podział odpowiedzialności w stopce każdej strony.

Program zapisuje się automatycznie w przeglądarce (localStorage) i można go zapisać do pliku `.json` oraz wczytać. Nic nie wychodzi na serwer.

## Przekazanie programu pacjentowi

Przycisk „Wyślij program” pakuje program do fragmentu adresu (część za `#`, której przeglądarka nie wysyła dalej): w linku są identyfikatory kart z wersjami i dawkowanie, a nie opisy i rysunki. Ten sam link idzie jako kod QR, do schowka i do systemowego udostępniania, razem z czteroznakowym kodem potwierdzającym przekazywanym osobno. Każda zmiana programu daje nowy link i nowy kod. Gdy link przekracza pojemność kodu QR (2300 znaków), zostaje sam link.

Panel pacjenta (`/pacjent`) po otwarciu linku pokazuje, od kogo jest program, prosi o kod i dopiero wtedy zapisuje program na urządzeniu. Dalej: „Dziś” z sesjami, karta ćwiczenia z rysunkami A i B przełączanymi w rytmie tempa (pauza, ręczne przełączanie, zatrzymane przy ograniczeniu ruchu), potwierdzenia (Następne, Częściowo, Nie wykonałem), podsumowanie do pokazania na wizycie, ostrzeżenie po terminie „ważny do”, komunikat bezpieczeństwa i „Wyczyść urządzenie”. Po pierwszym otwarciu panel działa bez internetu (service worker).

## Uruchomienie lokalne

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # vitest
pnpm build      # build produkcyjny
```

Stack: Next.js (App Router), React, TypeScript, Tailwind, zod, vitest. Bez bazy danych i bez backendu.

Strona `/demo` wpisuje przykładowy program i potwierdzenia na to urządzenie (do zrzutów ekranu i ręcznych prób). Działa tylko w buildzie z `NEXT_PUBLIC_DEMO=1`; bez tej zmiennej zwraca 404.

## Struktura

| Katalog | Co tu jest |
|---|---|
| `app/` | strony: kreator (`/`), panel pacjenta (`/pacjent`), ekran błędu, ikony i manifest |
| `components/` | kroki kreatora, panel dawkowania, podgląd wydruku, panel pacjenta, okna wysyłki |
| `lib/exercises.ts` | biblioteka kart (z wersjami), wartości filtrów, schematy |
| `lib/share.ts` | link z programem, kod potwierdzający, próg kodu QR |
| `lib/journal.ts`, `lib/journal-store.ts` | potwierdzenia pacjenta i podsumowanie |
| `lib/rhythm.ts` | rytm przełączania rysunków A i B |
| `lib/programSchema.ts` | schemat pliku programu (zod) |
| `lib/strings.pl.ts` | wszystkie teksty interfejsu |
| `public/exercises/` | rysunki zastępcze (SVG), generowane `node scripts/rysunki-zastepcze.mjs` |

## Praca nad kodem

- Zmiany przez pull request na `main`. CI (GitHub Actions) sprawdza typy, testy i build.
- Treści kliniczne (karty, schematy, komunikat bezpieczeństwa) zmienia się dopiero po zatwierdzeniu przez eksperta klinicznego.

## Licencja

Wszelkie prawa zastrzeżone, szczegóły w pliku [LICENSE](LICENSE). Treści mają charakter pomocniczy i nie zastępują porady fizjoterapeuty.
