import { describe, expect, it } from 'vitest';
import {
  EARLY_INTERVENTION_RECORDS,
  SERVICE_STREAMS,
  VERIFICATION_STATUSES,
} from '../data/earlyInterventionDirectory.js';
import {
  getDirectoryTranslationCoverage,
  resolveDirectoryMessage,
} from '../data/earlyInterventionMessages.js';
import {
  DEFAULT_SOURCE_MAX_AGE_DAYS,
  buildCorrectionDraft,
  buildShareableEarlyInterventionUrl,
  checkPrivacyAndDiagnosticBoundary,
  evaluateChildSupportEligibility,
  evaluateRecordVerificationStatus,
  filterDirectoryEntries,
  getDirectoryJurisdictionOptions,
} from './earlyInterventionDirectoryService.js';
import {
  EARLY_INTERVENTION_NOTES_STORAGE_KEY,
  deleteAllCaregiverNotes,
  deleteCaregiverNote,
  exportCaregiverNotesJson,
  readAllCaregiverNotes,
  readCaregiverNote,
  saveCaregiverNote,
} from './earlyInterventionNotesStorage.js';

const NOW_FRESH = Date.parse('2026-12-01T00:00:00Z');

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('earlyInterventionDirectoryService (#3700)', () => {
  describe('structured provenance & stream separation', () => {
    it('stores issuingAuthority, HTTPS officialSourceUrl, jurisdiction, status, and verification dates on every record', () => {
      expect(EARLY_INTERVENTION_RECORDS.length).toBeGreaterThanOrEqual(8);
      for (const rec of EARLY_INTERVENTION_RECORDS) {
        expect(rec.issuingAuthority).toBeTruthy();
        expect(rec.officialSourceUrl).toMatch(/^https:\/\//);
        expect(rec.jurisdiction).toBeTruthy();
        expect(VERIFICATION_STATUSES).toContain(rec.status);
        expect(Object.values(SERVICE_STREAMS)).toContain(rec.stream);
        expect('publicationOrEffectiveDate' in rec).toBe(true);
        expect('lastVerifiedDate' in rec).toBe(true);
      }
    });

    it('clearly separates medical_care facilities from scheme_navigation rules', () => {
      const medical = filterDirectoryEntries(
        EARLY_INTERVENTION_RECORDS,
        { stream: SERVICE_STREAMS.MEDICAL_CARE },
        NOW_FRESH
      );
      const scheme = filterDirectoryEntries(
        EARLY_INTERVENTION_RECORDS,
        { stream: SERVICE_STREAMS.SCHEME_NAVIGATION },
        NOW_FRESH
      );

      expect(medical.length).toBeGreaterThan(0);
      expect(scheme.length).toBeGreaterThan(0);
      expect(medical.every((r) => r.stream === SERVICE_STREAMS.MEDICAL_CARE)).toBe(true);
      expect(scheme.every((r) => r.stream === SERVICE_STREAMS.SCHEME_NAVIGATION)).toBe(true);
    });
  });

  describe('stale sources and status labelling', () => {
    it('flags active records older than 180 days as stale and hides operational rules', () => {
      const staleRecord = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'up-lucknow-crc-early-intervention');
      const status = evaluateRecordVerificationStatus(staleRecord, NOW_FRESH);

      expect(status.effectiveStatus).toBe('active');
      expect(status.isStale).toBe(true);
      expect(status.sourceAgeDays).toBeGreaterThan(DEFAULT_SOURCE_MAX_AGE_DAYS);
      expect(status.canShowOperationalRules).toBe(false);
    });

    it('labels active fresh, paused, expired, unavailable, and awaiting_verification accurately', () => {
      const rbsk = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'national-rbsk-deic-framework');
      const paused = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'national-trust-disha-centre-paused');
      const expired = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'ka-bengaluru-campaign-expired');
      const unavailable = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'wb-kolkata-ddrc-unavailable');
      const pending = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'delhi-state-deic-directory-pending');

      expect(evaluateRecordVerificationStatus(rbsk, NOW_FRESH)).toMatchObject({
        effectiveStatus: 'active',
        isStale: false,
        canShowOperationalRules: true,
      });
      expect(evaluateRecordVerificationStatus(paused, NOW_FRESH)).toMatchObject({
        effectiveStatus: 'paused',
        canShowOperationalRules: true,
      });
      expect(evaluateRecordVerificationStatus(expired, NOW_FRESH)).toMatchObject({
        effectiveStatus: 'expired',
        canShowOperationalRules: false,
      });
      expect(evaluateRecordVerificationStatus(unavailable, NOW_FRESH)).toMatchObject({
        effectiveStatus: 'unavailable',
        canShowOperationalRules: false,
      });
      expect(evaluateRecordVerificationStatus(pending, NOW_FRESH)).toMatchObject({
        effectiveStatus: 'awaiting_verification',
        canShowOperationalRules: false,
      });
    });

    it('automatically marks an active record as expired once expiresAt passes', () => {
      const rbsk = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'national-rbsk-deic-framework');
      const timed = { ...rbsk, expiresAt: '2026-11-25' };
      const status = evaluateRecordVerificationStatus(timed, NOW_FRESH);
      expect(status.effectiveStatus).toBe('expired');
      expect(status.canShowOperationalRules).toBe(false);
    });
  });

  describe('jurisdiction filtering & informational eligibility evaluation', () => {
    it('filters national + state + district entries accurately for a chosen state and district', () => {
      const mhMumbai = filterDirectoryEntries(
        EARLY_INTERVENTION_RECORDS,
        { state: 'Maharashtra', district: 'Mumbai' },
        NOW_FRESH
      );
      expect(mhMumbai.some((r) => r.id === 'mh-ayjnihhd-mumbai')).toBe(true);
      expect(mhMumbai.some((r) => r.id === 'national-rbsk-deic-framework')).toBe(true);
      expect(mhMumbai.some((r) => r.id === 'tn-niepmd-chennai')).toBe(false);

      const options = getDirectoryJurisdictionOptions(EARLY_INTERVENTION_RECORDS, 'Maharashtra');
      expect(options.districts).toContain('Mumbai');
      expect(options.states).toContain('Tamil Nadu');
    });

    it('evaluates informational age and jurisdiction rules without claiming diagnosis or screening', () => {
      const deic = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'national-rbsk-deic-framework');
      const samagra = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'national-samagra-shiksha-cwsn');
      const tnInstitute = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'tn-niepmd-chennai');
      const stale = EARLY_INTERVENTION_RECORDS.find((r) => r.id === 'up-lucknow-crc-early-intervention');

      const matchDeic = evaluateChildSupportEligibility(deic, { ageYears: '4', state: 'Tamil Nadu' }, NOW_FRESH);
      expect(matchDeic.status).toBe('matches_published_scope');
      expect(matchDeic.isDiagnosisOrScreening).toBe(false);

      const tooYoungSamagra = evaluateChildSupportEligibility(samagra, { ageYears: '1', state: 'Tamil Nadu' }, NOW_FRESH);
      expect(tooYoungSamagra.status).toBe('outside_age_range');

      const wrongState = evaluateChildSupportEligibility(tnInstitute, { ageYears: '4', state: 'Maharashtra' }, NOW_FRESH);
      expect(wrongState.status).toBe('outside_jurisdiction');

      const staleCheck = evaluateChildSupportEligibility(stale, { ageYears: '4', state: 'Uttar Pradesh' }, NOW_FRESH);
      expect(staleCheck.status).toBe('cannot_evaluate');
      expect(staleCheck.reasonCode).toBe('stale_source');
    });
  });

  describe('privacy boundaries, shareable URLs, and caregiver note storage', () => {
    it('blocks Aadhaar, phone numbers, UDID numbers, child names, and medical diagnosis terms', () => {
      expect(checkPrivacyAndDiagnosticBoundary('1234 5678 9012').blocked).toBe(true);
      expect(checkPrivacyAndDiagnosticBoundary('Call 9876543210').blocked).toBe(true);
      expect(checkPrivacyAndDiagnosticBoundary('UDID No: MH1234567890').blocked).toBe(true);
      expect(checkPrivacyAndDiagnosticBoundary('Child name is Aarav').blocked).toBe(true);
      expect(checkPrivacyAndDiagnosticBoundary('Diagnosed with autism spectrum disorder, IQ score 65').blocked).toBe(true);
      expect(checkPrivacyAndDiagnosticBoundary('Check DEIC OPD timings on Monday morning').blocked).toBe(false);
    });

    it('omits ageYears, privateNotes, and sensitive search text from shareable URLs', () => {
      const { urlPath, omitted } = buildShareableEarlyInterventionUrl('/early-intervention-directory', {
        stream: SERVICE_STREAMS.MEDICAL_CARE,
        state: 'Maharashtra',
        district: 'Mumbai',
        ageYears: '4',
        hasPrivateNotes: true,
        query: '9876543210',
      });

      expect(urlPath).toContain('stream=medical_care');
      expect(urlPath).toContain('state=Maharashtra');
      expect(urlPath).toContain('district=Mumbai');
      expect(urlPath).not.toContain('ageYears');
      expect(urlPath).not.toContain('9876543210');
      expect(omitted).toEqual(expect.arrayContaining(['search', 'ageYears', 'privateNotes']));
    });

    it('saves, exports, and deletes caregiver notes locally while rejecting PII', () => {
      const storage = createMemoryStorage();
      expect(() =>
        saveCaregiverNote('national-rbsk-deic-framework', { note: 'Child name is Kabir, phone 9876543210' }, storage)
      ).toThrow(/Cannot save note/);

      saveCaregiverNote(
        'national-rbsk-deic-framework',
        {
          checklist: { confirm_status_and_hours: true },
          note: 'Confirm Monday DEIC speech desk hours.',
        },
        storage,
        '2026-12-01T10:00:00Z'
      );

      expect(readCaregiverNote('national-rbsk-deic-framework', storage).note).toBe(
        'Confirm Monday DEIC speech desk hours.'
      );
      const exported = JSON.parse(exportCaregiverNotesJson(storage, '2026-12-01T10:05:00Z'));
      expect(exported.entries['national-rbsk-deic-framework'].note).toBe(
        'Confirm Monday DEIC speech desk hours.'
      );

      deleteCaregiverNote('national-rbsk-deic-framework', storage);
      expect(readAllCaregiverNotes(storage)).toEqual({});
      expect(storage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY)).toBeNull();

      saveCaregiverNote('national-udid-swavlamban-navigation', { note: 'Check CMO board days.' }, storage);
      deleteAllCaregiverNotes(storage);
      expect(storage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY)).toBeNull();
    });
  });

  describe('translation fallback and correction draft validation', () => {
    it('falls back transparently to English when an Indian language translation key is missing', () => {
      const hiTitle = resolveDirectoryMessage('hi', 'page.title');
      expect(hiTitle.usedFallback).toBe(false);
      expect(hiTitle.text).not.toBe('');

      const bnFallback = resolveDirectoryMessage('bn', 'notes.exportJson');
      expect(bnFallback.usedFallback).toBe(true);
      expect(bnFallback.resolvedLang).toBe('en');
      expect(bnFallback.text).toBe('Export notes (JSON)');

      expect(getDirectoryTranslationCoverage('en').isComplete).toBe(true);
      expect(getDirectoryTranslationCoverage('bn').isComplete).toBe(false);
    });

    it('validates correction drafts and rejects non-HTTPS URLs or PII', () => {
      const rec = EARLY_INTERVENTION_RECORDS[0];
      const bad = buildCorrectionDraft(rec, {
        proposedChange: 'short',
        officialSourceUrl: 'http://insecure.example.com',
        sourceDate: 'invalid',
      });
      expect(bad.ok).toBe(false);
      expect(bad.errors.proposedChange).toBeTruthy();
      expect(bad.errors.officialSourceUrl).toBeTruthy();
      expect(bad.errors.sourceDate).toBeTruthy();

      const good = buildCorrectionDraft(rec, {
        proposedChange: 'Updated DEIC OPD schedule verified from state NHM circular.',
        officialSourceUrl: 'https://rbsk.mohfw.gov.in/',
        sourceDate: '2026-11-25',
      });
      expect(good.ok).toBe(true);
      expect(good.draft.recordId).toBe(rec.id);
    });
  });
});
