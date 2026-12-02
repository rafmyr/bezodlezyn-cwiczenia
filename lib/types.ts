/** Dzień tygodnia: 0 = poniedziałek, 6 = niedziela. */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Sesje dnia. Żadna nie jest obowiązkowa: sesja istnieje, gdy ma ćwiczenia. */
export type SessionId = "poranna" | "zasadnicza" | "wieczorna" | "dodatkowa";

export type Tempo = "wolno" | "srednio" | "szybko";

/** Rodzaj ćwiczenia (filtr i wariant karty). */
export type ExerciseKind = "bierne" | "czynne" | "oporowe" | "oddechowe";

export type Side = "lewa" | "prawa" | "obie";

export type RestUnit = "s" | "min";

export type PlaceId = "lozko-plecy" | "lozko-bok" | "lozko-siad" | "wozek";
export type WheelchairId = "model-1" | "model-2" | "model-3";
export type BodyArea = "glowa-szyja" | "konczyna-gorna" | "tulow" | "konczyna-dolna" | "oddech";
export type Equipment = "bez" | "tasma" | "pilka" | "inne";
export type GoalId = "zadanie-1" | "zadanie-2" | "zadanie-3";

export interface ExerciseFilters {
  place: PlaceId[];
  /** Dotyczy tylko miejsca "wozek". */
  wheelchair: WheelchairId[];
  body: BodyArea[];
  side: Side[];
  kind: ExerciseKind[];
  equipment: Equipment[];
  goal: GoalId[];
}

export interface ExerciseVariant {
  kind: ExerciseKind;
  /** 2 do 4 zdań. */
  instruction: string;
}

/** Karta ćwiczenia z biblioteki. Poprawiona karta dostaje nową wersję; stare zostają. */
export interface ExerciseDef {
  id: string;
  version: number;
  name: string;
  filters: ExerciseFilters;
  /** a: pozycja wyjściowa, b: pozycja końcowa ze strzałką. Ten sam kadr. */
  frames: { a: string; b: string };
  /**
   * Pliki strony prawej, gdy autor rysunku dał je osobno. Bez nich strona
   * prawa powstaje przez odbicie lustrzane w przeglądarce.
   */
  mirrorFrames?: { a: string; b: string };
  /** Czy wariant drugiej strony powstaje przez odbicie lustrzane. */
  mirrorable: boolean;
  variants: ExerciseVariant[];
  safety: string;
  /** Podpis pod rysunkiem A i B, np. "wdech", "wydech". Dodaje aplikacja. */
  breathCues?: { a?: string; b?: string };
  /** Karta wycofana z wyboru (starsza wersja). Program z nią dalej działa. */
  hidden?: boolean;
}

export interface Dosage {
  reps: number | null;
  sets: number | null;
  /** Polecenie oddechowe z listy albo własny tekst. Pusty = nie pokazujemy. */
  breath: string;
  rest: number | null;
  restUnit: RestUnit;
  /** Zalecenie, do 150 znaków. */
  advice: string;
  tempo: Tempo;
}

interface ItemBase {
  id: string;
  session: SessionId;
  dosage: Dosage;
}

export interface LibraryItem extends ItemBase {
  kind: "library";
  exerciseId: string;
  version: number;
  variant: ExerciseKind;
  /** null: karta bez strony (np. tułów, oddech). */
  side: Side | null;
}

export interface CustomItem extends ItemBase {
  kind: "custom";
  name: string;
  description: string;
}

export type ProgramItem = LibraryItem | CustomItem;

export interface ProgramMeta {
  /** Oznaczenie programu, np. inicjały. Opcjonalne, bez danych osobowych. */
  label: string;
  /** Nazwa gabinetu. Opcjonalna. */
  clinic: string;
  /** Data przygotowania (YYYY-MM-DD), nadaje aplikacja. */
  preparedAt: string;
  startDate: string;
  validUntil: string;
  /** Dni tygodnia, w które program obowiązuje (0 = pn). */
  weekdays: DayIndex[];
}

export interface ProgramSettings {
  /** Kod QR na stronie harmonogramu w wydruku. */
  printShareQr: boolean;
}

/**
 * Skąd wziął się program na tym urządzeniu. Brak pola = ułożony tutaj albo
 * wczytany z pliku, czyli edytowalny. Program z linku jest kopią pracy
 * fizjoterapeuty: pacjent go używa, a nie przepisuje.
 */
export interface ProgramSource {
  kind: "link";
  /** Kiedy odbiorca wczytał program (ISO). */
  receivedAt: string;
  /** Kod potwierdzający, którym odbiorca przyjął program. */
  code: string;
}

export interface Program {
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  /** Ustawiane tylko przy wczytaniu z linku; nie jedzie w linku dalej. */
  source?: ProgramSource;
  meta: ProgramMeta;
  /** Godzina każdej sesji, "HH:MM". */
  sessionTimes: Record<SessionId, string>;
  /** Kolejność w tablicy = kolejność w sesji. */
  items: ProgramItem[];
  settings: ProgramSettings;
}

export type IdGen = () => string;
