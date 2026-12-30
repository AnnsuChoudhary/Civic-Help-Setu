import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  buildCorrectionReportPayload,
  buildSanitizedRequestDraft,
  computeChecklistProgress,
  evaluateSourceFreshness,
  exportCaseLogToCsv,
  exportCaseLogToJson,
  filterOfficialSources,
  resolvePatientRightsWorkflow,
} from './engine.js';

describe('evaluateSourceFreshness', () => {
  const ref = '2026-12-30';

  it('classifies fresh, aging, stale, and future-dated records accurately', () => {
    expect(evaluateSourceFreshness({ url: 'https://example.gov.in/', lastVerified: '2026-12-01' }, ref).status).toBe('fresh');
    expect(evaluateSourceFreshness({ url: 'https://example.gov.in/', lastVerified: '2026-09-12' }, ref).status).toBe('aging');
    expect(evaluateSourceFreshness({ url: 'https://example.gov.in/', lastVerified: '2026-06-15' }, ref).status).toBe('stale');
    expect(evaluateSourceFreshness({ url: 'https://example.gov.in/', lastVerified: '2027-01-10' }, ref).status).toBe('future_dated');
  });

  it('respects explicit unavailable, conflicting, superseded, and unverified states', () => {
    expect(evaluateSourceFreshness({ url: '', lastVerified: null, statusOverride: 'unavailable' }, ref).status).toBe('unavailable');
    expect(evaluateSourceFreshness({ url: 'https://www.nmc.org.in/', lastVerified: '2026-10-20', statusOverride: 'conflicting' }, ref).status).toBe('conflicting');
    expect(evaluateSourceFreshness({ url: '', lastVerified: '2024-03-10', statusOverride: 'superseded' }, ref).status).toBe('superseded');
    expect(evaluateSourceFreshness({ url: '', lastVerified: null }, ref).status).toBe('unverified');
  });
});

describe('resolvePatientRightsWorkflow jurisdiction routing', () => {
  it('routes Central/autonomous hospitals to parent Ministry and CPGRAMS instead of State CMO', () => {
    const wf = resolvePatientRightsWorkflow({
      stateId: 'DL',
      hospitalTier: 'central_autonomous',
      issueCategory: 'referral_transfer',
      localBodyType: 'municipal_corporation',
    });
    expect(wf.isCentral).toBe(true);
    expect(wf.primaryTier).toBe('central');
    expect(wf.primaryAuthority).toContain('Parent Central Ministry');
    expect(wf.tierBreakdown.find((t) => t.tier === 'state').active).toBe(false);
    expect(wf.relevantSources.some((s) => s.id === 'cpgrams')).toBe(true);
    expect(wf.relevantSources.some((s) => s.id === 'rti-online')).toBe(true);
  });

  it('routes Cantonment Board hospitals to Cantonment Board CEO / DGDE', () => {
    const wf = resolvePatientRightsWorkflow({
      stateId: 'MH',
      hospitalTier: 'cantonment_board_hospital',
      issueCategory: 'rights_violation',
      localBodyType: 'cantonment_board',
    });
    expect(wf.isCantonment).toBe(true);
    expect(wf.primaryTier).toBe('local');
    expect(wf.primaryAuthority).toContain('DGDE');
    expect(wf.relevantSources.some((s) => s.id === 'dgde-cantt')).toBe(true);
  });

  it('routes Municipal Corporation hospitals through ULB Health Department', () => {
    const wf = resolvePatientRightsWorkflow({
      stateId: 'MH',
      hospitalTier: 'municipal_corporation_hospital',
      issueCategory: 'grievance_escalation',
      localBodyType: 'municipal_corporation',
      hasWrittenRequest: true,
    });
    expect(wf.isMunicipal).toBe(true);
    expect(wf.primaryAuthority).toContain('ULB Chief Medical Officer of Health');
    expect(wf.escalationSteps.find((s) => s.step === 3).recommendedNow).toBe(true);
  });

  it('surfaces state-specific caveats for West Bengal, Rajasthan, and unknown fallback states', () => {
    const wb = resolvePatientRightsWorkflow({
      stateId: 'WB',
      hospitalTier: 'district_hospital',
      issueCategory: 'medical_records_delay',
      localBodyType: 'municipality_nagar_panchayat',
    });
    expect(wb.jurisdictionNote).toContain('WBCERC');

    const rj = resolvePatientRightsWorkflow({
      stateId: 'RJ',
      hospitalTier: 'district_hospital',
      issueCategory: 'rights_violation',
      localBodyType: 'gram_panchayat_rural',
    });
    expect(rj.alerts.some((a) => a.title.includes('State Rule Conflict'))).toBe(true);

    const fallback = resolvePatientRightsWorkflow({
      stateId: 'NON_EXISTENT_STATE',
      hospitalTier: 'district_hospital',
      issueCategory: 'rights_violation',
      localBodyType: 'gram_panchayat_rural',
    });
    expect(fallback.state.id).toBe('other_india');
    expect(fallback.alerts.some((a) => a.title.includes('State Profile Unavailable'))).toBe(true);
  });

  it('surfaces emergency, ABHA, MLC, and live-lookup-unavailable notices cleanly', () => {
    const wf = resolvePatientRightsWorkflow({
      stateId: 'UP',
      hospitalTier: 'chc_phc_subcentre',
      issueCategory: 'medical_records_delay',
      localBodyType: 'gram_panchayat_rural',
      isEmergencyNow: true,
      hasAbhaOrIdBarrier: true,
      isMlcOrThirdParty: true,
    });
    expect(wf.liveLookupStatus).toBe('unavailable');
    expect(wf.alerts.some((a) => a.level === 'critical')).toBe(true);
    expect(wf.alerts.some((a) => a.title.includes('ABHA'))).toBe(true);
    expect(wf.alerts.some((a) => a.title.includes('MLC'))).toBe(true);
    expect(wf.alerts.some((a) => a.title.includes('Record Timeline Rule Conflict'))).toBe(true);
    expect(wf.relevantSources.some((s) => s.id === 'abdm-portal')).toBe(true);
    expect(wf.relevantSources.some((s) => s.id === 'edge-live-mrd-portal')).toBe(true);
  });
});

describe('drafts, filters, checklist, corrections & exports', () => {
  it('computes checklist progress safely including empty lists', () => {
    expect(computeChecklistProgress([], []).percent).toBe(0);
    expect(computeChecklistProgress([{ id: 'a' }, { id: 'b' }], ['a', 'x'])).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
  });

  it('redacts sensitive data inside generated request drafts', () => {
    const draft = buildSanitizedRequestDraft({
      stateId: 'DL',
      hospitalTier: 'district_hospital',
      issueCategory: 'medical_records_delay',
      recordTypeLabel: 'IPD Case Papers',
      notes: 'Patient Name: Asha Devi, UHID-992211, Phone 9876543210, ABHA 12-3456-7890-1234',
    });
    expect(draft.text).not.toContain('Asha Devi');
    expect(draft.text).not.toContain('UHID-992211');
    expect(draft.text).not.toContain('9876543210');
    expect(draft.text).not.toContain('12-3456-7890-1234');
    expect(draft.sensitiveDetected.length).toBeGreaterThan(0);
  });

  it('filters official directory by tier, freshness, dataKind, and query', () => {
    const edgeCases = filterOfficialSources(OFFICIAL_SOURCES, {
      dataKind: 'illustrative_edge_case',
    });
    expect(edgeCases.length).toBeGreaterThan(0);
    expect(edgeCases.every((s) => s.dataKind === 'illustrative_edge_case')).toBe(true);

    const conflicting = filterOfficialSources(OFFICIAL_SOURCES, {
      freshness: 'conflicting',
    });
    expect(conflicting.some((s) => s.id === 'nmc-ethics-regulations')).toBe(true);

    const delhi = filterOfficialSources(OFFICIAL_SOURCES, { query: 'Delhi' });
    expect(delhi.some((s) => s.id === 'dl-health')).toBe(true);
  });

  it('validates and redacts correction report payloads', () => {
    const bad = buildCorrectionReportPayload({
      issueType: 'broken_link',
      summary: 'short',
      suggestedOfficialUrl: 'http://insecure.example.com/',
    });
    expect(bad.valid).toBe(false);

    const good = buildCorrectionReportPayload({
      issueType: 'outdated_rule',
      sourceId: 'nmc-ethics-regulations',
      stateId: 'DL',
      summary: 'Updated official notification available; do not list 9876543210.',
      suggestedOfficialUrl: 'https://www.nmc.org.in/?token=secret#frag',
    });
    expect(good.valid).toBe(true);
    expect(good.payload.suggestedOfficialUrl).toBe('https://www.nmc.org.in/');
    expect(good.payload.summary).not.toContain('9876543210');
    expect(good.payload.submitted).toBe(false);
  });

  it('neutralizes CSV formula injection and strips PII in CSV/JSON exports', () => {
    const entries = [
      {
        id: 'local-1',
        shortLabel: '=CMD("calc")',
        stateId: 'UP',
        hospitalTier: 'district_hospital',
        issueCategory: 'medical_records_delay',
        localBodyType: 'municipal_corporation',
        statusId: 'preparing_documents',
        eventDate: '2026-12-20',
        notes: 'Contact 9876543210 or UHID-12345',
        provenance: 'user_entered_local_only',
      },
    ];
    const csv = exportCaseLogToCsv(entries);
    expect(csv).toContain(`"'=CMD(""calc"")"`);
    expect(csv).not.toContain('9876543210');
    expect(csv).not.toContain('UHID-12345');

    const parsed = JSON.parse(exportCaseLogToJson(entries));
    expect(parsed.entries[0].officiallyConfirmed).toBe(false);
    expect(parsed.entries[0].notes).not.toContain('9876543210');
  });
});
