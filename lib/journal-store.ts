import type { JournalEntry } from "./journal"

// Magazyn potwierdzeń pacjenta (z dziennika dyżuru Karty). Bez zewnętrznych bibliotek i bez serwera:
// IndexedDB w przeglądarce, pamięć jako zapas (tryb prywatny, zablokowane dane
// witryny, testy w Node). Kolejność i zakresy liczymy po polu "at" (ISO), które
// w obu implementacjach porównujemy leksykograficznie, tak jak robi to indeks
// IndexedDB.

export const DB_NAME = "pc-potwierdzenia"
export const DB_VERSION = 1
export const STORE_NAME = "entries"
export const INDEX_NAME = "at"

export interface JournalStore {
  /** Zapisuje wpis. Wpis o istniejącym id zostaje nadpisany. */
  add(entry: JournalEntry): Promise<void>
  /** Wpisy o `at` w przedziale domkniętym [fromIso, toIso], rosnąco po `at`. */
  list(fromIso: string, toIso: string): Promise<JournalEntry[]>
  /** Wszystkie wpisy, rosnąco po `at`. */
  all(): Promise<JournalEntry[]>
  /** Usuwa wpisy starsze niż `beforeIso` (ostro mniejsze). Zwraca liczbę usuniętych. */
  prune(beforeIso: string): Promise<number>
  clear(): Promise<void>
  /**
   * Powiadamia po każdej mutacji w tej karcie: po `add`, po `clear` oraz po
   * `prune`, gdy coś usunięto. Zwraca funkcję odsubskrybowania.
   */
  subscribe(cb: () => void): () => void
  /** true, gdy wpisy trafiają do IndexedDB; false, gdy tylko do pamięci (do odświeżenia strony). */
  persistent(): Promise<boolean>
}

/** Warstwa danych bez powiadomień; nad nią budujemy `JournalStore`. */
interface Engine {
  persistent(): Promise<boolean>
  add(entry: JournalEntry): Promise<void>
  list(fromIso: string, toIso: string): Promise<JournalEntry[]>
  all(): Promise<JournalEntry[]>
  prune(beforeIso: string): Promise<number>
  clear(): Promise<void>
}

function byAt(a: JournalEntry, b: JournalEntry): number {
  if (a.at < b.at) return -1
  if (a.at > b.at) return 1
  // Stabilny remis po id, żeby kolejność nie zależała od kolejności zapisu.
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

function createMemoryEngine(): Engine {
  const rows = new Map<string, JournalEntry>()
  const snapshot = () => Array.from(rows.values()).sort(byAt)
  return {
    persistent: async () => false,
    async add(entry) {
      rows.set(entry.id, { ...entry })
    },
    async list(fromIso, toIso) {
      return snapshot().filter((e) => e.at >= fromIso && e.at <= toIso)
    },
    async all() {
      return snapshot()
    },
    async prune(beforeIso) {
      let removed = 0
      for (const [id, e] of Array.from(rows.entries())) {
        if (e.at < beforeIso) {
          rows.delete(id)
          removed++
        }
      }
      return removed
    },
    async clear() {
      rows.clear()
    },
  }
}

function fromRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("indexeddb-request-failed"))
  })
}

function whenDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb-transaction-failed"))
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb-transaction-aborted"))
  })
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    // indexedDB.open potrafi rzucić synchronicznie (SecurityError przy
    // zablokowanych danych witryny); executor zamienia to na odrzucenie.
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" })
        store.createIndex(INDEX_NAME, INDEX_NAME, { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("indexeddb-open-failed"))
    request.onblocked = () => reject(new Error("indexeddb-blocked"))
  })
}

function createDbEngine(db: IDBDatabase): Engine {
  const read = () => db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME)
  return {
    persistent: async () => true,
    async add(entry) {
      const tx = db.transaction(STORE_NAME, "readwrite")
      tx.objectStore(STORE_NAME).put(entry)
      await whenDone(tx)
    },
    async list(fromIso, toIso) {
      if (fromIso > toIso) return []
      const range = IDBKeyRange.bound(fromIso, toIso)
      return fromRequest(read().index(INDEX_NAME).getAll(range) as IDBRequest<JournalEntry[]>)
    },
    async all() {
      return fromRequest(read().index(INDEX_NAME).getAll() as IDBRequest<JournalEntry[]>)
    },
    async prune(beforeIso) {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const index = tx.objectStore(STORE_NAME).index(INDEX_NAME)
      const range = IDBKeyRange.upperBound(beforeIso, true)
      let removed = 0
      const cursorRequest = index.openCursor(range)
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result
        if (!cursor) return
        cursor.delete()
        removed++
        cursor.continue()
      }
      await whenDone(tx)
      return removed
    },
    async clear() {
      const tx = db.transaction(STORE_NAME, "readwrite")
      tx.objectStore(STORE_NAME).clear()
      await whenDone(tx)
    },
  }
}

/**
 * Silnik, który przy pierwszym użyciu otwiera IndexedDB, a gdy się nie uda,
 * przechodzi na pamięć. Wpisy działają wtedy do czasu odświeżenia strony
 * i interfejs ma o tym ostrzec.
 */
function createLazyEngine(): Engine {
  let resolved: Promise<Engine> | null = null
  const engine = () => {
    if (!resolved) {
      resolved =
        typeof indexedDB === "undefined"
          ? Promise.resolve(createMemoryEngine())
          : openDatabase().then(createDbEngine, () => createMemoryEngine())
    }
    return resolved
  }
  return {
    persistent: () => engine().then((e) => e.persistent()),
    add: (entry) => engine().then((e) => e.add(entry)),
    list: (fromIso, toIso) => engine().then((e) => e.list(fromIso, toIso)),
    all: () => engine().then((e) => e.all()),
    prune: (beforeIso) => engine().then((e) => e.prune(beforeIso)),
    clear: () => engine().then((e) => e.clear()),
  }
}

function withSubscribers(engine: Engine): JournalStore {
  const listeners = new Set<() => void>()
  const notify = () => {
    // Kopia listy: odsubskrybowanie w trakcie powiadamiania jest dozwolone.
    for (const cb of Array.from(listeners)) cb()
  }
  return {
    async add(entry) {
      await engine.add(entry)
      notify()
    },
    list: (fromIso, toIso) => engine.list(fromIso, toIso),
    all: () => engine.all(),
    async prune(beforeIso) {
      const removed = await engine.prune(beforeIso)
      if (removed > 0) notify()
      return removed
    },
    async clear() {
      await engine.clear()
      notify()
    },
    persistent: () => engine.persistent(),
    subscribe(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
  }
}

/** Magazyn w pamięci: zapas przy braku IndexedDB oraz baza testów. */
export function createMemoryStore(): JournalStore {
  return withSubscribers(createMemoryEngine())
}

/**
 * Magazyn dziennika na IndexedDB (baza "pc-potwierdzenia", magazyn "entries",
 * keyPath "id", indeks "at"). Gdy IndexedDB jest niedostępne albo otwarcie
 * bazy się nie powiedzie, działa w pamięci.
 */
export function openJournalStore(): JournalStore {
  return withSubscribers(createLazyEngine())
}
