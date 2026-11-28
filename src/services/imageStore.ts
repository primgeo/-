import { SiteImageSlot } from '../types/jitdermtae';

/**
 * Browser IndexedDB storage for:
 * 1. Custom uploaded face images of the 99 Jitdermtae Oracle Cards (keys: "1"–"99")
 * 2. Custom uploaded site images (keys: "site:logo", "site:hero", "site:cardBack", "site:ebookCover", "site:shopDeck")
 */

const DB_NAME = 'jitdermtae_card_images_db';
const STORE_NAME = 'oracle_card_faces';
const DB_VERSION = 1;

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCardImage(cardId: number, dataUrl: string): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, String(cardId));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCardImage(cardId: number): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(String(cardId));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllCardImages(): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const keyStr = String(cursor.key);
        if (!keyStr.startsWith('site:')) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveSiteImage(slot: SiteImageSlot, dataUrl: string): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, `site:${slot}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteSiteImage(slot: SiteImageSlot): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(`site:${slot}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllStoredImages(): Promise<{
  cardImages: Record<number, string>;
  siteImages: Partial<Record<SiteImageSlot, string>>;
}> {
  try {
    const db = await openImageDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      const cardImages: Record<number, string> = {};
      const siteImages: Partial<Record<SiteImageSlot, string>> = {};

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const keyStr = String(cursor.key);
          if (typeof cursor.value === 'string') {
            if (keyStr.startsWith('site:')) {
              const slot = keyStr.slice(5) as SiteImageSlot;
              siteImages[slot] = cursor.value;
            } else {
              const numKey = Number(keyStr);
              if (!Number.isNaN(numKey) && numKey >= 1 && numKey <= 99) {
                cardImages[numKey] = cursor.value;
              }
            }
          }
          cursor.continue();
        } else {
          resolve({ cardImages, siteImages });
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return { cardImages: {}, siteImages: {} };
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
