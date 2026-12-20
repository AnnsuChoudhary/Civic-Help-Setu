import { describe, it, expect, beforeEach } from 'vitest';
import {
  BULK_ITEM_CATEGORIES,
  LOCALITY_BULK_WASTE_CONFIGS,
} from '../data/bulkWasteLocalities.js';
import {
  BOOKING_STATUSES,
  BULK_WASTE_STORAGE_KEY,
  ITEM_RULE_STATUS,
  SERVICE_AVAILABILITY,
  buildBulkWasteChecklist,
  buildMissedPickupFollowUpText,
  clearBulkWasteState,
  computeChecklistSummary,
  createBookingRecord,
  evaluateItemEligibility,
  evaluateRuleFreshness,
  formatPrintableChecklistText,
  hasForbiddenBulkWastePII,
  loadBulkWasteState,
  redactBulkWastePII,
  resolveLocalityGuide,
  saveBulkWasteState,
  transitionBookingStatus,
  validateBookingInput,
  validateCustomLocalityConfig,
} from './bulkWastePickupService.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('bulkWastePickupService — locality resolution & never-guess rules', () => {
  it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[BULK_WASTE_STORAGE_KEY]).toBeTruthy();
    expect(STORAGE_INVENTORY_ALLOWLIST[BULK_WASTE_STORAGE_KEY].consentRequired).toBe(true);
    expect(STORAGE_INVENTORY_ALLOWLIST[BULK_WASTE_STORAGE_KEY].storageType).toBe('localStorage');
  });

  it('marks unconfirmed and unavailable localities as unconfirmed without guessing fees', () => {
    const bbmp = LOCALITY_BULK_WASTE_CONFIGS.find((c) => c.id === 'bengaluru-bbmp-unconfirmed');
    const unavailable = LOCALITY_BULK_WASTE_CONFIGS.find((c) => c.id === 'non-notified-unavailable');

    const bbmpGuide = resolveLocalityGuide(bbmp, new Date('2026-12-18T00:00:00Z'));
    expect(bbmpGuide.serviceStatus).toBe(SERVICE_AVAILABILITY.UNCONFIRMED);
    expect(bbmpGuide.isConfirmedService).toBe(false);
    expect(bbmpGuide.chargesConfirmed).toBe(false);
    expect(bbmpGuide.chargesSummary).toContain('Charges unconfirmed');
    expect(bbmpGuide.bookingMethods).toEqual([]);
    expect(bbmpGuide.itemEvaluations.every((e) => e.status === ITEM_RULE_STATUS.UNCONFIRMED)).toBe(true);

    const unavailableGuide = resolveLocalityGuide(unavailable, new Date('2026-12-18T00:00:00Z'));
    expect(unavailableGuide.serviceStatus).toBe(SERVICE_AVAILABILITY.UNAVAILABLE);
    expect(unavailableGuide.isConfirmedService).toBe(false);
    expect(unavailableGuide.unconfirmedNotice).toContain('unavailable or unconfirmed');
  });

  it('rejects available locality configuration without official .gov.in or .nic.in source URL', () => {
    const bad = validateCustomLocalityConfig(
      {
        localityName: 'Test Ward 12',
        authorityName: 'Municipal Office',
        serviceStatus: SERVICE_AVAILABILITY.AVAILABLE,
        sourceUrl: 'https://unofficial-blog.example.com/waste',
        lastVerified: '2026-12-18',
        bookingChannel: 'Ward Portal',
      },
      '2026-12-18'
    );
    expect(bad.ok).toBe(false);
    expect(bad.errors.some((e) => e.includes('.gov.in or .nic.in'))).toBe(true);
  });

  it('accepts valid verified custom locality and preserves blank charges as unconfirmed', () => {
    const res = validateCustomLocalityConfig(
      {
        localityName: 'Pune PMC — Ward 7',
        authorityName: 'Pune Municipal Corporation SWM',
        serviceStatus: SERVICE_AVAILABILITY.AVAILABLE,
        sourceUrl: 'https://pmc.gov.in/bulk-waste',
        lastVerified: '2026-12-18',
        bookingChannel: 'PMC Portal',
        chargesSummary: '',
        itemStatuses: {
          furniture: { status: ITEM_RULE_STATUS.ACCEPTED, ruleText: 'Accepted with prior token.' },
        },
      },
      '2026-12-18'
    );
    expect(res.ok).toBe(true);
    const guide = resolveLocalityGuide(res.config, new Date('2026-12-18T00:00:00Z'));
    expect(guide.isConfirmedService).toBe(true);
    expect(guide.chargesConfirmed).toBe(false);
    expect(guide.chargesSummary).toContain('Charges unconfirmed');
    const furnitureEval = evaluateItemEligibility(res.config, 'furniture');
    expect(furnitureEval.status).toBe(ITEM_RULE_STATUS.ACCEPTED);
    const ewasteEval = evaluateItemEligibility(res.config, 'ewaste');
    expect(ewasteEval.status).toBe(ITEM_RULE_STATUS.UNCONFIRMED);
  });

  it('evaluates freshness states accurately', () => {
    const ref = new Date('2026-12-18T00:00:00Z');
    expect(evaluateRuleFreshness('2026-12-10', ref).state).toBe('fresh');
    expect(evaluateRuleFreshness('2026-10-10', ref).state).toBe('aging');
    expect(evaluateRuleFreshness('2026-01-01', ref).state).toBe('stale');
    expect(evaluateRuleFreshness('2027-01-01', ref).state).toBe('future-dated');
    expect(evaluateRuleFreshness(null, ref).state).toBe('unknown');
  });
});

describe('bulkWastePickupService — privacy & validation', () => {
  it('detects and redacts sensitive PII patterns', () => {
    expect(hasForbiddenBulkWastePII('Call me at 9876543210')).toBe(true);
    expect(hasForbiddenBulkWastePII('Aadhaar 1234 5678 9012')).toBe(true);
    expect(hasForbiddenBulkWastePII('PAN ABCDE1234F')).toBe(true);
    expect(hasForbiddenBulkWastePII('user@example.com')).toBe(true);
    expect(hasForbiddenBulkWastePII('Wooden sofa kept inside gate')).toBe(false);

    const redacted = redactBulkWastePII('Contact 9876543210 or user@example.com <script>alert(1)</script>');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('user@example.com');
    expect(redacted).not.toContain('<script>');
  });

  it('validates booking inputs including safety acknowledgement and PII rejection', () => {
    const invalid = validateBookingInput(
      {
        localityName: '',
        bookingReference: 'x',
        scheduledDate: '2026-12-10',
        itemCategories: [],
        safetyAcknowledged: false,
        notes: 'Phone 9876543210',
      },
      '2026-12-18'
    );
    expect(invalid.ok).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(5);
  });
});

describe('bulkWastePickupService — booking & missed-pickup state transitions', () => {
  let baseBooking;

  beforeEach(() => {
    const created = createBookingRecord(
      {
        localityId: 'illustrative-verified-template',
        localityName: 'Sample Verified Locality',
        bookingReference: 'BW-2026-0041',
        scheduledDate: '2026-12-20',
        channel: 'Official Municipal Portal',
        itemCategories: ['furniture'],
        notes: 'Sofa stored inside property gate.',
        safetyAcknowledged: true,
      },
      { now: '2026-12-18T10:00:00.000Z', todayIso: '2026-12-18' }
    );
    expect(created.ok).toBe(true);
    baseBooking = created.booking;
  });

  it('supports booked -> missed -> follow_up_filed -> rescheduled -> collected lifecycle', () => {
    const missed = transitionBookingStatus(baseBooking, BOOKING_STATUSES.MISSED, {
      missedReason: 'Collection vehicle did not arrive in slot window.',
      now: '2026-12-20T18:00:00.000Z',
    });
    expect(missed.ok).toBe(true);
    expect(missed.booking.status).toBe(BOOKING_STATUSES.MISSED);

    const followUp = transitionBookingStatus(missed.booking, BOOKING_STATUSES.FOLLOW_UP_FILED, {
      followUpReference: 'GRV-2026-990',
      note: 'Submitted follow-up on official grievance portal.',
      now: '2026-12-21T09:00:00.000Z',
    });
    expect(followUp.ok).toBe(true);
    expect(followUp.booking.followUpReference).toBe('GRV-2026-990');

    const followUpText = buildMissedPickupFollowUpText(followUp.booking, {
      authorityName: 'Municipal SWM Office',
      sourceUrl: 'https://mohua.gov.in/',
    });
    expect(followUpText).toContain('BW-2026-0041');
    expect(followUpText).toContain('GRV-2026-990');
    expect(followUpText).toContain('off footpaths and emergency access routes');

    const rescheduled = transitionBookingStatus(followUp.booking, BOOKING_STATUSES.RESCHEDULED, {
      rescheduledDate: '2026-12-22',
      now: '2026-12-21T12:00:00.000Z',
    });
    expect(rescheduled.ok).toBe(true);
    expect(rescheduled.booking.scheduledDate).toBe('2026-12-22');

    const collected = transitionBookingStatus(rescheduled.booking, BOOKING_STATUSES.COLLECTED, {
      note: 'Items collected by municipal vehicle.',
      now: '2026-12-22T10:30:00.000Z',
    });
    expect(collected.ok).toBe(true);
    expect(collected.booking.status).toBe(BOOKING_STATUSES.COLLECTED);
    expect(collected.booking.history).toHaveLength(5);
  });

  it('rejects invalid state transitions and missing required transition fields', () => {
    const badEscalate = transitionBookingStatus(baseBooking, BOOKING_STATUSES.ESCALATED);
    expect(badEscalate.ok).toBe(false);
    expect(badEscalate.errors[0]).toContain('Cannot transition');

    const missingReason = transitionBookingStatus(baseBooking, BOOKING_STATUSES.MISSED, {});
    expect(missingReason.ok).toBe(false);

    const collected = transitionBookingStatus(baseBooking, BOOKING_STATUSES.COLLECTED);
    expect(collected.ok).toBe(true);
    const reopen = transitionBookingStatus(collected.booking, BOOKING_STATUSES.MISSED, {
      missedReason: 'Cannot reopen',
    });
    expect(reopen.ok).toBe(false);
  });
});

describe('bulkWastePickupService — checklist, print formatting & storage failure states', () => {
  it('builds checklist, computes progress, and formats printable summary', () => {
    const guide = resolveLocalityGuide(LOCALITY_BULK_WASTE_CONFIGS[0]);
    const list = buildBulkWasteChecklist(guide, {
      'verify-locality-rules': true,
      'no-footpath-obstruction': true,
    });
    const summary = computeChecklistSummary(list);
    expect(summary.total).toBe(6);
    expect(summary.completed).toBe(2);
    expect(summary.mandatoryRemaining).toBe(3);

    const text = formatPrintableChecklistText({ localityGuide: guide, checklist: list, bookings: [] });
    expect(text).toContain('NEVER leave items on footpaths, drains, or emergency access routes');
    expect(text).toContain('[x] Safety pledge');
    expect(BULK_ITEM_CATEGORIES.length).toBe(6);
  });

  it('persists, reloads, clears, and handles unavailable or malformed storage gracefully', () => {
    const storage = createMemoryStorage();
    const saveOk = saveBulkWasteState(
      {
        selectedLocalityId: 'bengaluru-bbmp-unconfirmed',
        customLocalities: [],
        checkedMap: { 'no-footpath-obstruction': true },
        bookings: [],
      },
      storage
    );
    expect(saveOk.ok).toBe(true);

    const loaded = loadBulkWasteState(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.state.checkedMap['no-footpath-obstruction']).toBe(true);

    const cleared = clearBulkWasteState(storage);
    expect(cleared.ok).toBe(true);
    expect(loadBulkWasteState(storage).state.checkedMap).toEqual({});

    // Corrupted JSON failure state
    const badStorage = createMemoryStorage({ [BULK_WASTE_STORAGE_KEY]: '{bad-json' });
    const badLoaded = loadBulkWasteState(badStorage);
    expect(badLoaded.ok).toBe(false);
    expect(badLoaded.error).toContain('Could not read');

    // Unavailable storage failure state
    expect(saveBulkWasteState({ checkedMap: {} }, null).ok).toBe(false);
    expect(loadBulkWasteState(null).ok).toBe(false);

    // PII rejection on save
    const piiSave = saveBulkWasteState(
      { checkedMap: {}, bookings: [{ bookingReference: 'REF-1', notes: '9876543210' }] },
      storage
    );
    expect(piiSave.ok).toBe(false);
    expect(piiSave.error).toContain('Save blocked');
  });
});
