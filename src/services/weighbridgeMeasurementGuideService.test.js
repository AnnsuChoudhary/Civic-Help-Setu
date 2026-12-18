import { describe, it, expect } from 'vitest';
import {
  INSTRUMENT_SETTINGS,
  INSTRUMENT_VERIFICATION_CHECKS,
  OFFICIAL_METROLOGY_SOURCES,
  SAFE_OBSERVATION_CHECKLIST,
  STATE_METROLOGY_CHANNELS,
  WEIGHBRIDGE_DRAFTS_STORAGE_KEY,
  WEIGHBRIDGE_GUIDE_PROVENANCE,
  buildNeutralComplaintSummary,
  buildSubmissionSteps,
  clearAllObservationDrafts,
  deleteObservationDraft,
  detectAccusatoryLanguage,
  detectSensitivePII,
  filterMetrologyChannels,
  loadObservationDrafts,
  reframeToNeutralText,
  saveObservationDraft,
  validateObservationInput,
} from './weighbridgeMeasurementGuideService.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

const FIXED_DATE = new Date('2026-12-18T10:00:00.000Z');

describe('weighbridgeMeasurementGuideService (#3612)', () => {
  it('exposes official sources, jurisdiction, and verification date without fabricating fees or deadlines', () => {
    expect(WEIGHBRIDGE_GUIDE_PROVENANCE.lastVerified).toBe('2026-12-18');
    expect(WEIGHBRIDGE_GUIDE_PROVENANCE.jurisdiction).toContain('India');
    expect(OFFICIAL_METROLOGY_SOURCES.length).toBeGreaterThanOrEqual(3);
    for (const src of OFFICIAL_METROLOGY_SOURCES) {
      expect(src.url).toMatch(/^https:\/\/.+\.gov\.in/);
      expect(src.lastVerified).toBe('2026-12-18');
      expect(src.verificationStatus).toBe('verified');
    }

    for (const channel of STATE_METROLOGY_CHANNELS) {
      expect(channel.lastVerified).toBe('2026-12-18');
      expect(channel.feeGuidance.toLowerCase()).toContain('unknown');
      expect(channel.deadlineGuidance.toLowerCase()).toContain('unknown');
      expect(channel.localContactGuidance.toLowerCase()).toContain('unverified');
    }
  });

  it('includes safe observation checklist and non-tampering / non-confrontation rules', () => {
    expect(SAFE_OBSERVATION_CHECKLIST.length).toBeGreaterThanOrEqual(5);
    const combined = SAFE_OBSERVATION_CHECKLIST.map((c) => c.label.toLowerCase()).join(' ');
    expect(combined).toContain('tamper');
    expect(combined).toContain('estimate');
    expect(combined).toContain('personal');

    expect(INSTRUMENT_VERIFICATION_CHECKS.length).toBeGreaterThanOrEqual(5);
    expect(INSTRUMENT_SETTINGS.map((s) => s.id)).toEqual([
      'public_weighbridge',
      'market_retail_scale',
      'market_bulk_platform',
    ]);
  });

  it('filters state channels and builds setting-specific submission steps', () => {
    expect(filterMetrologyChannels('Maharashtra')).toHaveLength(1);
    expect(filterMetrologyChannels('zzzz-nonexistent')).toHaveLength(0);

    const weighbridgeSteps = buildSubmissionSteps('MH', 'public_weighbridge');
    const marketSteps = buildSubmissionSteps('DL', 'market_retail_scale');
    expect(weighbridgeSteps.some((s) => s.detail.includes('https://grievances.maharashtra.gov.in'))).toBe(true);
    expect(marketSteps.some((s) => s.title.includes('Municipal Market'))).toBe(true);
  });

  it('detects sensitive PII and blocks validation when PII or future dates are supplied', () => {
    expect(detectSensitivePII('Call 9876543210 or email citizen@example.com')).toEqual([
      'email address',
      'phone number',
    ]);
    expect(detectSensitivePII('Aadhaar 1234 5678 9012 and PAN ABCDE1234F')).toEqual([
      'Aadhaar-like 12-digit number',
      'PAN number',
    ]);

    const futureCheck = validateObservationInput(
      {
        stateCode: 'MH',
        instrumentSetting: 'public_weighbridge',
        observationDate: '2026-12-25',
        facilityLocation: 'Highway Weighbridge North',
        certificateStatus: 'not_visible_unknown',
        observationDetails: 'Display screen was turned away from public viewing area.',
      },
      FIXED_DATE
    );
    expect(futureCheck.valid).toBe(false);
    expect(futureCheck.fieldErrors.observationDate).toContain('future');

    const piiCheck = validateObservationInput(
      {
        stateCode: 'MH',
        instrumentSetting: 'market_retail_scale',
        observationDate: '2026-12-18',
        facilityLocation: 'Municipal Market Block A',
        certificateStatus: 'not_visible_unknown',
        observationDetails: 'Reach me at 9876543210 regarding scale display.',
      },
      FIXED_DATE
    );
    expect(piiCheck.valid).toBe(false);
    expect(piiCheck.hasPII).toBe(true);
  });

  it('flags accusatory terms and reframes summaries neutrally without inferring fraud from estimates', () => {
    expect(detectAccusatoryLanguage('This vendor is cheating with a rigged scale')).toEqual([
      'cheat',
      'rigged',
    ]);
    expect(reframeToNeutralText('Potential fraud and tampered seal')).not.toMatch(/fraud|tamper/i);

    const accusatoryValidation = validateObservationInput(
      {
        stateCode: 'KA',
        instrumentSetting: 'market_retail_scale',
        observationDate: '2026-12-18',
        facilityLocation: 'Municipal Market Stall 12',
        certificateStatus: 'expired_or_unclear',
        observationDetails: 'The operator is running a fraud and tampered with the scale.',
      },
      FIXED_DATE
    );
    expect(accusatoryValidation.valid).toBe(false);
    expect(accusatoryValidation.hasAccusatoryTerms).toBe(true);

    const summaryResult = buildNeutralComplaintSummary(
      {
        stateCode: 'KA',
        instrumentSetting: 'market_retail_scale',
        observationDate: '2026-12-18',
        facilityLocation: 'City Municipal Market Stall Row 2',
        certificateStatus: 'not_visible_unknown',
        observationDetails: 'Customer-facing display was obscured and verification certificate was not visible.',
        residentEstimate: 'Personal kitchen scale read approx. 1.7 kg vs 2.0 kg billed',
      },
      { referenceDate: FIXED_DATE }
    );
    expect(summaryResult.ok).toBe(true);
    expect(summaryResult.summaryText).toContain('UNVERIFIED');
    expect(summaryResult.summaryText).toContain('does not establish defect, fraud, or tampering');
    expect(summaryResult.summaryText).toContain('No allegation of intent, fraud, or tampering is asserted');
    expect(summaryResult.summaryText).toContain('https://consumeraffairs.gov.in');
    expect(summaryResult.summaryText).toContain('2026-12-18');
  });

  it('supports privacy-minimised local storage create, correction, delete, clear all, and error handling', () => {
    const storage = createMemoryStorage();
    expect(loadObservationDrafts(storage)).toEqual({ ok: true, drafts: [] });

    const created = saveObservationDraft(
      {
        stateCode: 'MH',
        instrumentSetting: 'public_weighbridge',
        observationDate: '2026-12-18',
        facilityLocation: 'East Gate Public Weighbridge',
        certificateStatus: 'expired_or_unclear',
        observationDetails: 'Posted certificate date appeared older than one year and tare weight was omitted.',
        residentEstimate: '',
        checkedSafetyIds: ['obs-no-tampering', 'obs-no-confrontation'],
      },
      { storage, referenceDate: FIXED_DATE }
    );
    expect(created.ok).toBe(true);
    expect(created.isCorrection).toBe(false);
    expect(created.draft.correctedCount).toBe(0);

    const corrected = saveObservationDraft(
      {
        id: created.draft.id,
        stateCode: 'MH',
        instrumentSetting: 'public_weighbridge',
        observationDate: '2026-12-18',
        facilityLocation: 'East Gate Public Weighbridge (Updated)',
        certificateStatus: 'not_visible_unknown',
        observationDetails: 'Verification certificate date could not be read from the viewing window.',
        residentEstimate: 'Approx. 5 kg difference on secondary weighment',
        checkedSafetyIds: ['obs-no-tampering', 'obs-no-confrontation'],
      },
      { storage, referenceDate: FIXED_DATE }
    );
    expect(corrected.ok).toBe(true);
    expect(corrected.isCorrection).toBe(true);
    expect(corrected.draft.correctedCount).toBe(1);
    expect(loadObservationDrafts(storage).drafts).toHaveLength(1);

    const deleted = deleteObservationDraft(created.draft.id, storage);
    expect(deleted.ok).toBe(true);
    expect(deleted.drafts).toHaveLength(0);

    saveObservationDraft(
      {
        stateCode: 'DL',
        instrumentSetting: 'market_retail_scale',
        observationDate: '2026-12-18',
        facilityLocation: 'Central Market Wing B',
        certificateStatus: 'not_visible_unknown',
        observationDetails: 'Display was not visible from customer side before weighing.',
      },
      { storage, referenceDate: FIXED_DATE }
    );
    const cleared = clearAllObservationDrafts(storage);
    expect(cleared.ok).toBe(true);
    expect(loadObservationDrafts(storage).drafts).toEqual([]);

    const corrupted = createMemoryStorage({ [WEIGHBRIDGE_DRAFTS_STORAGE_KEY]: '{not-json' });
    const badLoad = loadObservationDrafts(corrupted);
    expect(badLoad.ok).toBe(false);
    expect(badLoad.error).toContain('Unable to read');
  });
});
