import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  buildPrivacySafeComplaintDraft,
  buildSourceCorrectionDraft,
  evaluateSourceFreshness,
  exportFollowUpCsv,
  exportFollowUpJson,
  inspectFssaiNumber,
  resolveFoodSafetyRoute,
} from './engine.js';

describe('evaluateSourceFreshness', () => {
  it('marks recently verified active HTTPS sources as fresh', () => {
    const foscos = OFFICIAL_SOURCES.find((s) => s.id === 'src-foscos');
    const result = evaluateSourceFreshness(foscos, '2026-12-30');
    expect(result.status).toBe('fresh');
    expect(result.isFresh).toBe(true);
    expect(result.ageDays).toBe(0);
    expect(result.safeUrl).toBe('https://foscos.fssai.gov.in/');
  });

  it('flags sources older than 180 days as stale', () => {
    const up = OFFICIAL_SOURCES.find((s) => s.id === 'src-up-fsda');
    const result = evaluateSourceFreshness(up, '2026-12-30');
    expect(result.status).toBe('stale');
    expect(result.isFresh).toBe(false);
    expect(result.ageDays).toBeGreaterThan(180);
  });

  it('handles unavailable, conflicting, missing URL, HTTP-only, and future dates transparently', () => {
    const unavailable = OFFICIAL_SOURCES.find((s) => s.id === 'src-kl-unavailable');
    expect(evaluateSourceFreshness(unavailable, '2026-12-30').status).toBe('unavailable');

    const conflicting = OFFICIAL_SOURCES.find((s) => s.id === 'src-conflicting-municipal');
    expect(evaluateSourceFreshness(conflicting, '2026-12-30').status).toBe('conflicting');

    const httpOnly = {
      id: 'bad-http',
      url: 'http://example.gov.in/',
      dataStatus: 'active',
      lastVerifiedDate: '2026-12-30',
    };
    expect(evaluateSourceFreshness(httpOnly, '2026-12-30').status).toBe('unavailable');

    const futureDate = {
      id: 'future',
      url: 'https://foscos.fssai.gov.in/',
      dataStatus: 'active',
      lastVerifiedDate: '2027-06-01',
    };
    expect(evaluateSourceFreshness(futureDate, '2026-12-30').status).toBe('conflicting');

    const expired = {
      id: 'exp',
      url: 'https://foscos.fssai.gov.in/',
      dataStatus: 'expired',
      lastVerifiedDate: '2026-12-30',
    };
    expect(evaluateSourceFreshness(expired, '2026-12-30').status).toBe('expired');
  });
});

describe('inspectFssaiNumber', () => {
  it('always sets officialStatusVerified to false even for plausible formats', () => {
    const central = inspectFssaiNumber('10022011000456', '2026-12-30');
    expect(central.formatValid).toBe(true);
    expect(central.category).toBe('central_licence');
    expect(central.officialStatusVerified).toBe(false);
    expect(central.segments.stateCode.value).toBe('00');

    const state = inspectFssaiNumber('1152 3012-000789', '2026-12-30');
    expect(state.formatValid).toBe(true);
    expect(state.strippedSeparators).toBe(true);
    expect(state.normalized).toBe('11523012000789');
    expect(state.category).toBe('state_licence');
    expect(state.officialStatusVerified).toBe(false);

    const basic = inspectFssaiNumber('21524003000123', '2026-12-30');
    expect(basic.formatValid).toBe(true);
    expect(basic.category).toBe('basic_registration');
    expect(basic.officialStatusVerified).toBe(false);
  });

  it('catches conflicting, dummy, incomplete, non-numeric, and out-of-range year inputs', () => {
    const conflicting = inspectFssaiNumber('20024001000999', '2026-12-30');
    expect(conflicting.formatValid).toBe(false);
    expect(conflicting.category).toBe('conflicting_format');

    const dummy = inspectFssaiNumber('11111111111111', '2026-12-30');
    expect(dummy.formatValid).toBe(false);
    expect(dummy.warnings.some((w) => w.includes('identical'))).toBe(true);

    const short = inspectFssaiNumber('115230', '2026-12-30');
    expect(short.formatValid).toBe(false);
    expect(short.status).toBe('incomplete');

    const alpha = inspectFssaiNumber('11523012ABC789', '2026-12-30');
    expect(alpha.formatValid).toBe(false);
    expect(alpha.status).toBe('invalid_characters');

    const badYear = inspectFssaiNumber('11501012000789', '2026-12-30');
    expect(badYear.warnings.some((w) => w.includes('2001'))).toBe(true);
  });
});

describe('resolveFoodSafetyRoute', () => {
  it('triggers emergency alert for acute illness or symptom flag', () => {
    const byCategory = resolveFoodSafetyRoute({ issueCategory: 'acute_illness' });
    expect(byCategory.isEmergency).toBe(true);

    const byCheckbox = resolveFoodSafetyRoute({ issueCategory: 'unhygienic_handling', hasAcuteSymptoms: true });
    expect(byCheckbox.isEmergency).toBe(true);
  });

  it('routes central operators, e-commerce, and central licence prefixes to central authority', () => {
    const ecom = resolveFoodSafetyRoute({ stateId: 'maharashtra', issueCategory: 'ecommerce_delivery' });
    expect(ecom.primaryLevel).toBe('central');
    expect(ecom.centralTrigger).toBe(true);

    const railway = resolveFoodSafetyRoute({ stateId: 'delhi', businessScope: 'railway_airport_port' });
    expect(railway.primaryLevel).toBe('central');

    const prefixCentral = resolveFoodSafetyRoute({
      stateId: 'tamil_nadu',
      businessScope: 'local_retail_petty',
      fssaiNumber: '10022011000456',
    });
    expect(prefixCentral.primaryLevel).toBe('central');
    expect(prefixCentral.uncertaintyWarnings.some((w) => w.includes('Conflict detected'))).toBe(true);
  });

  it('surfaces stale, unavailable, PDS distinction, and unknown-state warnings transparently', () => {
    const up = resolveFoodSafetyRoute({ stateId: 'uttar_pradesh', businessScope: 'restaurant_state' });
    expect(up.primaryFreshness.status).toBe('stale');
    expect(up.uncertaintyWarnings.some((w) => w.includes('Stale'))).toBe(true);

    const kerala = resolveFoodSafetyRoute({ stateId: 'kerala', businessScope: 'restaurant_state' });
    expect(kerala.primaryFreshness.status).toBe('unavailable');
    expect(kerala.uncertaintyWarnings.some((w) => w.includes('unavailable'))).toBe(true);

    const pds = resolveFoodSafetyRoute({ stateId: 'karnataka', issueCategory: 'pds_ration_shop' });
    expect(pds.pdsDistinctionActive).toBe(true);
    expect(pds.uncertaintyWarnings.some((w) => w.includes('NFSA'))).toBe(true);

    const other = resolveFoodSafetyRoute({ stateId: 'other_state_ut', businessScope: 'unknown' });
    expect(other.uncertaintyWarnings.some((w) => w.includes('No state-specific portal profile'))).toBe(true);
  });
});

describe('drafts and exports', () => {
  it('redacts personal identifiers in complaint draft while keeping public FSSAI ID', () => {
    const draft = buildPrivacySafeComplaintDraft({
      stateId: 'maharashtra',
      issueCategory: 'adulteration_foreign',
      businessScope: 'restaurant_state',
      fssaiNumber: '11523012000789',
      establishmentName: 'Fresh Dairy',
      areaHint: 'Ward 4',
      observedDate: '2026-12-28',
      observationNotes: 'Call 9876543210 or email citizen@example.org ref ORD-998877',
      checkedChecklistIds: ['ev-fbo-identity'],
      referenceDate: '2026-12-30',
    });
    expect(draft).toContain('11523012000789');
    expect(draft).toContain('NOT officially verified');
    expect(draft).not.toContain('9876543210');
    expect(draft).not.toContain('citizen@example.org');
    expect(draft).not.toContain('ORD-998877');
    expect(draft).toContain('[REDACTED_PHONE]');
    expect(draft).toContain('[REDACTED_EMAIL]');
    expect(draft).toContain('[REDACTED_REF]');
  });

  it('generates sanitized source correction draft and strips URL query parameters', () => {
    const draft = buildSourceCorrectionDraft({
      correctionType: 'broken_or_moved_link',
      sourceId: 'src-up-fsda',
      stateId: 'uttar_pradesh',
      suggestedUrl: 'https://foscos.fssai.gov.in/?token=secret123#top',
      summary: 'Old link returned 404; contact me at user@example.com',
    });
    expect(draft).toContain('https://foscos.fssai.gov.in/');
    expect(draft).not.toContain('secret123');
    expect(draft).not.toContain('user@example.com');
  });

  it('exports valid JSON and formula-safe CSV', () => {
    const entries = [
      {
        id: 'fsc-1',
        shortLabel: '=CMD|calc!A0',
        stateId: 'maharashtra',
        areaHint: '+Danger',
        issueCategory: 'adulteration_foreign',
        businessScope: 'restaurant_state',
        fssaiNumber: '11523012000789',
        stage: 'draft_prepared',
        observedDate: '2026-12-28',
        nextReviewDate: '',
        sealedSamplePreserved: true,
        dataKind: 'local_draft_unverified',
        publicObservationNotes: 'Swollen sealed carton',
      },
    ];
    const json = JSON.parse(exportFollowUpJson(entries, '2026-12-30'));
    expect(json.dataKind).toBe('local_draft_unverified');
    expect(json.entries).toHaveLength(1);

    const csv = exportFollowUpCsv(entries);
    expect(csv).toContain(`"'=CMD|calc!A0"`);
    expect(csv).toContain(`"'+Danger"`);
  });
});
