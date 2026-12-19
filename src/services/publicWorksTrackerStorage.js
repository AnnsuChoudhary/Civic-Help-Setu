/**
 * Consent-Gated, Leak-Guarded Browser Storage for Public Works Milestone Tracker (#3827).
 *
 * - Storage key: `chs_public_works_tracker_v1` (registered in STORAGE_INVENTORY_ALLOWLIST)
 * - Stores ONLY device-local checklists, private non-PII field notes, user-submitted
 *   observations, review queue items, and audit history when explicit consent is granted.
 * - Rejects credentials, Aadhaar, PAN, emails, and phone numbers before any write.
 * - Supports JSON export, individual private note deletion, and full purge on consent withdrawal.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectSensitiveOrCredentialInput } from './publicWorksTrackerService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export const PUBLIC_WORKS_STORAGE_KEY = 'chs_public_works_tracker_v1';

const EMPTY_STORAGE_ENVELOPE = {
  schemaVersion: '1.0.0',
  consentGranted: false,
  checklistsByProject: {},
  privateNotesByProject: {},
  userObservations: [],
  userReviewItems: [],
  auditHistory: [],
  updatedAt: null,
};

function resolveStorage(storage) {
  if (storage) return storage;
  return typeof localStorage !== 'undefined' ? localStorage : null;
}

export function loadPublicWorksLocalState(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return { ...EMPTY_STORAGE_ENVELOPE, corruptRecovered: false };
  try {
    const raw = store.getItem(PUBLIC_WORKS_STORAGE_KEY);
    if (!raw) return { ...EMPTY_STORAGE_ENVELOPE, corruptRecovered: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.consentGranted) {
      return { ...EMPTY_STORAGE_ENVELOPE, corruptRecovered: false };
    }
    return {
      ...EMPTY_STORAGE_ENVELOPE,
      ...parsed,
      checklistsByProject: parsed.checklistsByProject || {},
      privateNotesByProject: parsed.privateNotesByProject || {},
      userObservations: Array.isArray(parsed.userObservations) ? parsed.userObservations : [],
      userReviewItems: Array.isArray(parsed.userReviewItems) ? parsed.userReviewItems : [],
      auditHistory: Array.isArray(parsed.auditHistory) ? parsed.auditHistory : [],
      corruptRecovered: false,
    };
  } catch {
    return { ...EMPTY_STORAGE_ENVELOPE, corruptRecovered: true };
  }
}

export function savePublicWorksLocalState(nextState, storage = null) {
  const store = resolveStorage(storage);
  if (!store) return { saved: false, reason: 'Browser storage unavailable.' };
  if (!nextState?.consentGranted) {
    return { saved: false, reason: 'Explicit local-storage consent is required before saving on this device.' };
  }

  // Scan private notes for credentials/PII before attempting storage write
  for (const noteList of Object.values(nextState.privateNotesByProject || {})) {
    for (const note of Array.isArray(noteList) ? noteList : []) {
      const check = detectSensitiveOrCredentialInput(note.text);
      if (check.blocked) {
        return { saved: false, reason: check.reason };
      }
    }
  }

  const payload = {
    schemaVersion: '1.0.0',
    consentGranted: true,
    checklistsByProject: nextState.checklistsByProject || {},
    privateNotesByProject: nextState.privateNotesByProject || {},
    userObservations: Array.isArray(nextState.userObservations) ? nextState.userObservations : [],
    userReviewItems: Array.isArray(nextState.userReviewItems) ? nextState.userReviewItems : [],
    auditHistory: Array.isArray(nextState.auditHistory) ? nextState.auditHistory : [],
    updatedAt: new Date().toISOString(),
  };

  const ok = safeStorageWrite(PUBLIC_WORKS_STORAGE_KEY, payload, store);
  return ok
    ? { saved: true, reason: null }
    : { saved: false, reason: 'Storage guard blocked write due to sensitive data or quota error.' };
}

export function addPrivateEvidenceNote(localState, { projectId, noteText, storage = null }) {
  const cleanText = sanitizePlainText(noteText, { max: 500, multiline: false });
  if (cleanText.length < 5) {
    throw new Error('Private field note must be at least 5 characters.');
  }
  const check = detectSensitiveOrCredentialInput(cleanText);
  if (check.blocked) {
    throw new Error(check.reason);
  }

  const currentNotes = localState.privateNotesByProject?.[projectId] || [];
  const entry = {
    noteId: `note-${Date.now()}-${currentNotes.length + 1}`,
    projectId,
    text: cleanText,
    createdAt: new Date().toISOString(),
  };

  const nextState = {
    ...localState,
    privateNotesByProject: {
      ...(localState.privateNotesByProject || {}),
      [projectId]: [entry, ...currentNotes],
    },
  };

  if (nextState.consentGranted) {
    const res = savePublicWorksLocalState(nextState, storage);
    if (!res.saved) throw new Error(res.reason || 'Failed to persist private note.');
  }

  return { entry, nextState };
}

export function deletePrivateEvidenceNote(localState, { projectId, noteId, storage = null }) {
  const currentNotes = localState.privateNotesByProject?.[projectId] || [];
  const nextNotes = currentNotes.filter((n) => n.noteId !== noteId);
  const nextState = {
    ...localState,
    privateNotesByProject: {
      ...(localState.privateNotesByProject || {}),
      [projectId]: nextNotes,
    },
  };
  if (nextState.consentGranted) {
    savePublicWorksLocalState(nextState, storage);
  }
  return nextState;
}

export function purgePublicWorksLocalState(storage = null) {
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.removeItem(PUBLIC_WORKS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  }
  return { ...EMPTY_STORAGE_ENVELOPE, corruptRecovered: false };
}

export function exportPublicWorksLocalData(localState) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schemaVersion: '1.0.0',
      deviceOnlyNotice:
        'Exported from local device storage. Never upload unredacted private notes to public portals.',
      checklistsByProject: localState?.checklistsByProject || {},
      privateNotesByProject: localState?.privateNotesByProject || {},
    },
    null,
    2
  );
}
