import type {
  BodyArea,
  Equipment,
  ExerciseDef,
  ExerciseFilters,
  ExerciseKind,
  GoalId,
  PlaceId,
  SessionId,
  Side,
  WheelchairId,
} from "./types";

/**
 * Biblioteka kart ćwiczeń. Treść jest ZASTĘPCZA (spec, rozdz. 7): nazwy
 * "Ćwiczenie NN (do uzupełnienia)", instrukcje "Instrukcja do uzupełnienia."
 * i rysunki z napisem "Rysunek zastępczy". Prawdziwe karty dostarczy ekspert
 * kliniczny. Poprawiona karta dostaje nową wersję, a stara zostaje tutaj na
 * zawsze, bo programy pacjentów odwołują się do pary id + wersja.
 */

// Wartości filtrów (spec 3.2). Etykiety są w lib/strings.pl.ts (S.filters.labels).
export const FILTER_VALUES = {
  place: ["lozko-plecy", "lozko-bok", "lozko-siad", "wozek"] as PlaceId[],
  wheelchair: ["model-1", "model-2", "model-3"] as WheelchairId[],
  body: ["glowa-szyja", "konczyna-gorna", "tulow", "konczyna-dolna", "oddech"] as BodyArea[],
  side: ["lewa", "prawa", "obie"] as Side[],
  kind: ["bierne", "czynne", "oporowe", "oddechowe"] as ExerciseKind[],
  equipment: ["bez", "tasma", "pilka", "inne"] as Equipment[],
  goal: ["zadanie-1", "zadanie-2", "zadanie-3"] as GoalId[],
} as const;

export type FilterKey = keyof typeof FILTER_VALUES;
export const FILTER_KEYS = Object.keys(FILTER_VALUES) as FilterKey[];

export const SESSION_IDS: SessionId[] = ["poranna", "zasadnicza", "wieczorna", "dodatkowa"];

const INSTRUCTION = "Instrukcja do uzupełnienia.";
const SAFETY = "Uwagi bezpieczeństwa do uzupełnienia.";

function card(
  n: number,
  filters: Partial<ExerciseFilters>,
  extra: Partial<ExerciseDef> = {},
): ExerciseDef {
  const id = `c${String(n).padStart(3, "0")}`;
  const kinds = filters.kind ?? ["czynne"];
  const mirrorable = extra.mirrorable ?? (filters.side ?? []).includes("lewa");
  return {
    id,
    version: 1,
    name: `Ćwiczenie ${String(n).padStart(2, "0")} (do uzupełnienia)`,
    filters: {
      place: [],
      wheelchair: [],
      body: [],
      side: [],
      kind: kinds,
      equipment: ["bez"],
      goal: [],
      ...filters,
    },
    frames: { a: `/exercises/${id}-a.svg`, b: `/exercises/${id}-b.svg` },
    ...(mirrorable ? { mirrorFrames: { a: `/exercises/${id}-a-p.svg`, b: `/exercises/${id}-b-p.svg` } } : {}),
    mirrorable,
    variants: kinds.map((kind) => ({ kind, instruction: INSTRUCTION })),
    safety: SAFETY,
    ...extra,
  };
}

export const EXERCISES: ExerciseDef[] = [
  card(1, { place: ["lozko-plecy"], body: ["konczyna-gorna"], side: ["lewa", "prawa", "obie"], kind: ["bierne", "czynne"], goal: ["zadanie-1"] }),
  card(2, { place: ["lozko-plecy"], body: ["konczyna-dolna"], side: ["lewa", "prawa", "obie"], kind: ["bierne", "czynne", "oporowe"], equipment: ["bez", "tasma"], goal: ["zadanie-1"] }),
  // Karta c003 ma dwie wersje: pierwsza zostaje dla programów, które ją już mają.
  card(3, { place: ["lozko-plecy", "lozko-siad"], body: ["glowa-szyja"], side: ["obie"], kind: ["czynne"], goal: ["zadanie-2"] }, { hidden: true }),
  card(3, { place: ["lozko-plecy", "lozko-siad"], body: ["glowa-szyja"], side: ["obie"], kind: ["czynne"], goal: ["zadanie-2"] }, { version: 2 }),
  card(4, { place: ["lozko-plecy", "lozko-siad", "wozek"], wheelchair: ["model-1", "model-2", "model-3"], body: ["oddech"], kind: ["oddechowe"], goal: ["zadanie-3"] }, { breathCues: { a: "wdech", b: "wydech" } }),
  card(5, { place: ["lozko-bok"], body: ["konczyna-dolna"], side: ["lewa", "prawa"], kind: ["czynne"], goal: ["zadanie-1"] }),
  card(6, { place: ["lozko-bok"], body: ["tulow"], side: ["obie"], kind: ["bierne", "czynne"], goal: ["zadanie-2"] }),
  card(7, { place: ["lozko-siad", "wozek"], wheelchair: ["model-1", "model-2"], body: ["konczyna-gorna"], side: ["lewa", "prawa", "obie"], kind: ["czynne", "oporowe"], equipment: ["tasma"], goal: ["zadanie-1"] }),
  card(8, { place: ["wozek"], wheelchair: ["model-1", "model-2", "model-3"], body: ["tulow"], side: ["obie"], kind: ["czynne"], goal: ["zadanie-2"] }),
  card(9, { place: ["wozek", "lozko-siad"], wheelchair: ["model-3"], body: ["konczyna-dolna"], side: ["lewa", "prawa", "obie"], kind: ["czynne"], equipment: ["pilka"], goal: ["zadanie-3"] }),
  card(10, { place: ["lozko-siad", "wozek"], wheelchair: ["model-2", "model-3"], body: ["glowa-szyja"], side: ["obie"], kind: ["bierne", "czynne"], equipment: ["inne"], goal: ["zadanie-2"] }),
];

/** Karty do wyboru w bibliotece: najnowsza widoczna wersja każdego id. */
export const LIBRARY: ExerciseDef[] = (() => {
  const latest = new Map<string, ExerciseDef>();
  for (const ex of EXERCISES) {
    if (ex.hidden) continue;
    const cur = latest.get(ex.id);
    if (!cur || ex.version > cur.version) latest.set(ex.id, ex);
  }
  return Array.from(latest.values()).sort((a, b) => a.id.localeCompare(b.id));
})();

export function getExercise(id: string, version: number): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.id === id && e.version === version);
}

export function latestExercise(id: string): ExerciseDef | undefined {
  return LIBRARY.find((e) => e.id === id);
}

/** Domyślna strona po dodaniu karty: "obie", gdy karta ją ma; inaczej pierwsza; bez stron null. */
export function defaultSide(ex: ExerciseDef): Side | null {
  const sides = ex.filters.side;
  if (sides.length === 0) return null;
  return sides.includes("obie") ? "obie" : sides[0];
}

/** Rysunki dla danej strony. Strona prawa: osobne pliki albo odbicie lustrzane w CSS. */
export function framesFor(ex: ExerciseDef, side: Side | null): { a: string; b: string; flip: boolean } {
  if (side === "prawa" && ex.mirrorable) {
    if (ex.mirrorFrames) return { ...ex.mirrorFrames, flip: false };
    return { ...ex.frames, flip: true };
  }
  return { ...ex.frames, flip: false };
}

export type ActiveFilters = { [K in FilterKey]: string[] };

export function emptyFilters(): ActiveFilters {
  return { place: [], wheelchair: [], body: [], side: [], kind: [], equipment: [], goal: [] };
}

/** Karta pasuje, gdy w każdej grupie z wybranymi wartościami ma choć jedną z nich. */
export function filterLibrary(list: ExerciseDef[], active: ActiveFilters, query: string): ExerciseDef[] {
  const q = query.trim().toLowerCase();
  return list.filter((ex) => {
    if (q && !ex.name.toLowerCase().includes(q) && !ex.id.includes(q)) return false;
    return FILTER_KEYS.every((key) => {
      const wanted = active[key];
      if (wanted.length === 0) return true;
      const has = ex.filters[key] as string[];
      return wanted.some((v) => has.includes(v));
    });
  });
}

export interface SchemeDef {
  id: string;
  name: string;
  items: { exerciseId: string; session: SessionId }[];
}

/** Schematy zastępcze (spec, rozdz. 7): tylko układ kart, bez dawkowania. */
export const SCHEMES: SchemeDef[] = [
  {
    id: "s1",
    name: "Schemat zastępczy 1",
    items: [
      { exerciseId: "c001", session: "poranna" },
      { exerciseId: "c002", session: "poranna" },
      { exerciseId: "c004", session: "poranna" },
    ],
  },
  {
    id: "s2",
    name: "Schemat zastępczy 2",
    items: [
      { exerciseId: "c007", session: "zasadnicza" },
      { exerciseId: "c008", session: "zasadnicza" },
      { exerciseId: "c009", session: "zasadnicza" },
      { exerciseId: "c004", session: "wieczorna" },
    ],
  },
];
