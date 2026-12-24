/**
 * Privacy-by-default, consent-gated local progress storage and sanitized JSON draft
 * export/import for Issue #3837: Medicine Price-Control and Essential Drug Availability
 * Source Comparison.
 *
 * - Default mode is memory-only (nothing persisted unless explicit device-local consent is given).
 * - When local consent is enabled, writes strictly through `safeStorageWrite` under allowlisted
 *   key `chs_medicine_price_control_progress_v1`.
 * - Rejects OTPs, passwords, Aadhaar, ABHA, PAN, phone, email, and clinical prompts before saving.
 * - Restoring a draft or saved progress against a changed official notification revision resets
 *   checklist ticks and comparison confirmation for re-verification.
 */

import { safeStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../../utils/safeContent.js';
import {
  BOARD_SCHEMA_VERSION,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  detectClinicalAdvicePrompt,
  scanSensitiveMedicineInput,
} from './medicinePriceModel.js';

export const MEDICINE_PRICE_STORAGE_KEY = 'chs_medicine_price_control_progress_v1';

export function createInitialProgress(notification = null) {
  return {
    schemaVersion: BOARD_SCHEMA_VERSION,
    consentGranted: false,
    notificationId: notification?.id || '',
    notificationRevision: notification?.revision || 1,
    effectiveFrom: notification?.effectiveFrom || '',
    jurisdictionLabel: notification?.jurisdictionLabel || '',
    stage: 'verify_label_and_batch',
    status: 'not_started',
    completedChecklistIds: [],
    notes: '',
    updatedAt: '',
  };
}

function getStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function sanitizeProgress(raw, fallbackNotification = null) {
  const base = createInitialProgress(fallbackNotification);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const completedChecklistIds = Array.isArray(raw.completedChecklistIds)
    ? raw.completedChecklistIds.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 30)
    : [];
  return {
    schemaVersion: BOARD_SCHEMA_VERSION,
    consentGranted: raw.consentGranted === true,
    notificationId: sanitizePlainText(String(raw.notificationId || base.notificationId), { max: 120, multiline: false }),
    notificationRevision: Number.isInteger(raw.notificationRevision) && raw.notificationRevision > 0 ? raw.notificationRevision : 1,
    effectiveFrom: sanitizePlainText(String(raw.effectiveFrom || ''), { max: 20, multiline: false }),
    jurisdictionLabel: sanitizePlainText(String(raw.jurisdictionLabel || base.jurisdictionLabel), { max: 160, multiline: false }),
    stage: JOURNEY_STAGES.includes(raw.stage) ? raw.stage : 'verify_label_and_batch',
    status: PROGRESS_STATUSES.includes(raw.status) ? raw.status : 'not_started',
    completedChecklistIds,
    notes: sanitizePlainText(String(raw.notes || ''), { max: 800, multiline: true }),
    updatedAt: sanitizePlainText(String(raw.updatedAt || ''), { max: 40, multiline: false }),
  };
}

export function readMedicinePriceProgress(storage = getStorage()) {
  if (!storage) return createInitialProgress();
  const raw = storage.getItem(MEDICINE_PRICE_STORAGE_KEY);
  if (!raw) return createInitialProgress();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved local medicine price-control progress is corrupted.');
  }
  return sanitizeProgress(parsed);
}

export function saveMedicinePriceProgress(entry, storage = getStorage()) {
  if (!storage) throw new Error('Browser storage is unavailable.');
  const sensitive = scanSensitiveMedicineInput(entry);
  if (!sensitive.safe) throw new Error(sensitive.message);
  const clinical = detectClinicalAdvicePrompt(entry);
  if (clinical.refused) throw new Error(clinical.notice);

  const sanitized = {
    ...sanitizeProgress(entry),
    updatedAt: new Date().toISOString(),
  };

  if (!sanitized.consentGranted) {
    storage.removeItem(MEDICINE_PRICE_STORAGE_KEY);
    return createInitialProgress();
  }

  const ok = safeStorageWrite(MEDICINE_PRICE_STORAGE_KEY, sanitized, storage);
  if (!ok) {
    throw new Error('Storage guard rejected saving progress. Remove any sensitive identifiers.');
  }
  return sanitized;
}

export function deleteMedicinePriceProgress(storage = getStorage()) {
  if (!storage) return;
  storage.removeItem(MEDICINE_PRICE_STORAGE_KEY);
}

export function exportMedicineDraftJson(progress, notification = null) {
  const safe = sanitizeProgress(progress, notification);
  return JSON.stringify(
    {
      schemaVersion: BOARD_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Sanitized local-only medicine price-control draft. Contains zero OTPs, passwords, or personal IDs.',
      notificationId: notification?.id || safe.notificationId,
      notificationRevision: notification?.revision || safe.notificationRevision,
      effectiveFrom: notification?.effectiveFrom || safe.effectiveFrom,
      progress: {
        stage: safe.stage,
        status: safe.status,
        completedChecklistIds: safe.completedChecklistIds,
        notes: safe.notes,
      },
    },
    null,
    2
  );
}

export function importMedicineDraftJson(rawText, currentNotification) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawText || ''));
  } catch {
    throw new Error('Draft file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== BOARD_SCHEMA_VERSION || !parsed.progress) {
    throw new Error('Unsupported or incomplete draft file schema.');
  }

  const sensitive = scanSensitiveMedicineInput(parsed.progress);
  if (!sensitive.safe) {
    throw new Error(sensitive.message);
  }
  const clinical = detectClinicalAdvicePrompt(parsed.progress);
  if (clinical.refused) {
    throw new Error(clinical.notice);
  }

  if (
    currentNotification &&
    parsed.notificationId &&
    parsed.notificationId !== currentNotification.id &&
    parsed.notificationId !== currentNotification.corrects
  ) {
    throw new Error('Draft file belongs to a different medicine notification.');
  }

  const sourceChanged = Boolean(
    currentNotification &&
      (parsed.notificationRevision !== currentNotification.revision ||
        parsed.effectiveFrom !== currentNotification.effectiveFrom ||
        parsed.notificationId === currentNotification.corrects)
  );

  const restored = sanitizeProgress(
    {
      ...parsed.progress,
      consentGranted: false,
      notificationId: currentNotification?.id || parsed.notificationId || '',
      notificationRevision: currentNotification?.revision || parsed.notificationRevision || 1,
      effectiveFrom: currentNotification?.effectiveFrom || parsed.effectiveFrom || '',
      completedChecklistIds: sourceChanged ? [] : parsed.progress.completedChecklistIds,
      stage: sourceChanged ? 'verify_label_and_batch' : parsed.progress.stage,
      status: sourceChanged ? 'not_started' : parsed.progress.status,
    },
    currentNotification
  );

  return {
    sourceChanged,
    progress: restored,
  };
}
