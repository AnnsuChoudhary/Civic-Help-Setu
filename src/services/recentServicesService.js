export const RECENT_SERVICES_KEY = 'civicbridge_recent_services_v1';
export const MAX_RECENT_SERVICES = 8;

const getStorage = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
};

function normalizeEntry(entry) {
  if (!entry || typeof entry.id !== 'string' || !entry.id.trim()) return null;
  const viewedAt = Number(entry.viewedAt);
  return {
    id: entry.id.trim().slice(0, 120),
    viewedAt: Number.isFinite(viewedAt) && viewedAt > 0 ? viewedAt : 0,
  };
}

export function readRecentServices() {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = JSON.parse(storage.getItem(RECENT_SERVICES_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.map(normalizeEntry).filter((entry) => {
      if (!entry || seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    }).sort((a, b) => b.viewedAt - a.viewedAt).slice(0, MAX_RECENT_SERVICES);
  } catch {
    return [];
  }
}

export function recordRecentService(serviceId, now = Date.now()) {
  if (typeof serviceId !== 'string' || !serviceId.trim()) return { ok: false, reason: 'invalid_id' };
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'storage_unavailable' };
  const timestamp = Number(now);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return { ok: false, reason: 'invalid_timestamp' };

  try {
    const next = [
      { id: serviceId.trim().slice(0, 120), viewedAt: timestamp },
      ...readRecentServices().filter((entry) => entry.id !== serviceId.trim()),
    ].slice(0, MAX_RECENT_SERVICES);
    storage.setItem(RECENT_SERVICES_KEY, JSON.stringify(next));
    return { ok: true, entries: next };
  } catch {
    return { ok: false, reason: 'storage_unavailable' };
  }
}

export function clearRecentServices() {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.removeItem(RECENT_SERVICES_KEY);
    return true;
  } catch {
    return false;
  }
}
