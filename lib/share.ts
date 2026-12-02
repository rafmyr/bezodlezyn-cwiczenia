import type { DayIndex, Dosage, IdGen, Program, ProgramItem, SessionId } from "./types";
import { parseProgramJson } from "./programSchema";
import { DEFAULT_SESSION_TIMES } from "./programReducer";
import { SESSION_IDS } from "./exercises";
import { S } from "./strings.pl";

/**
 * Przekazanie programu pacjentowi bez serwera (mechanizm z Karty
 * pozycjonowania): cały program siedzi we fragmencie adresu (za "#"), którego
 * przeglądarka nie wysyła do serwera. Ten sam link idzie na ekran, do schowka
 * i na kod QR na wydruku.
 *
 *   p=1.<base64url>    JSON kompaktowy spakowany algorytmem deflate-raw
 *   p=1j.<base64url>   ten sam JSON bez kompresji (brak CompressionStream)
 *
 * Link zawiera identyfikatory kart z wersjami i dawkowanie, a nie opisy
 * i rysunki. Identyfikatory pozycji, znaczniki czasu i ustawienia wydruku
 * nadaje urządzenie odbiorcy.
 */

const VERSION = 1;
/** Bezpiecznik na wklejony śmieciowy adres: dłuższego fragmentu nie dekodujemy. */
export const MAX_FRAGMENT_LENGTH = 20_000;
/** Bezpiecznik na złośliwy link (deflate potrafi rozdmuchać kilobajty do megabajtów). */
export const MAX_DECODED_BYTES = 256 * 1024;

/**
 * Najdłuższy adres, jaki wchodzi do kodu QR (jak w Karcie): wersja 40, korekcja
 * "M", tryb bajtowy mieści 2331 znaków; zostawiamy zapas.
 */
export const QR_MAX_URL_LENGTH = 2300;

/** Trasa panelu pacjenta: jedyne miejsce, w którym używa się programu z linku. */
export const PATIENT_PATH = "/pacjent";

export function qrFitsUrl(url: string): boolean {
  return url.length <= QR_MAX_URL_LENGTH;
}

/** Alfabet kodu potwierdzającego bez znaków mylących przy przepisywaniu (0/O, 1/I, Q, V). */
const CODE_ALPHABET = "ABCDEFGHJKLMNPRSTUWXYZ23456789";
const CODE_CHARS = 4;

export type ShareDecodeError = "format" | "version" | "schema";
export type ShareDecodeResult = { plan: Program } | { error: ShareDecodeError };
export type SharePrecheck = { ok: true } | { ok: false; reason: "empty" };

// ---------------------------------------------------------------- base64url

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  if (text.length === 0 || !/^[A-Za-z0-9_-]+$/.test(text)) throw new Error("base64url");
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// ------------------------------------------------------------- kompresja

function compressionSupported(): boolean {
  return typeof CompressionStream === "function" && typeof DecompressionStream === "function";
}

/** Czytamy po kawałku, żeby przerwać rozpakowywanie po przekroczeniu limitu. */
async function pipeThrough(
  bytes: Uint8Array,
  transform: TransformStream<Uint8Array, Uint8Array>,
  limit?: number,
): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const reader = source.pipeThrough(transform).getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (limit !== undefined && total > limit) {
      await reader.cancel();
      throw new Error("size");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  return pipeThrough(bytes, new CompressionStream("deflate-raw"));
}

function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  return pipeThrough(bytes, new DecompressionStream("deflate-raw"), MAX_DECODED_BYTES);
}

// ------------------------------------------------------- postać kompaktowa

const VARIANTS = ["bierne", "czynne", "oporowe", "oddechowe"] as const;
const SIDES = ["lewa", "prawa", "obie"] as const;
const TEMPOS = ["wolno", "srednio", "szybko"] as const;
const UNITS = ["s", "min"] as const;

/**
 * Pozycja programu jako tablica (bez nazw pól, krótszy link):
 *   karta:  [sesja, id, wersja, wariant, strona, ...dawkowanie]
 *   własna: [sesja, 0, nazwa, opis, ...dawkowanie]
 * Dawkowanie: [powtórzenia, serie, oddychanie, odpoczynek, jednostka, tempo, zalecenie].
 * Oddychanie z listy gotowych poleceń idzie jako numer, własny tekst jako tekst.
 * Końcowe wartości domyślne są obcinane.
 */
type Cell = string | number | null;

interface CompactProgram {
  /** oznaczenie */
  l?: string;
  /** gabinet */
  g?: string;
  /** data przygotowania */
  p: string;
  /** data rozpoczęcia */
  d: string;
  /** ważny do */
  v: string;
  /** dni tygodnia jako maska bitowa (bit 0 = pn) */
  w: number;
  /** godziny sesji, tylko różne od domyślnych: { indeks sesji: "HH:MM" } */
  t?: Record<string, string>;
  /** pozycje */
  i: Cell[][];
}

const DOSAGE_DEFAULTS: Cell[] = [null, null, null, null, 0, 1, null];

function compactDosage(d: Dosage): Cell[] {
  const presetIdx = (S.breathPresets as readonly string[]).indexOf(d.breath);
  return [
    d.reps,
    d.sets,
    d.breath === "" ? null : presetIdx >= 0 ? presetIdx : d.breath,
    d.rest,
    UNITS.indexOf(d.restUnit),
    TEMPOS.indexOf(d.tempo),
    d.advice === "" ? null : d.advice,
  ];
}

function compactItem(item: ProgramItem): Cell[] {
  const head: Cell[] =
    item.kind === "library"
      ? [
          SESSION_IDS.indexOf(item.session),
          item.exerciseId,
          item.version,
          VARIANTS.indexOf(item.variant),
          item.side === null ? -1 : SIDES.indexOf(item.side),
        ]
      : [SESSION_IDS.indexOf(item.session), 0, item.name, item.description];
  const dose = compactDosage(item.dosage);
  let end = dose.length;
  while (end > 0 && dose[end - 1] === DOSAGE_DEFAULTS[end - 1]) end--;
  return [...head, ...dose.slice(0, end)];
}

function toCompact(program: Program): CompactProgram {
  const { meta } = program;
  const out: CompactProgram = {
    p: meta.preparedAt,
    d: meta.startDate,
    v: meta.validUntil,
    w: meta.weekdays.reduce<number>((mask, day) => mask | (1 << day), 0),
    i: program.items.map(compactItem),
  };
  if (meta.label) out.l = meta.label;
  if (meta.clinic) out.g = meta.clinic;
  const times: Record<string, string> = {};
  SESSION_IDS.forEach((s, idx) => {
    if (program.sessionTimes[s] !== DEFAULT_SESSION_TIMES[s]) times[String(idx)] = program.sessionTimes[s];
  });
  if (Object.keys(times).length > 0) out.t = times;
  return out;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numOrNull(value: unknown): number | null {
  return typeof value === "number" ? value : null;
}

function pick<T>(list: readonly T[], idx: unknown, fallback: T): T {
  if (typeof idx !== "number" || !Number.isInteger(idx) || idx < 0 || idx >= list.length) {
    if (idx === undefined || idx === null) return fallback;
    throw new Error("index");
  }
  return list[idx];
}

function expandDosage(cells: unknown[]): Dosage {
  const [reps, sets, breath, rest, unit, tempo, advice] = cells;
  return {
    reps: numOrNull(reps),
    sets: numOrNull(sets),
    breath:
      typeof breath === "number" ? pick(S.breathPresets as readonly string[], breath, "") : str(breath),
    rest: numOrNull(rest),
    restUnit: pick(UNITS, unit, "s"),
    tempo: pick(TEMPOS, tempo, "srednio"),
    advice: str(advice),
  };
}

function expandItem(raw: unknown, idGen: IdGen): ProgramItem {
  if (!Array.isArray(raw)) throw new Error("item");
  const session: SessionId = pick(SESSION_IDS, raw[0], "zasadnicza");
  if (raw[1] === 0) {
    return {
      id: idGen(),
      kind: "custom",
      session,
      name: str(raw[2]),
      description: str(raw[3]),
      dosage: expandDosage(raw.slice(4)),
    };
  }
  if (typeof raw[1] !== "string") throw new Error("item");
  return {
    id: idGen(),
    kind: "library",
    session,
    exerciseId: raw[1],
    version: typeof raw[2] === "number" ? raw[2] : -1,
    variant: pick(VARIANTS, raw[3], "czynne"),
    side: raw[4] === -1 ? null : pick(SIDES, raw[4], "obie"),
    dosage: expandDosage(raw.slice(5)),
  };
}

/** Odtwarza pełny program z postaci kompaktowej. Waliduje zod (`parseProgramJson`). */
function fromCompact(raw: unknown, idGen: IdGen, now: string): unknown {
  if (!isRecord(raw)) throw new Error("shape");
  const sessionTimes = { ...DEFAULT_SESSION_TIMES };
  if (isRecord(raw.t)) {
    for (const [key, value] of Object.entries(raw.t)) {
      // Klucz sprawdzamy przed zapisem (także "__proto__").
      const session = SESSION_IDS[Number(key)];
      if (!/^[0-3]$/.test(key) || !session) throw new Error("time-key");
      sessionTimes[session] = str(value);
    }
  }
  const mask = typeof raw.w === "number" ? raw.w : 0;
  const weekdays = ([0, 1, 2, 3, 4, 5, 6] as DayIndex[]).filter((d) => (mask & (1 << d)) !== 0);
  if (!Array.isArray(raw.i)) throw new Error("items");
  return {
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    meta: {
      label: str(raw.l),
      clinic: str(raw.g),
      preparedAt: str(raw.p),
      startDate: str(raw.d),
      validUntil: str(raw.v),
      weekdays,
    },
    sessionTimes,
    items: raw.i.map((it) => expandItem(it, idGen)),
    settings: { printShareQr: true },
  };
}

// ---------------------------------------------------------------- kodowanie

/** Zamienia program w treść fragmentu adresu (bez "#"). */
export async function encodePlanToFragment(program: Program): Promise<string> {
  const json = JSON.stringify(toCompact(program));
  const bytes = new TextEncoder().encode(json);
  if (!compressionSupported()) return `p=${VERSION}j.${toBase64Url(bytes)}`;
  return `p=${VERSION}.${toBase64Url(await deflateRaw(bytes))}`;
}

/** Odczytuje program z fragmentu adresu. Nowe identyfikatory pozycji i czasy bierze z argumentów. */
export async function decodePlanFromFragment(
  fragment: string,
  idGen: IdGen,
  now: string,
): Promise<ShareDecodeResult> {
  const trimmed = fragment.startsWith("#") ? fragment.slice(1) : fragment;
  if (trimmed.length === 0 || trimmed.length > MAX_FRAGMENT_LENGTH) return { error: "format" };

  const head = /^p=(\d{1,3})(j?)\./.exec(trimmed);
  if (!head) return { error: "format" };
  if (Number(head[1]) !== VERSION) return { error: "version" };
  const plain = head[2] === "j";
  const payload = trimmed.slice(head[0].length);

  let json: string;
  try {
    const bytes = fromBase64Url(payload);
    const raw = plain ? bytes : await inflateRaw(bytes);
    json = new TextDecoder().decode(raw);
  } catch {
    return { error: "format" };
  }

  let expanded: unknown;
  try {
    expanded = fromCompact(JSON.parse(json), idGen, now);
  } catch {
    return { error: "schema" };
  }

  const parsed = parseProgramJson(JSON.stringify(expanded));
  if (!parsed.ok) return { error: "schema" };
  return { plan: parsed.program };
}

/** Pełny adres do otwarcia programu na urządzeniu pacjenta. */
export function buildShareUrl(origin: string, fragment: string): string {
  return `${origin.replace(/\/+$/, "")}${PATIENT_PATH}#${fragment}`;
}

/**
 * Kod potwierdzający liczony z fragmentu: każdy program ma swój, a każda
 * zmiana programu daje nowy link i nowy kod.
 */
export async function confirmationCode(fragment: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(fragment));
  const bytes = new Uint8Array(digest);
  let code = "";
  for (let i = 0; i < CODE_CHARS; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `${code.slice(0, 2)}-${code.slice(2)}`;
}

/** Porównanie kodu wpisanego przez odbiorcę: wielkość liter i myślnik bez znaczenia. */
export function codeMatches(input: string, code: string): boolean {
  const clean = (v: string) => v.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const typed = clean(input);
  return typed.length === CODE_CHARS && typed === clean(code);
}

export function planHasPositions(program: Program): boolean {
  return program.items.length > 0;
}

/** Oznaczenie programu jest opcjonalne (spec 9.3): wysyłka wymaga tylko ćwiczeń. */
export function sharePrecheck(program: Program): SharePrecheck {
  if (!planHasPositions(program)) return { ok: false, reason: "empty" };
  return { ok: true };
}

/** Wyciąga treść fragmentu z location.hash. Zwraca null, gdy to nie jest link z programem. */
export function parseShareHash(hash: string): string | null {
  const value = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!value.startsWith("p=")) return null;
  return value;
}

export interface ShareSummary {
  sessions: number;
  items: number;
  validUntil: string;
}

export function shareSummary(program: Program): ShareSummary {
  return {
    sessions: new Set(program.items.map((it) => it.session)).size,
    items: program.items.length,
    validUntil: program.meta.validUntil,
  };
}
