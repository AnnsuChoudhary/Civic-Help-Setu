/**
 * Consent-gated, leak-guarded browser-local storage for the
 * Government School Transfer Certificate Delay and Escalation Guide (#6093).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_school_tc_delay_escalation_v1`.
 * - Persists ONLY after explicit user consent.
 * - Uses `safeStorageWrite` and blocks prohibited sensitive data before write.
 * - Zero network transmission; supports export, reset, and consent-withdrawal purge.
 */

import { safeStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { scanFieldsForSensitiveData, redactSensitiveText } from './privacy.js';

export const TC_ESCALATION_STORAGE_KEY = 'chs_school_tc_delay_escalation_v1';

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function createEmptyDraftState() {
  return {
    consentGranted: false,
    version: 1,
    updatedAt: '',
    form: {
      schoolName: '',
      schoolManagementType: '',
      state: 'All India / Not selected',
      board: 'state_board',
      gradeStage: 'elementary_1_8',
      destinationSchoolOrState: '',
      requestReason: 'TC issuance delayed after written request',
      requestDate: '',
      followUpDate: '',
      acknowledgementHint: '',
      officialProcedureUrl: '',
    },
    checked: {},
    timeline: [],
    notes: '',
  };
}

export function readTcDraft(customStorage) {
  const store = resolveStorage(customStorage);
  if (!store) return { available: false, found: false, state: createEmptyDraftState() };
  try {
    const raw = store.getItem(TC_ESCALATION_STORAGE_KEY);
    if (!raw) return { available: true, found: false, state: createEmptyDraftState() };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { available: true, found: false, state: createEmptyDraftState() };
    }
    const base = createEmptyDraftState();
    return {
      available: true,
      found: true,
      state: {
        ...base,
        consentGranted: parsed.consentGranted === true,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        form: {
          ...base.form,
          ...(parsed.form && typeof parsed.form === 'object' ? parsed.form : {}),
        },
        checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
        timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
        notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      },
    };
  } catch {
    return { available: true, found: false, state: createEmptyDraftState() };
  }
}

export function saveTcDraft(payload = {}, customStorage) {
  const store = resolveStorage(customStorage);
  if (!store) {
    return { ok: false, error: 'Browser storage is unavailable on this device. Use Download instead.' };
  }
  if (payload.consentGranted !== true) {
    return { ok: false, error: 'Enable local storage consent before saving a draft on this device.' };
  }

  const formIssues = scanFieldsForSensitiveData(payload.form || {});
  const noteIssues = scanFieldsForSensitiveData({ notes: payload.notes || '' });
  const timelineIssues = (Array.isArray(payload.timeline) ? payload.timeline : []).flatMap((entry) =>
    Object.values(scanFieldsForSensitiveData({ text: entry?.text || '' })).flat()
  );

  const allIssueCount =
    Object.keys(formIssues).length + Object.keys(noteIssues).length + timelineIssues.length;

  if (allIssueCount > 0) {
    return {
      ok: false,
      error:
        'Draft blocked to protect privacy. Remove sensitive details (Aadhaar, PAN, OTP, password, bank details, phone, email, or student ID) before saving.',
    };
  }

  const record = {
    version: 1,
    consentGranted: true,
    updatedAt: new Date().toISOString(),
    form: payload.form || {},
    checked: payload.checked || {},
    timeline: (Array.isArray(payload.timeline) ? payload.timeline : []).map((entry) => ({
      id: entry.id,
      date: entry.date,
      channel: entry.channel,
      text: entry.text,
      recordOrigin: 'user_note',
      officialStatusConfirmed: false,
    })),
    notes: payload.notes || '',
  };

  const ok = safeStorageWrite(TC_ESCALATION_STORAGE_KEY, record, store);
  if (!ok) {
    return { ok: false, error: 'Could not save draft locally due to storage policy or privacy leak guard.' };
  }
  return { ok: true, record };
}

export function clearTcDraft(customStorage) {
  const store = resolveStorage(customStorage);
  if (!store) return false;
  try {
    store.removeItem(TC_ESCALATION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportSanitizedDraftJson(state = {}) {
  const sanitized = {
    exportedAt: new Date().toISOString(),
    platform: 'Civic Help Setu (Independent Civic-Information Platform)',
    warning:
      'Contains user-entered preparation notes only. User notes are NOT official government case status.',
    form: Object.fromEntries(
      Object.entries(state.form || {}).map(([k, v]) => [k, redactSensitiveText(v)])
    ),
    checked: state.checked || {},
    timeline: (Array.isArray(state.timeline) ? state.timeline : []).map((entry) => ({
      date: entry.date,
      channel: entry.channel,
      text: redactSensitiveText(entry.text),
      recordOrigin: 'user_note',
      officialStatusConfirmed: false,
    })),
    notes: redactSensitiveText(state.notes || ''),
  };
  return JSON.stringify(sanitized, null, 2);
}
