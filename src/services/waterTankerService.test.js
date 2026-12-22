import { describe, it, expect, beforeEach } from 'vitest';
import {
  filterWaterAuthorities,
  searchAndSortWaterAuthorities,
  evaluateSourceFreshness,
  getAvailableStates,
  getAvailableCities,
  getAvailableWards,
  getAvailableCategories,
  migrateAuthorityV1ToV2,
  rollbackAuthorityV2ToV1,
  importWaterAuthorityRecords,
  transitionAuthorityReviewState,
  validateAndPrepareEvidenceFile,
  buildChecklistExportText,
  buildEditableIssueSummary,
  getIllustrativeWardTransparencySummary,
  maskResidentialAddress,
  calculateSlaStatus,
  buildWaterTankerChecklistItems,
  generateEscalationLetterText,
  getSavedRequests,
  saveRequest,
  deleteSavedRequest,
  clearAllSavedRequests,
} from './waterTankerService';
import { VERIFIED_WATER_TANKER_AUTHORITIES } from '../data/waterTankerAuthorities';
import {
  V1_LEGACY_AUTHORITY_FIXTURE,
  STALE_SOURCE_FIXTURE,
  INVALID_DATES_FIXTURE,
  MISSING_FIELDS_FIXTURE,
  CONFLICTING_RECORDS_FIXTURE,
} from '../data/waterTankerFixtures';

describe('waterTankerService (#724, #4311)', () => {
  let mockStorage;
  let store;

  beforeEach(() => {
    store = {};
    mockStorage = {
      getItem: (key) => store[key] || null,
      setItem: (key, value) => {
        store[key] = String(value);
      },
      removeItem: (key) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };
  });

  describe('filtering, sorting, and explainable search', () => {
    it('filters authorities by city, state, ward, and category', () => {
      const delhi = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { city: 'Delhi' });
      expect(delhi.length).toBeGreaterThanOrEqual(1);
      delhi.forEach((a) => expect(a.city).toBe('Delhi'));

      const karnataka = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { state: 'Karnataka' });
      expect(karnataka.length).toBeGreaterThanOrEqual(1);
      karnataka.forEach((a) => expect(a.state).toBe('Karnataka'));

      const bellandur = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { ward: 'Bellandur' });
      expect(bellandur.length).toBeGreaterThanOrEqual(1);
      expect(bellandur[0].shortCode).toBe('BWSSB');

      const withSchedule = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { category: 'schedule' });
      expect(withSchedule.length).toBeGreaterThanOrEqual(1);
      withSchedule.forEach((a) => expect(a.categories).toContain('schedule'));
    });

    it('matches by record identifier and explains matched fields without implying eligibility', () => {
      const { results, matchMeta } = searchAndSortWaterAuthorities(
        VERIFIED_WATER_TANKER_AUTHORITIES,
        { search: 'delhi-djb-central' }
      );
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('delhi-djb-central');
      expect(matchMeta['delhi-djb-central'].matchedFields).toContain('id');
      expect(matchMeta['delhi-djb-central'].explanation).toContain('not eligibility');
      expect(matchMeta['delhi-djb-central'].eligibilityDisclaimer).toContain('does not imply eligibility');
    });

    it('orders deterministically by tariff_low_high and authority_az', () => {
      const byTariff = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { sortBy: 'tariff_low_high' });
      for (let i = 1; i < byTariff.length; i += 1) {
        expect(byTariff[i].pricingStructure.standardRateInr).toBeGreaterThanOrEqual(
          byTariff[i - 1].pricingStructure.standardRateInr
        );
      }
      const byName = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { sortBy: 'authority_az' });
      expect(byName[0].name.localeCompare(byName[1].name)).toBeLessThanOrEqual(0);
    });

    it('extracts available states, cities, wards, and categories', () => {
      expect(getAvailableStates(VERIFIED_WATER_TANKER_AUTHORITIES)).toContain('Karnataka');
      expect(getAvailableCities(VERIFIED_WATER_TANKER_AUTHORITIES, 'Karnataka')).toEqual(['All', 'Bengaluru']);
      const delhiWards = getAvailableWards(VERIFIED_WATER_TANKER_AUTHORITIES, 'Delhi');
      expect(delhiWards.some((w) => w.includes('Karol Bagh'))).toBe(true);
      expect(getAvailableCategories(VERIFIED_WATER_TANKER_AUTHORITIES)).toContain('tariff');
    });
  });

  describe('configurable source freshness', () => {
    it('flags current records within freshness interval', () => {
      const now = new Date('2026-04-01T00:00:00.000Z');
      const res = evaluateSourceFreshness(VERIFIED_WATER_TANKER_AUTHORITIES[0], { now });
      expect(res.status).toBe('current');
      expect(res.isCurrentVerifiedFact).toBe(true);
    });

    it('flags stale records and prevents treating them as current verified facts', () => {
      const now = new Date('2026-06-01T00:00:00.000Z');
      const res = evaluateSourceFreshness(STALE_SOURCE_FIXTURE, { now });
      expect(res.status).toBe('stale');
      expect(res.isCurrentVerifiedFact).toBe(false);
      expect(res.warning).toContain('exceeding');
    });

    it('flags invalid or future verification dates explicitly', () => {
      const now = new Date('2026-06-01T00:00:00.000Z');
      const res = evaluateSourceFreshness(INVALID_DATES_FIXTURE, { now });
      expect(res.status).toBe('invalid_date');
      expect(res.isCurrentVerifiedFact).toBe(false);
    });
  });

  describe('schema migration, rollback, import deduplication, and review workflow', () => {
    it('migrates v1 -> v2 and rolls back v2 -> v1 cleanly', () => {
      const v2 = migrateAuthorityV1ToV2(V1_LEGACY_AUTHORITY_FIXTURE, { now: new Date('2026-05-01T00:00:00Z') });
      expect(v2.schemaVersion).toBe(2);
      expect(v2.auditMetadata.sourceTitle).toBeTruthy();
      expect(v2.changelog.length).toBe(1);

      const backToV1 = rollbackAuthorityV2ToV1(v2);
      expect(backToV1.schemaVersion).toBeUndefined();
      expect(backToV1.changelog).toBeUndefined();
      expect(backToV1.id).toBe(V1_LEGACY_AUTHORITY_FIXTURE.id);
    });

    it('prevents duplicate IDs and reports conflicts & invalid records during import', () => {
      const base = [CONFLICTING_RECORDS_FIXTURE[0]];
      const result = importWaterAuthorityRecords(
        base,
        [
          CONFLICTING_RECORDS_FIXTURE[0], // exact duplicate
          CONFLICTING_RECORDS_FIXTURE[1], // conflicting rate
          MISSING_FIELDS_FIXTURE, // invalid
          VERIFIED_WATER_TANKER_AUTHORITIES[0], // valid new
        ],
        { now: new Date('2026-06-01T00:00:00Z') }
      );
      expect(result.duplicates.length).toBe(1);
      expect(result.conflicts.length).toBe(1);
      expect(result.rejected.length).toBe(1);
      expect(result.accepted.length).toBe(1);
    });

    it('tracks maintainer review transitions with attribution and reason', () => {
      const denied = transitionAuthorityReviewState(VERIFIED_WATER_TANKER_AUTHORITIES[0], 'retired', {
        reviewer: '',
        reason: 'Outdated circular',
      });
      expect(denied.ok).toBe(false);

      const updated = transitionAuthorityReviewState(VERIFIED_WATER_TANKER_AUTHORITIES[0], 'needs_correction', {
        reviewer: 'maintainer-42',
        reason: 'Updated helpline number reported',
        now: new Date('2026-06-01T00:00:00Z'),
      });
      expect(updated.ok).toBe(true);
      expect(updated.record.reviewStatus).toBe('needs_correction');
      expect(updated.entry.reviewer).toBe('maintainer-42');
      expect(updated.record.changelog.length).toBeGreaterThan(
        VERIFIED_WATER_TANKER_AUTHORITIES[0].changelog.length
      );
    });
  });

  describe('evidence file validation', () => {
    it('rejects unsupported MIME types and oversized files', async () => {
      const svgRes = await validateAndPrepareEvidenceFile({
        name: 'evil.svg',
        type: 'image/svg+xml',
        size: 100,
      });
      expect(svgRes.ok).toBe(false);

      const bigRes = await validateAndPrepareEvidenceFile({
        name: 'huge.png',
        type: 'image/png',
        size: 10 * 1024 * 1024,
      });
      expect(bigRes.ok).toBe(false);
    });
  });

  describe('address privacy masking', () => {
    it('masks exact house and flat numbers while retaining ward and locality', () => {
      const raw = 'Flat 402, Block B, Green Heights, Ward 150 Bellandur, Bengaluru';
      const masked = maskResidentialAddress(raw, 'Ward 150 Bellandur', 'Bengaluru');
      expect(masked).not.toContain('Flat 402');
      expect(masked).toContain('Ward 150 Bellandur');
      expect(masked).toContain('Bengaluru');
      expect(masked).toContain('[Residential Unit Masked]');
    });

    it('masks phone numbers and personal IDs in address lines', () => {
      const raw = 'Plot 12, Contact: +91 9876543210, Karol Bagh, Delhi';
      const masked = maskResidentialAddress(raw);
      expect(masked).not.toContain('9876543210');
      expect(masked).toContain('[REDACTED_PHONE]');
    });

    it('handles empty or missing address gracefully', () => {
      expect(maskResidentialAddress('', 'Ward 80', 'Delhi')).toBe('[Residential Address Redacted], Ward 80, Delhi');
      expect(maskResidentialAddress(null)).toBe('[Residential Address Redacted]');
    });
  });

  describe('SLA breach calculation', () => {
    it('reports within, nearing, and overdue SLA states', () => {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      expect(calculateSlaStatus(twoHoursAgo, 24).status).toBe('within_sla');

      const twentyHoursAgo = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString();
      expect(calculateSlaStatus(twentyHoursAgo, 24).status).toBe('nearing_sla');

      const thirtyHoursAgo = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
      const overdue = calculateSlaStatus(thirtyHoursAgo, 24);
      expect(overdue.isDelayed).toBe(true);
      expect(overdue.status).toBe('overdue');
      expect(overdue.label).toContain('Delayed by 6 hours');
    });
  });

  describe('checklist export, editable summary, escalation letter, and ward transparency', () => {
    const testAuthority = VERIFIED_WATER_TANKER_AUTHORITIES[0];

    it('builds standard checklist and exports it with preserved source context', () => {
      const items = buildWaterTankerChecklistItems(testAuthority);
      expect(items.length).toBeGreaterThanOrEqual(5);

      const exported = buildChecklistExportText({
        authority: testAuthority,
        items,
        checked: [items[0]],
        now: new Date('2026-04-01T00:00:00Z'),
      });
      expect(exported).toContain(testAuthority.auditMetadata.sourceTitle);
      expect(exported).toContain(testAuthority.auditMetadata.sourceUrl);
      expect(exported).toContain(testAuthority.auditMetadata.publicationDate);
      expect(exported).toContain(testAuthority.auditMetadata.lastVerified);
      expect(exported).toContain('[x]');
    });

    it('builds editable issue summary distinguishing observation from verified finding', () => {
      const summary = buildEditableIssueSummary({
        authority: testAuthority,
        category: 'missed_delivery',
        incidentDate: '2026-03-05',
        ward: 'Ward 78 - Karol Bagh',
        observation: 'Flat 12 did not receive tanker scheduled for morning.',
        evidenceInventory: ['photo-1.jpg (EXIF stripped, private)'],
        now: new Date('2026-04-01T00:00:00Z'),
      });
      expect(summary).toContain('NOT a verified finding');
      expect(summary).not.toContain('Flat 12');
      expect(summary).toContain(testAuthority.auditMetadata.sourceUrl);
      expect(summary).toContain('does NOT submit');
    });

    it('generates structured formal escalation letter with masked address and source context', () => {
      const requestLog = {
        bookingReference: 'DJB-2026-TOKEN-101',
        requestDate: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
        address: 'House No 12/B, Street 4, Karol Bagh, Delhi',
        ward: 'Ward 78 - Karol Bagh',
        capacityLitres: 6000,
      };

      const letter = generateEscalationLetterText({
        requestLog,
        authority: testAuthority,
        tierIndex: 0,
      });

      expect(letter).toContain('FORMAL CITIZEN REPRESENTATION');
      expect(letter).toContain('NOT submitted automatically');
      expect(letter).toContain('DJB-2026-TOKEN-101');
      expect(letter).not.toContain('House No 12/B');
      expect(letter).toContain('[Residential Unit Masked]');
      expect(letter).toContain(testAuthority.auditMetadata.sourceUrl);
    });

    it('provides illustrative ward transparency summary with suppressed small complaint counts', () => {
      const summary = getIllustrativeWardTransparencySummary();
      expect(summary.isIllustrative).toBe(true);
      expect(summary.rows.length).toBeGreaterThanOrEqual(2);
      const w79 = summary.rows.find((r) => r.ward === 'W79');
      expect(w79.complaints).toBeNull();
      expect(w79.complaintsDisplay).toContain('fewer than 5');
      expect(JSON.stringify(summary)).not.toContain('DL01AB1234');
    });
  });

  describe('local storage request log CRUD', () => {
    it('saves, retrieves, updates, deletes, and clears request logs', () => {
      expect(getSavedRequests(mockStorage)).toEqual([]);

      const sampleReq = {
        id: 'req_001',
        authorityId: 'delhi-djb-central',
        bookingReference: 'DJB-TK-99',
        requestDate: '2026-11-14T10:00:00.000Z',
        ward: 'Ward 78 - Karol Bagh',
        status: 'requested',
      };

      expect(saveRequest(sampleReq, mockStorage)).toBe(true);
      expect(getSavedRequests(mockStorage).length).toBe(1);

      saveRequest({ ...sampleReq, status: 'delivered' }, mockStorage);
      expect(getSavedRequests(mockStorage)[0].status).toBe('delivered');

      deleteSavedRequest('req_001', mockStorage);
      expect(getSavedRequests(mockStorage)).toEqual([]);

      saveRequest({ id: 'req_1' }, mockStorage);
      clearAllSavedRequests(mockStorage);
      expect(getSavedRequests(mockStorage)).toEqual([]);
    });
  });
});

