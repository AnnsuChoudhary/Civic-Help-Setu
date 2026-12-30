import { redactDraftObject } from './privacy.js';
import {
  ALLOWED_CORRIDOR_TYPES,
  ALLOWED_HAZARD_ANSWERS,
  ALLOWED_ISSUE_TYPES,
  ALLOWED_LOG_STATUSES,
  ALLOWED_WATER_DEPTHS,
  isValidClockTime,
  isValidIsoDate,
} from './schema.js';

export const STORAGE_KEY = 'chs_urban_flooding_grievance_guide_v1';

const EMPTY_DRAFT = Object.freeze({
  consentGiven: false,
  stateId: 'IN',
  issueType: 'blocked_drain',
  corridorType: 'municipal_ward',
  waterDepth: 'ankle',
  electricalHazard: 'no',
  activeTriggers: [],
  checkedIds: [],
  evidenceLog: [],
});

let memoryDraft = null;

function getSafeStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probeKey = `${STORAGE_KEY}__probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeLogEntry(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const safe = redactDraftObject(raw);
  if (!isValidIsoDate(safe.incidentDate)) return null;
  return {
    id:
      typeof safe.id === 'string' && safe.id.trim()
        ? safe.id.trim().slice(0, 48)
        : `local-${index + 1}`,
    dataKind: safe.dataKind === 'illustrative_demo' ? 'illustrative_demo' : 'user_local_draft',
    incidentDate: safe.incidentDate,
    incidentTime: isValidClockTime(safe.incidentTime) ? safe.incidentTime : '',
    issueType: ALLOWED_ISSUE_TYPES.includes(safe.issueType) ? safe.issueType : 'blocked_drain',
    corridorType: ALLOWED_CORRIDOR_TYPES.includes(safe.corridorType)
      ? safe.corridorType
      : 'municipal_ward',
    waterDepth: ALLOWED_WATER_DEPTHS.includes(safe.waterDepth) ? safe.waterDepth : 'unknown',
    electricalHazard: ALLOWED_HAZARD_ANSWERS.includes(safe.electricalHazard)
      ? safe.electricalHazard
      : 'unsure',
    localityTag: typeof safe.localityTag === 'string' ? safe.localityTag.slice(0, 80) : '',
    agencyLabel: typeof safe.agencyLabel === 'string' ? safe.agencyLabel.slice(0, 120) : '',
    summary: typeof safe.summary === 'string' ? safe.summary.slice(0, 500) : '',
    status: ALLOWED_LOG_STATUSES.includes(safe.status) ? safe.status : 'draft',
    isRepeat: Boolean(safe.isRepeat),
  };
}

function normalizeDraft(raw) {
  if (!raw || typeof raw !== 'object') return getInitialDraftState();
  const safe = redactDraftObject(raw);
  const checkedIds = Array.isArray(safe.checkedIds)
    ? safe.checkedIds.filter((id) => typeof id === 'string' && id.length <= 64).slice(0, 30)
    : [];
  const activeTriggers = Array.isArray(safe.activeTriggers)
    ? safe.activeTriggers.filter((id) => typeof id === 'string' && id.length <= 64).slice(0, 10)
    : [];
  const evidenceLog = Array.isArray(safe.evidenceLog)
    ? safe.evidenceLog
        .slice(0, 50)
        .map((entry, idx) => normalizeLogEntry(entry, idx))
        .filter(Boolean)
    : [];

  return {
    consentGiven: Boolean(safe.consentGiven),
    stateId: typeof safe.stateId === 'string' ? safe.stateId : 'IN',
    issueType: ALLOWED_ISSUE_TYPES.includes(safe.issueType) ? safe.issueType : 'blocked_drain',
    corridorType: ALLOWED_CORRIDOR_TYPES.includes(safe.corridorType)
      ? safe.corridorType
      : 'municipal_ward',
    waterDepth: ALLOWED_WATER_DEPTHS.includes(safe.waterDepth) ? safe.waterDepth : 'ankle',
    electricalHazard: ALLOWED_HAZARD_ANSWERS.includes(safe.electricalHazard)
      ? safe.electricalHazard
      : 'no',
    activeTriggers,
    checkedIds,
    evidenceLog,
  };
}

export function getInitialDraftState() {
  return {
    ...EMPTY_DRAFT,
    activeTriggers: [],
    checkedIds: [],
    evidenceLog: [],
  };
}

export function loadDraftState() {
  const storage = getSafeStorage();
  if (!storage) {
    return {
      draft: memoryDraft ? normalizeDraft(memoryDraft) : getInitialDraftState(),
      storageMode: 'memory',
      persisted: Boolean(memoryDraft?.consentGiven),
    };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { draft: getInitialDraftState(), storageMode: 'localStorage', persisted: false };
    }
    const parsed = JSON.parse(raw);
    const normalized = normalizeDraft(parsed);
    if (!normalized.consentGiven) {
      storage.removeItem(STORAGE_KEY);
      return { draft: getInitialDraftState(), storageMode: 'localStorage', persisted: false };
    }
    return { draft: normalized, storageMode: 'localStorage', persisted: true };
  } catch {
    return { draft: getInitialDraftState(), storageMode: 'memory', persisted: false };
  }
}

export function saveDraftState(nextDraft) {
  const normalized = normalizeDraft(nextDraft);
  if (!normalized.consentGiven) {
    return {
      ok: false,
      saved: false,
      reason: 'Consent required before saving any draft or evidence log to browser storage.',
      storageMode: getSafeStorage() ? 'localStorage' : 'memory',
      draft: getInitialDraftState(),
    };
  }
  const storage = getSafeStorage();
  if (!storage) {
    memoryDraft = normalized;
    return {
      ok: true,
      saved: true,
      storageMode: 'memory',
      draft: normalized,
    };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    memoryDraft = null;
    return {
      ok: true,
      saved: true,
      storageMode: 'localStorage',
      draft: normalized,
    };
  } catch {
    memoryDraft = normalized;
    return {
      ok: true,
      saved: true,
      storageMode: 'memory',
      draft: normalized,
    };
  }
}

export function withdrawConsentAndClearStorage() {
  memoryDraft = null;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore deletion errors in restricted environments
    }
  }
  return {
    ok: true,
    storageMode: storage ? 'localStorage' : 'memory',
    draft: getInitialDraftState(),
  };
}
