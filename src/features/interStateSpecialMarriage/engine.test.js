import { describe, expect, it } from 'vitest';
import {
  buildCorrectionReportDraft,
  buildJurisdictionPlan,
  createSanitizedTrackerEntry,
  evaluateSourceFreshness,
  exportTrackerAsJson,
  exportTrackerAsText,
  filterOfficialSources,
  getDocumentsForPlan,
  getProcessStages,
  summarizeSourceHealth,
} from './engine.js';
import { OFFICIAL_SOURCES } from './catalog.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';

describe('interStateSpecialMarriage engine (#6929)', () => {
  it('flags cross-state SMA Chapter II cases for Section 6(3) notice forwarding and 30-day rule', () => {
    const plan = buildJurisdictionPlan({
      partyAStateCode: 'DL',
      partyBStateCode: 'KA',
      filingStateCode: 'DL',
      localBodyType: 'municipal_corporation',
      procedureId: 'sma_chapter_2',
      residencyDuration: 'at_least_30_days',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });

    expect(plan.isInterState).toBe(true);
    expect(plan.partiesInDifferentStates).toBe(true);
    expect(plan.requiresOtherDistrictForwarding).toBe(true);
    expect(plan.procedure.noticeDays).toBe(30);
    expect(plan.localBodyGuidance.tierLabel).toContain('District Authority');
    expect(
      plan.cautions.some((c) => c.title.includes('Inter-District Notice Forwarding Alert')),
    ).toBe(true);
    expect(
      plan.documents.some((d) => d.id === 'doc-other-state-residence'),
    ).toBe(true);
  });

  it('keeps same-state HMA Section 8 free of universal 30-day notice and excludes inter-state-only docs', () => {
    const plan = buildJurisdictionPlan({
      partyAStateCode: 'KL',
      partyBStateCode: 'KL',
      filingStateCode: 'KL',
      localBodyType: 'gram_panchayat',
      procedureId: 'hma_section_8',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });

    expect(plan.isInterState).toBe(false);
    expect(plan.requiresOtherDistrictForwarding).toBe(false);
    expect(plan.procedure.noticeDays).toBe(0);
    expect(plan.localBodyGuidance.tierLabel).toContain('Gram Panchayat');
    expect(plan.documents.some((d) => d.id === 'doc-other-state-residence')).toBe(false);
    expect(plan.documents.some((d) => d.id === 'doc-solemnisation-evidence')).toBe(true);
    expect(plan.stages.some((s) => s.id === 'stage-notice-window')).toBe(false);
  });

  it('handles local-body tier differences across municipality, cantonment, and unsure area', () => {
    const muni = buildJurisdictionPlan({
      partyAStateCode: 'MH',
      partyBStateCode: 'MH',
      filingStateCode: 'MH',
      localBodyType: 'municipality_council',
      procedureId: 'other_state_act',
    });
    expect(muni.localBodyGuidance.tierLabel).toContain('Municipality');

    const cant = buildJurisdictionPlan({
      partyAStateCode: 'MH',
      partyBStateCode: 'MH',
      filingStateCode: 'MH',
      localBodyType: 'cantonment_board',
      procedureId: 'other_state_act',
    });
    expect(cant.localBodyGuidance.tierLabel).toContain('Cantonment');

    const unsure = buildJurisdictionPlan({
      partyAStateCode: 'OTHER',
      partyBStateCode: 'OTHER',
      filingStateCode: 'OTHER',
      localBodyType: 'unsure_local_body',
      procedureId: 'hma_section_8',
    });
    expect(unsure.localBodyGuidance.tierLabel).toContain('Confirmation Needed');
    expect(unsure.relevantSources.some((s) => s.id === 'src-in-igod')).toBe(true);
  });

  it('warns when 30-day SMA residence threshold is unmet or unsure, and surfaces UP conflict & safety mode', () => {
    const unmet = buildJurisdictionPlan({
      partyAStateCode: 'UP',
      partyBStateCode: 'TN',
      filingStateCode: 'UP',
      procedureId: 'sma_chapter_3',
      residencyDuration: 'less_than_30_days',
      safetyConcern: true,
    });

    expect(unmet.cautions.some((c) => c.title.includes('Conflicting'))).toBe(true);
    expect(
      unmet.cautions.some((c) => c.title.includes('30-Day Residence Threshold')),
    ).toBe(true);
    expect(
      unmet.cautions.some((c) => c.title.includes('Safety & Confidentiality Priority')),
    ).toBe(true);

    const unsureRes = buildJurisdictionPlan({
      procedureId: 'sma_chapter_2',
      residencyDuration: 'unsure_duration',
    });
    expect(
      unsureRes.cautions.some((c) => c.title.includes('Verify 30-Day Residence Dates')),
    ).toBe(true);
  });

  it('handles Foreign Marriage Act awareness routing without claiming municipal jurisdiction', () => {
    const foreign = buildJurisdictionPlan({
      procedureId: 'foreign_marriage_awareness',
      localBodyType: 'gram_panchayat',
    });
    expect(foreign.localBodyGuidance.tierLabel).toContain('Consular');
    expect(foreign.documents.some((d) => d.id === 'doc-foreign-no-impediment')).toBe(true);
    expect(getProcessStages('foreign_marriage_awareness').some((s) => s.id === 'stage-notice-window')).toBe(false);
    expect(getDocumentsForPlan({ procedureId: 'foreign_marriage_awareness', isInterState: false }).length).toBeGreaterThan(3);
  });

  it('evaluates all source freshness statuses accurately including edge dates', () => {
    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'verified', lastVerifiedDate: '2026-12-01' },
        '2026-12-30',
      ).status,
    ).toBe('verified');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'verified', lastVerifiedDate: '2026-09-12' },
        '2026-12-30',
      ).status,
    ).toBe('aging');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'verified', lastVerifiedDate: '2026-04-10' },
        '2026-12-30',
      ).status,
    ).toBe('stale');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'verified', lastVerifiedDate: '' },
        '2026-12-30',
      ).status,
    ).toBe('incomplete');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'verified', lastVerifiedDate: '2027-02-01' },
        '2026-12-30',
      ).status,
    ).toBe('incomplete');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'conflicting', lastVerifiedDate: '2026-12-01' },
        '2026-12-30',
      ).status,
    ).toBe('conflicting');

    expect(
      evaluateSourceFreshness(
        { reportedStatus: 'unavailable', lastVerifiedDate: '2026-12-01' },
        '2026-12-30',
      ).status,
    ).toBe('unavailable');
  });

  it('summarizes and filters catalog sources across all quality states', () => {
    const health = summarizeSourceHealth(OFFICIAL_SOURCES, DEFAULT_REFERENCE_DATE);
    expect(health.total).toBe(OFFICIAL_SOURCES.length);
    expect(health.verified).toBeGreaterThan(0);
    expect(health.aging).toBeGreaterThan(0);
    expect(health.stale).toBeGreaterThan(0);
    expect(health.conflicting).toBeGreaterThan(0);
    expect(health.incomplete).toBeGreaterThan(0);
    expect(health.unavailable).toBeGreaterThan(0);

    const mhLocal = filterOfficialSources(OFFICIAL_SOURCES, {
      tier: 'local_body',
      stateCode: 'MH',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(mhLocal.some((s) => s.id === 'src-mh-mcgm')).toBe(true);

    const none = filterOfficialSources(OFFICIAL_SOURCES, {
      query: 'nonexistent-query-xyz',
    });
    expect(none).toHaveLength(0);
  });

  it('creates sanitized local entries, correction drafts, and safe exports', () => {
    const entry = createSanitizedTrackerEntry({
      maskedRef: 'SMA-DL-01',
      label: 'Check notice copy',
      notes: 'Applicant: Asha Sharma phone 9876543210',
      status: 'waiting_30_day_window',
    });
    expect(entry.officiallyConfirmed).toBe(false);
    expect(entry.transmitted).toBe(false);
    expect(entry.notes).not.toContain('9876543210');
    expect(entry.notes).toContain('[REDACTED-NAME]');

    const draft = buildCorrectionReportDraft({
      sourceId: 'src-up-igrs',
      issueType: 'conflicting_district_practice',
      details: 'Email officer@example.org about conflicting notice rules.',
      suggestedOfficialUrl: 'https://evil.example.com/fake',
    });
    expect(draft.transmitted).toBe(false);
    expect(draft.isLocalDraftOnly).toBe(true);
    expect(draft.suggestedUrlRejected).toBe(true);
    expect(draft.suggestedOfficialUrl).toBe('');
    expect(draft.details).toContain('[REDACTED-EMAIL]');

    const plan = buildJurisdictionPlan();
    const textExport = exportTrackerAsText([entry], plan);
    expect(textExport).toContain('NOT a government filing');
    expect(textExport).toContain('SMA-DL-01');

    const jsonExport = JSON.parse(exportTrackerAsJson([entry]));
    expect(jsonExport.entries[0].transmitted).toBe(false);
    expect(jsonExport.entries[0].officiallyConfirmed).toBe(false);
  });
});
