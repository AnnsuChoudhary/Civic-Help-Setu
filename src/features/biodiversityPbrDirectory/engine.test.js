import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_DIRECTORY_RECORDS,
  JURISDICTION_RULES,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import {
  buildPrintableDraftSummary,
  daysBetweenIsoDates,
  evaluateRecordFreshness,
  filterDirectoryRecords,
  groupRulesByJurisdiction,
  recommendAuthorityPath,
  summarizeDirectoryHealth,
} from './engine.js';

describe('biodiversityPbrDirectory engine', () => {
  it('computes day differences and rejects invalid ISO dates', () => {
    expect(daysBetweenIsoDates('2026-12-01', '2026-12-27')).toBe(26);
    expect(daysBetweenIsoDates('2026-02-30', '2026-12-27')).toBeNull();
    expect(daysBetweenIsoDates('', '2026-12-27')).toBeNull();
  });

  it('flags stale (>180 days), unavailable, incomplete, conflicting, and superseded records', () => {
    const staleRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-ka-01');
    const staleEval = evaluateRecordFreshness(staleRec, DEFAULT_AS_OF_DATE);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.effectiveStatus).toBe('stale');
    expect(staleEval.warnings.some((w) => /180-day/i.test(w))).toBe(true);

    const unavailableRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-od-01');
    const unavailableEval = evaluateRecordFreshness(unavailableRec, DEFAULT_AS_OF_DATE);
    expect(unavailableEval.isUnavailable).toBe(true);
    expect(unavailableEval.isStale).toBe(true);
    expect(unavailableEval.effectiveStatus).toBe('unavailable');

    const incompleteRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-uk-01');
    expect(evaluateRecordFreshness(incompleteRec, DEFAULT_AS_OF_DATE).effectiveStatus).toBe('incomplete');

    const conflictingRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-tn-01');
    expect(evaluateRecordFreshness(conflictingRec, DEFAULT_AS_OF_DATE).effectiveStatus).toBe('conflicting');

    const supersededRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-mp-01');
    expect(evaluateRecordFreshness(supersededRec, DEFAULT_AS_OF_DATE).effectiveStatus).toBe('superseded');

    const verifiedRec = DEMO_DIRECTORY_RECORDS.find((r) => r.id === 'bmc-kl-01');
    expect(evaluateRecordFreshness(verifiedRec, DEFAULT_AS_OF_DATE).effectiveStatus).toBe('verified');
  });

  it('filters directory entries by locality, body type, status, and text query', () => {
    const keralaOnly = filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, { state: 'Kerala' });
    expect(keralaOnly).toHaveLength(1);
    expect(keralaOnly[0].id).toBe('bmc-kl-01');

    const municipalOnly = filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, {
      localBodyType: 'Municipality',
    });
    expect(municipalOnly.map((r) => r.id)).toEqual(['bmc-mh-01']);

    const staleOnly = filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, {
      verificationStatus: 'stale',
    });
    expect(staleOnly.map((r) => r.id)).toEqual(['bmc-ka-01']);

    const byKeyword = filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, { query: 'heritage rice' });
    expect(byKeyword.map((r) => r.id)).toEqual(['bmc-tn-01']);

    const empty = filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, {
      state: 'Kerala',
      query: 'nonexistent-keyword-xyz',
    });
    expect(empty).toHaveLength(0);
  });

  it('summarizes health metrics accurately across sample records', () => {
    const summary = summarizeDirectoryHealth(DEMO_DIRECTORY_RECORDS, DEFAULT_AS_OF_DATE);
    expect(summary.total).toBe(DEMO_DIRECTORY_RECORDS.length);
    expect(summary.verified).toBe(3);
    expect(summary.stale).toBe(1);
    expect(summary.unavailable).toBe(1);
    expect(summary.incomplete).toBe(1);
    expect(summary.conflicting).toBe(1);
    expect(summary.superseded).toBe(1);
  });

  it('groups statutory rules by jurisdiction tier and applies state filter', () => {
    const grouped = groupRulesByJurisdiction(JURISDICTION_RULES, 'Kerala');
    expect(grouped.national.length).toBeGreaterThan(0);
    expect(grouped.state.every((r) => r.state === 'Kerala')).toBe(true);
    expect(grouped.state.some((r) => r.id === 'rule-state-kerala')).toBe(true);
  });

  it('routes citizens to the appropriate state or local authority pathway', () => {
    const keralaMissing = recommendAuthorityPath({
      state: 'Kerala',
      requestType: 'missing_bmc',
      sources: OFFICIAL_SOURCE_REFERENCES,
    });
    expect(keralaMissing.primaryAuthority).toMatch(/Kerala State Biodiversity Board/i);
    expect(keralaMissing.portalUrl).toBe('https://www.keralabiodiversity.org/');

    const defaultCorrect = recommendAuthorityPath({
      state: 'Assam',
      requestType: 'correct_pbr',
      sources: OFFICIAL_SOURCE_REFERENCES,
    });
    expect(defaultCorrect.primaryAuthority).toMatch(/Local BMC/i);
    expect(defaultCorrect.portalUrl).toBe('https://www.nbaindia.nic.in/');
  });

  it('builds redacted printable draft summaries that explicitly state non-submission', () => {
    const output = buildPrintableDraftSummary(
      {
        requestType: 'correct_pbr',
        state: 'Kerala',
        district: 'Ernakulam',
        committeeRef: 'Sample Gram Panchayat BMC',
        observedDate: '2026-12-27',
        requestSummary: 'Contact 9876543210 or healer@example.com near 10.1234 N, 76.4321 E',
        userRefNote: 'PBR-2026-9988',
        involvesCommunityKnowledge: true,
        communityConsentConfirmed: false,
      },
      DEFAULT_AS_OF_DATE,
    );
    expect(output).toContain('NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY');
    expect(output).toContain('[REDACTED_PHONE]');
    expect(output).toContain('[REDACTED_EMAIL]');
    expect(output).toContain('[REDACTED_HABITAT_COORDS]');
    expect(output).toContain('[REDACTED_LOCAL_REF]');
    expect(output).toContain('PIC NOT confirmed');
    expect(output).not.toContain('9876543210');
    expect(output).not.toContain('healer@example.com');
  });
});
