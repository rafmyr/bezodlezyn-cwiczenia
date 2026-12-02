import type { DayIndex, Dosage, IdGen, Program, ProgramItem, ProgramMeta, SessionId } from "./types";
import { SCHEMES, defaultSide, latestExercise } from "./exercises";
import { dateKey, defaultValidUntil } from "./dates";
import { S } from "./strings.pl";

export const DEFAULT_SESSION_TIMES: Record<SessionId, string> = {
  poranna: "08:00",
  zasadnicza: "11:00",
  wieczorna: "19:00",
  dodatkowa: "16:00",
};

/** Puste dawkowanie: puste pola nie pokazują się pacjentowi. Tempo musi mieć wartość (rytm rysunków). */
export function emptyDosage(): Dosage {
  return { reps: null, sets: null, breath: "", rest: null, restUnit: "s", advice: "", tempo: "srednio" };
}

const ALL_WEEKDAYS: DayIndex[] = [0, 1, 2, 3, 4, 5, 6];

export function createEmptyProgram(now: string): Program {
  const today = dateKey(new Date(now));
  return {
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    meta: {
      label: "",
      clinic: "",
      preparedAt: today,
      startDate: today,
      validUntil: defaultValidUntil(today),
      weekdays: [...ALL_WEEKDAYS],
    },
    sessionTimes: { ...DEFAULT_SESSION_TIMES },
    items: [],
    settings: { printShareQr: true },
  };
}

type Stamp = { now: string };
/** Zmiana pól pozycji: wspólne dla obu rodzajów, dawkowanie częściowo. */
export type ItemPatch = {
  session?: SessionId;
  name?: string;
  description?: string;
  variant?: LibraryItemFields["variant"];
  side?: LibraryItemFields["side"];
  dosage?: Partial<Dosage>;
};
type LibraryItemFields = Extract<ProgramItem, { kind: "library" }>;
type WithIds = Stamp & { idGen: IdGen };

export type ProgramAction =
  | (WithIds & { type: "NEW_PROGRAM" })
  | (Stamp & { type: "IMPORT_PROGRAM"; program: Program })
  | (WithIds & { type: "ADD_EXERCISE"; exerciseId: string; session?: SessionId })
  | (WithIds & { type: "ADD_CUSTOM"; session?: SessionId })
  | (WithIds & { type: "INSERT_SCHEME"; schemeId: string })
  | (Stamp & { type: "UPDATE_ITEM"; itemId: string; patch: ItemPatch })
  | (Stamp & { type: "MOVE_ITEM"; itemId: string; session: SessionId })
  | (Stamp & { type: "REORDER"; activeId: string; overId: string })
  | (Stamp & { type: "REMOVE_ITEM"; itemId: string })
  | (Stamp & { type: "SET_META"; patch: Partial<ProgramMeta> })
  | (Stamp & { type: "SET_SESSION_TIME"; session: SessionId; time: string })
  | (Stamp & { type: "SET_SETTINGS"; patch: Partial<Program["settings"]> });

/** Akcja bez znacznika czasu i generatora id: dokłada je PlanProvider. */
export type UiAction = ProgramAction extends infer A
  ? A extends ProgramAction
    ? Omit<A, "now" | "idGen">
    : never
  : never;

const DEFAULT_SESSION: SessionId = "zasadnicza";

function libraryItem(exerciseId: string, session: SessionId, idGen: IdGen): ProgramItem | null {
  const ex = latestExercise(exerciseId);
  if (!ex) return null;
  return {
    id: idGen(),
    kind: "library",
    session,
    exerciseId: ex.id,
    version: ex.version,
    variant: ex.variants[0]?.kind ?? "czynne",
    side: defaultSide(ex),
    dosage: emptyDosage(),
  };
}

function touch(program: Program, now: string, patch: Partial<Program>): Program {
  return { ...program, ...patch, updatedAt: now };
}

export function programReducer(program: Program, action: ProgramAction): Program {
  switch (action.type) {
    case "NEW_PROGRAM":
      return createEmptyProgram(action.now);
    case "IMPORT_PROGRAM":
      return action.program;
    case "ADD_EXERCISE": {
      const item = libraryItem(action.exerciseId, action.session ?? DEFAULT_SESSION, action.idGen);
      return item ? touch(program, action.now, { items: [...program.items, item] }) : program;
    }
    case "ADD_CUSTOM": {
      const item: ProgramItem = {
        id: action.idGen(),
        kind: "custom",
        session: action.session ?? DEFAULT_SESSION,
        name: S.library.customDefaultName,
        description: "",
        dosage: emptyDosage(),
      };
      return touch(program, action.now, { items: [...program.items, item] });
    }
    case "INSERT_SCHEME": {
      const scheme = SCHEMES.find((s) => s.id === action.schemeId);
      if (!scheme) return program;
      const added = scheme.items
        .map((it) => libraryItem(it.exerciseId, it.session, action.idGen))
        .filter((it): it is ProgramItem => it !== null);
      return touch(program, action.now, { items: [...program.items, ...added] });
    }
    case "UPDATE_ITEM": {
      const items = program.items.map((it) => {
        if (it.id !== action.itemId) return it;
        const { dosage, ...rest } = action.patch;
        return { ...it, ...rest, dosage: { ...it.dosage, ...(dosage ?? {}) } } as ProgramItem;
      });
      return touch(program, action.now, { items });
    }
    case "MOVE_ITEM": {
      // Przeniesione ćwiczenie trafia na koniec nowej sesji.
      const item = program.items.find((it) => it.id === action.itemId);
      if (!item || item.session === action.session) return program;
      const items = [...program.items.filter((it) => it.id !== action.itemId), { ...item, session: action.session }];
      return touch(program, action.now, { items });
    }
    case "REORDER": {
      const from = program.items.findIndex((it) => it.id === action.activeId);
      const to = program.items.findIndex((it) => it.id === action.overId);
      if (from < 0 || to < 0 || from === to) return program;
      const items = [...program.items];
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, { ...moved, session: program.items[to].session });
      return touch(program, action.now, { items });
    }
    case "REMOVE_ITEM":
      return touch(program, action.now, { items: program.items.filter((it) => it.id !== action.itemId) });
    case "SET_META": {
      const meta = { ...program.meta, ...action.patch };
      // "Ważny do" ustawiony domyślnie podąża za datą rozpoczęcia; ustawiony ręcznie zostaje.
      if (
        action.patch.startDate !== undefined &&
        action.patch.validUntil === undefined &&
        program.meta.validUntil === defaultValidUntil(program.meta.startDate)
      ) {
        meta.validUntil = defaultValidUntil(action.patch.startDate);
      }
      return touch(program, action.now, { meta });
    }
    case "SET_SESSION_TIME":
      return touch(program, action.now, { sessionTimes: { ...program.sessionTimes, [action.session]: action.time } });
    case "SET_SETTINGS":
      return touch(program, action.now, { settings: { ...program.settings, ...action.patch } });
  }
}

/** Ćwiczenia sesji w kolejności programu. */
export function itemsOfSession(program: Program, session: SessionId): ProgramItem[] {
  return program.items.filter((it) => it.session === session);
}
