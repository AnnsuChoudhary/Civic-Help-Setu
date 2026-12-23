import { describe, expect, it } from 'vitest';
import {
  buildShareableLocatorUrl,
  enrichFacilityWithFreshness,
  enrichRuleWithFreshness,
  evaluateEligibilityAndReferral,
  evaluateSourceFreshness,
  filterFacilities,
  getJurisdictionCoverageSummary,
  hasForbiddenChildOrPiiData,
  isOfficialHttpsUrl,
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
import {
  INCLUSIVE_EDUCATION_FACILITIES,
  INCLUSIVE_EDUCATION_SCHEME_RULES,
  LOCATOR_STATUSES,
} from '../data/inclusiveEducationLocatorData.js';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';

const NOW_MS = new Date('2026-12-23T12:00:00.000Z').getTime();

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('inclusiveEducationLocatorService (#3699, #3719)', () => {
  describe('jurisdiction filtering and coverage gaps', () => {
    it('filters facilities by state, district, category, ageBand, and accessibility', () => {
      const states = listFacilityStates();
      expect(states).toContain('Telangana');
      expect(states).toContain('Uttarakhand');
      expect(listFacilityDistricts('Telangana')).toEqual(['Hyderabad']);
      expect(listFacilityDistricts('Uttarakhand')).toEqual(['Dehradun', 'Haridwar']);

      const niepidOnly = filterFacilities(
        { state: 'Telangana', district: 'Hyderabad', category: 'early_intervention', ageBand: 'primary' },
        undefined,
        NOW_MS
      );
      expect(niepidOnly).toHaveLength(1);
      expect(niepidOnly[0].id).toBe('telangana-hyderabad-niepid');
      expect(niepidOnly[0].effectiveStatus).toBe(LOCATOR_STATUSES.ACTIVE);

      // Bundled data never guesses building-level wheelchair accessibility
      const rampRequired = filterFacilities({ requireWheelchair: true }, undefined, NOW_MS);
      expect(rampRequired).toHaveLength(0);

      const haridwarRooms = filterFacilities({ state: 'Uttarakhand', district: 'Haridwar' }, undefined, NOW_MS);
      expect(haridwarRooms).toHaveLength(6);
      expect(haridwarRooms.every((r) => r.effectiveStatus === LOCATOR_STATUSES.AWAITING_VERIFICATION)).toBe(true);

      const emptyResult = filterFacilities({ state: 'Goa' }, undefined, NOW_MS);
      expect(emptyResult).toHaveLength(0);
    });

    it('summarizes active, awaiting_verification, synthetic paused/expired/unavailable, and uncovered states transparently', () => {
      const summary = getJurisdictionCoverageSummary(undefined, NOW_MS);
      expect(summary.totalStatesAndUts).toBe(36);
      expect(summary.activeVerifiedCount).toBe(9);
      expect(summary.awaitingVerificationCount).toBe(7);
      expect(summary.partialOnlyStates).toEqual(['Delhi']);
      expect(summary.coveredDistrictsCount).toBe(11);
      expect(summary.uncoveredStates).toContain('Goa');

      const baseFacility = INCLUSIVE_EDUCATION_FACILITIES[0];
      const syntheticSummary = getJurisdictionCoverageSummary(
        [
          baseFacility,
          { ...baseFacility, id: 'syn-paused', status: LOCATOR_STATUSES.PAUSED },
          { ...baseFacility, id: 'syn-expired', verificationDate: '2025-01-01' },
          { ...baseFacility, id: 'syn-unavail', status: LOCATOR_STATUSES.UNAVAILABLE },
          { ...baseFacility, id: 'syn-pending', status: LOCATOR_STATUSES.AWAITING_VERIFICATION },
        ],
        NOW_MS
      );
      expect(syntheticSummary.activeVerifiedCount).toBe(1);
      expect(syntheticSummary.pausedCount).toBe(1);
      expect(syntheticSummary.staleOrExpiredCount).toBe(1);
      expect(syntheticSummary.unavailableGapCount).toBe(1);
      expect(syntheticSummary.awaitingVerificationCount).toBe(1);
    });
  });

  describe('eligibility rules and referral routes', () => {
    it('returns national, state, and district-scoped rules without inventing guarantees', () => {
      const delhiEval = evaluateEligibilityAndReferral({ state: 'Delhi', ageBand: 'primary' }, undefined, NOW_MS);
      expect(delhiEval.rules.some((r) => r.id === 'samagra-shiksha-ie-cwsn')).toBe(true);
      expect(delhiEval.rules.some((r) => r.id === 'delhi-doe-ie-branch')).toBe(true);
      expect(delhiEval.rules.some((r) => r.id === 'tn-inclusive-education-state')).toBe(false);
      expect(delhiEval.nonGuaranteeNotice).toMatch(/never guarantees/i);

      const tnKanniyakumari = evaluateEligibilityAndReferral(
        { state: 'Tamil Nadu', district: 'Kanniyakumari' },
        undefined,
        NOW_MS
      );
      expect(tnKanniyakumari.rules.some((r) => r.id === 'tn-inclusive-education-state')).toBe(true);

      const tnMadurai = evaluateEligibilityAndReferral(
        { state: 'Tamil Nadu', district: 'Madurai' },
        undefined,
        NOW_MS
      );
      expect(tnMadurai.rules.some((r) => r.id === 'tn-inclusive-education-state')).toBe(false);
    });

    it('flags awaiting_verification state and district rules transparently', () => {
      const delhiEval = evaluateEligibilityAndReferral({ state: 'Delhi' }, undefined, NOW_MS);
      const delhiRule = delhiEval.rules.find((r) => r.id === 'delhi-doe-ie-branch');
      expect(delhiRule.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);
      expect(delhiEval.staleOrPendingCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('stale source evaluation and official provenance', () => {
    it('marks sources >180 days as expired and rejects missing, future, or unofficial sources', () => {
      const stale = evaluateSourceFreshness('2025-11-10', LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(stale.isStale).toBe(true);
      expect(stale.effectiveStatus).toBe(LOCATOR_STATUSES.EXPIRED);
      expect(stale.canShowOperationalDetails).toBe(false);
      expect(stale.reason).toBe('stale_over_180_days');

      const undated = evaluateSourceFreshness(null, LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(undated.isStale).toBe(true);
      expect(undated.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);
      expect(undated.canShowOperationalDetails).toBe(false);

      const future = evaluateSourceFreshness('2026-12-24', LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(future.isStale).toBe(true);
      expect(future.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);
      expect(future.reason).toBe('future_verification_date');

      const fresh = evaluateSourceFreshness('2026-12-23', LOCATOR_STATUSES.ACTIVE, NOW_MS);
      expect(fresh.isStale).toBe(false);
      expect(fresh.effectiveStatus).toBe(LOCATOR_STATUSES.ACTIVE);
      expect(fresh.canShowOperationalDetails).toBe(true);

      const paused = evaluateSourceFreshness('2026-12-01', LOCATOR_STATUSES.PAUSED, NOW_MS);
      expect(paused.effectiveStatus).toBe(LOCATOR_STATUSES.PAUSED);
      expect(paused.canShowOperationalDetails).toBe(false);

      expect(isOfficialHttpsUrl('https://samagra.education.gov.in.example.org/')).toBe(false);
      expect(isOfficialHttpsUrl('https://user:pass@edudel.nic.in/')).toBe(false);

      const badUrlFacility = enrichFacilityWithFreshness(
        { ...INCLUSIVE_EDUCATION_FACILITIES[0], officialSourceUrl: 'https://niepid.nic.in.example.org/' },
        NOW_MS
      );
      expect(badUrlFacility.effectiveStatus).toBe(LOCATOR_STATUSES.UNAVAILABLE);
      expect(badUrlFacility.officialSourceUrl).toBeNull();
      expect(badUrlFacility.canShowOperationalDetails).toBe(false);

      const missingAuthRule = enrichRuleWithFreshness(
        { ...INCLUSIVE_EDUCATION_SCHEME_RULES[0], issuingAuthority: '' },
        NOW_MS
      );
      expect(missingAuthRule.effectiveStatus).toBe(LOCATOR_STATUSES.AWAITING_VERIFICATION);
      expect(missingAuthRule.canShowOperationalDetails).toBe(false);
    });

    it('keeps every bundled facility and scheme rule grounded with valid jurisdictions and official HTTPS URLs', () => {
      const seenFacilityIds = new Set();
      for (const f of INCLUSIVE_EDUCATION_FACILITIES) {
        expect(seenFacilityIds.has(f.id)).toBe(false);
        seenFacilityIds.add(f.id);
        expect(INDIAN_STATES_AND_UTS).toContain(f.jurisdiction.state);
        expect(isOfficialHttpsUrl(f.officialSourceUrl)).toBe(true);
        if (f.districtSourceUrl) expect(isOfficialHttpsUrl(f.districtSourceUrl)).toBe(true);
      }

      const seenRuleIds = new Set();
      for (const r of INCLUSIVE_EDUCATION_SCHEME_RULES) {
        expect(seenRuleIds.has(r.id)).toBe(false);
        seenRuleIds.add(r.id);
        expect(isOfficialHttpsUrl(r.officialSourceUrl)).toBe(true);
      }
    });
  });

  describe('privacy boundaries and local storage controls', () => {
    it('detects child records, clinical diagnoses, and personal identifiers', () => {
      expect(hasForbiddenChildOrPiiData('child name: Aarav Sharma')).toBe(true);
      expect(hasForbiddenChildOrPiiData('UDID No 123456')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Admission number 2026-88')).toBe(true);
      expect(hasForbiddenChildOrPiiData('DOB 2018-05-10')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Aadhaar 1234 5678 9012')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Call 9876543210')).toBe(true);
      expect(hasForbiddenChildOrPiiData('parent@example.com')).toBe(true);
      expect(hasForbiddenChildOrPiiData('Confirm ground floor ramp at BRC')).toBe(false);
    });

    it('omits free-text search, unlisted strings, and private notes from shareable URLs and sanitizes params', () => {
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

      const privateText = 'private family history';
      const arbitraryUrl = buildShareableLocatorUrl({
        state: privateText,
        district: privateText,
        category: privateText,
        query: privateText,
      });
      expect(arbitraryUrl.path).toBe('/inclusive-education-locator');
      expect(arbitraryUrl.omitted).toHaveLength(4);

      const parsed = parseLocatorSearchParams(
        new URLSearchParams('state=InvalidState&district=ArbitraryDistrict&q=child%20name%20Riya&status=active')
      );
      expect(parsed.state).toBe('all');
      expect(parsed.district).toBe('all');
      expect(parsed.query).toBe('');
      expect(parsed.status).toBe('active');
    });

    it('saves, exports, rejects PII, and deletes device-only preparation notes', () => {
      const storage = createMemoryStorage();
      expect(() =>
        savePrepNote('general-prep', { notes: 'Student name: Rohan, UDID no 9988' }, storage)
      ).toThrow(/cannot include/i);
      expect(() => savePrepNote('general-prep', { notes: 'safe' }, null)).toThrow(/unavailable/i);

      const saved = savePrepNote(
        'general-prep',
        { visitDate: '2026-12-23', completed: { referral_path: true }, notes: 'Ask BRC about ramp.' },
        storage
      );
      expect(saved.notes).toBe('Ask BRC about ramp.');
      expect(readPrepNotesMap(storage)['general-prep'].completed.referral_path).toBe(true);

      const exported = JSON.parse(exportPrepNotesJson(storage));
      expect(exported.entries['general-prep'].notes).toBe('Ask BRC about ramp.');
      expect(exported.privacyNotice).toMatch(/unencrypted/i);

      deletePrepNote('general-prep', storage);
      expect(storage.getItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY)).toBeNull();

      savePrepNote('telangana-hyderabad-niepid', { notes: 'Check portal hours.' }, storage);
      deleteAllPrepNotes(storage);
      expect(readPrepNotesMap(storage)).toEqual({});
    });
  });

  describe('correction validation and multilingual fallback', () => {
    it('validates official source URLs, future dates, facilityId, honeypot, and PII in corrections', () => {
      const invalid = validateCorrectionSubmission(
        {
          facilityId: '<bad>',
          state: 'Bihar',
          district: 'Patna',
          correctionType: 'source_update',
          proposedChange: 'Call 9876543210 for BRC ramp.',
          officialSourceUrl: 'http://insecure.example.com',
          sourceDate: '2099-01-01',
          website_trap: 'spam',
        },
        '2026-12-23'
      );
      expect(invalid.length).toBeGreaterThanOrEqual(4);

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
        '2026-12-23'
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
        '2026-12-23'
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
