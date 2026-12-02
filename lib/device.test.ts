import { afterEach, describe, expect, it } from "vitest";
import { clearDevice } from "./device";
import { createMemoryStore } from "./journal-store";
import { newEntry } from "./journal";
import { APP_STORAGE_KEYS, STORAGE_KEY, loadFromStorage, saveToStorage } from "./storage";
import { k3Program, makeIdGen } from "./test-fixtures";

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("Wyczyść urządzenie (K8)", () => {
  it("usuwa program i potwierdzenia, a autozapis go nie przywraca", async () => {
    const storage = fakeStorage();
    Object.defineProperty(globalThis, "window", { value: { localStorage: storage }, configurable: true, writable: true });
    const program = k3Program();
    expect(saveToStorage(program)).toBe(true);
    storage.setItem("obcy.klucz", "zostaje");
    for (const key of APP_STORAGE_KEYS) if (!storage.map.has(key)) storage.setItem(key, "1");
    const journal = createMemoryStore();
    await journal.add(newEntry({ session: "poranna", itemId: program.items[0].id, answer: "wykonano", programUpdatedAt: program.updatedAt }, makeIdGen(), new Date()));

    await clearDevice(journal, storage);

    expect(loadFromStorage()).toBeNull();
    for (const key of APP_STORAGE_KEYS) expect(storage.getItem(key)).toBeNull();
    expect(storage.getItem("obcy.klucz")).toBe("zostaje");
    expect(await journal.all()).toEqual([]);
    expect(saveToStorage(program)).toBe(false);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
});
