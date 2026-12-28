/**
 * @file storage.js
 * @description Offline-first local draft storage with automatic pre-save PII
 * redaction and safe in-memory fallback (works in SSR and restricted browsers).
 * Drafts NEVER leave the device and are never submitted to government systems.
 */

import { redactDraftObject } from './privacy.js';

export const DRAFT_STORAGE_KEY = 'chs_dust_mitigation_local_drafts_v1';
const MAX_DRAFTS = 20;

let memoryFallback = [];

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

export function loadLocalDrafts() {
  const storage = getStorage();
  if (!storage) return [...memoryFallback];

  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        ...redactDraftObject(item).draft,
        id: item.id,
        savedAt: item.savedAt || '',
      }))
      .slice(0, MAX_DRAFTS);
  } catch {
    return [...memoryFallback];
  }
}

export function saveLocalDraft(rawDraft) {
  const { draft, redactedFields } = redactDraftObject(rawDraft);
  const entry = {
    ...draft,
    id: draft.id || `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString().slice(0, 10),
    officialStatus: 'unverified_local_draft',
    isSubmitted: false,
    isOfficialFinding: false,
  };

  const existing = loadLocalDrafts().filter((item) => item.id !== entry.id);
  const updated = [entry, ...existing].slice(0, MAX_DRAFTS);

  const storage = getStorage();
  if (!storage) {
    memoryFallback = updated;
    return { drafts: updated, savedEntry: entry, redactedFields, persisted: false };
  }

  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(updated));
    return { drafts: updated, savedEntry: entry, redactedFields, persisted: true };
  } catch {
    memoryFallback = updated;
    return { drafts: updated, savedEntry: entry, redactedFields, persisted: false };
  }
}

export function deleteLocalDraft(draftId) {
  const updated = loadLocalDrafts().filter((item) => item.id !== draftId);
  const storage = getStorage();
  if (!storage) {
    memoryFallback = updated;
    return updated;
  }

  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    memoryFallback = updated;
  }
  return updated;
}

export function clearMemoryDraftsForTests() {
  memoryFallback = [];
}
