import { describe, expect, it } from 'vitest';
import { getSourceById, ILLUSTRATIVE_SAMPLE_ENTRIES } from './catalog.js';
import {
  buildRedactedComplaintDraft,
  evaluateRenewalWindow,
  evaluateSourceFreshness,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  filterOfficialSources,
  formatGapReportMarkdown,
  getEvidenceChecklistForIssue,
  resolveGroundwaterGuidance,
  summarizeSourceHealth,
} from './engine.js';

describe('source freshness evaluation', () => {
  it('classifies verified, aging, stale, expired, conflicting, missing, and unavailable honestly', () => {
    expect(evaluateSourceFreshness(getSourceById('src-cgwa-bhuneer'), '2026-12-29').status).toBe(
      'verified',
    );
    expect(evaluateSourceFreshness(getSourceById('src-tn-sgswrdc'), '2026-12-29').status).toBe(
      'aging',
    );
    expect(evaluateSourceFreshness(getSourceById('src-gsda-mh'), '2026-12-29').status).toBe(
      'stale',
    );
    expect(
      evaluateSourceFreshness(getSourceById('src-legacy-window-expired'), '2026-12-29').status,
    ).toBe('expired');
    expect(
      evaluateSourceFreshness(getSourceById('src-cgwa-2023-amendment'), '2026-12-29').status,
    ).toBe('conflicting');
    expect(
      evaluateSourceFreshness(getSourceById('src-tg-missing-portal'), '2026-12-29').status,
    ).toBe('missing');
    expect(
      evaluateSourceFreshness(getSourceById('src-live-api-unavailable'), '2026-12-29').status,
    ).toBe('unavailable');
  });

  it('flags future lastVerifiedDate as conflicting and >365 days as expired', () => {
    expect(
      evaluateSourceFreshness(getSourceById('src-cgwa-bhuneer'), '2026-12-01').status,
    ).toBe('conflicting');
    expect(
      evaluateSourceFreshness(getSourceById('src-gsda-mh'), '2027-06-01').status,
    ).toBe('expired');
  });

  it('summarizes health across all statuses without zeros for real edge cases', () => {
    const summary = summarizeSourceHealth('2026-12-29');
    expect(summary.verified).toBeGreaterThan(5);
    expect(summary.stale).toBeGreaterThanOrEqual(1);
    expect(summary.expired).toBeGreaterThanOrEqual(1);
    expect(summary.conflicting).toBeGreaterThanOrEqual(1);
    expect(summary.missing).toBeGreaterThanOrEqual(1);
    expect(summary.unavailable).toBeGreaterThanOrEqual(1);
  });
});

describe('jurisdiction branching & cautious exemptions', () => {
  it('routes Karnataka to KGWA and excludes CGWA-only fee rules', () => {
    const result = resolveGroundwaterGuidance({
      stateId: 'KA',
      usageCategory: 'industry',
      stressZone: 'over_exploited',
      borewellStatus: 'proposed_new',
    });
    expect(result.profile.primaryAuthority).toContain('KGWA');
    expect(result.outcomeId).toBe('restricted_verify_ban_or_noc');
    expect(result.applicableRules.some((r) => r.appliesToCentralOnly)).toBe(false);
    expect(result.profile.feesStatus).toBe('missing');
  });

  it('surfaces dual-overlap conflict warning on Maharashtra and Delhi domestic caveat', () => {
    const mh = resolveGroundwaterGuidance({
      stateId: 'MH',
      usageCategory: 'industry',
      stressZone: 'semi_critical',
    });
    expect(mh.profile.frameworkType).toBe('dual_overlap');
    expect(mh.conflictWarning).toMatch(/S\.O\. 3289\(E\)/i);
    expect(mh.nonVerifiedSourceFlags.length).toBeGreaterThan(0);

    const dl = resolveGroundwaterGuidance({
      stateId: 'DL',
      usageCategory: 'domestic_individual',
      stressZone: 'unknown',
    });
    expect(dl.outcomeId).toBe('conditional_verify_exemption');
    expect(dl.headline).toMatch(/do NOT assume domestic/i);
  });

  it('keeps agricultural/domestic exemptions cautious with voiding caveats', () => {
    const agri = resolveGroundwaterGuidance({
      stateId: 'CENTRAL_CGWA',
      usageCategory: 'agriculture',
      stressZone: 'safe',
    });
    expect(agri.outcomeId).toBe('cautious_general_exemption');
    expect(agri.exemptionCaveats.some((c) => /commercial aquaculture|bottling/i.test(c))).toBe(
      true,
    );

    const other = resolveGroundwaterGuidance({
      stateId: 'OTHER',
      usageCategory: 'domestic_individual',
    });
    expect(other.outcomeId).toBe('unknown_needs_official_check');
  });
});

describe('renewal window checker, filtering, drafts & exports', () => {
  it('distinguishes CGWA 90-day deemed-extension window from State Authority rules', () => {
    expect(
      evaluateRenewalWindow({
        expiryDate: '2026-12-20',
        referenceDate: '2026-12-29',
        frameworkType: 'central_cgwa',
      }).status,
    ).toBe('expired');
    expect(
      evaluateRenewalWindow({
        expiryDate: '2027-02-15',
        referenceDate: '2026-12-29',
        frameworkType: 'central_cgwa',
      }).status,
    ).toBe('urgent_window');
    expect(
      evaluateRenewalWindow({
        expiryDate: '2027-02-15',
        referenceDate: '2026-12-29',
        frameworkType: 'state_authority',
      }).status,
    ).toBe('urgent_verify_state');
    expect(
      evaluateRenewalWindow({
        expiryDate: '2027-08-01',
        referenceDate: '2026-12-29',
        frameworkType: 'central_cgwa',
      }).status,
    ).toBe('on_track');
    expect(evaluateRenewalWindow({ expiryDate: 'bad-date' }).status).toBe('invalid');
  });

  it('filters sources accurately and returns empty array for unmatched query', () => {
    expect(filterOfficialSources({ statusFilter: 'missing' }).length).toBeGreaterThanOrEqual(1);
    expect(filterOfficialSources({ jurisdictionFilter: 'KA' }).map((s) => s.id)).toEqual([
      'src-kgwa-ka',
    ]);
    expect(filterOfficialSources({ query: 'zzz-does-not-exist-999' })).toEqual([]);
  });

  it('tailors evidence checklists, builds redacted drafts, and neutralizes CSV exports', () => {
    const openWellChecklist = getEvidenceChecklistForIssue('open_abandoned_borewell');
    expect(openWellChecklist.some((i) => /112/.test(i.label))).toBe(true);

    const draft = buildRedactedComplaintDraft({
      ...ILLUSTRATIVE_SAMPLE_ENTRIES[1],
      notes: 'Call 9876543210 about unlicensed pumping near main road.',
    });
    expect(draft).toContain('DRAFT ONLY — NOT SUBMITTED');
    expect(draft).not.toContain('9876543210');

    const csv = exportEntriesAsCsv([
      { ...ILLUSTRATIVE_SAMPLE_ENTRIES[0], publicLabel: '=HYPERLINK("http://evil")' },
    ]);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');

    const parsedJson = JSON.parse(exportEntriesAsJson(ILLUSTRATIVE_SAMPLE_ENTRIES));
    expect(parsedJson.submittedByPlatform).toBe(false);
    expect(parsedJson.officiallyConfirmed).toBe(false);

    const md = formatGapReportMarkdown({
      sourceId: 'src-tg-missing-portal',
      stateId: 'TG',
      summary: 'Contact 9876543210 for updated link.',
      officialUrlHint: 'http://insecure.example.com',
    });
    expect(md).not.toContain('9876543210');
    expect(md).toContain('only HTTPS official URLs allowed');
  });
});
