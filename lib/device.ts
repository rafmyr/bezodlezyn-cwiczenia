import type { JournalStore } from "./journal-store"
import { APP_STORAGE_KEYS, lockStorage } from "./storage"

/** Część localStorage, której potrzebuje czyszczenie (window.localStorage albo atrapa w testach). */
export interface KeyValueStorage {
  removeItem(key: string): void
}

/**
 * "Wyczyść urządzenie" (spec 6.7): usuwa program i wszystkie potwierdzenia,
 * np. z wypożyczonego tabletu. Blokuje też autozapis, żeby program nie wrócił
 * do magazynu, zanim strona się przeładuje.
 */
export async function clearDevice(journal: JournalStore, storage: KeyValueStorage | null): Promise<void> {
  lockStorage()
  if (storage) {
    for (const key of APP_STORAGE_KEYS) {
      try {
        storage.removeItem(key)
      } catch {
        // Zablokowany magazyn: nic w nim nie zostało zapisane.
      }
    }
  }
  try {
    await journal.clear()
  } catch {
    // Magazyn potwierdzeń niedostępny: wpisy żyły tylko w pamięci karty.
  }
}
