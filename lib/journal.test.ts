import { describe, expect, it } from "vitest";
import { createMemoryStore } from "./journal-store";
import { newEntry, sessionProgress, summarize, type Answer } from "./journal";
import { k3Program, makeIdGen } from "./test-fixtures";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe("potwierdzenia i podsumowanie (K6)", () => {
  it("potwierdzenia zapisują się na urządzeniu i składają w podsumowanie", async () => {
    const program = k3Program(); // pn-pt od 2026-12-01 (wt) do 2026-12-15
    const store = createMemoryStore();
    const idGen = makeIdGen("e");
    const add = (item: number, answer: Answer, when: Date) => {
      const it = program.items[item];
      return store.add(newEntry({ session: it.session, itemId: it.id, answer, programUpdatedAt: program.updatedAt }, idGen, when));
    };
    // wtorek 1.12: wszystko wykonane
    for (let i = 0; i < 8; i++) await add(i, "wykonano", at(2026, 12, 1, 9));
    // środa 2.12: dwa wykonane, jedno częściowo, jedno nie; poprawka zastępuje wcześniejszą odpowiedź
    await add(0, "nie", at(2026, 12, 2, 8));
    await add(0, "wykonano", at(2026, 12, 2, 9));
    await add(1, "wykonano", at(2026, 12, 2, 9));
    await add(2, "czesciowo", at(2026, 12, 2, 9));
    await add(3, "nie", at(2026, 12, 2, 9));

    const entries = await store.all();
    expect(entries).toHaveLength(13);
    expect(entries[0].date).toBe("2026-12-01");

    expect(sessionProgress(program, entries, "2026-12-02", "poranna")).toEqual({ total: 3, answered: 3, done: 2 });

    const summary = summarize(program, entries, at(2026, 12, 2, 20));
    expect(summary.days.map((d) => d.date)).toEqual(["2026-12-01", "2026-12-02"]);
    expect(summary.planned).toBe(16);
    expect(summary.done).toBe(10);
    expect(summary.partial).toBe(1);
    expect(summary.skipped).toBe(1);
    expect(summary.missing).toBe(4);
    expect(summary.percentDone).toBe(63);
  });

  it("pomija dni spoza harmonogramu i potwierdzenia poprzedniego programu", async () => {
    const program = k3Program();
    const store = createMemoryStore();
    await store.add(newEntry({ session: "poranna", itemId: "stary-program", answer: "wykonano", programUpdatedAt: "x" }, makeIdGen(), at(2026, 12, 1)));
    // sobota 5.12 i niedziela 6.12 nie są dniami programu
    const summary = summarize(program, await store.all(), at(2026, 12, 7));
    expect(summary.days.map((d) => d.date)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"]);
    expect(summary.done).toBe(0);
  });
});
