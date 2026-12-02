# Program ćwiczeń: specyfikacja prototypu (etap 1)

Wersja robocza 0.1, 2.12.2026. Opis tego, co buduje prototyp. Pytania otwarte są zebrane w rozdziale 9.

## 1. Cel i zakres

Prototyp klikalny aplikacji, w której fizjoterapeuta układa program ćwiczeń dla pacjenta leżącego lub na wózku i przekazuje go kodem QR, wydrukiem albo plikiem. Pacjent otwiera program w przeglądarce, ćwiczy i potwierdza wykonanie.

Aplikacja jest siostrzana wobec Karty pozycjonowania (repozytorium `ulcer-prevention`, produkcja https://ulcer-prevention.vercel.app). Ma wyglądać i działać tak samo: ten sam stos, motyw, komponenty, teksty w jednym pliku, układ kroków, okna, wydruk i przekazanie przez link.

Warunek przejścia dalej (z projektu): trzech fizjoterapeutów układa program od ręki, bez instrukcji.

**W prototypie:** biblioteka z filtrami, gotowe schematy, karta własna, dawkowanie, sesje dnia, harmonogram, data „ważny do”, zapis i wczytanie pliku, link i kod QR z kodem potwierdzającym, wydruk A4, panel pacjenta z przełączaniem dwóch rysunków, potwierdzenia, podsumowanie, wyczyszczenie urządzenia, praca bez internetu, komunikat bezpieczeństwa.

**Poza prototypem:** prawdziwe rysunki i treść kart (są zastępcze), film, kod zwrotny skanowany kamerą, zgłaszanie nowych ćwiczeń, panel administratora, konta, płatności, analiza prawna.

## 2. Zasady stałe

- Bez kont, logowania, kartotek i archiwum. Program pacjenta nie trafia na serwer.
- Bez śledzenia ruchu, liczników czasu, liczenia powtórzeń i ocen.
- Aplikacja nie diagnozuje i nie dobiera ćwiczeń. Za dobór odpowiada fizjoterapeuta, za wykonanie pacjent; ten podział jest zapisany w programie wprost.
- Wszystkie teksty po polsku, w jednym pliku tekstów, prostym językiem, bez półpauzy jako myślnika.
- Treści klinicznej (nazw ćwiczeń, instrukcji, schematów, komunikatu bezpieczeństwa) nie wymyślamy. Do czasu dostarczenia przez eksperta klinicznego są wyraźnie oznaczone jako zastępcze.

## 3. Dane

### 3.1 Karta ćwiczenia (biblioteka)

| Pole | Typ | Uwagi |
| --- | --- | --- |
| `id` | tekst, stały | np. `c001` |
| `version` | liczba całkowita | poprawiona karta dostaje nową wersję; stare wersje zostają w bibliotece na zawsze |
| `name` | tekst | krótka nazwa dla pacjenta |
| `filters` | obiekt | wartości z list w 3.2 |
| `frames` | dwa obrazy: `a` (pozycja wyjściowa), `b` (pozycja końcowa ze strzałką) | ten sam kadr i rozmiar; ścieżki do plików w `public/` |
| `mirrorable` | tak/nie | czy wariant drugiej strony powstaje przez odbicie lustrzane |
| `variants` | lista rodzajów ćwiczenia (bierne, czynne, oporowe) z własną instrukcją | ten sam ruch, te same rysunki |
| `instruction` | 2-4 zdania | na wariant |
| `safety` | tekst | zawsze widoczny u pacjenta |
| `breathCues` | opcjonalnie: podpis pod rysunkiem A i B, np. „wdech”, „wydech” | dodaje aplikacja, nie rysunek |

Biblioteka to pliki w repozytorium (dane w TypeScript lub JSON i obrazy). Program odwołuje się do karty przez `id` i `version`.

### 3.2 Filtry (wartości robocze)

Koncepcja źródłowa wymienia kategorie filtrów, ale nie ich wartości. Prototyp używa wartości roboczych, łatwych do zmiany w jednym miejscu:

| Filtr | Wartości robocze |
| --- | --- |
| Miejsce i pozycja | łóżko: leżenie na plecach; łóżko: leżenie na boku; łóżko: siedzenie; wózek |
| Rodzaj wózka | dotyczy tylko „wózek”: model 1, model 2, model 3 (nazwy do ustalenia) |
| Obszar ciała | głowa i szyja; kończyna górna; tułów; kończyna dolna; oddech |
| Strona | lewa; prawa; obie |
| Rodzaj ćwiczenia | bierne; czynne; oporowe; oddechowe |
| Przybory | bez przyborów; taśma lub guma; piłka; inne |
| Zadanie terapeutyczne | do ustalenia (w prototypie 2-3 wartości zastępcze) |

### 3.3 Program pacjenta

| Pole | Uwagi |
| --- | --- |
| oznaczenie programu | opcjonalne, np. inicjały; bez danych osobowych (pytanie 9.3) |
| nazwa gabinetu | opcjonalna, na wydruku i na ekranie pacjenta |
| data przygotowania | nadaje aplikacja |
| data rozpoczęcia, „ważny do” | domyślnie „ważny do” = rozpoczęcie + 14 dni |
| dni tygodnia | które dni program obowiązuje |
| sesje | poranna, zasadnicza, wieczorna, aktywność dodatkowa; każda z godziną; żadna nie jest obowiązkowa |
| pozycje w sesji | karta z biblioteki (`id`, `version`, wariant, strona) albo karta własna |
| dawkowanie pozycji | powtórzenia, serie, oddychanie (lista gotowych poleceń lub własny tekst), odpoczynek (s lub min), zalecenie (do 150 znaków, z licznikiem), tempo: wolno, średnio, szybko |
| karta własna | nazwa, opis wykonania, te same pola dawkowania, bez rysunków |

Puste pola nie pokazują się pacjentowi.

### 3.4 Potwierdzenia

Zapisywane tylko w przeglądarce pacjenta: data, sesja, pozycja, odpowiedź (wykonano, częściowo, nie wykonano). Mechanizm wzorowany na dzienniku trybu dyżuru Karty.

## 4. Ekrany fizjoterapeuty (kreator)

Kroki w pasku kroków jak w Karcie: **Program → Sesje i dawkowanie → Harmonogram → Podgląd i wydruk**. Pasek narzędzi jak w Karcie: nowy, zapisz plik, wczytaj plik, wyślij program, podgląd.

1. **Program.** Biblioteka z filtrami i wyszukiwaniem po nazwie; karty jako kafelki z miniaturą rysunku A (wygląd biblioteki pozycji Karty). Dodanie karty przeciągnięciem lub jednym dotknięciem. Przycisk „Wstaw gotowy schemat” z listą schematów; po wstawieniu można wszystko zmienić. Przycisk „Dodaj ćwiczenie własne”.
2. **Sesje i dawkowanie.** Pozycje programu pogrupowane w sesje dnia; kolejność zmieniana przeciąganiem (dnd-kit jak w Karcie). Kliknięcie pozycji otwiera panel dawkowania (wzorem panelu edycji przedziału w Karcie). Wskaźnik pojemności kodu QR widoczny stale: ile zostało, ostrzeżenie przed przekroczeniem.
3. **Harmonogram.** Data rozpoczęcia, „ważny do”, dni tygodnia, godziny sesji, oznaczenie programu, nazwa gabinetu.
4. **Podgląd i wydruk.** Podgląd stron A4 jak w Karcie: strona harmonogramu z kodem QR, strony kart (dwa rysunki, instrukcja, dawkowanie, zalecenie), komunikat bezpieczeństwa i podział odpowiedzialności na każdej stronie w stopce.

Program zapisuje się automatycznie w przeglądarce i można go zapisać do pliku `.json` oraz wczytać.

## 5. Przekazanie programu

- „Wyślij program” działa jak „Wyślij plan” w Karcie: cały program w części adresu po `#`, link, kod QR, systemowe udostępnianie i czteroznakowy kod potwierdzający przekazywany osobno.
- Link zawiera identyfikatory kart z wersjami i dawkowanie, a nie opisy i rysunki.
- Każda zmiana programu daje nowy link i nowy kod.
- Gdy link przekracza pojemność kodu QR (2300 znaków, jak w Karcie), kod QR nie powstaje i aplikacja proponuje przekazanie samym linkiem.

## 6. Ekrany pacjenta (panel)

Osobna trasa, odpowiednik trybu dyżuru Karty. Duże przyciski, mało elementów, czytelne na telefonie i tablecie.

1. **Otwarcie linku.** Kto przygotował program (nazwa gabinetu), dla kogo (oznaczenie), prośba o kod potwierdzający; dopiero wtedy program zapisuje się na urządzeniu.
2. **Dziś.** Sesje dnia z godzinami i liczbą ćwiczeń; stan wykonania.
3. **Karta.** Rysunki A i B przełączane na zmianę w rytmie tempa (wolno, średnio, szybko); przycisk pauzy i ręcznego przełączania; podpisy oddechu pod właściwym rysunkiem; pod spodem instrukcja, powtórzenia i serie, oddychanie, odpoczynek, zalecenie. Karta własna oznaczona „ćwiczenie zalecone indywidualnie”. Przy `prefers-reduced-motion` przełączanie domyślnie zatrzymane.
4. **Potwierdzenie.** Duży przycisk „Następne” (= wykonano) i obok mniejsze „Częściowo” i „Nie wykonałem” (wariant łączony; pytanie 9.1). Ustawienie w jednym miejscu kodu pozwala wyłączyć mniejsze przyciski.
5. **Podsumowanie.** Dni, sesje, odsetek wykonanych, do pokazania na wizycie.
6. **Po terminie „ważny do”.** Wyraźna informacja, że program wymaga przeglądu przez fizjoterapeutę.
7. **Wyczyść urządzenie.** Jeden przycisk z potwierdzeniem: usuwa program i potwierdzenia z tego urządzenia (wypożyczony tablet).
8. **Komunikat bezpieczeństwa** stale dostępny.

Po pierwszym otwarciu program i jego rysunki działają bez internetu (service worker jak w Karcie).

## 7. Rysunki zastępcze

Do czasu dostarczenia rysunków każda karta ma parę obrazów SVG: ten sam kadr, prosta sylwetka w ramce, na A segment konturem, na B ten sam segment wypełniony na niebiesko ze strzałką, i napis „Rysunek zastępczy”. Nazwy kart „Ćwiczenie 01 (do uzupełnienia)” itd. Prototyp ma 10 kart i 2 schematy zastępcze.

## 8. Kryteria odbioru prototypu

| # | Kryterium | Jak sprawdzić |
| --- | --- | --- |
| K1 | Wygląd zgodny z Kartą: te same kolory, czcionki, karty, przyciski, pasek kroków, okna | zrzuty obok siebie |
| K2 | Program z 2 sesjami i 6 ćwiczeniami da się ułożyć bez instrukcji, w tym jeden schemat i jedna karta własna | ręcznie, zrzuty |
| K3 | Program tygodniowy typowej wielkości (3 sesje, 8 ćwiczeń, zalecenia po 80 znaków, 1 karta własna) mieści się w kodzie QR; wynik pomiaru w opisie PR | test automatyczny |
| K4 | Link otwarty na innym urządzeniu po podaniu kodu daje ten sam program | test automatyczny i ręcznie |
| K5 | Rysunki przełączają się w trzech tempach; pauza działa; ruch wyłączony przy `prefers-reduced-motion` | ręcznie, test jednostkowy rytmu |
| K6 | Potwierdzenia zapisują się na urządzeniu i składają się w podsumowanie | test automatyczny |
| K7 | Po dacie „ważny do” panel pacjenta ostrzega | test automatyczny |
| K8 | „Wyczyść urządzenie” usuwa program i potwierdzenia | test automatyczny |
| K9 | Wydruk A4: harmonogram z kodem QR i karty z dwoma rysunkami | zrzut podglądu wydruku |
| K10 | `tsc`, testy i build przechodzą w CI | GitHub Actions |

## 9. Pytania otwarte

1. Potwierdzenie: sam „Następne” czy trzy odpowiedzi. Prototyp pokazuje wariant łączony.
2. Tempo: czy trzy stopnie i jakie odstępy przełączania. Prototyp: wolno 3 s, średnio 2 s, szybko 1 s na rysunek (wartości robocze).
3. Oznaczenie programu: czy w ogóle potrzebne. Karta wymaga identyfikatora pacjenta przy wysyłce; tu jest opcjonalne.
4. Wartości filtrów (3.2), zwłaszcza „zadanie terapeutyczne” i nazwy modeli wózka.
5. Reguła strony lewej i prawej przy odbiciu lustrzanym: strona ciała pacjenta, a nie widza.
6. Typowa liczba ćwiczeń w programie dziennym i tygodniowym (wpływa na kod QR).
7. Treść komunikatu bezpieczeństwa i domyślny okres ważności.
8. Nazwa aplikacji i adres (roboczo: cwiczenia.bezodlezyn.pl).
