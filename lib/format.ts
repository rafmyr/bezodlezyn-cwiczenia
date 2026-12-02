import type { Dosage, ExerciseDef, ProgramItem } from "./types"
import { getExercise } from "./exercises"
import { S } from "./strings.pl"

/** Karta z biblioteki dla pozycji programu; undefined dla karty własnej albo nieznanej. */
export function exerciseOf(item: ProgramItem): ExerciseDef | undefined {
  return item.kind === "library" ? getExercise(item.exerciseId, item.version) : undefined
}

export function itemName(item: ProgramItem): string {
  if (item.kind === "custom") return item.name || S.library.customDefaultName
  return exerciseOf(item)?.name ?? S.library.unknownCard(item.exerciseId, item.version)
}

/** Instrukcja wybranego wariantu (karta) albo opis wykonania (karta własna). */
export function itemInstruction(item: ProgramItem): string {
  if (item.kind === "custom") return item.description
  const ex = exerciseOf(item)
  return ex?.variants.find((v) => v.kind === item.variant)?.instruction ?? ex?.variants[0]?.instruction ?? ""
}

/** Dawkowanie w krótkich kawałkach. Puste pola nie pojawiają się wcale. */
export function doseParts(d: Dosage, withTempo = true): string[] {
  const parts: string[] = []
  if (d.reps) parts.push(S.dose.reps(d.reps))
  if (d.sets) parts.push(S.dose.sets(d.sets))
  if (d.rest) parts.push(S.dose.rest(d.rest, S.dosage.restUnit[d.restUnit]))
  if (withTempo) parts.push(S.dose.tempo(S.dosage.tempoLabels[d.tempo]))
  return parts
}

/** Dopisek strony i rodzaju, np. "czynne, lewa". */
export function itemVariantLabel(item: ProgramItem): string {
  if (item.kind === "custom") return S.print.customTag
  const parts: string[] = [S.filters.labels.kind[item.variant]]
  if (item.side) parts.push(S.filters.labels.side[item.side])
  return parts.join(", ")
}
