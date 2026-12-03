// Wszystkie teksty interfejsu w jednym miejscu (język: polski).
// Bez półpauzy jako myślnika, bez żargonu technicznego.
// Treść kliniczna (karty, schematy, komunikat bezpieczeństwa) jest zastępcza
// do czasu dostarczenia przez eksperta klinicznego.

/** Liczba mnoga po polsku: 2 do 4 (poza 12 do 14) mają własną formę. */
function few(n: number): boolean {
  const last = n % 10
  const teen = n % 100
  return last >= 2 && last <= 4 && !(teen >= 12 && teen <= 14)
}

function exercisesWord(n: number): string {
  if (n === 1) return "1 ćwiczenie"
  return few(n) ? `${n} ćwiczenia` : `${n} ćwiczeń`
}

function sessionsWord(n: number): string {
  if (n === 1) return "1 sesja"
  return few(n) ? `${n} sesje` : `${n} sesji`
}

export const S = {
  appName: "Program ćwiczeń",
  appTagline: "Odleżyny pod kontrolą",
  credits: {
    copyright: "Prawa autorskie",
    author: "Rafał Myrta",
    authorUrl: "https://myrta.me",
    authorSite: "myrta.me",
    thanks: "Podziękowania za wkład merytoryczny:",
    advisor: "Artur Skubera",
    advisorUrl: "https://drwozek.pl",
    advisorSite: "drwozek.pl",
  },
  /** Podział odpowiedzialności (spec, rozdz. 2). Na ekranie i w stopce każdej strony wydruku. */
  disclaimer:
    "Aplikacja nie diagnozuje i nie dobiera ćwiczeń. Za dobór ćwiczeń odpowiada fizjoterapeuta, za ich wykonanie pacjent.",
  placeholderNotice: "Prototyp: karty, rysunki, schematy i komunikat bezpieczeństwa są zastępcze.",

  // Komunikat bezpieczeństwa. Treść robocza, do zatwierdzenia przez eksperta klinicznego.
  safety: {
    title: "Kiedy przerwać ćwiczenia",
    draftTag: "Treść robocza, do zatwierdzenia",
    intro: "Przerwij ćwiczenia i skontaktuj się z fizjoterapeutą, gdy:",
    points: [
      "stan zdrowia się pogorszył,",
      "na skórze pojawiła się zmiana albo podejrzewasz odleżynę,",
      "pojawiły się nowe przeciwwskazania,",
      "ćwiczenie wywołuje ból.",
    ],
    open: "Bezpieczeństwo",
    close: "Zamknij",
  },

  steps: {
    program: "Program",
    sessions: "Sesje i dawkowanie",
    schedule: "Harmonogram",
    preview: "Podgląd i wydruk",
    nav: "Kroki",
  },

  toolbar: {
    preview: "Podgląd",
    patient: "Panel pacjenta",
    patientTitle: "Otwórz panel pacjenta na tym urządzeniu",
    print: "Drukuj / zapisz jako PDF",
    save: "Zapisz program do pliku",
    load: "Wczytaj program z pliku",
    newPlan: "Nowy program",
    back: "Wróć do edycji",
    file: "Plik",
    autosaved: (when: string) => `Zapisano na tym urządzeniu ${when}`,
    autosaving: "Zapisywanie...",
    autosaveFailed: "Nie udało się zapisać na tym urządzeniu.",
    prev: "Wstecz",
    next: (label: string) => `Dalej: ${label}`,
    close: "Zamknij",
  },

  restore: {
    title: (when: string) => `Wczytano program z tego urządzenia (ostatnia zmiana: ${when})`,
    continue: "Kontynuuj",
    fresh: "Nowy program",
  },

  confirmNew: "Obecny program zostanie usunięty z tego urządzenia. Jeśli ma zostać, najpierw zapisz go do pliku.",
  confirmNewCancel: "Anuluj",
  confirmNewConfirm: "Usuń i zacznij nowy",

  filters: {
    title: "Filtry",
    search: "Szukaj po nazwie",
    searchPlaceholder: "np. Ćwiczenie 03",
    clear: "Wyczyść filtry",
    count: (n: number) => exercisesWord(n),
    none: "Żadna karta nie pasuje do filtrów.",
    groups: {
      place: "Miejsce i pozycja",
      wheelchair: "Rodzaj wózka",
      body: "Obszar ciała",
      side: "Strona",
      kind: "Rodzaj ćwiczenia",
      equipment: "Przybory",
      goal: "Zadanie terapeutyczne",
    },
    // Wartości robocze (spec 3.2), łatwe do zmiany w jednym miejscu.
    labels: {
      place: {
        "lozko-plecy": "łóżko: leżenie na plecach",
        "lozko-bok": "łóżko: leżenie na boku",
        "lozko-siad": "łóżko: siedzenie",
        wozek: "wózek",
      },
      wheelchair: { "model-1": "model 1", "model-2": "model 2", "model-3": "model 3" },
      body: {
        "glowa-szyja": "głowa i szyja",
        "konczyna-gorna": "kończyna górna",
        tulow: "tułów",
        "konczyna-dolna": "kończyna dolna",
        oddech: "oddech",
      },
      side: { lewa: "lewa", prawa: "prawa", obie: "obie" },
      kind: { bierne: "bierne", czynne: "czynne", oporowe: "oporowe", oddechowe: "oddechowe" },
      equipment: { bez: "bez przyborów", tasma: "taśma lub guma", pilka: "piłka", inne: "inne" },
      goal: {
        "zadanie-1": "zadanie zastępcze 1",
        "zadanie-2": "zadanie zastępcze 2",
        "zadanie-3": "zadanie zastępcze 3",
      },
    } as Record<string, Record<string, string>>,
  },

  library: {
    heading: "Biblioteka ćwiczeń",
    subheading:
      "Dotknij karty, żeby dodać ją do programu, albo przeciągnij ją na listę programu. Wszystko można potem zmienić.",
    tileAdd: (name: string) => `Dodaj do programu: ${name}`,
    added: (name: string) => `Dodano: ${name}`,
    inProgram: (n: number) => `w programie: ${n}`,
    programTitle: "Twój program",
    programEmpty: "Program jest pusty. Dotknij karty w bibliotece albo wstaw gotowy schemat.",
    dropHere: "Upuść tutaj, żeby dodać",
    schemeAction: "Wstaw gotowy schemat",
    schemeTitle: "Gotowe schematy",
    schemeBody: "Schemat dodaje ćwiczenia do programu. Po wstawieniu wszystko można zmienić.",
    schemeInsert: "Wstaw",
    schemeInserted: (name: string) => `Wstawiono: ${name}`,
    schemeCount: (n: number) => exercisesWord(n),
    customAction: "Dodaj ćwiczenie własne",
    customAdded: "Dodano ćwiczenie własne",
    customDefaultName: "Ćwiczenie własne",
    unknownCard: (id: string, version: number) => `Nieznana karta ${id} (wersja ${version})`,
    placeholderTag: "rysunek zastępczy",
    goSessions: "Dalej: sesje i dawkowanie",
  },

  sessions: {
    heading: "Sesje i dawkowanie",
    subheading:
      "Ułóż ćwiczenia w sesje dnia i przeciągnij, żeby zmienić kolejność. Kliknij ćwiczenie, żeby ustawić dawkowanie.",
    names: {
      poranna: "Sesja poranna",
      zasadnicza: "Sesja zasadnicza",
      wieczorna: "Sesja wieczorna",
      dodatkowa: "Aktywność dodatkowa",
    } as Record<string, string>,
    short: {
      poranna: "Poranna",
      zasadnicza: "Zasadnicza",
      wieczorna: "Wieczorna",
      dodatkowa: "Dodatkowa",
    } as Record<string, string>,
    empty: "Brak ćwiczeń w tej sesji.",
    count: (n: number) => exercisesWord(n),
    sessionsCount: (n: number) => sessionsWord(n),
    dragHandle: "Przeciągnij, żeby zmienić kolejność",
    noDosage: "dawkowanie do ustawienia",
    sidePanelHint: "Kliknij ćwiczenie na liście, żeby ustawić dawkowanie.",
  },

  qr: {
    title: "Pojemność kodu QR",
    left: (n: number) => `zostało ${n} znaków`,
    used: (used: number, max: number) => `${used} z ${max} znaków linku`,
    warning: "Kod QR prawie pełny. Każde kolejne ćwiczenie lub zalecenie może go przepełnić.",
    over: "Program nie mieści się w kodzie QR. Przekażesz go samym linkiem albo skróć zalecenia.",
    measuring: "Liczenie...",
  },

  dosage: {
    title: "Dawkowanie",
    back: "Gotowe",
    autosaveHint: "Zmiany zapisują się od razu.",
    session: "Sesja",
    variant: "Rodzaj",
    side: "Strona",
    reps: "Powtórzenia",
    sets: "Serie",
    breath: "Oddychanie",
    breathNone: "nie podano",
    breathCustom: "własny tekst",
    breathCustomLabel: "Własne polecenie oddechowe",
    rest: "Odpoczynek",
    restUnit: { s: "s", min: "min" } as Record<string, string>,
    tempo: "Tempo",
    tempoLabels: { wolno: "wolno", srednio: "średnio", szybko: "szybko" } as Record<string, string>,
    advice: "Zalecenie",
    advicePlaceholder: "Krótkie zalecenie dla pacjenta",
    customName: "Nazwa ćwiczenia",
    customDescription: "Opis wykonania",
    remove: "Usuń z programu",
    removed: "Usunięto ćwiczenie.",
    decrease: (label: string) => `Zmniejsz: ${label}`,
    increase: (label: string) => `Zwiększ: ${label}`,
    clearValue: "puste",
    count: (n: number, max: number) => `${n}/${max}`,
    instruction: "Instrukcja",
  },

  // Polecenia oddechowe: lista zastępcza do czasu dostarczenia treści.
  breathPresets: [
    "Polecenie oddechowe 1 (do uzupełnienia)",
    "Polecenie oddechowe 2 (do uzupełnienia)",
    "Polecenie oddechowe 3 (do uzupełnienia)",
  ],

  schedule: {
    heading: "Harmonogram",
    subheading: "Kiedy program obowiązuje i kto go przygotował. Wszystkie pola poza datami są opcjonalne.",
    label: "Oznaczenie programu",
    labelHint: "Opcjonalne, np. inicjały. Nie wpisuj danych osobowych.",
    clinic: "Nazwa gabinetu",
    clinicHint: "Opcjonalna. Widać ją na wydruku i na ekranie pacjenta.",
    preparedAt: (date: string) => `Data przygotowania: ${date}`,
    startDate: "Data rozpoczęcia",
    validUntil: "Ważny do",
    validUntilHint: "Domyślnie 14 dni od rozpoczęcia. Po tej dacie pacjent zobaczy prośbę o przegląd programu.",
    validUntilDefault: "Ustaw 14 dni od rozpoczęcia",
    weekdays: "Dni tygodnia",
    weekdaysHint: "W które dni program obowiązuje.",
    times: "Godziny sesji",
    timesHint: "Sesje bez ćwiczeń nie pokazują się pacjentowi.",
    sessionEmpty: "bez ćwiczeń",
  },

  preview: {
    heading: "Podgląd i wydruk",
    pageCount: (n: number) => (n === 1 ? "1 strona" : few(n) ? `${n} strony` : `${n} stron`),
    printHint:
      'W oknie drukowania ustaw papier A4, orientację pionową i skalę 100%, a następnie wybierz drukarkę albo "Zapisz jako PDF".',
    qrOption: "Kod QR na stronie harmonogramu",
    empty: "Program nie ma jeszcze ćwiczeń.",
  },

  print: {
    title: "PROGRAM ĆWICZEŃ",
    cardsTitle: "KARTY ĆWICZEŃ",
    label: "Oznaczenie",
    clinic: "Gabinet",
    preparedAt: "Przygotowano",
    range: "Obowiązuje",
    rangeValue: (from: string, to: string) => `${from} do ${to}`,
    weekdays: "Dni",
    allWeek: "codziennie",
    session: "Sesja",
    time: "Godzina",
    exercises: "Ćwiczenia",
    none: "brak",
    page: (n: number, total: number) => `Strona ${n}/${total}`,
    frameA: "Pozycja wyjściowa",
    frameB: "Pozycja końcowa",
    customTag: "ćwiczenie zalecone indywidualnie",
  },

  // Dawkowanie jako krótkie wiersze (ekran pacjenta i wydruk). Puste pola znikają.
  dose: {
    reps: (n: number) => `${n} powt.`,
    sets: (n: number) => (n === 1 ? "1 seria" : few(n) ? `${n} serie` : `${n} serii`),
    rest: (n: number, unit: string) => `odpoczynek ${n} ${unit}`,
    tempo: (t: string) => `tempo: ${t}`,
    breath: (t: string) => `oddychanie: ${t}`,
    repsLabel: "Powtórzenia",
    setsLabel: "Serie",
    breathLabel: "Oddychanie",
    restLabel: "Odpoczynek",
    tempoLabel: "Tempo",
    adviceLabel: "Zalecenie",
  },

  // Panel pacjenta (odpowiednik trybu dyżuru Karty).
  patient: {
    screenTitle: "Panel pacjenta",
    loading: "Wczytywanie programu...",
    fallbackLabel: "Program ćwiczeń",
    from: (clinic: string) => `od: ${clinic}`,
    validUntil: (date: string) => `ważny do ${date}`,
    expiredTitle: "Program wymaga przeglądu",
    expiredBody: (date: string) =>
      `Termin programu minął ${date}. Skontaktuj się z fizjoterapeutą, zanim będziesz ćwiczyć dalej.`,
    notStarted: (date: string) => `Program zaczyna się ${date}.`,
    tabToday: "Dziś",
    tabSummary: "Podsumowanie",
    tabSafety: "Bezpieczeństwo",
    tabDevice: "Urządzenie",
    todayTitle: "Dziś",
    noSessionsToday: "Dziś nie ma ćwiczeń w programie.",
    sessionProgress: (done: number, total: number) => `${done} z ${total}`,
    sessionDone: "wykonano",
    sessionStart: "Zacznij",
    sessionContinue: "Kontynuuj",
    sessionRepeat: "Powtórz",
    exerciseOf: (i: number, n: number) => `Ćwiczenie ${i} z ${n}`,
    backToToday: "Wróć do listy",
    pause: "Pauza",
    play: "Odtwarzaj",
    showA: "Pokaż pozycję wyjściową",
    showB: "Pokaż pozycję końcową",
    frameA: "Pozycja wyjściowa",
    frameB: "Pozycja końcowa",
    switchManual: "Przełącz rysunek",
    customTag: "ćwiczenie zalecone indywidualnie",
    next: "Następne",
    nextLast: "Zakończ sesję",
    partial: "Częściowo",
    skipped: "Nie wykonałem",
    saved: {
      wykonano: "Zapisano: wykonano",
      czesciowo: "Zapisano: częściowo",
      nie: "Zapisano: nie wykonano",
    } as Record<string, string>,
    saveFailed: "Nie udało się zapisać potwierdzenia.",
    sessionFinished: "Sesja zakończona",
    sessionFinishedBody: "Dziękujemy. Potwierdzenia są zapisane na tym urządzeniu.",
    answers: { wykonano: "wykonano", czesciowo: "częściowo", nie: "nie wykonano" } as Record<string, string>,
    summaryTitle: "Podsumowanie",
    summaryIntro: "Do pokazania fizjoterapeucie na wizycie. Liczone od początku programu do dziś.",
    summaryPercent: "wykonanych ćwiczeń",
    summaryPlanned: "Zaplanowane",
    summaryDone: "Wykonane",
    summaryPartial: "Częściowo",
    summarySkipped: "Niewykonane",
    summaryMissing: "Bez potwierdzenia",
    summaryDays: "Dni",
    summaryEmpty: "Program jeszcze się nie zaczął.",
    summaryScope: "Podsumowanie dotyczy obecnego programu. Potwierdzenia z poprzednich programów nie są liczone.",
    dayRow: (done: number, planned: number) => `${done} z ${planned}`,
    storageUnavailable:
      "Potwierdzenia trzymają się tylko do odświeżenia strony: pamięć tej przeglądarki jest niedostępna.",
    updateAvailable: "Dostępna nowa wersja",
    updateAction: "Odśwież",
    deviceTitle: "To urządzenie",
    deviceBody: "Program i potwierdzenia są zapisane tylko na tym urządzeniu. Nic nie wychodzi do sieci.",
    clearAction: "Wyczyść urządzenie",
    clearHint: "Usuwa program i wszystkie potwierdzenia z tego urządzenia, np. przed oddaniem wypożyczonego tabletu.",
    clearTitle: "Wyczyścić urządzenie?",
    clearBody: "Program i wszystkie potwierdzenia znikną z tego urządzenia. Tego nie da się cofnąć.",
    clearConfirm: "Usuń program i potwierdzenia",
    clearCancel: "Anuluj",
    openEditor: "Otwórz edytor programu",
    noPlanTitle: "Brak programu na tym urządzeniu",
    noPlanBody: "Otwórz link albo zeskanuj kod QR od fizjoterapeuty. Możesz też wczytać plik z programem.",
    loadFile: "Wczytaj plik",
    footer: "Narzędzie wspierające. Nie zastępuje porady fizjoterapeuty.",
  },

  // Przekazanie programu: link z programem za "#" i ten sam link jako kod QR.
  share: {
    action: "Wyślij program",
    actionTitle: "Przekaż program pacjentowi: link i kod QR",
    title: "Wyślij program",
    close: "Zamknij",

    forPatient: (label: string) => (label ? `Program: ${label}` : "Program ćwiczeń"),
    preparedBy: (who: string) => `od: ${who}`,
    preparedByMissing: "Dodaj nazwę gabinetu, żeby pacjent wiedział, od kogo jest program.",
    preparedByAction: "Uzupełnij",

    blockedEmpty: "Program nie ma jeszcze żadnego ćwiczenia.",

    preparing: "Przygotowywanie linku...",
    failed: "Nie udało się przygotować linku na tym urządzeniu.",

    qrAlt: "Kod QR z linkiem do programu",
    qrHint: "Zeskanuj aparatem telefonu.",
    qrTooBig: "Program jest za obszerny na kod QR. Przekaż go samym linkiem.",
    codeLabel: "Kod potwierdzający",
    codeHint: "Podaj ten kod pacjentowi osobno, ustnie albo telefonicznie. Aplikacja poprosi o jego wpisanie.",

    linkLabel: "Link z programem",
    copy: "Skopiuj link",
    copied: "Skopiowano",
    copyFailed: "Nie udało się skopiować. Zaznacz link i skopiuj ręcznie.",
    systemShare: "Udostępnij",
    printQr: "Drukuj z kodem",
    privacy:
      "W linku są tylko identyfikatory kart i dawkowanie, bez danych osobowych poza oznaczeniem. Program działa bez internetu po pierwszym otwarciu.",

    printHeading: "Program w telefonie lub na tablecie: zeskanuj kod aparatem.",
    printCode: (code: string) => `Kod potwierdzający: ${code}`,
    printOrigin: (origin: string) => `Adres aplikacji: ${origin}`,

    importTitle: "Program do wczytania",
    importFor: (label: string) => `dla: ${label || "bez oznaczenia"}`,
    importFrom: (who: string) => `od: ${who}`,
    importFromUnknown: "nie podano",
    importDetails: (sessions: number, items: number, until: string) =>
      `${sessionsWord(sessions)}, ${exercisesWord(items)}, ważny do ${until}`,
    importCodeLabel: "Kod potwierdzający",
    importCodeHint: "Cztery znaki od fizjoterapeuty. Myślnik i wielkość liter nie mają znaczenia.",
    importCodeError: "Kod się nie zgadza. Sprawdź u fizjoterapeuty.",
    importReplace: "Zastąpi obecny program na tym urządzeniu.",
    importConfirm: "Wczytaj program",
    importCancel: "Anuluj",
    imported: "Program wczytany",
    importFailed: "Nie udało się zapisać programu na tym urządzeniu.",

    readOnlyAuthorFallback: "fizjoterapeuty",
    readOnlyBanner: (who: string, date: string, code: string) =>
      `Program od ${who}, wczytany ${date}, kod ${code}. Ten program jest tylko do odczytu. Zmiany wprowadza fizjoterapeuta i wysyła nowy link.`,
    readOnlyPatient: "Panel pacjenta",
    readOnlyPreview: "Podgląd i wydruk",
    readOnlyNewPlan: "Nowy program",
    readOnlyRestoreDraft: "Wróć do mojego szkicu",

    errorTitle: "Nie udało się wczytać programu",
    errorFormat: "Link jest uszkodzony lub niepełny.",
    errorVersion: "Link pochodzi z innej wersji aplikacji. Odśwież stronę albo poproś o nowy link.",
    errorSchema: "Link nie zawiera programu z tej aplikacji.",
  },

  undo: {
    action: "Cofnij",
  },

  error: {
    title: "Coś poszło nie tak",
    body: "Aplikacja napotkała błąd. Program zapisany na tym urządzeniu nie został skasowany. Spróbuj ponownie, a jeśli błąd wraca, zacznij nowy program.",
    retry: "Spróbuj ponownie",
    reset: "Zacznij nowy program",
    resetHint: "Usuwa program zapisany na tym urządzeniu. Plik zapisany na dysku zostaje.",
    details: "Szczegóły techniczne",
  },

  importErrors: {
    "invalid-json": "Nie udało się odczytać pliku: to nie jest poprawny plik JSON.",
    schema: "Plik nie jest programem z tej aplikacji albo pochodzi z innej wersji.",
    read: "Nie udało się odczytać pliku.",
    tooLarge: "Plik jest za duży, żeby był programem z tej aplikacji.",
  },

  mobile: {
    title: "Program układa się na komputerze lub tablecie",
    body: "Na telefonie możesz otworzyć wcześniej zapisany plik i wydrukować program.",
  },

  legacy: {
    title: "Ta przeglądarka jest zbyt stara dla programu ćwiczeń",
    body1:
      "Program ćwiczeń korzysta z nowoczesnych funkcji przeglądarek. Na tym urządzeniu strona nie wyświetliłaby się poprawnie.",
    body2:
      "Dotyczy to zwłaszcza iPadów i iPhone’ów z systemem iOS 12 lub starszym. Na iOS każda przeglądarka używa silnika Safari z systemu, więc zmiana przeglądarki nie pomoże.",
    whatTitle: "Co można zrobić:",
    what1: "Zaktualizować system urządzenia do iOS/iPadOS 16.4 lub nowszego, jeśli jest dostępna aktualizacja.",
    what2: "Otworzyć stronę na komputerze, laptopie lub nowszym telefonie.",
    required: "Wymagane: Safari 16.4+, Chrome 111+, Firefox 128+ lub Edge 111+.",
  },
} as const

/** 0 = poniedziałek. */
export const WEEKDAY_SHORT = ["pn", "wt", "śr", "czw", "pt", "sob", "nd"]
