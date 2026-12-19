/**
 * Device-local storage adapter for Consumer Product Recall & Unsafe Goods Alert Aggregator (#3823).
 *
 * Security & privacy boundaries:
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_product_recall_aggregator_v1` with `consentRequired: true`.
 * - Persisted via `safeStorageWrite` (blocks JWTs, passwords, Aadhaar, private keys, raw docs).
 * - Additionally enforces `checkRecallPrivacyBoundary` on private evidence notes, user observations,
 *   and human review audit notes.
 * - Supports per-notice note deletion, full reset, and sanitized JSON export.
 */

import { INITIAL_HUMAN_REVIEW_ITEMS } from '../data/productRecallFixtures.js';
import {
  MAX_EVIDENCE_NOTE_LENGTH,
  checkRecallPrivacyBoundary,
  createHumanReviewSubmission,
  createUserObservation,
  transitionHumanReviewDecision,
} from './productRecallService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export const PRODUCT_RECALL_STORAGE_KEY = 'chs_product_recall_aggregator_v1';

export const RECALL_CHECKLIST_ITEMS = Object.freeze([
  { id: 'stop_use_quarantine', label: 'Stopped using the item and stored it safely away from household access' },
  { id: 'check_model_batch_label', label: 'Checked exact model/SKU and batch/lot code on the product or tin' },
  { id: 'capture_local_photo_proof', label: 'Saved local photos of batch code, defect/label, and purchase receipt (kept offline)' },
  { id: 'verify_supersession_amendment', label: 'Checked whether an amended or superseding notice replaced the original alert' },
  { id: 'contact_official_channel', label: 'Verified return/repair instructions on the dated official portal or helpline' },
]);

const ENTRY_ID_RE = /^[a-z0-9-]{1,100}$/;

function getDefaultStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function createEmptyWorkspaceState() {
  return {
    schemaVersion: 1,
    notesByRecord: {},
    observations: [],
    reviewItems: INITIAL_HUMAN_REVIEW_ITEMS.map((item) => ({
      ...item,
      auditHistory: [...item.auditHistory],
    })),
  };
}

function sanitizeChecklist(rawChecklist) {
  if (!rawChecklist || typeof rawChecklist !== 'object' || Array.isArray(rawChecklist)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(rawChecklist).filter(
      ([itemId, checked]) =>
        RECALL_CHECKLIST_ITEMS.some((item) => item.id === itemId) && typeof checked === 'boolean'
    )
  );
}

export function migrateRecallWorkspaceState(raw) {
  const base = createEmptyWorkspaceState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const notesByRecord = {};
  if (raw.notesByRecord && typeof raw.notesByRecord === 'object' && !Array.isArray(raw.notesByRecord)) {
    for (const [id, entry] of Object.entries(raw.notesByRecord)) {
      if (!ENTRY_ID_RE.test(id) || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const note =
        typeof entry.note === 'string'
          ? sanitizePlainText(entry.note, { max: MAX_EVIDENCE_NOTE_LENGTH, multiline: true })
          : '';
      if (checkRecallPrivacyBoundary(note).blocked) continue;
      notesByRecord[id] = {
        checklist: sanitizeChecklist(entry.checklist),
        note,
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : null,
      };
    }
  }

  const observations = Array.isArray(raw.observations)
    ? raw.observations.filter(
        (obs) =>
          obs &&
          typeof obs === 'object' &&
          obs.recordOrigin === 'user_observation' &&
          !checkRecallPrivacyBoundary(`${obs.productHint || ''} ${obs.note || ''}`).blocked
      )
    : [];

  const reviewItems =
    Array.isArray(raw.reviewItems) && raw.reviewItems.length > 0
      ? raw.reviewItems
      : base.reviewItems;

  return {
    schemaVersion: 1,
    notesByRecord,
    observations,
    reviewItems,
  };
}

export function loadRecallWorkspaceState(storage = getDefaultStorage()) {
  if (!storage) {
    return { state: createEmptyWorkspaceState(), storageWarning: '' };
  }
  try {
    const raw = storage.getItem(PRODUCT_RECALL_STORAGE_KEY);
    if (!raw) {
      return { state: createEmptyWorkspaceState(), storageWarning: '' };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        state: createEmptyWorkspaceState(),
        storageWarning: 'Saved local recall workspace data was invalid; loaded clean defaults.',
      };
    }
    return {
      state: migrateRecallWorkspaceState(parsed),
      storageWarning: '',
    };
  } catch {
    return {
      state: createEmptyWorkspaceState(),
      storageWarning: 'Saved local recall workspace data could not be parsed; loaded clean defaults.',
    };
  }
}

export function saveRecallWorkspaceState(nextState, storage = getDefaultStorage()) {
  const migrated = migrateRecallWorkspaceState(nextState);
  let persisted = false;
  if (storage) {
    persisted = safeStorageWrite(PRODUCT_RECALL_STORAGE_KEY, migrated, storage);
  }
  return { state: migrated, persisted };
}

export function saveRecallCaseNote(
  recordId,
  payload = {},
  storage = getDefaultStorage(),
  nowIso = new Date().toISOString()
) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  if (!ENTRY_ID_RE.test(String(recordId || ''))) {
    throw new Error('Select a valid recall notice before saving local notes.');
  }

  const rawNote = typeof payload.note === 'string' ? payload.note : '';
  if (rawNote.length > MAX_EVIDENCE_NOTE_LENGTH) {
    throw new Error(`Evidence notes must be ${MAX_EVIDENCE_NOTE_LENGTH} characters or fewer.`);
  }

  const cleanedNote = sanitizePlainText(rawNote, { max: MAX_EVIDENCE_NOTE_LENGTH, multiline: true });
  const privacy = checkRecallPrivacyBoundary(cleanedNote);
  if (privacy.blocked) {
    throw new Error(
      `Cannot save note containing ${privacy.reasons.join(', ')}. Keep credentials and personal identifiers out of browser storage.`
    );
  }

  const { state } = loadRecallWorkspaceState(storage);
  const updatedState = {
    ...state,
    notesByRecord: {
      ...state.notesByRecord,
      [recordId]: {
        checklist: sanitizeChecklist(payload.checklist),
        note: cleanedNote,
        updatedAt: nowIso,
      },
    },
  };

  const { persisted } = saveRecallWorkspaceState(updatedState, storage);
  if (!persisted) {
    throw new Error('Storage leak guard blocked writing this workspace payload.');
  }
  return updatedState.notesByRecord[recordId];
}

export function deleteRecallCaseNote(recordId, storage = getDefaultStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  const { state } = loadRecallWorkspaceState(storage);
  const nextNotes = { ...state.notesByRecord };
  delete nextNotes[recordId];
  const updatedState = { ...state, notesByRecord: nextNotes };
  saveRecallWorkspaceState(updatedState, storage);
  return updatedState;
}

export function appendUserObservation(input, storage = getDefaultStorage(), nowIso = new Date().toISOString()) {
  const observation = createUserObservation(input, nowIso);
  const { state } = loadRecallWorkspaceState(storage);
  const updatedState = {
    ...state,
    observations: [observation, ...state.observations],
  };
  saveRecallWorkspaceState(updatedState, storage);
  return { observation, state: updatedState };
}

export function appendHumanReviewItem(input, storage = getDefaultStorage(), nowIso = new Date().toISOString()) {
  const reviewItem = createHumanReviewSubmission(input, nowIso);
  const { state } = loadRecallWorkspaceState(storage);
  const updatedState = {
    ...state,
    reviewItems: [reviewItem, ...state.reviewItems],
  };
  saveRecallWorkspaceState(updatedState, storage);
  return { reviewItem, state: updatedState };
}

export function recordHumanReviewDecision(
  reviewId,
  decisionInput,
  storage = getDefaultStorage(),
  nowIso = new Date().toISOString()
) {
  const { state } = loadRecallWorkspaceState(storage);
  const target = state.reviewItems.find((item) => item.reviewId === reviewId);
  if (!target) {
    throw new Error('Human review item not found.');
  }
  const updatedItem = transitionHumanReviewDecision(target, decisionInput, nowIso);
  const updatedState = {
    ...state,
    reviewItems: state.reviewItems.map((item) => (item.reviewId === reviewId ? updatedItem : item)),
  };
  saveRecallWorkspaceState(updatedState, storage);
  return { reviewItem: updatedItem, state: updatedState };
}

export function clearAllRecallWorkspaceData(storage = getDefaultStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  storage.removeItem(PRODUCT_RECALL_STORAGE_KEY);
  return createEmptyWorkspaceState();
}

export function exportRecallWorkspaceJson(storage = getDefaultStorage(), exportedAt = new Date().toISOString()) {
  const { state } = loadRecallWorkspaceState(storage);
  return JSON.stringify(
    {
      schemaVersion: 1,
      scope: 'civic-help-setu-product-recall-local-workspace',
      exportedAt,
      privacyNotice:
        'Device-local safety checklists, privacy-screened notes, separated unverified observations, and human-review audit logs. Contains no credentials or personal identity numbers.',
      data: state,
    },
    null,
    2
  );
}
