import type { IdGen, Program, ProgramItem, SessionId } from "./types";
import { SESSION_IDS } from "./exercises";
import { dateKey, daysBetween, parseDateKey, weekdayIndex } from "./dates";

/**
 * Potwierdzenia pacjenta (wzorowane na dzienniku trybu dyżuru Karty): zapis
 * tylko w przeglądarce pacjenta. Same czyste funkcje; zapis robi
 * lib/journal-store.ts.
 *
 * Podsumowanie liczy wyłącznie obecny program: identyfikatory pozycji nadaje
 * urządzenie przy wczytaniu linku, więc po nowym programie potwierdzenia
 * starego nie pasują do żadnej pozycji i są pomijane.
 */

export type Answer = "wykonano" | "czesciowo" | "nie";

export interface JournalEntry {
  id: string;
  /** ISO, chwila potwierdzenia. */
  at: string;
  /** Dzień programu (YYYY-MM-DD, czas lokalny). */
  date: string;
  session: SessionId;
  itemId: string;
  answer: Answer;
  /** program.updatedAt w chwili wpisu. */
  programUpdatedAt: string;
}

export function newEntry(
  partial: Omit<JournalEntry, "id" | "at" | "date"> & { date?: string },
  idGen: IdGen,
  now: Date,
): JournalEntry {
  return { ...partial, id: idGen(), at: now.toISOString(), date: partial.date ?? dateKey(now) };
}

/** Czy program obowiązuje danego dnia: w zakresie dat i w wybrany dzień tygodnia. */
export function isProgramDay(program: Program, date: string): boolean {
  const { startDate, validUntil, weekdays } = program.meta;
  if (date < startDate || date > validUntil) return false;
  return weekdays.includes(weekdayIndex(parseDateKey(date)));
}

/** Sesje z ćwiczeniami, w kolejności dnia (wg godziny). */
export function sessionsOfProgram(program: Program): { session: SessionId; time: string; items: ProgramItem[] }[] {
  return SESSION_IDS.map((session) => ({
    session,
    time: program.sessionTimes[session],
    items: program.items.filter((it) => it.session === session),
  }))
    .filter((s) => s.items.length > 0)
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Ostatnia odpowiedź dla każdej pozycji w danym dniu (późniejszy wpis zastępuje wcześniejszy). */
export function answersForDate(entries: JournalEntry[], date: string): Map<string, Answer> {
  const out = new Map<string, Answer>();
  const sorted = entries.filter((e) => e.date === date).sort((a, b) => a.at.localeCompare(b.at));
  for (const e of sorted) out.set(`${e.session}|${e.itemId}`, e.answer);
  return out;
}

export interface SessionProgress {
  total: number;
  answered: number;
  done: number;
}

export function sessionProgress(
  program: Program,
  entries: JournalEntry[],
  date: string,
  session: SessionId,
): SessionProgress {
  const items = program.items.filter((it) => it.session === session);
  const answers = answersForDate(entries, date);
  let answered = 0;
  let done = 0;
  for (const it of items) {
    const a = answers.get(`${session}|${it.id}`);
    if (a) answered++;
    if (a === "wykonano") done++;
  }
  return { total: items.length, answered, done };
}

export interface DaySummary {
  date: string;
  planned: number;
  done: number;
  partial: number;
  skipped: number;
  missing: number;
}

export interface Summary {
  days: DaySummary[];
  planned: number;
  done: number;
  partial: number;
  skipped: number;
  missing: number;
  /** Odsetek wykonanych (0 do 100, zaokrąglony). null, gdy nic nie było zaplanowane. */
  percentDone: number | null;
}

/** Podsumowanie od początku programu do dziś (albo do "ważny do", gdy minął). */
export function summarize(program: Program, entries: JournalEntry[], now: Date): Summary {
  const today = dateKey(now);
  const end = today < program.meta.validUntil ? today : program.meta.validUntil;
  const days: DaySummary[] = [];
  for (const date of daysBetween(program.meta.startDate, end)) {
    if (!isProgramDay(program, date)) continue;
    const answers = answersForDate(entries, date);
    const day: DaySummary = { date, planned: program.items.length, done: 0, partial: 0, skipped: 0, missing: 0 };
    for (const it of program.items) {
      const a = answers.get(`${it.session}|${it.id}`);
      if (a === "wykonano") day.done++;
      else if (a === "czesciowo") day.partial++;
      else if (a === "nie") day.skipped++;
      else day.missing++;
    }
    days.push(day);
  }
  const sum = (k: keyof Omit<DaySummary, "date">) => days.reduce((n, d) => n + d[k], 0);
  const planned = sum("planned");
  const done = sum("done");
  return {
    days,
    planned,
    done,
    partial: sum("partial"),
    skipped: sum("skipped"),
    missing: sum("missing"),
    percentDone: planned === 0 ? null : Math.round((done / planned) * 100),
  };
}
