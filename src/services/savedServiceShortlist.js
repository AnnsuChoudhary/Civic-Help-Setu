export const SHORTLIST_STORAGE_KEY = 'civic-help-setu:service-shortlist:v1';
export const SHORTLIST_LIMIT = 12;
const safeStorage = (storage) => { try { return storage || (typeof window !== 'undefined' ? window.localStorage : null); } catch { return null; } };
const cleanNote = (note) => String(note ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 240);
const containsSensitiveData = (value) => /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value)
  || /(?:\+?\d[\s-]?){9,}/.test(value) || /\b\d{12}\b/.test(value);
export function readServiceShortlist(storage) {
  try {
    const raw = safeStorage(storage)?.getItem(SHORTLIST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => entry && typeof entry.id === 'string' && typeof entry.name === 'string')
      .slice(0, SHORTLIST_LIMIT).map((entry) => ({ id: entry.id, name: entry.name.slice(0, 120), note: containsSensitiveData(cleanNote(entry.note)) ? '' : cleanNote(entry.note) }));
  } catch { return []; }
}
export function writeServiceShortlist(entries, storage) {
  const target = safeStorage(storage); if (!target) return { success: false, reason: 'storage-unavailable' };
  try {
    const safe = (Array.isArray(entries) ? entries : []).filter((entry) => entry && typeof entry.id === 'string' && typeof entry.name === 'string')
      .slice(0, SHORTLIST_LIMIT).map((entry) => {
        const note = cleanNote(entry.note);
        return { id: entry.id.slice(0, 100), name: entry.name.slice(0, 120), note: containsSensitiveData(note) ? '' : note };
      });
    target.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(safe));
    return { success: true, entries: safe };
  } catch { return { success: false, reason: 'storage-write-failed' }; }
}
export function addServiceToShortlist(entries, service) {
  if (!service || typeof service.id !== 'string' || typeof service.name !== 'string') return { success: false, reason: 'invalid-service', entries: entries || [] };
  const current = Array.isArray(entries) ? entries : [];
  if (current.some((entry) => entry.id === service.id)) return { success: true, entries: current, unchanged: true };
  if (current.length >= SHORTLIST_LIMIT) return { success: false, reason: 'limit-reached', entries: current };
  return { success: true, entries: [...current, { id: service.id, name: service.name, note: '' }] };
}
export function updateShortlistNote(entries, serviceId, note) {
  const safeNote = cleanNote(note);
  if (containsSensitiveData(safeNote)) return { success: false, reason: 'sensitive-note', entries };
  return { success: true, entries: (Array.isArray(entries) ? entries : []).map((entry) => entry.id === serviceId ? { ...entry, note: safeNote } : entry) };
}
export function removeShortlistService(entries, serviceId) { return (Array.isArray(entries) ? entries : []).filter((entry) => entry.id !== serviceId); }
