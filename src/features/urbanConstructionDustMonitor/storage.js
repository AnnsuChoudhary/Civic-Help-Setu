/**
 * @file storage.js
 * @description Local-only browser storage for unverified citizen observation notes.
 * Automatically sanitizes and redacts every note before writing and falls back to
 * in-memory storage if `localStorage` is unavailable or blocked.
 */

import { sanitizeLocalNoteRecord } from './privacy.js';

export const STORAGE_KEY = 'chs_urban_dust_monitor_notes_v1';

let memoryStore = [];

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadLocalNotes() {
  const store = getStorage();
  if (!store) return [...memoryStore];
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item
        && typeof item === 'object'
        && item.dataKind === 'local_user_note'
        && item.submittedToGovernment === false,
    );
  } catch {
    return [];
  }
}

export function saveLocalNote(draft, nowIsoDate) {
  const clean = sanitizeLocalNoteRecord(draft, nowIsoDate);
  const existing = loadLocalNotes();
  const next = [clean, ...existing].slice(0, 50);
  const store = getStorage();
  if (!store) {
    memoryStore = next;
    return { saved: clean, notes: [...next], storageMode: 'memory' };
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(next));
    return { saved: clean, notes: next, storageMode: 'localStorage' };
  } catch {
    memoryStore = next;
    return { saved: clean, notes: [...next], storageMode: 'memory' };
  }
}

export function deleteLocalNote(noteId) {
  const next = loadLocalNotes().filter((item) => item.id !== noteId);
  const store = getStorage();
  if (!store) {
    memoryStore = next;
    return [...next];
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    memoryStore = next;
  }
  return next;
}

export function clearLocalNotes() {
  memoryStore = [];
  const store = getStorage();
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return [];
}
