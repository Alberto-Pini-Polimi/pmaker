/**
 * Local rescue copy of the presentation being edited, kept in the browser's
 * IndexedDB (no size limit like localStorage). It is only a safety net: the
 * .pmaker file chosen by the person remains the real document.
 */
export interface StoredDraft {
  /** Encoded .pmaker archive. */
  bytes: Uint8Array;
  fileName: string;
  title: string;
  savedAt: number;
}

const DATABASE = "pmaker-recovery";
const STORE = "drafts";
const KEY = "current";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available."));
      return;
    }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB failed to open."));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error ?? request.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB transaction aborted."));
    });
  } finally {
    database.close();
  }
}

export async function saveDraft(draft: StoredDraft): Promise<void> {
  await run("readwrite", (store) => store.put(draft, KEY));
}

export async function loadDraft(): Promise<StoredDraft | undefined> {
  const value = await run<unknown>("readonly", (store) => store.get(KEY));
  if (
    !value || typeof value !== "object" ||
    !((value as StoredDraft).bytes instanceof Uint8Array) ||
    typeof (value as StoredDraft).savedAt !== "number"
  ) {
    return undefined;
  }
  return value as StoredDraft;
}

export async function clearDraft(): Promise<void> {
  await run("readwrite", (store) => store.delete(KEY));
}
