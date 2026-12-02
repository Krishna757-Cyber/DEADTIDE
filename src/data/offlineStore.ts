import type { Passport } from '../engine';
import type { AnalysisBundle } from './snapshot';

const DB_NAME = 'deadtide-offline';
const STORE_NAME = 'passports';
const KEY = 'latest';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface OfflinePassportRecord {
  savedAt: string;
  passport: Passport;
  bundle: AnalysisBundle;
}

export async function savePassportOffline(bundle: AnalysisBundle): Promise<string> {
  const savedAt = new Date().toISOString();
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(
      { savedAt, passport: bundle.passport, bundle } satisfies OfflinePassportRecord,
      KEY
    );
    tx.oncomplete = () => resolve(savedAt);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadOfflinePassport(): Promise<OfflinePassportRecord | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY);
      req.onsuccess = () => resolve((req.result as OfflinePassportRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}
