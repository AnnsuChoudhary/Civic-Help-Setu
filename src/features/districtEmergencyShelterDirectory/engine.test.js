import { describe, it, expect } from 'vitest';
import {
  DIRECTORY_META,
  OFFICIAL_SOURCES,
  SHELTERS,
} from './catalog.js';
import {
  buildCorrectionPacket,
  buildDatasetAudit,
  buildFacilitySummary,
  buildPrintableShelterBrief,
  evaluateFreshness,
  filterShelters,
  fnv1aChecksum,
  getShelterFreshness,
  resolveAuthority,
  sortShelters,
} from './engine.js';

describe('evaluateFreshness', () => {
  it('classifies fresh, aging, stale, and unknown dates accurately', () => {
    const ref = '2026-12-27';
    expect(evaluateFreshness('2026-12-27', { referenceDate: ref }).state).toBe('fresh');
    expect(evaluateFreshness('2026-12-27', { referenceDate: ref }).label).toBe('Verified today');
    expect(evaluateFreshness('2026-12-25', { referenceDate: ref }).state).toBe('fresh');
    expect(evaluateFreshness('2026-12-22', { referenceDate: ref }).state).toBe('aging');
    expect(evaluateFreshness('2026-12-10', { referenceDate: ref }).state).toBe('stale');
    expect(evaluateFreshness('2026-12-10', { referenceDate: ref }).ageDays).toBe(17);
    expect(evaluateFreshness('', { referenceDate: ref }).state).toBe('unknown');
    expect(evaluateFreshness('2026-02-30', { referenceDate: ref }).state).toBe('unknown');
  });
});

describe('getShelterFreshness', () => {
  it('propagates stale linked official sources into needsAttention', () => {
    const conflictingShelter = SHELTERS.find((s) => s.id === 'kl-wyn-col-04');
    const result = getShelterFreshness(conflictingShelter, {
      sources: OFFICIAL_SOURCES,
      referenceDate: DIRECTORY_META.referenceDate,
    });
    expect(result.staleSourceCount).toBeGreaterThan(0);
    expect(result.needsAttention).toBe(true);
    expect(result.staleSourceTitles.some((t) => t.includes('Archived'))).toBe(true);
  });

  it('marks unavailable shelter with missing date as unknown and needsAttention', () => {
    const down = SHELTERS.find((s) => s.status === 'unavailable');
    const result = getShelterFreshness(down);
    expect(result.state).toBe('unknown');
    expect(result.needsAttention).toBe(true);
  });
});

describe('filterShelters & sortShelters', () => {
  it('filters by state, district, and department including secondary departments', () => {
    const res = filterShelters(SHELTERS, {
      stateId: 'kerala',
      districtId: 'wayanad',
      departmentId: 'animal-welfare',
    });
    expect(res.length).toBeGreaterThanOrEqual(2);
    expect(res.every((s) => s.stateId === 'kerala' && s.districtId === 'wayanad')).toBe(true);
  });

  it('filters by accessibility, water, medical, menstrual hygiene, and pet policies', () => {
    const res = filterShelters(SHELTERS, {
      requireRamp: true,
      requireAccessibleToilet: true,
      requireTestedWater: true,
      requireMedical: true,
      requireMenstrualHygiene: true,
      petFilter: 'pets_allowed',
    });
    expect(res.map((s) => s.id)).toEqual(['od-bls-mcs-01', 'kl-wyn-com-03']);
  });

  it('filters service animals, superseded records, stale freshness, and search query', () => {
    expect(filterShelters(SHELTERS, { hideSuperseded: true }).some((s) => s.status === 'superseded')).toBe(false);
    expect(filterShelters(SHELTERS, { freshness: 'stale' }).length).toBeGreaterThanOrEqual(2);
    expect(filterShelters(SHELTERS, { petFilter: 'service_animals' }).length).toBeGreaterThanOrEqual(4);
    expect(filterShelters(SHELTERS, { query: 'veranda crate' }).map((s) => s.id)).toEqual(['kl-wyn-com-03']);
  });

  it('sorts deterministically by status priority, freshness, capacity, and name', () => {
    const byStatus = sortShelters(SHELTERS, 'status_priority');
    expect(byStatus[0].status).toBe('verified');
    expect(byStatus[byStatus.length - 1].status).toBe('superseded');

    const byCapacity = sortShelters(SHELTERS, 'capacity_desc');
    expect(byCapacity[0].publishedCapacity).toBe(350);
    expect(byCapacity[byCapacity.length - 1].publishedCapacity).toBeNull();

    const byName = sortShelters(SHELTERS, 'name');
    expect(byName[0].name.localeCompare(byName[1].name)).toBeLessThanOrEqual(0);
  });
});

describe('resolveAuthority & buildFacilitySummary', () => {
  it('resolves department-specific official links for animal welfare and accessibility', () => {
    const vet = resolveAuthority({
      stateId: 'assam',
      districtId: 'kamrup-metro',
      departmentId: 'animal-welfare',
    });
    expect(vet.state.name).toBe('Assam');
    expect(vet.officialLinks.some((l) => l.id === 'awbi-main')).toBe(true);
    expect(vet.officialLinks.some((l) => l.id === 'dahd-main')).toBe(true);

    const acc = resolveAuthority({
      stateId: 'kerala',
      districtId: 'wayanad',
      departmentId: 'accessibility-welfare',
    });
    expect(acc.officialLinks.some((l) => l.id === 'depwd-accessibility')).toBe(true);
  });

  it('highlights gaps accurately for incomplete records', () => {
    const incomplete = SHELTERS.find((s) => s.status === 'incomplete');
    const summary = buildFacilitySummary(incomplete);
    expect(summary.hasGaps).toBe(true);
    expect(summary.gaps.some((g) => g.toLowerCase().includes('ramp'))).toBe(true);
  });
});

describe('audit, correction packet, and printable brief', () => {
  it('computes honest dataset audit counts', () => {
    const audit = buildDatasetAudit(SHELTERS, OFFICIAL_SOURCES, DIRECTORY_META.referenceDate);
    expect(audit.totalShelters).toBe(SHELTERS.length);
    expect(audit.statusCounts.verified).toBe(2);
    expect(audit.statusCounts.stale).toBe(1);
    expect(audit.statusCounts.conflicting).toBe(1);
    expect(audit.statusCounts.incomplete).toBe(1);
    expect(audit.statusCounts.unavailable).toBe(1);
    expect(audit.statusCounts.superseded).toBe(1);
    expect(audit.staleSourceCount).toBeGreaterThanOrEqual(1);
  });

  it('builds redacted local-only correction packet with deterministic checksum', () => {
    const shelter = SHELTERS[0];
    const draft = {
      shelterId: shelter.id,
      submitterRole: 'local_official',
      section: 'petPolicy',
      observedDate: '2026-12-27',
      referenceId: 'DDMA-2026-9876',
      currentIssue: 'Outdated notice cites old email clerk@example.org and phone 9876543210.',
      proposedCorrection: 'Update pet courtyard note; ref SHL-9911-A1 confirms crate area.',
      evidenceUrl: 'https://www.osdma.org/shelter-locations/?utm_source=share#top',
    };
    const p1 = buildCorrectionPacket(draft, shelter, OFFICIAL_SOURCES);
    const p2 = buildCorrectionPacket(draft, shelter, OFFICIAL_SOURCES);
    expect(p1.submissionState).toBe('NOT_SUBMITTED_LOCAL_ONLY');
    expect(p1.referenceIdMasked).toBe('••••9876');
    expect(p1.currentIssue).not.toContain('clerk@example.org');
    expect(p1.currentIssue).not.toContain('9876543210');
    expect(p1.proposedCorrection).not.toContain('SHL-9911-A1');
    expect(p1.evidenceUrl).toBe('https://www.osdma.org/shelter-locations/');
    expect(p1.checksum).toBe(p2.checksum);
    expect(fnv1aChecksum('hello')).toHaveLength(8);
  });

  it('creates plain-text printable brief including disclaimer and official URLs', () => {
    const brief = buildPrintableShelterBrief(SHELTERS[0], OFFICIAL_SOURCES);
    expect(brief).toContain('Illustrative Sample');
    expect(brief).toContain('https://www.osdma.org/shelter-locations/');
    expect(brief).toContain('SACHET');
  });
});
