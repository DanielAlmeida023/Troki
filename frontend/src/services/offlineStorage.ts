/**
 * Troki PUCP — Offline Storage Service (IndexedDB)
 * Implements RNF-REL-004 / F-30: Offline Active Meeting & Dynamic QR / Fallback Code
 */

const DB_NAME = 'troki_offline_db';
const DB_VERSION = 1;
export const STORE_ACTIVE_COORDINATION = 'troki_offline_active_coordination';

export interface OfflineActiveCoordination {
  escrowId: string;
  itemTitle: string;
  itemPrice: number;
  safePointName: string;
  safePointDetails?: string;
  scheduledAt: string;
  myRole: 'SELLER' | 'BUYER';
  dynamicQrToken?: string;
  fallbackCode?: string;
  cachedAt: string;
  itemImageUrl?: string;
  counterpartyName?: string;
  counterpartyAttire?: {
    upper: string;
    color: string;
    accessory?: string;
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

export function openOfflineDb(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('IndexedDB no está soportado en este entorno'));
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_ACTIVE_COORDINATION)) {
        const store = db.createObjectStore(STORE_ACTIVE_COORDINATION, {
          keyPath: 'escrowId',
        });
        store.createIndex('by_cached_at', 'cachedAt', { unique: false });
        store.createIndex('by_scheduled_at', 'scheduledAt', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Error al abrir IndexedDB'));
    };
  });

  return dbPromise;
}

/**
 * Guarda o actualiza los datos de la cita activa confirmada en IndexedDB
 */
export async function saveOfflineActiveCoordination(
  data: OfflineActiveCoordination,
): Promise<void> {
  if (!isIndexedDbSupported()) return;

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACTIVE_COORDINATION, 'readwrite');
    const store = tx.objectStore(STORE_ACTIVE_COORDINATION);

    const record: OfflineActiveCoordination = {
      ...data,
      cachedAt: data.cachedAt || new Date().toISOString(),
    };

    const putRequest = store.put(record);

    putRequest.onsuccess = () => resolve();
    putRequest.onerror = () => reject(putRequest.error);
  });
}

/**
 * Recupera la cita activa especificada por escrowId, o la más reciente si no se pasa id
 */
export async function getOfflineActiveCoordination(
  escrowId?: string,
): Promise<OfflineActiveCoordination | null> {
  if (!isIndexedDbSupported()) return null;

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACTIVE_COORDINATION, 'readonly');
    const store = tx.objectStore(STORE_ACTIVE_COORDINATION);

    if (escrowId) {
      const getReq = store.get(escrowId);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    } else {
      // Retornar el registro más reciente
      const cursorReq = store.openCursor(null, 'prev');
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          resolve(cursor.value as OfflineActiveCoordination);
        } else {
          resolve(null);
        }
      };
      cursorReq.onerror = () => reject(cursorReq.error);
    }
  });
}

/**
 * Lista todas las citas activas guardadas offline
 */
export async function listOfflineActiveCoordinations(): Promise<OfflineActiveCoordination[]> {
  if (!isIndexedDbSupported()) return [];

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACTIVE_COORDINATION, 'readonly');
    const store = tx.objectStore(STORE_ACTIVE_COORDINATION);
    const getAllReq = store.getAll();

    getAllReq.onsuccess = () => resolve((getAllReq.result as OfflineActiveCoordination[]) || []);
    getAllReq.onerror = () => reject(getAllReq.error);
  });
}

/**
 * Elimina una cita de IndexedDB una vez completada o cancelada
 */
export async function removeOfflineActiveCoordination(escrowId: string): Promise<void> {
  if (!isIndexedDbSupported()) return;

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACTIVE_COORDINATION, 'readwrite');
    const store = tx.objectStore(STORE_ACTIVE_COORDINATION);
    const delReq = store.delete(escrowId);

    delReq.onsuccess = () => resolve();
    delReq.onerror = () => reject(delReq.error);
  });
}

/**
 * Actualiza el dynamicQrToken y fallbackCode de una cita en IndexedDB
 */
export async function saveOfflineDynamicQr(
  escrowId: string,
  qrToken: string,
  fallbackCode: string,
): Promise<void> {
  if (!isIndexedDbSupported()) return;

  const existing = await getOfflineActiveCoordination(escrowId);
  if (existing) {
    existing.dynamicQrToken = qrToken;
    existing.fallbackCode = fallbackCode;
    existing.cachedAt = new Date().toISOString();
    await saveOfflineActiveCoordination(existing);
  }
}

/**
 * Limpia todas las coordinaciones offline
 */
export async function clearAllOfflineData(): Promise<void> {
  if (!isIndexedDbSupported()) return;

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ACTIVE_COORDINATION, 'readwrite');
    const store = tx.objectStore(STORE_ACTIVE_COORDINATION);
    const clearReq = store.clear();

    clearReq.onsuccess = () => resolve();
    clearReq.onerror = () => reject(clearReq.error);
  });
}
