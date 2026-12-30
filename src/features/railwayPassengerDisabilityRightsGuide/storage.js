import { redactDraftObject } from './privacy.js';
import {
  ALLOWED_BOOKING_STATES,
  ALLOWED_DISRUPTION_REASONS,
  ALLOWED_FOLLOW_UP_STAGES,
  ALLOWED_JURISDICTIONS,
  ALLOWED_RAIL_CLASSES,
  ALLOWED_TICKET_CHANNELS,
  isValidIsoDate,
} from './schema.js';

export const STORAGE_KEY = 'chs_railway_disability_refund_rights_v1';

const EMPTY_DRAFT = Object.freeze({
  consentGiven: false,
  jurisdiction: 'indian_railways_national',
  ticketChannel: 'e_ticket',
  journeyDate: '',
  stationNote: '',
  needs: ['wheelchair', 'step_free_access'],
  travellingWithEscort: false,
  concessionCategoryId: 'orthopaedic_with_escort',
  bookingState: 'confirmed',
  disruptionReason: 'normal_cancel',
  railClass: 'SL',
  hoursBeforeDeparture: '24',
  farePaidInr: '',
  passengerCount: '1',
  isConcessionalTicket: false,
  checkedIds: [],
  followUps: [],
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

function normalizeFollowUps(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((item) => item && typeof item === 'object')
    .slice(0, 40)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 40) : `fu-${idx + 1}`,
      title: typeof item.title === 'string' ? item.title.slice(0, 140) : '',
      stage: ALLOWED_FOLLOW_UP_STAGES.includes(item.stage) ? item.stage : 'planned',
      date: isValidIsoDate(item.date) ? item.date : '',
      nextActionDate: isValidIsoDate(item.nextActionDate) ? item.nextActionDate : '',
      note: typeof item.note === 'string' ? item.note.slice(0, 300) : '',
    }))
    .filter((item) => item.title && item.date);
}

function normalizeDraft(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_DRAFT, needs: [...EMPTY_DRAFT.needs], checkedIds: [], followUps: [] };
  }
  const safe = redactDraftObject(raw);
  return {
    consentGiven: Boolean(safe.consentGiven),
    jurisdiction: ALLOWED_JURISDICTIONS.includes(safe.jurisdiction)
      ? safe.jurisdiction
      : 'indian_railways_national',
    ticketChannel: ALLOWED_TICKET_CHANNELS.includes(safe.ticketChannel)
      ? safe.ticketChannel
      : 'e_ticket',
    journeyDate: isValidIsoDate(safe.journeyDate) ? safe.journeyDate : '',
    stationNote: typeof safe.stationNote === 'string' ? safe.stationNote.slice(0, 100) : '',
    needs: Array.isArray(safe.needs)
      ? safe.needs.filter((item) => typeof item === 'string' && item.length <= 40).slice(0, 10)
      : [...EMPTY_DRAFT.needs],
    travellingWithEscort: Boolean(safe.travellingWithEscort),
    concessionCategoryId:
      typeof safe.concessionCategoryId === 'string' ? safe.concessionCategoryId.slice(0, 60) : 'orthopaedic_with_escort',
    bookingState: ALLOWED_BOOKING_STATES.includes(safe.bookingState) ? safe.bookingState : 'confirmed',
    disruptionReason: ALLOWED_DISRUPTION_REASONS.includes(safe.disruptionReason)
      ? safe.disruptionReason
      : 'normal_cancel',
    railClass: ALLOWED_RAIL_CLASSES.includes(safe.railClass) ? safe.railClass : 'SL',
    hoursBeforeDeparture:
      typeof safe.hoursBeforeDeparture === 'string' || typeof safe.hoursBeforeDeparture === 'number'
        ? String(safe.hoursBeforeDeparture).slice(0, 10)
        : '24',
    farePaidInr:
      typeof safe.farePaidInr === 'string' || typeof safe.farePaidInr === 'number'
        ? String(safe.farePaidInr).slice(0, 10)
        : '',
    passengerCount:
      typeof safe.passengerCount === 'string' || typeof safe.passengerCount === 'number'
        ? String(safe.passengerCount).slice(0, 4)
        : '1',
    isConcessionalTicket: Boolean(safe.isConcessionalTicket),
    checkedIds: Array.isArray(safe.checkedIds)
      ? safe.checkedIds.filter((item) => typeof item === 'string' && item.length <= 64).slice(0, 20)
      : [],
    followUps: normalizeFollowUps(safe.followUps),
  };
}

export function getInitialDraftState() {
  return { ...EMPTY_DRAFT, needs: [...EMPTY_DRAFT.needs], checkedIds: [], followUps: [] };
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
    const normalized = normalizeDraft(JSON.parse(raw));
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
      reason: 'Consent required before saving drafts locally in this browser.',
      storageMode: getSafeStorage() ? 'localStorage' : 'memory',
      draft: getInitialDraftState(),
    };
  }
  const storage = getSafeStorage();
  if (!storage) {
    memoryDraft = normalized;
    return { ok: true, saved: true, storageMode: 'memory', draft: normalized };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    memoryDraft = null;
    return { ok: true, saved: true, storageMode: 'localStorage', draft: normalized };
  } catch {
    memoryDraft = normalized;
    return { ok: true, saved: true, storageMode: 'memory', draft: normalized };
  }
}

export function withdrawConsentAndClearStorage() {
  memoryDraft = null;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore delete error in restricted browser contexts
    }
  }
  return {
    ok: true,
    storageMode: storage ? 'localStorage' : 'memory',
    draft: getInitialDraftState(),
  };
}
