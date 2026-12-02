import type { Tempo } from "./types";

/**
 * Rytm przełączania rysunków A i B na karcie pacjenta. Wartości robocze
 * (spec 9.2): czas pokazywania jednego rysunku.
 */
export const TEMPO_MS: Record<Tempo, number> = { wolno: 3000, srednio: 2000, szybko: 1000 };

export type Frame = "a" | "b";

/** Który rysunek widać po `elapsedMs` od startu przełączania (start na A). */
export function frameAt(elapsedMs: number, tempo: Tempo): Frame {
  const step = Math.floor(Math.max(0, elapsedMs) / TEMPO_MS[tempo]);
  return step % 2 === 0 ? "a" : "b";
}

export interface RhythmState {
  frame: Frame;
  playing: boolean;
}

export type RhythmEvent =
  | { type: "tick" }
  | { type: "pause" }
  | { type: "play" }
  | { type: "toggle-play" }
  /** Ręczne przełączenie: pokazuje drugi rysunek i zatrzymuje rytm. */
  | { type: "manual" }
  | { type: "reset"; reducedMotion: boolean };

/** Przy `prefers-reduced-motion` przełączanie jest domyślnie zatrzymane. */
export function initialRhythm(reducedMotion: boolean): RhythmState {
  return { frame: "a", playing: !reducedMotion };
}

const other = (f: Frame): Frame => (f === "a" ? "b" : "a");

export function rhythmReducer(state: RhythmState, event: RhythmEvent): RhythmState {
  switch (event.type) {
    case "tick":
      return state.playing ? { ...state, frame: other(state.frame) } : state;
    case "pause":
      return { ...state, playing: false };
    case "play":
      return { ...state, playing: true };
    case "toggle-play":
      return { ...state, playing: !state.playing };
    case "manual":
      return { frame: other(state.frame), playing: false };
    case "reset":
      return initialRhythm(event.reducedMotion);
  }
}
