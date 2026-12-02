import { describe, expect, it } from "vitest";
import { dateKey, defaultValidUntil, isExpired } from "./dates";
import { createEmptyProgram, programReducer } from "./programReducer";

describe("ważny do (K7)", () => {
  it("domyślnie 14 dni od rozpoczęcia", () => {
    expect(defaultValidUntil("2026-12-01")).toBe("2026-12-15");
    expect(defaultValidUntil("2026-12-25")).toBe("2027-01-08");
  });

  it("dzień 'ważny do' jest jeszcze ważny, następny już nie", () => {
    expect(isExpired("2026-12-15", new Date(2026, 11, 15, 23, 59))).toBe(false);
    expect(isExpired("2026-12-15", new Date(2026, 11, 16, 0, 1))).toBe(true);
    expect(isExpired("2026-12-15", new Date(2026, 11, 1, 12))).toBe(false);
  });

  it("liczy dni z kalendarza lokalnego, nie z UTC", () => {
    expect(dateKey(new Date(2026, 11, 16, 0, 30))).toBe("2026-12-16");
  });

  it("'ważny do' ustawiony domyślnie podąża za datą rozpoczęcia, ustawiony ręcznie zostaje", () => {
    let p = createEmptyProgram("2026-12-01T10:00:00.000Z");
    p = programReducer(p, { type: "SET_META", patch: { startDate: "2026-12-10" }, now: "t" });
    expect(p.meta.validUntil).toBe("2026-12-24");
    p = programReducer(p, { type: "SET_META", patch: { validUntil: "2027-01-31" }, now: "t" });
    p = programReducer(p, { type: "SET_META", patch: { startDate: "2026-12-12" }, now: "t" });
    expect(p.meta.validUntil).toBe("2027-01-31");
  });
});
