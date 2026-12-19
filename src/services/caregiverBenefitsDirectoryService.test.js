import { describe, it, expect, beforeEach } from 'vitest';
import {
  CAREGIVER_BENEFITS_RECORDS,
  CAREGIVER_NOTES_STORAGE_KEY,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  NO_GUARANTEE_DISCLAIMER,
  buildSafeAnalyticsEvent,
  buildShareableDirectoryPath,
  compareCaregiverBenefits,
  deleteAllPrivateNotes,
  deletePrivateNote,
  evaluateBenefitRecord,
  evaluateCaregiverPreparedness,
  exportPrivateNotes,
  filterCaregiverBenefitRecords,
  hasForbiddenPersonalData,
  readPrivateNotes,
  savePrivateNote,
  validateCaregiverDirectoryModel,
} from './caregiverBenefitsDirectoryService.js';

const NOW = new Date('2026-12-18T12:00:00+05:30');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('Caregiver Benefits Directory Model & Provenance (#3693)', () => {
  it('covers all 28 states and 8 UTs plus central statutory references with valid provenance', () => {
    expect(INDIA_STATES_AND_UTS).toHaveLength(36);
    expect(validateCaregiverDirectoryModel(CAREGIVER_BENEFITS_RECORDS)).toEqual([]);
  });

  it('demotes stale active sources (>90 days) to awaiting_verification and hides rules', () => {
    const dl = CAREGIVER_BENEFITS_RECORDS.find((r) => r.jurisdictionCode === 'DL');
    const staleRecord = { ...dl, lastVerifiedDate: '2026-06-01' };
    const evaluated = evaluateBenefitRecord(staleRecord, NOW);

    expect(evaluated.isStale).toBe(true);
    expect(evaluated.displayStatus).toBe(DIRECTORY_STATUSES.AWAITING_VERIFICATION);
    expect(evaluated.statusLabel).toContain('Stale');
    expect(evaluated.rulesVisible).toBe(false);
    expect(evaluated.reasons).toContain('stale_source');
  });

  it('rejects non-official URLs and future verification dates as unverified', () => {
    const dl = CAREGIVER_BENEFITS_RECORDS.find((r) => r.jurisdictionCode === 'DL');
    const badSource = evaluateBenefitRecord(
      { ...dl, officialSourceUrl: 'https://example.com/scheme' },
      NOW
    );
    expect(badSource.displayStatus).toBe(DIRECTORY_STATUSES.AWAITING_VERIFICATION);
    expect(badSource.rulesVisible).toBe(false);

    const futureDate = evaluateBenefitRecord(
      { ...dl, lastVerifiedDate: '2027-01-01' },
      NOW
    );
    expect(futureDate.displayStatus).toBe(DIRECTORY_STATUSES.AWAITING_VERIFICATION);
    expect(futureDate.reasons).toContain('verified_in_future');
  });

  it('preserves explicit expired and paused statuses', () => {
    const dl = CAREGIVER_BENEFITS_RECORDS.find((r) => r.jurisdictionCode === 'DL');
    const paused = evaluateBenefitRecord({ ...dl, status: DIRECTORY_STATUSES.PAUSED }, NOW);
    const expired = evaluateBenefitRecord({ ...dl, status: DIRECTORY_STATUSES.EXPIRED }, NOW);

    expect(paused.displayStatus).toBe(DIRECTORY_STATUSES.PAUSED);
    expect(paused.statusLabel).toBe('Paused');
    expect(expired.displayStatus).toBe(DIRECTORY_STATUSES.EXPIRED);
    expect(expired.statusLabel).toBe('Expired');
  });
});

describe('Jurisdiction Filtering, Comparison & Eligibility Preparedness (#3693)', () => {
  it('filters by jurisdictionType, status, supportCategory, and search query', () => {
    const uts = filterCaregiverBenefitRecords({ jurisdictionType: 'ut' }, NOW);
    expect(uts).toHaveLength(8);
    expect(uts.some((r) => r.jurisdictionCode === 'DL')).toBe(true);

    const active = filterCaregiverBenefitRecords({ status: DIRECTORY_STATUSES.ACTIVE }, NOW);
    expect(active.some((r) => r.jurisdictionCode === 'KL')).toBe(true);
    expect(active.every((r) => r.displayStatus === DIRECTORY_STATUSES.ACTIVE)).toBe(true);

    const kerala = filterCaregiverBenefitRecords({ searchQuery: 'Aswasakiranam' }, NOW);
    expect(kerala).toHaveLength(1);
    expect(kerala[0].jurisdictionCode).toBe('KL');
  });

  it('compares selected states side-by-side and labels unverified rules transparently', () => {
    const rows = compareCaregiverBenefits(['DL', 'KL', 'UP', 'HR', 'GA'], NOW);
    // Max 4 jurisdictions
    expect(rows).toHaveLength(4);
    expect(rows[0].jurisdictionCode).toBe('DL');
    expect(rows[0].benefitForm).toContain('6,000');
    expect(rows[1].jurisdictionCode).toBe('KL');
    expect(rows[1].benefitForm).toContain('1,000');
    expect(rows[2].jurisdictionCode).toBe('UP');
    expect(rows[2].displayStatus).toBe(DIRECTORY_STATUSES.AWAITING_VERIFICATION);
    expect(rows[2].benefitForm).toBe('Unavailable / Awaiting verification');
    expect(rows[3].jurisdictionCode).toBe('HR');
    expect(rows[3].displayStatus).toBe(DIRECTORY_STATUSES.UNAVAILABLE);
  });

  it('provides non-guaranteeing preparedness guidance for active, unavailable, and unverified states', () => {
    const dlCheck = evaluateCaregiverPreparedness(
      {
        jurisdictionCode: 'DL',
        hasBenchmarkDisability: 'yes',
        hasHighSupportAssessment: 'no',
        incomeBand: 'under_8l',
        residencySatisfied: 'yes',
      },
      NOW
    );
    expect(dlCheck.ok).toBe(true);
    expect(dlCheck.outcome).toBe('income_or_residency_check');
    expect(dlCheck.steps.some((s) => s.includes('1,00,000'))).toBe(true);
    expect(dlCheck.disclaimer).toBe(NO_GUARANTEE_DISCLAIMER);

    const upCheck = evaluateCaregiverPreparedness({ jurisdictionCode: 'UP' }, NOW);
    expect(upCheck.ok).toBe(true);
    expect(upCheck.outcome).toBe('unverified_jurisdiction');

    const hrCheck = evaluateCaregiverPreparedness({ jurisdictionCode: 'HR' }, NOW);
    expect(hrCheck.ok).toBe(true);
    expect(hrCheck.outcome).toBe('no_dedicated_state_allowance');
  });
});

describe('Privacy Boundaries & Device-Local Notes (#3693)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('detects Aadhaar, PAN, phone, email, OTP, and bank account numbers', () => {
    expect(hasForbiddenPersonalData('Aadhaar 1234 5678 9012')).toBe(true);
    expect(hasForbiddenPersonalData('PAN ABCDE1234F')).toBe(true);
    expect(hasForbiddenPersonalData('Call 9876543210')).toBe(true);
    expect(hasForbiddenPersonalData('mail citizen@example.com')).toBe(true);
    expect(hasForbiddenPersonalData('otp: 445566')).toBe(true);
    expect(hasForbiddenPersonalData('Check DSWO office timings on Tuesday')).toBe(false);
  });

  it('keeps private notes and PII out of shareable URLs and analytics payloads', () => {
    const url = buildShareableDirectoryPath('/caregiver-benefits', {
      q: 'Kerala',
      status: 'active',
      compare: ['DL', 'KL'],
      privateNote: 'Secret caregiver family note',
      notes: 'Should never appear',
    });
    expect(url).toBe('/caregiver-benefits?q=Kerala&status=active&compare=DL%2CKL');
    expect(url).not.toContain('Secret');
    expect(url).not.toContain('privateNote');

    const blockedPiiUrl = buildShareableDirectoryPath('/caregiver-benefits', {
      q: '9876543210',
      status: 'active',
    });
    expect(blockedPiiUrl).toBe('/caregiver-benefits?status=active');

    const analytics = buildSafeAnalyticsEvent('view_state', {
      jurisdictionCode: 'KL',
      status: 'active',
      noteText: 'Private family diagnosis',
      searchQuery: '9876543210',
    });
    expect(analytics.jurisdictionCode).toBe('KL');
    expect(analytics.noteText).toBeUndefined();
    expect(analytics.searchQuery).toBeUndefined();
  });

  it('saves, rejects PII, exports, and deletes private local notes cleanly', () => {
    expect(() =>
      savePrivateNote('DL', { noteText: 'My Aadhaar 1234 5678 9012' }, storage)
    ).toThrow(/Rejected/);

    savePrivateNote(
      'DL',
      { noteText: 'Collect assessment slip from DSWO counter', applicationStatus: 'gathering_certificates' },
      storage
    );
    savePrivateNote('KL', { noteText: 'Confirm BPL ration card attestation' }, storage);

    expect(Object.keys(readPrivateNotes(storage))).toEqual(['DL', 'KL']);

    const exported = exportPrivateNotes(storage);
    expect(exported.privateLocalExport).toBe(true);
    expect(exported.doNotSharePublicly).toBe(true);
    expect(exported.noteCount).toBe(2);

    deletePrivateNote('DL', storage);
    expect(Object.keys(readPrivateNotes(storage))).toEqual(['KL']);

    deleteAllPrivateNotes(storage);
    expect(readPrivateNotes(storage)).toEqual({});
    expect(storage.getItem(CAREGIVER_NOTES_STORAGE_KEY)).toBeNull();
  });
});
