import { describe, expect, it } from 'vitest';
import { ILLUSTRATIVE_SAMPLE_LOG, OFFICIAL_SOURCES } from './catalog.js';
import {
  buildCorrectionDraft,
  buildEscalationPacket,
  buildEvidenceLogCsv,
  buildRedactedExportJson,
  buildRedactedSummaryText,
  daysBetweenIso,
  detectRepeatPatterns,
  evaluateSourceStatus,
  filterSources,
  getSourceHealthSummary,
  resolveFloodingPlan,
} from './engine.js';

describe('freshness evaluation and source filtering', () => {
  it('promotes verified sources older than 180 days to outdated and flags edge cases', () => {
    expect(daysBetweenIso('2026-03-10', '2026-12-29')).toBeGreaterThan(180);

    const wb = OFFICIAL_SOURCES.find((s) => s.id === 'src-wb-portal');
    const wbEval = evaluateSourceStatus(wb, '2026-12-29');
    expect(wbEval.state).toBe('outdated');
    expect(wbEval.badgeText).toBe('[OUTDATED]');
    expect(wbEval.isStale).toBe(true);

    const conflict = OFFICIAL_SOURCES.find((s) => s.id === 'src-dl-overlap-conflict');
    expect(evaluateSourceStatus(conflict, '2026-12-29').state).toBe('conflicting');
    expect(evaluateSourceStatus(conflict, '2026-12-29').isDemo).toBe(true);

    const unavail = OFFICIAL_SOURCES.find((s) => s.id === 'src-illustrative-unavailable');
    expect(evaluateSourceStatus(unavail, '2026-12-29').state).toBe('unavailable');

    const bad = evaluateSourceStatus(
      {
        id: 'bad',
        title: 'Bad',
        authority: 'X',
        sourceUrl: 'http://insecure.example/',
        lastVerifiedAt: '2026-12-29',
        geography: 'IN',
        ruleVersion: 'v1',
        tier: 'central',
        freshnessState: 'verified',
        dataKind: 'official_reference',
      },
      '2026-12-29',
    );
    expect(bad.state).toBe('unverified');
  });

  it('summarizes health counts and supports filtering with demo toggle and empty result', () => {
    const summary = getSourceHealthSummary(OFFICIAL_SOURCES, '2026-12-29');
    expect(summary.total).toBe(OFFICIAL_SOURCES.length);
    expect(summary.verified).toBeGreaterThan(10);
    expect(summary.outdated).toBe(1);
    expect(summary.conflicting).toBe(1);
    expect(summary.incomplete).toBe(1);
    expect(summary.unavailable).toBe(1);
    expect(summary.illustrative).toBe(2);

    const noDemo = filterSources(OFFICIAL_SOURCES, {
      includeDemo: false,
      referenceDate: '2026-12-29',
    });
    expect(noDemo.every((s) => !s.evaluated.isDemo)).toBe(true);

    const empty = filterSources(OFFICIAL_SOURCES, {
      query: 'zzz-impossible-match',
      referenceDate: '2026-12-29',
    });
    expect(empty).toHaveLength(0);
  });
});

describe('routing and emergency-vs-routine triage', () => {
  it('routes routine blocked drains as [ROUTINE] and keeps uncertainty transparent', () => {
    const plan = resolveFloodingPlan({
      stateId: 'MH',
      issueType: 'blocked_drain',
      corridorType: 'municipal_ward',
      waterDepth: 'ankle',
      electricalHazard: 'no',
      activeTriggers: [],
    });
    expect(plan.triage).toBe('routine');
    expect(plan.triageBadge).toBe('[ROUTINE]');
    expect(plan.feeGuidance).toMatch(/not verified/i);
    expect(plan.deadlineGuidance).toMatch(/not verified/i);
    expect(plan.sources.some((s) => s.id === 'src-mh-bmc')).toBe(true);
  });

  it('escalates immediately to [EMERGENCY] for electrical hazards, triggers, or severe highway floods', () => {
    expect(
      resolveFloodingPlan({ issueType: 'electrical_hazard' }).triage,
    ).toBe('emergency');
    expect(
      resolveFloodingPlan({ issueType: 'road_flooding', electricalHazard: 'yes' }).triage,
    ).toBe('emergency');
    expect(
      resolveFloodingPlan({
        issueType: 'blocked_drain',
        activeTriggers: ['open_manhole_deep_water'],
      }).triage,
    ).toBe('emergency');
    expect(
      resolveFloodingPlan({
        issueType: 'road_flooding',
        corridorType: 'national_highway',
        waterDepth: 'knee_plus',
      }).triage,
    ).toBe('emergency');

    const cautious = resolveFloodingPlan({
      issueType: 'road_flooding',
      waterDepth: 'calf',
      electricalHazard: 'unsure',
    });
    expect(cautious.triage).toBe('routine');
    expect(cautious.precautionaryElectricalWarning).toBe(true);
  });

  it('handles jurisdiction conflicts, outdated portals, incomplete states, and unsure ownership', () => {
    const dl = resolveFloodingPlan({
      stateId: 'DL',
      issueType: 'multi_agency_overlap',
      corridorType: 'unsure_jurisdiction',
    });
    expect(dl.hasConflict).toBe(true);
    expect(dl.coordinationSteps.length).toBeGreaterThanOrEqual(4);
    expect(dl.coordinationSteps[0].role).toMatch(/Confirm Ownership/i);
    expect(dl.emergencyChannels.some((ch) => ch.number === '1033')).toBe(true);

    const wardOnly = resolveFloodingPlan({
      stateId: 'MH',
      issueType: 'blocked_drain',
      corridorType: 'municipal_ward',
    });
    expect(wardOnly.emergencyChannels.some((ch) => ch.number === '1033')).toBe(false);

    const wb = resolveFloodingPlan({ stateId: 'WB' });
    expect(wb.hasOutdated).toBe(true);

    const up = resolveFloodingPlan({ stateId: 'UP' });
    expect(up.hasIncomplete).toBe(true);

    const other = resolveFloodingPlan({ stateId: 'UNKNOWN_STATE' });
    expect(other.jurisdiction.id).toBe('OTHER');
    expect(other.hasIncomplete).toBe(true);

    const nh = resolveFloodingPlan({
      stateId: 'TN',
      issueType: 'road_flooding',
      corridorType: 'national_highway',
    });
    expect(nh.emergencyChannels.some((ch) => ch.number === '1033')).toBe(true);
    expect(nh.sources.some((s) => s.id === 'src-nhai')).toBe(true);
  });
});

describe('repeat complaints, escalation packets, and exports', () => {
  it('detects repeat multi-agency patterns and ignores single routine non-repeat entries', () => {
    const entries = [
      ...ILLUSTRATIVE_SAMPLE_LOG,
      {
        id: 'single-1',
        incidentDate: '2026-08-02',
        issueType: 'blocked_drain',
        corridorType: 'municipal_ward',
        waterDepth: 'ankle',
        electricalHazard: 'no',
        localityTag: 'One Time Lane',
        summary: 'Single occurrence cleared quickly.',
        status: 'resolved',
        isRepeat: false,
      },
    ];
    const patterns = detectRepeatPatterns(entries);
    expect(patterns).toHaveLength(1);
    expect(patterns[0].count).toBe(2);
    expect(patterns[0].isMultiAgency).toBe(true);
    expect(patterns[0].hasDemoEntries).toBe(true);
    expect(patterns[0].spanDays).toBe(15);

    const packet = buildEscalationPacket({
      entries,
      stateId: 'DL',
      localityKey: patterns[0].localityKey,
    });
    expect(packet).toContain('[ILLUSTRATIVE]');
    expect(packet).toContain('NOT a government portal');
    expect(packet).toContain('NDMA Urban Flooding Guidelines');
  });

  it('produces redacted TXT, JSON, and formula-safe CSV exports', () => {
    const plan = resolveFloodingPlan({ stateId: 'KA', issueType: 'road_flooding' });
    const txt = buildRedactedSummaryText(plan, '2026-12-29');
    expect(txt).toContain('NOT a government portal');

    const dangerousEntry = {
      id: 'x1',
      incidentDate: '2026-08-05',
      issueType: 'blocked_drain',
      corridorType: 'municipal_ward',
      waterDepth: 'ankle',
      electricalHazard: 'no',
      localityTag: '=CMD|danger',
      summary: 'Email user@example.org phone 9876543210 GRV-2026-112233',
      status: 'no_response',
      isRepeat: true,
    };

    const json = buildRedactedExportJson(plan, [dangerousEntry], '2026-12-29');
    expect(json).not.toContain('user@example.org');
    expect(json).not.toContain('9876543210');
    expect(json).not.toContain('GRV-2026-112233');

    const csv = buildEvidenceLogCsv([dangerousEntry]);
    expect(csv).toContain('"\'=CMD|danger"');
    expect(csv).not.toContain('user@example.org');
  });

  it('blocks personal data when generating correction drafts', () => {
    const blocked = buildCorrectionDraft({
      issueType: 'outdated_url',
      geography: 'Maharashtra',
      officialUrl: 'https://dm.mcgm.gov.in/',
      summary: 'Reach me at 9876543210 for details on the outdated drainage portal link.',
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.blockedCategories).toContain('phone');

    const clean = buildCorrectionDraft({
      issueType: 'missing_deadline_or_fee',
      geography: 'Karnataka — Bengaluru',
      officialUrl: 'https://ipgrs.karnataka.gov.in/',
      summary: 'Published citizen charter revision updates stormwater grievance escalation desk wording.',
    });
    expect(clean.ok).toBe(true);
    expect(JSON.parse(clean.draftJson).sent).toBe(false);
  });
});
