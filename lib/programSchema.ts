import { z } from "zod";
import type { Program } from "./types";

export const ADVICE_MAX = 150;
export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 400;
export const LABEL_MAX = 40;
export const CLINIC_MAX = 60;
export const BREATH_MAX = 80;

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const session = z.enum(["poranna", "zasadnicza", "wieczorna", "dodatkowa"]);
const kind = z.enum(["bierne", "czynne", "oporowe", "oddechowe"]);
const side = z.enum(["lewa", "prawa", "obie"]);

const dosageSchema = z.object({
  reps: z.number().int().min(1).max(999).nullable(),
  sets: z.number().int().min(1).max(99).nullable(),
  breath: z.string().max(BREATH_MAX),
  rest: z.number().int().min(1).max(999).nullable(),
  restUnit: z.enum(["s", "min"]),
  advice: z.string().max(ADVICE_MAX),
  tempo: z.enum(["wolno", "srednio", "szybko"]),
});

const base = { id: z.string().min(1), session, dosage: dosageSchema };

const itemSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("library"),
    exerciseId: z.string().min(1).max(20),
    version: z.number().int().min(1),
    variant: kind,
    side: side.nullable(),
  }),
  z.object({
    ...base,
    kind: z.literal("custom"),
    name: z.string().max(NAME_MAX),
    description: z.string().max(DESCRIPTION_MAX),
  }),
]);

export const programSchema = z.object({
  schemaVersion: z.literal(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  source: z
    .object({ kind: z.literal("link"), receivedAt: z.string(), code: z.string().max(16) })
    .optional(),
  meta: z.object({
    label: z.string().max(LABEL_MAX),
    clinic: z.string().max(CLINIC_MAX),
    preparedAt: dateKey,
    startDate: dateKey,
    validUntil: dateKey,
    weekdays: z.array(z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)])),
  }),
  sessionTimes: z.object({ poranna: time, zasadnicza: time, wieczorna: time, dodatkowa: time }),
  items: z.array(itemSchema).max(200),
  settings: z.object({ printShareQr: z.boolean() }),
});

export type ParseProgramResult =
  | { ok: true; program: Program }
  | { ok: false; error: "invalid-json" | "schema"; details?: string };

/** Parsuje i waliduje JSON programu (plik, localStorage, link). */
export function parseProgramJson(text: string): ParseProgramResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "invalid-json" };
  }
  const parsed = programSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "schema",
      details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  return { ok: true, program: parsed.data as Program };
}
