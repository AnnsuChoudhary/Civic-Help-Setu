const STORAGE_KEY = 'chs_state_heat_action_map_notes_v1';
const memoryFallback = new Map();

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

export function loadSavedReferenceNotes() {
  try {
    const store = getStorage();
    const raw = store ? store.getItem(STORAGE_KEY) : memoryFallback.get(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.createdAt === 'string',
    );
  } catch {
    return [];
  }
}

export function saveReferenceNotes(entries) {
  const safeList = Array.isArray(entries) ? entries.slice(0, 25) : [];
  const serialized = JSON.stringify(safeList);
  try {
    const store = getStorage();
    if (store) {
      store.setItem(STORAGE_KEY, serialized);
      return true;
    }
  } catch {
    // Fall back to in-memory map if storage quota is exceeded or blocked
  }
  memoryFallback.set(STORAGE_KEY, serialized);
  return true;
}

export function clearReferenceNotes() {
  try {
    const store = getStorage();
    if (store) store.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  memoryFallback.delete(STORAGE_KEY);
}
