import { describe, it, expect } from 'vitest';
import {
  buildComplaintGuidanceDraft,
  containsSensitivePII,
  evaluateFacilityDirectory,
  evaluateFreshness,
  evaluateGeneratorObligations,
  getJurisdictionOverview,
  normalizeUserRecord,
  redactSensitiveText,
  validateFacilityEvidence,
  validateUserRecordInput,
} from './constructionDebrisFinderService.js';
import { UNKNOWN_FIELD_LABEL, VERIFIED_JURISDICTIONS } from '../data/constructionDebrisRulesData.js';

describe('constructionDebrisFinderService (#3618)', () => {
  const refDate = new Date('2026-12-18T12:00:00Z');

  it('labels unknown municipal parameters and missing local info instead of fabricating', () => {
    const overview = getJurisdictionOverview('bengaluru-bbmp', {
      jurisdictions: VERIFIED_JURISDICTIONS,
      referenceDate: refDate,
    });

    expect(overview.found).toBe(true);
    expect(overview.jurisdiction.sourceUrl).toBe('https://bbmp.gov.in/');
    expect(overview.jurisdiction.lastVerified).toBe('2026-12-18');
    expect(overview.fields.feeSchedule).toEqual({
      isKnown: false,
      value: null,
      label: UNKNOWN_FIELD_LABEL,
    });
    expect(overview.fields.pickupDeadline.isKnown).toBe(false);
    expect(overview.fields.officialContact.isKnown).toBe(false);
    expect(overview.jurisdiction.missingInformationFlags.length).toBeGreaterThan(0);
  });

  it('flags unlisted jurisdictions cleanly as missing local data', () => {
    const overview = getJurisdictionOverview('unknown-town', { referenceDate: refDate });
    expect(overview.found).toBe(false);
    expect(overview.jurisdiction.coverageStatus).toBe('missing_local_data');
    expect(overview.fields.feeSchedule.isKnown).toBe(false);
  });

  it('evaluates freshness across fresh, aging, stale, future-dated, and unknown dates', () => {
    expect(evaluateFreshness('2026-12-10', refDate).state).toBe('fresh');
    expect(evaluateFreshness('2026-10-15', refDate).state).toBe('aging');
    expect(evaluateFreshness('2026-01-01', refDate).state).toBe('stale');
    expect(evaluateFreshness('2027-01-01', refDate).state).toBe('future-dated');
    expect(evaluateFreshness('invalid', refDate).state).toBe('unknown');
  });

  it('accepts authorised facilities only when official .gov.in/.nic.in evidence is present', () => {
    const validFacility = {
      id: 'fac-1',
      name: 'Ward 4 C&D Processing Unit',
      jurisdictionId: 'bengaluru-bbmp',
      wardOrZone: 'South Zone',
      authorisingBody: 'BBMP & KSPCB',
      evidenceRef: 'BBMP/SWM/CD/2026-11',
      sourceName: 'BBMP Official Portal',
      sourceUrl: 'https://bbmp.gov.in/cd-facilities',
      verifiedAt: '2026-12-10',
      acceptedStreams: ['concrete', 'bricks-masonry'],
      feeSchedule: null,
    };

    const unverifiedFacility = {
      id: 'fac-bad',
      name: 'Unverified Private Dumper',
      jurisdictionId: 'bengaluru-bbmp',
      wardOrZone: 'South Zone',
      authorisingBody: 'Private',
      evidenceRef: '',
      sourceName: 'Blog',
      sourceUrl: 'https://example.com/fake',
      verifiedAt: '2026-12-10',
    };

    const checkValid = validateFacilityEvidence(validFacility, refDate);
    expect(checkValid.valid).toBe(true);
    expect(checkValid.normalized.feeSchedule.label).toBe(UNKNOWN_FIELD_LABEL);

    const directory = evaluateFacilityDirectory([validFacility, unverifiedFacility], {
      jurisdictionId: 'bengaluru-bbmp',
      referenceDate: refDate,
    });
    expect(directory.authorised).toHaveLength(1);
    expect(directory.authorised[0].id).toBe('fac-1');
    expect(directory.rejectedUnverified).toHaveLength(1);
  });

  it('evaluates small vs bulk generator rules and warns on footpath dumping', () => {
    const small = evaluateGeneratorObligations({
      dailyTonnes: 1,
      totalProjectTonnes: 8,
      isSegregated: false,
      storageLocation: 'road_or_footpath',
    });
    expect(small.valid).toBe(true);
    expect(small.evaluation.generatorCategory).toBe('small_or_household');
    expect(small.evaluation.requiresWasteManagementPlan).toBe(false);
    expect(small.evaluation.warnings).toHaveLength(2);

    const bulk = evaluateGeneratorObligations({
      dailyTonnes: 25,
      totalProjectTonnes: 100,
      isSegregated: true,
      storageLocation: 'within_premises',
    });
    expect(bulk.valid).toBe(true);
    expect(bulk.evaluation.generatorCategory).toBe('bulk_generator');
    expect(bulk.evaluation.requiresWasteManagementPlan).toBe(true);

    const invalid = evaluateGeneratorObligations({ dailyTonnes: -5, totalProjectTonnes: 10 });
    expect(invalid.valid).toBe(false);
  });

  it('blocks sensitive PII in complaint drafts and user disposal records', () => {
    expect(containsSensitivePII('Call me at 9876543210')).toBe(true);
    expect(containsSensitivePII('Aadhaar 1234 5678 9012')).toBe(true);
    expect(redactSensitiveText('Email citizen@example.org or PAN ABCDE1234F')).toBe(
      'Email [REDACTED-EMAIL] or PAN [REDACTED-PAN]'
    );

    const badDraft = buildComplaintGuidanceDraft(
      {
        jurisdictionId: 'delhi-mcd',
        issueType: 'illegal_dumping',
        wardOrLandmark: 'Ward 8 Corner',
        observedDate: '2026-12-17',
        summary: 'Debris dumped near drain; contact 9876543210 immediately.',
      },
      '2026-12-18'
    );
    expect(badDraft.ok).toBe(false);

    const goodDraft = buildComplaintGuidanceDraft(
      {
        jurisdictionId: 'delhi-mcd',
        issueType: 'illegal_dumping',
        wardOrLandmark: 'Ward 8 Market Gate',
        observedDate: '2026-12-17',
        wasteStream: 'concrete',
        receiptRef: 'CHL-902',
        summary: 'Mixed concrete rubble obstructing storm drain near market gate.',
      },
      '2026-12-18'
    );
    expect(goodDraft.ok).toBe(true);
    expect(goodDraft.text).toContain('https://mcdonline.nic.in/');
    expect(goodDraft.text).toContain('CHL-902');

    const badRecord = validateUserRecordInput({
      siteLabel: 'Roof repair',
      wardOrArea: 'Ward 5',
      wasteStream: 'concrete',
      disposalMode: 'ulb_pickup',
      status: 'planned',
      recordedDate: '2026-12-18',
      notes: 'Driver email test@example.com',
    });
    expect(badRecord.valid).toBe(false);
    expect(badRecord.errors.pii).toBeTruthy();

    const okRecord = normalizeUserRecord({
      siteLabel: 'Roof repair',
      wardOrArea: 'Ward 5',
      wasteStream: 'concrete',
      disposalMode: 'ulb_pickup',
      status: 'receipt_verified',
      recordedDate: '2026-12-18',
      receiptRef: 'REC-102',
      notes: 'Handed over segregated concrete sacks.',
    });
    expect(okRecord.siteLabel).toBe('Roof repair');
    expect(okRecord.receiptRef).toBe('REC-102');
  });
});
