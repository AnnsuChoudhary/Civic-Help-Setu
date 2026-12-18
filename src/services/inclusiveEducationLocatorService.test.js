import { describe, expect, it } from 'vitest';
import {
  buildShareableLocatorUrl,
  evaluateEligibilityAndReferral,
  evaluateSourceFreshness,
  filterFacilities,
  getJurisdictionCoverageSummary,
  hasForbiddenChildOrPiiData,
  listFacilityDistricts,
  listFacilityStates,
  parseLocatorSearchParams,
  validateCorrectionSubmission,
} from './inclusiveEducationLocatorService.js';
import {
  deleteAllPrepNotes,
  deletePrepNote,
  exportPrepNotesJson,
  INCLUSIVE_EDU_NOTES_STORAGE_KEY,
  readPrepNotesMap,
  savePrepNote,
} from './inclusiveEducationLocatorStorage.js';
import {
  getLocatorLanguageStatus,
  translateLocatorMessage,
} from '../data/inclusiveEducationLocatorMessages.js';
import { LOCATOR_STATUSES } from '../data/inclusiveEducationLocatorData.js';

const NOW_MS = new Date('2026-12-18T00:00:00.000Z').getTime();

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('inclusiveEducationLocatorService (#3699)', () => {
  describe('jurisdiction filtering and coverage gaps', () => {
    it('filters facilities by state, district, category, ageBand, and accessibility', () => {
      const states = listFacilityStates();
      expect(states).toContain('Telangana');
      expect(listFacilityDistricts('Telangana')).toEqual(['Hyderabad']);

      const niepidOnly = filterFacilities(
        { state: 'Telangana', district: 'Hyderabad', category: 'early_intervention', requireWheelchair: true },
        undefined,
        NOW_MS
      );
      expect(niepidOnly).toHaveLength(1);
      expect(niepidOnly[0].id).toBe('telangana-hyderabad-niepid');
      expect(niepidOnly[0].effectiveStatus).toBe(LOCATOR_STATUSES.ACTIVE);

      const emptyResult = filterFacilities({ state: 'Goa' }, undefined, NOW_MS);
      expect(emptyResult).toHaveLength(0);
    });

    it('summarizes active, paused, expired, awaiting_verification, and uncovered states transparently', () => {
      const summary = getJurisdictionCoverageSummary(undefined, NOW_MS);
      expect(summary.totalStatesAndUts).toBe(36);
      expect(summary.activeVerifiedCount).toBeGreaterThanOrEqual(4);
      expect(summary.pausedCount).toBeGreaterThanOrEqual(1);
      expect(summary.staleOrExpiredCount).toBeGreaterThanOrEqual(1);
      expect(summary.awaitingVerificationCount).toBeGreaterThanOrEqual(1);
      expect(summary.unavailableGapCount).toBeGreaterThanOrEqual(1);
      expect(summary.uncoveredStates).toContain('Goa');
    });
  });

  describe('eligibility rules and referral routes', () => {
    it('returns national and matching state rules without inventing guarantees', () => {
      const delhiEval = evaluateEligibilityAndReferral({ state: 'Delhi', ageBand: 'primary' }, undefined, NOW_MS);
      expect(delhiEval.rules.some((r) => r.id === 'samagra-shiksha-ie-cwsn')).toBe(true);
      expect(delhiEval.rules.some((r) => r.id === 'delhi-doe-ie-branch')).toBe(true);
      expect(delhiEval.rules.some((r) => r.id === 'tn-inclusive-education-state')).toBe(false);
      expect(delhiEval.nonGuaranteeNotice).toMatch(/never guarantees/i);
    });

    it('flags expired or awaiting_verification state rules transparently', () => {
      const upEval = evaluateEligibilityAndReferral({ state: 'Uttar Pradesh' }, undefined, NOW_MS);
      const upRule = upEval.rules.find((r) => r.id === 'up-samagra-shiksha-cwsn');
      expect(upRule.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);
      expect(upEval.staleOrPendingCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('stale source evaluation', () => {
    it('marks sources older than 180 days as expired and undated active sources as awaiting_verification', () => {
      const stale = evaluateSourceFreshness('2025-11-10', LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(stale.isStale).toBe(true);
      expect(stale.effectiveStatus).toBe(LOCATOR_STATUSES.EXPIRED);
      expect(stale.reason).toBe('stale_over_180_days');

      const undated = evaluateSourceFreshness(null, LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(undated.isStale).toBe(true);
      expect(undated.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);

      const fresh = evaluateSourceFreshness('2026-12-10', LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(fresh.isStale).toBe(false);
      expect(fresh.effectiveStatus).toBe(LOCATOR_STATUSES.ACTIVE);

      const paused = evaluateSourceFreshness('2026-09-01', LOCATOR_STATUSES.PAUSED, NOW_MS);
      expect(paused.effectiveStatus).toBe(LOCATOR_STATUSES.PAUSED);
    });
  });

  describe('privacy boundaries and local storage controls', () => {
    it('detects child records, clinical diagnoses, and personal identifiers', () => {
      expect(hasForbiddenChildOrPiiData('child name: Aarav Sharma')).toBe(true);
      expect(hasForbiddenChildOrPiiData('UDID No 123456')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Admission number 2026-88')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Aadhaar 1234 5678 9012')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Call 9876543210')).toBe(true);
      expect(hasForbiddenChildOrPiiData('parent@example.com')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Confirm ground floor ramp at BRC')).toBe(false);
    });

    it('omits private notes and PII queries from shareable URLs and sanitizes untrusted URL params', () => {
      const safeUrl = buildShareableLocatorUrl({
        state: 'Delhi',
        district: 'South Delhi',
        query: '9876543210',
        privateNotes: true,
      });
      expect(safeUrl.path).toBe('/inclusive-education-locator?state=Delhi&district=South+Delhi');
      expect(safeUrl.path).not.toContain('9876543210');
      expect(safeUrl.path).not.toContain('privateNotes');
      expect(safeUrl.omitted).toHaveLength(2);

      const parsed = parseLocatorSearchParams(
        new URLSearchParams('state=InvalidState&q=child%20name%20Riya&status=active')
      );
      expect(parsed.state).toBe('all');
      expect(parsed.query).toBe('');
      expect(parsed.status).toBe('active');
    });

    it('saves, exports, rejects PII, and deletes device-only preparation notes', () => {
      const storage = createMemoryStorage();
      expect(() =>
        savePrepNote('general-prep', { notes: 'Student name: Rohan, UDID no 9988' }, storage)
      ).toThrow(/cannot include/i);

      const saved = savePrepNote(
        'general-prep',
        { visitDate: '2026-12-22', completed: { referral_path: true }, notes: 'Ask BRC about ramp.' },
        storage
      );
      expect(saved.notes).toBe('Ask BRC about ramp.');
      expect(readPrepNotesMap(storage)['general-prep'].completed.referral_path).toBe(true);

      const exported = JSON.parse(exportPrepNotesJson(storage));
      expect(exported.entries['general-prep'].notes).toBe('Ask BRC about ramp.');

      deletePrepNote('general-prep', storage);
      expect(storage.getItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY)).toBeNull();

      savePrepNote('telangana-hyderabad-niepid', { notes: 'Check portal hours.' }, storage);
      deleteAllPrepNotes(storage);
      expect(readPrepNotesMap(storage)).toEqual({});
    });
  });

  describe('correction validation and multilingual fallback', () => {
    it('validates official source URLs, future dates, honeypot, and PII in corrections', () => {
      const invalid = validateCorrectionSubmission(
        {
          facilityId: 'coverage-gap',
          state: 'Bihar',
          district: 'Patna',
          correctionType: 'source_update',
          proposedChange: 'Call 9876543210 for BRC ramp.',
          officialSourceUrl: 'http://insecure.example.com',
          sourceDate: '2099-01-01',
        },
        '2026-12-18'
      );
      expect(invalid.length).toBeGreaterThanOrEqual(3);

      const validGap = validateCorrectionSubmission(
        {
          facilityId: 'coverage-gap',
          state: 'Bihar',
          district: 'Patna',
          correctionType: 'coverage_gap',
          proposedChange: 'District BRC inclusive education list not yet published online.',
          officialSourceUrl: '',
          sourceDate: '',
          sourceUnavailableConfirmed: true,
        },
        '2026-12-18'
      );
      expect(validGap).toEqual([]);

      const validOfficial = validateCorrectionSubmission(
        {
          facilityId: 'delhi-south-doe-ie-branch',
          state: 'Delhi',
          district: 'South Delhi',
          correctionType: 'source_update',
          proposedChange: 'Updated DoE Inclusive Education Branch circular published.',
          officialSourceUrl: 'https://edudel.nic.in/circular-2026.pdf',
          sourceDate: '2026-12-01',
        },
        '2026-12-18'
      );
      expect(validOfficial).toEqual([]);
    });

    it('provides translation-ready content with explicit fallback when translation is unavailable', () => {
      expect(translateLocatorMessage('hi', 'filters.state').isFallback).toBe(false);
      const bnPartial = translateLocatorMessage('bn', 'notes.heading');
      expect(bnPartial.isFallback).toBe(true);
      expect(bnPartial.resolvedLanguage).toBe('en');

      const hiStatus = getLocatorLanguageStatus('hi');
      expect(hiStatus.usesFallback).toBe(true);
      expect(hiStatus.fallbackBanner).toMatch(/English|अंग्रेज़ी/);

      const enStatus = getLocatorLanguageStatus('en');
      expect(enStatus.usesFallback).toBe(false);
      expect(enStatus.coveragePercent).toBe(100);
    });
  });
});
