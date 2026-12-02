import { describe, expect, it } from "vitest";
import type { Program } from "./types";
import { k3Program, makeIdGen } from "./test-fixtures";
import {
  buildShareUrl,
  codeMatches,
  confirmationCode,
  decodePlanFromFragment,
  encodePlanToFragment,
  MAX_FRAGMENT_LENGTH,
  QR_MAX_URL_LENGTH,
  qrFitsUrl,
} from "./share";

const NOW = "2026-12-02T08:00:00.000Z";
// Adres produkcyjny najdłuższy z rozważanych (podgląd Vercel); roboczy
// cwiczenia.bezodlezyn.pl jest krótszy, więc wynik jest ostrożny.
const ORIGIN = "https://bezodlezyn-cwiczenia.vercel.app";

/** Program porównywalny po roundtripie: bez id pozycji, znaczników czasu i pochodzenia. */
function comparable(p: Program) {
  return {
    meta: p.meta,
    sessionTimes: p.sessionTimes,
    items: p.items.map(({ id: _id, ...rest }) => rest),
  };
}

describe("link z programem (round-trip, K4)", () => {
  it("odtwarza ten sam program po zakodowaniu i odkodowaniu", async () => {
    const program = k3Program();
    program.sessionTimes.wieczorna = "20:30";
    const fragment = await encodePlanToFragment(program);
    const result = await decodePlanFromFragment(fragment, makeIdGen("x"), NOW);
    expect("plan" in result).toBe(true);
    if (!("plan" in result)) return;
    expect(comparable(result.plan)).toEqual(comparable(program));
  });

  it("link otwarty na innym urządzeniu daje ten sam program i ten sam kod", async () => {
    const fragment = await encodePlanToFragment(k3Program());
    const url = buildShareUrl(ORIGIN, fragment);
    // "Inne urządzenie": tylko tekst adresu, nowy generator id i inny zegar.
    const hash = new URL(url).hash;
    const a = await decodePlanFromFragment(hash, makeIdGen("a"), NOW);
    const b = await decodePlanFromFragment(hash, makeIdGen("b"), "2027-01-01T00:00:00.000Z");
    if (!("plan" in a) || !("plan" in b)) throw new Error("decode");
    expect(comparable(a.plan)).toEqual(comparable(b.plan));
    const code = await confirmationCode(hash.slice(1));
    expect(codeMatches(code.toLowerCase().replace("-", ""), await confirmationCode(fragment))).toBe(true);
  });

  it("każda zmiana programu daje nowy link i nowy kod", async () => {
    const program = k3Program();
    const f1 = await encodePlanToFragment(program);
    program.items[0].dosage.reps = 99;
    const f2 = await encodePlanToFragment(program);
    expect(f2).not.toBe(f1);
    expect(await confirmationCode(f2)).not.toBe(await confirmationCode(f1));
  });

  it("link nie przenosi pochodzenia dalej", async () => {
    const program: Program = { ...k3Program(), source: { kind: "link", receivedAt: NOW, code: "AB-CD" } };
    const result = await decodePlanFromFragment(await encodePlanToFragment(program), makeIdGen(), NOW);
    if (!("plan" in result)) throw new Error("decode");
    expect(result.plan.source).toBeUndefined();
  });

  it("uszkodzony, ucięty, za długi albo obcy link daje błąd zamiast programu", async () => {
    const fragment = await encodePlanToFragment(k3Program());
    expect(await decodePlanFromFragment("p=1.###", makeIdGen(), NOW)).toEqual({ error: "format" });
    expect(await decodePlanFromFragment(fragment.slice(0, -20), makeIdGen(), NOW)).toEqual({ error: "format" });
    expect(await decodePlanFromFragment(`p=1.${"a".repeat(MAX_FRAGMENT_LENGTH + 1)}`, makeIdGen(), NOW)).toEqual({ error: "format" });
    expect(await decodePlanFromFragment("p=9.abcd", makeIdGen(), NOW)).toEqual({ error: "version" });
    const foreign = Buffer.from('{"i":120,"h":6,"t":[]}', "utf8").toString("base64url");
    expect(await decodePlanFromFragment(`p=1j.${foreign}`, makeIdGen(), NOW)).toEqual({ error: "schema" });
  });
});

describe("pojemność kodu QR (K3)", () => {
  it("program tygodniowy typowej wielkości mieści się w kodzie QR", async () => {
    const program = k3Program();
    const sessions = new Set(program.items.map((i) => i.session)).size;
    expect(sessions).toBe(3);
    expect(program.items).toHaveLength(8);
    expect(program.items.filter((i) => i.kind === "custom")).toHaveLength(1);
    expect(program.items.every((i) => i.dosage.advice.length === 80)).toBe(true);

    const url = buildShareUrl(ORIGIN, await encodePlanToFragment(program));
    console.log(`K3: długość linku = ${url.length} znaków (limit ${QR_MAX_URL_LENGTH}, origin ${ORIGIN})`);
    expect(url.length).toBeLessThanOrEqual(2300);
    expect(qrFitsUrl(url)).toBe(true);
  });
});
