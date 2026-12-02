import { describe, expect, it } from "vitest";
import { TEMPO_MS, frameAt, initialRhythm, rhythmReducer } from "./rhythm";

describe("rytm przełączania rysunków (K5)", () => {
  it("trzy tempa: wolno 3 s, średnio 2 s, szybko 1 s na rysunek", () => {
    expect(TEMPO_MS).toEqual({ wolno: 3000, srednio: 2000, szybko: 1000 });
    for (const [tempo, ms] of Object.entries(TEMPO_MS) as [keyof typeof TEMPO_MS, number][]) {
      expect(frameAt(0, tempo)).toBe("a");
      expect(frameAt(ms - 1, tempo)).toBe("a");
      expect(frameAt(ms, tempo)).toBe("b");
      expect(frameAt(2 * ms, tempo)).toBe("a");
    }
  });

  it("pauza zatrzymuje przełączanie, wznowienie je przywraca", () => {
    let s = initialRhythm(false);
    s = rhythmReducer(s, { type: "tick" });
    expect(s.frame).toBe("b");
    s = rhythmReducer(s, { type: "pause" });
    expect(rhythmReducer(s, { type: "tick" }).frame).toBe("b");
    s = rhythmReducer(s, { type: "play" });
    expect(rhythmReducer(s, { type: "tick" }).frame).toBe("a");
  });

  it("ręczne przełączenie pokazuje drugi rysunek i zatrzymuje rytm", () => {
    const s = rhythmReducer(initialRhythm(false), { type: "manual" });
    expect(s).toEqual({ frame: "b", playing: false });
  });

  it("przy prefers-reduced-motion przełączanie jest domyślnie zatrzymane", () => {
    const s = initialRhythm(true);
    expect(s.playing).toBe(false);
    expect(rhythmReducer(s, { type: "tick" }).frame).toBe("a");
    expect(initialRhythm(false).playing).toBe(true);
  });
});
