import { describe, it, expect } from 'vitest';
import {
  DIRECTORY_STATUSES,
  WOMEN_DISABILITY_SUPPORT_RECORDS,
} from '../data/womenDisabilitySupportDirectory.js';
import {
  NON_GUARANTEE_DISCLAIMER,
  buildSafeSupportAnalyticsEvent,
  buildSafeSupportShareUrl,
  checkDuplicateBenefitConflicts,
  evaluateRecordEligibility,
  filterSupportRecords,
  getEffectiveRecordState,
  getLocalizedField,
  hasSensitivePersonalData,
  hasStateSpecificCoverage,
  isOfficialSupportUrl,
  isSourceStale,
  parseSupportShareParams,
  validateAgeInput,
  validateDirectoryDataset,
  validateRecordProvenance,
} from './womenDisabilitySupportService.js';

const REF_DATE = new Date('2026-12-18T00:00:00Z');

describe('womenDisabilitySupportService — schema, provenance & classification', () => {
  it('validates every record and every factual rule has authority, official URL, jurisdiction, and verified date', () => {
    expect(WOMEN_DISABILITY_SUPPORT_RECORDS.length).toBeGreaterThanOrEqual(14);
    for (const record of WOMEN_DISABILITY_SUPPORT_RECORDS) {
      expect(validateRecordProvenance(record, REF_DATE), record.id).toEqual([]);
    }
    expect(validateDirectoryDataset(WOMEN_DISABILITY_SUPPORT_RECORDS, REF_DATE)).toEqual([]);
  });

  it('rejects non-official, HTTP, IP, and shortener URLs via isOfficialSupportUrl', () => {
    expect(isOfficialSupportUrl('https://depwd.gov.in/')).toBe(true);
    expect(isOfficialSupportUrl('https://nsap.nic.in/')).toBe(true);
    expect(isOfficialSupportUrl('http://depwd.gov.in/')).toBe(false);
    expect(isOfficialSupportUrl('https://example.com/scheme')).toBe(false);
    expect(isOfficialSupportUrl('https://bit.ly/scheme')).toBe(false);
    expect(isOfficialSupportUrl('https://127.0.0.1/scheme')).toBe(false);
  });

  it('separates disability-specific schemes from general women schemes', () => {
    const disabilityOnly = filterSupportRecords(
      WOMEN_DISABILITY_SUPPORT_RECORDS,
      { classification: 'disability_specific' },
      REF_DATE
    );
    const generalWomen = filterSupportRecords(
      WOMEN_DISABILITY_SUPPORT_RECORDS,
      { classification: 'general_women_inclusive' },
      REF_DATE
    );

    expect(disabilityOnly.length).toBeGreaterThan(0);
    expect(generalWomen.length).toBeGreaterThan(0);
    expect(disabilityOnly.every((r) => r.classification === 'disability_specific')).toBe(true);
    expect(generalWomen.every((r) => r.classification === 'general_women_inclusive')).toBe(true);
  });

  it('covers all five lifecycle statuses transparently (active, expired, paused, unavailable, awaiting_verification)', () => {
    const present = new Set(WOMEN_DISABILITY_SUPPORT_RECORDS.map((r) => r.status));
    for (const status of DIRECTORY_STATUSES) {
      expect(present.has(status), `expected status ${status}`).toBe(true);
    }
  });
});

describe('womenDisabilitySupportService — stale sources & transparency', () => {
  it('flags sources verified more than 180 days ago as stale and hides/cautions unverified details', () => {
    expect(isSourceStale('2026-11-20', REF_DATE)).toBe(false);
    expect(isSourceStale('2025-11-01', REF_DATE)).toBe(true);
    expect(isSourceStale(null, REF_DATE)).toBe(true);

    const nhfdc = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'nhfdc-swavalamban-livelihood-women'
    );
    const effective = getEffectiveRecordState(nhfdc, REF_DATE);
    expect(effective.isStale).toBe(true);
    expect(effective.canShowVerifiedDetails).toBe(false);
    expect(effective.transparencyNotice).toMatch(/re-verification/i);

    const activeFresh = filterSupportRecords(
      WOMEN_DISABILITY_SUPPORT_RECORDS,
      { hideStale: true },
      REF_DATE
    );
    expect(activeFresh.some((r) => r.id === 'nhfdc-swavalamban-livelihood-women')).toBe(false);
  });

  it('marks expired, paused, unavailable, and awaiting_verification records as non-verified without inventing amounts', () => {
    const mssc = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'mof-mahila-samman-savings-certificate'
    );
    expect(getEffectiveRecordState(mssc, REF_DATE).status).toBe('expired');
    expect(getEffectiveRecordState(mssc, REF_DATE).canShowVerifiedDetails).toBe(false);

    const mh = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'state-maharashtra-women-disability-assistance'
    );
    expect(mh.rules.benefitAmount.summary).toBeNull();
    expect(getEffectiveRecordState(mh, REF_DATE).status).toBe('unavailable');
  });

  it('downgrades future verification dates to unverified and blocks positive eligibility', () => {
    const futureRecord = {
      ...WOMEN_DISABILITY_SUPPORT_RECORDS[0],
      lastVerifiedAt: '2027-02-01',
    };
    const effective = getEffectiveRecordState(futureRecord, REF_DATE);
    expect(effective.isFutureVerification).toBe(true);
    expect(effective.status).toBe('awaiting_verification');
    expect(effective.canShowVerifiedDetails).toBe(false);
    expect(evaluateRecordEligibility(futureRecord, { age: 15 }, REF_DATE).outcome).toBe(
      'unavailable_or_unverified'
    );
    expect(validateRecordProvenance(futureRecord, REF_DATE)).toContain(
      'lastVerifiedAt cannot be in the future.'
    );
  });
});

describe('womenDisabilitySupportService — jurisdiction filtering & eligibility rules', () => {
  it('filters state records strictly and toggles national inclusion cleanly', () => {
    const tnWithNational = filterSupportRecords(
      WOMEN_DISABILITY_SUPPORT_RECORDS,
      { state: 'Tamil Nadu', includeNational: true },
      REF_DATE
    );
    expect(tnWithNational.some((r) => r.id === 'state-tamil-nadu-differently-abled-assistance')).toBe(true);
    expect(tnWithNational.some((r) => r.id === 'depwd-post-matric-scholarship-swd')).toBe(true);
    expect(tnWithNational.some((r) => r.id === 'state-uttar-pradesh-divyangjan-pension')).toBe(false);

    const tnOnly = filterSupportRecords(
      WOMEN_DISABILITY_SUPPORT_RECORDS,
      { state: 'Tamil Nadu', includeNational: false },
      REF_DATE
    );
    expect(tnOnly.map((r) => r.id)).toEqual(['state-tamil-nadu-differently-abled-assistance']);

    expect(hasStateSpecificCoverage(WOMEN_DISABILITY_SUPPORT_RECORDS, 'Tamil Nadu')).toBe(true);
    expect(hasStateSpecificCoverage(WOMEN_DISABILITY_SUPPORT_RECORDS, 'Kerala')).toBe(false);
    expect(hasStateSpecificCoverage(WOMEN_DISABILITY_SUPPORT_RECORDS, 'All')).toBe(true);
  });

  it('never treats an unknown-jurisdiction record as matching a state filter', () => {
    const unknownRecord = {
      ...WOMEN_DISABILITY_SUPPORT_RECORDS[0],
      id: 'unknown-jurisdiction-record',
      jurisdiction: null,
    };
    const res = filterSupportRecords([unknownRecord], { state: 'Tamil Nadu' }, REF_DATE);
    expect(res).toEqual([]);
  });

  it('validates age inputs and applies age-range eligibility checks with non-guarantee disclaimer', () => {
    expect(validateAgeInput('')).toEqual({ valid: true, age: null, error: '' });
    expect(validateAgeInput('21')).toEqual({ valid: true, age: 21, error: '' });
    expect(validateAgeInput('-3').valid).toBe(false);
    expect(validateAgeInput('140').valid).toBe(false);
    expect(validateAgeInput('abc').valid).toBe(false);

    const igndps = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'nsap-igndps-disability-pension'
    );
    const minorResult = evaluateRecordEligibility(igndps, { age: 14, state: 'All' }, REF_DATE);
    expect(minorResult.outcome).toBe('age_out_of_range');
    expect(minorResult.disclaimer).toBe(NON_GUARANTEE_DISCLAIMER);

    const adultResult = evaluateRecordEligibility(
      igndps,
      { age: 28, state: 'Tamil Nadu', hasBenchmarkDisability40Plus: 'yes' },
      REF_DATE
    );
    expect(adultResult.outcome).toBe('may_be_applicable_verify_officially');
    expect(adultResult.disclaimer).toBe(NON_GUARANTEE_DISCLAIMER);
  });

  it('blocks positive eligibility claims for expired, paused, unavailable, or stale records', () => {
    const expired = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'mof-mahila-samman-savings-certificate'
    );
    const expiredEval = evaluateRecordEligibility(expired, { age: 25 }, REF_DATE);
    expect(expiredEval.outcome).toBe('expired_or_paused');

    const stale = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'nhfdc-swavalamban-livelihood-women'
    );
    const staleEval = evaluateRecordEligibility(stale, { age: 25 }, REF_DATE);
    expect(staleEval.outcome).toBe('unavailable_or_unverified');
  });
});

describe('womenDisabilitySupportService — duplicate-benefit safeguards & privacy boundaries', () => {
  it('flags mutually exclusive scholarships and assistive-device overlaps', () => {
    const conflict = checkDuplicateBenefitConflicts([
      'aicte-saksham-specially-abled',
      'aicte-pragati-girl-students',
    ]);
    expect(conflict.hasConflicts).toBe(true);
    expect(conflict.conflicts).toHaveLength(1);

    const adipTopClass = checkDuplicateBenefitConflicts([
      'depwd-top-class-scholarship-swd',
      'adip-assistive-devices-women',
    ]);
    expect(adipTopClass.hasConflicts).toBe(true);

    const compatible = checkDuplicateBenefitConflicts([
      'depwd-post-matric-scholarship-swd',
      'wcd-one-stop-centre-sakhi',
    ]);
    expect(compatible.hasConflicts).toBe(false);
  });

  it('detects PII and keeps private notes, exact age, and sensitive queries out of shareable URLs', () => {
    expect(hasSensitivePersonalData('1234 5678 9012')).toBe(true);
    expect(hasSensitivePersonalData('ABCDE1234F')).toBe(true);
    expect(hasSensitivePersonalData('user@example.com')).toBe(true);
    expect(hasSensitivePersonalData('9876543210')).toBe(true);
    expect(hasSensitivePersonalData('UDID DL0123456789012345')).toBe(true);
    expect(hasSensitivePersonalData('scholarship')).toBe(false);

    const shared = buildSafeSupportShareUrl('/women-disability-support', {
      classification: 'disability_specific',
      supportDomain: 'education_continuation',
      state: 'Tamil Nadu',
      age: '22',
      hasPrivateNotes: true,
      query: '9876543210',
    });

    expect(shared.path).toBe(
      '/women-disability-support?track=disability_specific&domain=education_continuation&state=Tamil+Nadu'
    );
    expect(shared.path).not.toContain('9876543210');
    expect(shared.path).not.toContain('22');
    expect(shared.omitted.length).toBe(3);

    const parsedHostile = parseSupportShareParams(
      new URLSearchParams('track=__proto__&state=Mars&q=1234+5678+9012')
    );
    expect(parsedHostile.classification).toBe('all');
    expect(parsedHostile.state).toBe('All');
    expect(parsedHostile.query).toBe('');
    expect(parsedHostile.queryBlockedForPrivacy).toBe(true);
  });

  it('falls back transparently to English when a record field has no translation', () => {
    const depwd = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'depwd-post-matric-scholarship-swd'
    );
    expect(getLocalizedField(depwd, 'title', 'hi').isFallback).toBe(false);
    expect(getLocalizedField(depwd, 'title', 'ta').isFallback).toBe(true);
    expect(getLocalizedField(depwd, 'title', 'ta').text).toBe(depwd.title);
  });

  it('strips private notes, exact age, free-text queries, and PII from analytics events', () => {
    const event = buildSafeSupportAnalyticsEvent('Filter_Applied', {
      classification: 'disability_specific',
      supportDomain: 'education_continuation',
      recordKind: 'scheme',
      state: 'Tamil Nadu',
      ageBand: 'child_0_17',
      status: 'active',
      query: '9876543210',
      age: 15,
      note: 'Private note text',
      privateNotes: { a: 'secret' },
    });

    expect(event).toEqual({
      event: 'filter_applied',
      classification: 'disability_specific',
      supportDomain: 'education_continuation',
      recordKind: 'scheme',
      state: 'Tamil Nadu',
      ageBand: 'child_0_17',
      status: 'active',
    });
    expect(JSON.stringify(event)).not.toContain('9876543210');
    expect(JSON.stringify(event)).not.toContain('Private note');
  });

  it('includes Pre-Matric 50%-girl-slot scholarship and UGC NSPG age-30 safeguards', () => {
    const prePostConflict = checkDuplicateBenefitConflicts([
      'depwd-pre-matric-scholarship-swd',
      'depwd-post-matric-scholarship-swd',
    ]);
    expect(prePostConflict.hasConflicts).toBe(true);
    expect(prePostConflict.conflicts[0].officialSourceUrl).toMatch(/^https:\/\//);

    const ugcNspg = WOMEN_DISABILITY_SUPPORT_RECORDS.find(
      (r) => r.id === 'ugc-nspg-single-girl-child'
    );
    expect(evaluateRecordEligibility(ugcNspg, { age: 31 }, REF_DATE).outcome).toBe(
      'age_out_of_range'
    );
    expect(evaluateRecordEligibility(ugcNspg, { age: 23 }, REF_DATE).outcome).toBe(
      'may_be_applicable_verify_officially'
    );
  });
});
