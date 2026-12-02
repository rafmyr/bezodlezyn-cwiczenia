import type { Dosage, Program, ProgramItem } from "./types";
import { createEmptyProgram, emptyDosage } from "./programReducer";

export function makeIdGen(prefix = "id") {
  let n = 0;
  return () => `${prefix}${++n}`;
}

function dose(patch: Partial<Dosage>): Dosage {
  return { ...emptyDosage(), ...patch };
}

// Różne zdania z polskimi znakami, po 80 znaków: powtórzony tekst deflate
// zwinąłby do zera, a pomiar K3 ma być uczciwy.
export const ADVICE_80 = [
  "Ćwicz powoli, w zakresie bez bólu; po serii odpocznij i oddychaj spokojnie, nosem",
  "Przed ćwiczeniem sprawdź ułożenie poduszki pod kolanem, a stopę oprzyj na wałku.",
  "Jeśli ręka drętwieje, zmniejsz zakres ruchu o połowę i zgłoś to na następnej wizycie",
  "Pilnuj, żeby łopatki zostały przy materacu; głowę trzymaj prosto, wzrok w sufit!",
  "Wykonuj ruch płynnie, bez szarpnięć; w razie zmęczenia zrób przerwę dłuższą o minutę.",
  "Opiekun asekuruje łokieć z boku łóżka, ale nie pomaga w ruchu, chyba że brakuje siły.",
  "Gumę owiń dwa razy wokół dłoni; jeżeli skóra się zaczerwieni, użyj rękawiczki z bawełny.",
  "Po ostatniej serii poleż chwilę na plecach i dopiero potem zmień pozycję z opiekunem.",
].map((t) => t.slice(0, 80));

/** Program z kryterium K3: 3 sesje, 8 ćwiczeń, zalecenia po 80 znaków, 1 karta własna. */
export function k3Program(): Program {
  const p = createEmptyProgram("2026-12-01T08:00:00.000Z");
  const idGen = makeIdGen("k");
  const lib = (exerciseId: string, session: ProgramItem["session"], i: number, side: "lewa" | "prawa" | "obie" | null): ProgramItem => ({
    id: idGen(),
    kind: "library",
    session,
    exerciseId,
    version: exerciseId === "c003" ? 2 : 1,
    variant: "czynne",
    side,
    dosage: dose({ reps: 10 + i, sets: 2, breath: i % 2 ? "Wydech przy ruchu, wdech przy powrocie" : "", rest: 30, tempo: i % 3 === 0 ? "wolno" : "srednio", advice: ADVICE_80[i] }),
  });
  p.meta = { ...p.meta, label: "J.K.", clinic: "Gabinet fizjoterapii, ul. Długa 12", startDate: "2026-12-01", validUntil: "2026-12-15", weekdays: [0, 1, 2, 3, 4] };
  p.items = [
    lib("c001", "poranna", 0, "lewa"),
    lib("c002", "poranna", 1, "prawa"),
    lib("c004", "poranna", 2, null),
    lib("c005", "zasadnicza", 3, "lewa"),
    lib("c007", "zasadnicza", 4, "obie"),
    lib("c008", "zasadnicza", 5, "obie"),
    lib("c003", "wieczorna", 6, "obie"),
    {
      id: idGen(),
      kind: "custom",
      session: "wieczorna",
      name: "Unoszenie bioder z wałkiem",
      description: "Leżąc na plecach, ugnij nogi i powoli unieś biodra na kilka centymetrów. Wróć bez opadania.",
      dosage: dose({ reps: 8, sets: 3, rest: 1, restUnit: "min", tempo: "wolno", advice: ADVICE_80[7] }),
    },
  ];
  return p;
}
