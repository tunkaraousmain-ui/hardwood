// IndexedDB save/load — a career's world state (hundreds of NPCs across HS,
// college, pro, and international rosters) is too big to trust to localStorage's
// ~5-10MB origin quota, so this goes straight to IndexedDB from the start.

import type { GameState } from './types';

const DB_NAME = 'hardwood-saves';
const STORE = 'slots';
export const SAVE_SLOT_COUNT = 3;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveToSlot(slot: number, state: GameState): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(state, `slot-${slot}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadFromSlot(slot: number): Promise<GameState | null> {
  const db = await openDb();
  const result = await new Promise<GameState | null>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(`slot-${slot}`);
    req.onsuccess = () => resolve((req.result as GameState) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function deleteSlot(slot: number): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(`slot-${slot}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export interface SaveSlotMeta {
  slot: number;
  empty: boolean;
  playerName?: string;
  age?: number;
  level?: string;
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  const metas: SaveSlotMeta[] = [];
  for (let slot = 0; slot < SAVE_SLOT_COUNT; slot++) {
    const state = await loadFromSlot(slot);
    if (!state) { metas.push({ slot, empty: true }); continue; }
    metas.push({ slot, empty: false, playerName: `${state.player.firstName} ${state.player.lastName}`, age: state.player.age, level: state.player.level });
  }
  return metas;
}
