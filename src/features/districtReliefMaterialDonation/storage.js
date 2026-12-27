/**
 * Offline-first local draft storage with safe in-memory fallback and mandatory
 * pre-save redaction (#6489). Nothing saved here leaves the browser.
 */

import { maskReceiptReference, redactCitizenText } from './privacy.js';

export const STORAGE_KEY = 'chs_relief_material_prep_v1';

let memoryFallback = null;

function canUseLocalStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function sanitizeDraftForStorage(draft = {}) {
  return {
    state: String(draft.state || 'All States').slice(0, 80),
    district: String(draft.district || 'All Districts').slice(0, 120),
    department: String(draft.department || 'All Departments').slice(0, 120),
    collectionPointId: String(draft.collectionPointId || '').slice(0, 80),
    materialId: String(draft.materialId || 'dry-rations').slice(0, 80),
    estimatedUnits: String(draft.estimatedUnits ?? '1').replace(/[^\d]/g, '').slice(0, 5) || '1',
    // Mask receipt reference before persisting even locally
    receiptRef: maskReceiptReference(draft.receiptRef || ''),
    notes: redactCitizenText(draft.notes || '', { max: 500, multiline: true }),
    savedAt: new Date().toISOString(),
  };
}

export function loadLocalDraft() {
  try {
    if (canUseLocalStorage()) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch {
    // Fall back safely to in-memory copy
  }
  return memoryFallback;
}

export function saveLocalDraft(draft) {
  const safe = sanitizeDraftForStorage(draft);
  memoryFallback = safe;
  try {
    if (canUseLocalStorage()) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
  return safe;
}

export function clearLocalDraft() {
  memoryFallback = null;
  try {
    if (canUseLocalStorage()) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore cleanup errors
  }
}
