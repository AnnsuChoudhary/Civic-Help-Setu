import { describe, expect, it } from 'vitest';
import { DEMO_EPR_RECORDS, JURISDICTION_RULES } from './catalog.js';
import {
  buildRedactedVerificationNote,
  daysBetweenIso,
  evaluateRecordFreshness,
  filterEprRecords,
  groupRulesByJurisdiction,
  resolveAuthorityPathway,
  summarizeDataHealth,
} from './engine.js';

describe('plasticWasteEprGuide engine', () => {
  it('computes days between ISO dates and rejects invalid dates', () => {
    expect(daysBetweenIso('2026-12-01', '2026-12-28')).toBe(27);
    expect(daysBetweenIso('not-a-date', '2026-12-28')).toBeNull();
    expect(daysBetweenIso('2026-02-30', '2026-12-28')).toBeNull();
  });

  it('flags verified records older than 180 days as stale and missing URLs as unavailable', () => {
    const staleResult = evaluateRecordFreshness(
      { verificationStatus: 'verified', lastVerifiedAt: '2026-01-01', sourceUrl: 'https://epr.cpcb.gov.in/' },
      '2026-12-28',
    );
    expect(staleResult.effectiveStatus).toBe('stale');
    expect(staleResult.isDateStale).toBe(true);
    expect(staleResult.isFlagged).toBe(true);

    const missingUrl = evaluateRecordFreshness(
      { verificationStatus: 'verified', lastVerifiedAt: '2026-12-20', sourceUrl: '' },
      '2026-12-28',
    );
    expect(missingUrl.effectiveStatus).toBe('unavailable');
    expect(missingUrl.hasValidUrl).toBe(false);

    const futureDate = evaluateRecordFreshness(
      { verificationStatus: 'verified', lastVerifiedAt: '2027-02-01', sourceUrl: 'https://epr.cpcb.gov.in/' },
      '2026-12-28',
    );
    expect(futureDate.isFutureDate).toBe(true);
  });

  it('filters sample records by state, role, record type, status, and text query', () => {
    expect(filterEprRecords(DEMO_EPR_RECORDS, { state: 'Maharashtra' })).toHaveLength(1);
    expect(filterEprRecords(DEMO_EPR_RECORDS, { role: 'pwp' }).length).toBeGreaterThanOrEqual(2);
    expect(filterEprRecords(DEMO_EPR_RECORDS, { recordType: 'compostable_cert' })).toHaveLength(1);
    expect(filterEprRecords(DEMO_EPR_RECORDS, { status: 'unavailable' })).toHaveLength(1);
    expect(filterEprRecords(DEMO_EPR_RECORDS, { query: 'Rule 11' })).toHaveLength(1);
    expect(filterEprRecords(DEMO_EPR_RECORDS, { query: 'no-such-entity-xyz' })).toHaveLength(0);
  });

  it('summarizes health metrics across all status categories', () => {
    const health = summarizeDataHealth(DEMO_EPR_RECORDS, '2026-12-28');
    expect(health.total).toBe(DEMO_EPR_RECORDS.length);
    expect(health.verified).toBeGreaterThanOrEqual(1);
    expect(health.stale).toBeGreaterThanOrEqual(1);
    expect(health.unavailable).toBeGreaterThanOrEqual(1);
    expect(health.conflicting).toBeGreaterThanOrEqual(1);
    expect(health.incomplete).toBeGreaterThanOrEqual(1);
    expect(health.superseded).toBeGreaterThanOrEqual(1);
  });

  it('routes multi-state PIBOs to CPCB, 1-2 state PIBOs to SPCB/PCC, and PWPs to host board', () => {
    const multi = resolveAuthorityPathway({
      state: 'Maharashtra',
      role: 'pibo',
      footprint: 'multi_state',
    });
    expect(multi.leadAuthority).toContain('CPCB');

    const single = resolveAuthorityPathway({
      state: 'Tamil Nadu',
      role: 'pibo',
      footprint: 'single_state',
    });
    expect(single.leadAuthority).toContain('TNPCB');

    const pwp = resolveAuthorityPathway({
      state: 'Gujarat',
      role: 'pwp',
      footprint: 'single_state',
    });
    expect(pwp.leadAuthority).toContain('GPCB');
    expect(pwp.statePortal?.url).toBe('https://gpcb.gujarat.gov.in/');

    const ulb = resolveAuthorityPathway({
      state: 'Delhi (NCT)',
      role: 'ulb',
      footprint: 'single_state',
    });
    expect(ulb.leadAuthority).toContain('DPCC');
  });

  it('groups statutory rules by jurisdiction tier', () => {
    const groups = groupRulesByJurisdiction(JURISDICTION_RULES, 'Maharashtra');
    expect(groups.national.length).toBeGreaterThanOrEqual(4);
    expect(groups.state.length).toBeGreaterThanOrEqual(1);
    expect(groups.district.length).toBeGreaterThanOrEqual(1);
  });

  it('builds a redacted verification note with staleness warning and disclaimer', () => {
    const built = buildRedactedVerificationNote(
      {
        role: 'citizen',
        recordType: 'epr_certificate',
        state: 'Maharashtra',
        district: 'Pune',
        footprint: 'multi_state',
        entityName: 'Example Corp',
        referenceCode: 'EPR-MH-2026-001234',
        checkedDate: '2025-01-10',
        observationNote: 'Checked portal entry; GSTIN 27ABCDE1234F1Z5 and phone 9876543210 omitted.',
      },
      '2026-12-28',
    );
    expect(built.text).toContain('Not a compliance certificate');
    expect(built.text).toContain('[REDACTED_EPR_REF]');
    expect(built.text).toContain('[REDACTED_GSTIN]');
    expect(built.text).toContain('[REDACTED_PHONE]');
    expect(built.text).not.toContain('27ABCDE1234F1Z5');
    expect(built.text).not.toContain('9876543210');
    expect(built.text).toContain('Potentially stale');
    expect(built.redactedFields).toEqual(expect.arrayContaining(['referenceCode', 'observationNote']));
  });
});
