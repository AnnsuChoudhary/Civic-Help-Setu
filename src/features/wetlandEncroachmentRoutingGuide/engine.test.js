import { describe, expect, it } from 'vitest';
import {
  buildPrivacySafeExport,
  buildRoutingPlan,
  evaluateSourceStatus,
  filterOfficialSources,
  summarizeSourceHealth,
  validateCaseEntry,
} from './engine.js';
import { OFFICIAL_SOURCES, PRIVACY_SAFE_SAMPLE_CASES } from './catalog.js';

describe('wetlandEncroachmentRoutingGuide domain engine (#6482)', () => {
  it('evaluates verified, stale (>180d), unavailable, conflicting, incomplete, and unsafe sources', () => {
    expect(
      evaluateSourceStatus(OFFICIAL_SOURCES.find((s) => s.id === 'src-moef'), '2026-12-27').status,
    ).toBe('verified');
    expect(
      evaluateSourceStatus(OFFICIAL_SOURCES.find((s) => s.id === 'src-up-wetlands'), '2026-12-27')
        .status,
    ).toBe('stale');
    expect(
      evaluateSourceStatus(OFFICIAL_SOURCES.find((s) => s.id === 'src-odisha-wildlife'), '2026-12-27')
        .status,
    ).toBe('unavailable');
    expect(
      evaluateSourceStatus(OFFICIAL_SOURCES.find((s) => s.id === 'src-delhi-swa'), '2026-12-27')
        .status,
    ).toBe('conflicting');
    expect(
      evaluateSourceStatus(OFFICIAL_SOURCES.find((s) => s.id === 'src-mp-epco'), '2026-12-27')
        .status,
    ).toBe('incomplete');

    const unsafe = evaluateSourceStatus(
      { url: 'http://fake.test', availability: 'verified', lastVerifiedDate: '2026-12-27' },
      '2026-12-27',
    );
    expect(unsafe.status).toBe('unavailable');
    expect(unsafe.safeUrl).toBeNull();

    const summary = summarizeSourceHealth(OFFICIAL_SOURCES, '2026-12-27');
    expect(summary.total).toBe(OFFICIAL_SOURCES.length);
    expect(summary.stale).toBeGreaterThanOrEqual(1);
    expect(summary.unavailable).toBeGreaterThanOrEqual(1);
    expect(summary.conflicting).toBeGreaterThanOrEqual(1);
    expect(summary.incomplete).toBeGreaterThanOrEqual(1);
  });

  it('routes authorities accurately across wetland categories, states, and issue types', () => {
    const forestPlan = buildRoutingPlan({
      stateCode: 'OD',
      wetlandCategoryId: 'forest_or_protected',
      issueTypeId: 'tree_or_habitat_damage',
    });
    expect(forestPlan.primaryDepartment).toMatch(/Forest & Wildlife/i);
    expect(forestPlan.recommendedAuthorities.some((a) => a.id === 'auth-forest')).toBe(true);
    expect(forestPlan.stateSpecificAlerts.length).toBeGreaterThanOrEqual(1);
    expect(forestPlan.submitsOfficially).toBe(false);
    expect(forestPlan.verifiesEligibilityOrLegality).toBe(false);

    const sewagePlan = buildRoutingPlan({
      stateCode: 'TN',
      districtId: 'tn-chennai',
      wetlandCategoryId: 'rule7_notified',
      issueTypeId: 'solid_waste_sewage',
    });
    expect(sewagePlan.urgentEscalationRecommended).toBe(true);
    expect(sewagePlan.recommendedAuthorities.some((a) => a.id === 'auth-spcb')).toBe(true);

    const atlasPlan = buildRoutingPlan({
      stateCode: 'UP',
      wetlandCategoryId: 'inventory_only',
      issueTypeId: 'boundary_dispute_record',
    });
    expect(atlasPlan.overlapNotes.some((n) => n.includes('1:50,000'))).toBe(true);
    expect(atlasPlan.stateSpecificAlerts.some((a) => a.evaluation.status === 'stale')).toBe(true);

    const escalationPlan = buildRoutingPlan({
      stateCode: 'OTHER',
      issueTypeId: 'unanswered_complaint',
    });
    expect(escalationPlan.recommendedAuthorities.some((a) => a.id === 'auth-cpgrams')).toBe(true);
    expect(escalationPlan.recommendedAuthorities.some((a) => a.id === 'auth-ngt')).toBe(true);
    expect(escalationPlan.recommendedAuthorities.some((a) => a.id === 'auth-rti')).toBe(true);
  });

  it('filters official sources by query, state, and verification status', () => {
    expect(filterOfficialSources(OFFICIAL_SOURCES, { statusFilter: 'stale' }).length).toBe(1);
    expect(filterOfficialSources(OFFICIAL_SOURCES, { stateCode: 'KL', query: 'Ashtamudi' }).length).toBe(1);
    expect(filterOfficialSources(OFFICIAL_SOURCES, { query: 'zzz-no-match-999' })).toHaveLength(0);
  });

  it('validates duplicate references, chronology, and auto-redacts notes', () => {
    const dup = validateCaseEntry(
      {
        maskedReference: 'DEMO-KL-****-204',
        title: 'Duplicate reference attempt',
        stageId: 'observation_logged',
      },
      PRIVACY_SAFE_SAMPLE_CASES,
    );
    expect(dup.valid).toBe(false);
    expect(dup.errors.maskedReference).toMatch(/already exists/i);

    const badDates = validateCaseEntry({
      maskedReference: 'SWAK-****-901',
      title: 'Out of order dates',
      stageId: 'evidence_submitted',
      submittedDate: '2026-12-10',
      lastUpdatedDate: '2026-11-01',
    });
    expect(badDates.valid).toBe(false);
    expect(badDates.errors.lastUpdatedDate).toMatch(/earlier than submission date/i);

    const validWithPii = validateCaseEntry({
      maskedReference: 'SWAK-****-902',
      title: 'Culvert debris note',
      stageId: 'acknowledgement_received',
      submittedDate: '2026-12-01',
      lastUpdatedDate: '2026-12-10',
      sanitizedNotes: 'complainant: Meera Nair, phone 9876543210, filed at collectorate.',
    });
    expect(validWithPii.valid).toBe(true);
    expect(validWithPii.redactedWarnings.length).toBeGreaterThan(0);
    expect(validWithPii.sanitizedEntry.officiallyConfirmed).toBe(false);
    expect(validWithPii.sanitizedEntry.sanitizedNotes).not.toContain('Meera Nair');
    expect(validWithPii.sanitizedEntry.sanitizedNotes).not.toContain('9876543210');
  });

  it('exports privacy-safe JSON, formula-safe CSV, and TXT summaries', () => {
    const sample = [
      {
        ...PRIVACY_SAFE_SAMPLE_CASES[0],
        title: '=cmd|test',
        sanitizedNotes: 'landholder: Ravi Sharma, email ravi@example.org',
      },
    ];
    const json = JSON.parse(buildPrivacySafeExport(sample, 'json'));
    expect(json.entries[0].officiallyConfirmed).toBe(false);
    expect(json.entries[0].sanitizedNotes).not.toContain('Ravi Sharma');

    const csv = buildPrivacySafeExport(sample, 'csv');
    expect(csv).toContain(`"'=cmd|test"`);
    expect(csv).not.toContain('ravi@example.org');

    const txt = buildPrivacySafeExport(sample, 'txt');
    expect(txt).toContain('NOT an official government filing');
    expect(txt).not.toContain('Ravi Sharma');
  });
});
