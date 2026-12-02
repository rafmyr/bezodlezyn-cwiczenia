import type { Dosage, Program, ProgramItem } from "./types";
import { createEmptyProgram, emptyDosage } from "./programReducer";

export function makeIdGen(prefix = "id") {
  let n = 0;
  return () => `${prefix}${++n}`;
}

function dose(patch: Partial<Dosage>): Dosage {
  return { ...emptyDosage(), ...patch };
}

// Tekst próbny, NIE kliniczny: różne zdania z polskimi znakami po 80 znaków.
// Powtórzony tekst deflate zwinąłby do zera, a pomiar K3 ma być uczciwy.
export const ADVICE_80 = [
  "Zalecenie próbne nr 1: tekst zastępczy, żółć, gęś, źdźbło; do uzupełnienia przez",
  "Zalecenie próbne nr 2: inny tekst zastępczy z ąę i óź, wyłącznie do pomiaru linku",
  "Zalecenie próbne nr 3: zdanie robocze, ćma, łąka, śnieg; nie jest treścią kliniczną",
  "Zalecenie próbne nr 4: przykładowe słowa jabłko, żaba, kość, wąż i źrebię; pomiar K3",
  "Zalecenie próbne nr 5: tekst do testu długości, piękny dzień, chłodny wiatr, łódź ok",
  "Zalecenie próbne nr 6: dowolne zdanie bez znaczenia, gżegżółka, źródło, ćwierć, pąk",
  "Zalecenie próbne nr 7: zastępczy opis 80 znaków, zielona trawa, młyn, sól i księżyc",
  "Zalecenie próbne nr 8: ostatni tekst próbny, niebo, chmura, deszcz, tęcza, mgła, oś"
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
    variant: exerciseId === "c004" ? "oddechowe" : "czynne",
    side,
    dosage: dose({ reps: 10 + i, sets: 2, breath: i % 2 ? "Polecenie oddechowe własne (tekst próbny)" : "", rest: 30, tempo: i % 3 === 0 ? "wolno" : "srednio", advice: ADVICE_80[i] }),
  });
  p.meta = { ...p.meta, label: "Pacjent przykładowy", clinic: "Gabinet przykładowy", startDate: "2026-12-01", validUntil: "2026-12-15", weekdays: [0, 1, 2, 3, 4] };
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
      name: "Ćwiczenie własne (próbne)",
      description: "Opis wykonania próbny, do uzupełnienia przez fizjoterapeutę.",
      dosage: dose({ reps: 8, sets: 3, rest: 1, restUnit: "min", tempo: "wolno", advice: ADVICE_80[7] }),
    },
  ];
  return p;
}
