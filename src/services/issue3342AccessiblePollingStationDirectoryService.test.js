import { describe, it, expect } from 'vitest';
import {
  ISSUE_3342_METADATA,
  PROVENANCE_TYPES,
  OFFICIAL_ISSUER_TIERS,
  FACILITY_CATEGORIES,
  FACILITY_LISTING_STATUS,
  REPORT_TYPES,
  MODERATION_STATUSES,
  MODERATOR_ROLES,
  SEED_OFFICIAL_POLLING_STATIONS,
  isValidOfficialGovUrl,
  isValidIsoTimestamp,
  evaluateSourceFreshness,
  enforcePrivacyAndNonDisabilityInference,
  validateOfficialFacilityRecord,
  createPollingStationDirectory,
  importOfficialFacilityRecords,
  submitFacilityCorrectionReport,
  moderateFacilityReport,
  getPollingStationDirectoryEntry,
  queryPollingStationDirectory,
  getModerationQueue,
  getOfficialAccessibilityChannels,
  exportDirectoryJson,
  exportDirectoryCsv,
  buildPrintablePollingDirectoryHtml,
} from './issue3342AccessiblePollingStationDirectoryService';

const REF_DATE = new Date('2026-12-17T12:00:00Z');

describe('issue3342AccessiblePollingStationDirectoryService', () => {
  it('exposes non-identity and non-disability-inference metadata guarantees', () => {
    expect(ISSUE_3342_METADATA.issueNumber).toBe(3342);
    expect(ISSUE_3342_METADATA.exposesVoterIdentities).toBe(false);
    expect(ISSUE_3342_METADATA.infersPersonDisability).toBe(false);
    expect(ISSUE_3342_METADATA.separatesOfficialFromCitizenObservations).toBe(true);
    expect(ISSUE_3342_METADATA.requiresModerationBeforePublicDisplay).toBe(true);
  });

  describe('Official ECI/CEO/DEO source validation and timestamp freshness', () => {
    it('accepts strictly HTTPS .gov.in and .nic.in URLs and rejects insecure/commercial URLs', () => {
      expect(isValidOfficialGovUrl('https://www.eci.gov.in/persons-with-disabilities')).toBe(true);
      expect(isValidOfficialGovUrl('https://ceouttarpradesh.nic.in/amf')).toBe(true);
      expect(isValidOfficialGovUrl('http://www.eci.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://eci-example.com/list')).toBe(false);
      expect(isValidOfficialGovUrl('javascript:alert(1)')).toBe(false);
    });

    it('validates real ISO-8601 timestamps and rejects impossible calendar dates', () => {
      expect(isValidIsoTimestamp('2026-11-28T09:30:00Z')).toBe(true);
      expect(isValidIsoTimestamp('2026-12-01')).toBe(true);
      expect(isValidIsoTimestamp('2026-02-30T10:00:00Z')).toBe(false);
      expect(isValidIsoTimestamp('not-a-date')).toBe(false);
    });

    it('classifies official source timestamps as FRESH (<=90d) or STALE (>90d)', () => {
      const fresh = evaluateSourceFreshness('2026-11-28T09:30:00Z', REF_DATE);
      expect(fresh.fresh).toBe(true);
      expect(fresh.status).toBe('FRESH');

      const stale = evaluateSourceFreshness('2026-06-01T09:30:00Z', REF_DATE);
      expect(stale.fresh).toBe(false);
      expect(stale.status).toBe('STALE');
    });

    it('imports valid ECI/CEO/DEO facility records and rejects invalid or unverified ones', () => {
      const dir = createPollingStationDirectory([], { referenceDate: REF_DATE });
      const result = importOfficialFacilityRecords(
        dir,
        [
          SEED_OFFICIAL_POLLING_STATIONS[0],
          {
            stationId: 'BAD-URL-01',
            stateCode: 'KA',
            districtName: 'Bengaluru Urban',
            stationName: 'Private Blog Booth',
            issuerAuthority: OFFICIAL_ISSUER_TIERS.DEO,
            officialSourceUrl: 'https://unofficial-blog.org/stations',
            sourceDatasetId: 'BLOG-1',
            sourceTimestamp: '2026-12-01T10:00:00Z',
          },
          {
            stationId: 'BAD-DATE-02',
            stateCode: 'KA',
            districtName: 'Bengaluru Urban',
            stationName: 'Bad Date Booth',
            issuerAuthority: OFFICIAL_ISSUER_TIERS.CEO,
            officialSourceUrl: 'https://ceo.karnataka.gov.in/amf',
            sourceDatasetId: 'CEO-KA-1',
            sourceTimestamp: '2026-02-30T10:00:00Z',
          },
        ],
        { referenceDate: REF_DATE, importedAt: '2026-12-17T10:00:00Z' },
      );

      expect(result.summary.importedCount).toBe(1);
      expect(result.summary.rejectedCount).toBe(2);
      expect(result.rejected[0].stationId).toBe('BAD-URL-01');
      expect(result.rejected[1].stationId).toBe('BAD-DATE-02');
      expect(result.directory.officialStationsById['DL-AC40-PS012'].sourceTimestamp).toBe(
        '2026-11-28T09:30:00Z',
      );
    });

    it('enforces sourceTimestamp precedence so older snapshots never overwrite newer official data', () => {
      const dir = createPollingStationDirectory([SEED_OFFICIAL_POLLING_STATIONS[0]], {
        referenceDate: REF_DATE,
      });

      const olderSnapshot = {
        ...SEED_OFFICIAL_POLLING_STATIONS[0],
        sourceDatasetId: 'CEO-DL-OLD-Q2',
        sourceTimestamp: '2026-07-01T08:00:00Z',
      };
      const olderImport = importOfficialFacilityRecords(dir, [olderSnapshot], {
        referenceDate: REF_DATE,
      });
      expect(olderImport.summary.skippedOlderCount).toBe(1);
      expect(olderImport.directory.officialStationsById['DL-AC40-PS012'].sourceDatasetId).toBe(
        'CEO-DL-AMF-2026-Q4',
      );

      const newerSnapshot = {
        ...SEED_OFFICIAL_POLLING_STATIONS[0],
        sourceDatasetId: 'CEO-DL-AMF-2026-12-REV1',
        sourceTimestamp: '2026-12-15T14:00:00Z',
      };
      const newerImport = importOfficialFacilityRecords(olderImport.directory, [newerSnapshot], {
        referenceDate: REF_DATE,
      });
      expect(newerImport.summary.updatedCount).toBe(1);
      expect(newerImport.directory.officialStationsById['DL-AC40-PS012'].sourceDatasetId).toBe(
        'CEO-DL-AMF-2026-12-REV1',
      );
    });

    it('rejects official records that attempt to embed citizenObservations', () => {
      const validation = validateOfficialFacilityRecord({
        ...SEED_OFFICIAL_POLLING_STATIONS[0],
        citizenObservations: [{ description: 'Sneaked report' }],
      });
      expect(validation.valid).toBe(false);
      expect(validation.errors[0]).toContain('citizenObservations');
    });
  });

  describe('Distinguishing official listings from citizen observations and moderation workflow', () => {
    it('holds new citizen reports pending moderation and hides them from public view until approved', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });

      const submission = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'DL-AC40-PS012',
          facilityCategory: FACILITY_CATEGORIES.RAMP,
          reportType: REPORT_TYPES.DAMAGED_OR_BLOCKED,
          description: 'Temporary construction material is partially blocking the main gate ramp.',
          observedDate: '2026-12-14',
        },
        { referenceDate: REF_DATE, submittedAt: '2026-12-15T09:00:00Z' },
      );

      expect(submission.accepted).toBe(true);
      expect(submission.observation.moderationStatus).toBe(
        MODERATION_STATUSES.SUBMITTED_PENDING_MODERATION,
      );
      expect(submission.observation.isPubliclyVisible).toBe(false);
      expect(submission.observation.provenance).toBe(PROVENANCE_TYPES.CITIZEN_OBSERVATION);

      const entryBeforeApproval = getPollingStationDirectoryEntry(
        submission.directory,
        'DL-AC40-PS012',
        { referenceDate: REF_DATE },
      );
      expect(entryBeforeApproval.citizenObservations.approvedCount).toBe(0);
      expect(entryBeforeApproval.citizenObservations.pendingModerationCountHiddenFromPublic).toBe(1);
      expect(entryBeforeApproval.officialRecord.provenance).toBe(PROVENANCE_TYPES.OFFICIAL_SOURCE);
      expect(
        entryBeforeApproval.officialRecord.facilities[FACILITY_CATEGORIES.RAMP].status,
      ).toBe(FACILITY_LISTING_STATUS.AVAILABLE);

      const moderated = moderateFacilityReport(
        submission.directory,
        submission.observation.observationId,
        {
          targetStatus: MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
          moderatorRole: MODERATOR_ROLES.DEO_DATA_MODERATOR,
          moderationNote: 'Verified site photo shows temporary obstruction; flagged for DEO clearing.',
        },
        { moderatedAt: '2026-12-16T11:00:00Z' },
      );

      expect(moderated.observation.isPubliclyVisible).toBe(true);
      expect(moderated.observation.auditTrail).toHaveLength(2);

      const entryAfterApproval = getPollingStationDirectoryEntry(
        moderated.directory,
        'DL-AC40-PS012',
        { referenceDate: REF_DATE },
      );
      expect(entryAfterApproval.citizenObservations.approvedCount).toBe(1);
      expect(entryAfterApproval.citizenObservations.pendingModerationCountHiddenFromPublic).toBe(0);
      expect(entryAfterApproval.citizenObservations.observations[0].provenance).toBe(
        PROVENANCE_TYPES.CITIZEN_OBSERVATION,
      );
      // Official listing must remain intact and distinctly attributed until an official re-import.
      expect(
        entryAfterApproval.officialRecord.facilities[FACILITY_CATEGORIES.RAMP].status,
      ).toBe(FACILITY_LISTING_STATUS.AVAILABLE);
      expect(entryAfterApproval.discrepancySummary.hasDiscrepancy).toBe(true);
      expect(entryAfterApproval.discrepancySummary.discrepancies[0].facilityCategory).toBe(
        FACILITY_CATEGORIES.RAMP,
      );
    });

    it('enforces moderator roles, transition rules, and rationale on rejection or escalation', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });
      const sub = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'MH-AC187-PS045',
          facilityCategory: FACILITY_CATEGORIES.SIGNAGE,
          reportType: REPORT_TYPES.SIGNAGE_DEFICIENCY,
          description: 'Directional arrow board near rear entrance gate has faded.',
          observedDate: '2026-12-10',
        },
        { referenceDate: REF_DATE },
      );
      const obsId = sub.observation.observationId;

      expect(() =>
        moderateFacilityReport(sub.directory, obsId, {
          targetStatus: MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
          moderatorRole: 'RANDOM_USER',
        }),
      ).toThrow(/moderatorRole/);

      expect(() =>
        moderateFacilityReport(sub.directory, obsId, {
          targetStatus: MODERATION_STATUSES.REJECTED_MODERATOR,
          moderatorRole: MODERATOR_ROLES.CIVIC_DIRECTORY_MODERATOR,
          moderationNote: 'no',
        }),
      ).toThrow(/at least 8 characters/);

      const escalated = moderateFacilityReport(sub.directory, obsId, {
        targetStatus: MODERATION_STATUSES.ESCALATED_TO_DEO_CEO,
        moderatorRole: MODERATOR_ROLES.CEO_ACCESSIBILITY_NODAL,
        moderationNote: 'Forwarded to DEO Mumbai City nodal officer for signage replacement.',
      });
      expect(escalated.observation.escalatedToOfficialPortal).toBe(true);
      expect(escalated.observation.isPubliclyVisible).toBe(false);

      const resolved = moderateFacilityReport(escalated.directory, obsId, {
        targetStatus: MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC,
        moderatorRole: MODERATOR_ROLES.DEO_DATA_MODERATOR,
        moderationNote: 'Signage replaced and verified in DEO update.',
      });
      expect(resolved.observation.moderationStatus).toBe(MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC);

      // Terminal state cannot transition further
      expect(() =>
        moderateFacilityReport(resolved.directory, obsId, {
          targetStatus: MODERATION_STATUSES.UNDER_MODERATOR_REVIEW,
          moderatorRole: MODERATOR_ROLES.DEO_DATA_MODERATOR,
        }),
      ).toThrow(/Invalid moderation transition/);
    });

    it('rejects citizen reports for unknown stations, future dates, or invalid categories', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });
      const bad = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'UNKNOWN-PS-999',
          facilityCategory: 'invalid_cat',
          reportType: 'UNKNOWN_TYPE',
          description: 'short',
          observedDate: '2027-05-01',
        },
        { referenceDate: REF_DATE },
      );
      expect(bad.accepted).toBe(false);
      expect(bad.errors.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Privacy and non-disability-inference safeguards', () => {
    it('blocks voter identity fields and PII patterns in citizen submissions and imports', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });

      const withVoterIdentityField = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'DL-AC40-PS012',
          facilityCategory: FACILITY_CATEGORIES.RAMP,
          reportType: REPORT_TYPES.DAMAGED_OR_BLOCKED,
          description: 'Ramp handrail bolt is loose near main entrance.',
          epicNumber: 'XYZ1234567',
          voterName: 'Ramesh Kumar',
        },
        { referenceDate: REF_DATE },
      );
      expect(withVoterIdentityField.accepted).toBe(false);
      expect(
        withVoterIdentityField.violations.some((v) => v.category === 'VOTER_IDENTITY_PROHIBITED'),
      ).toBe(true);

      const withEmbeddedEpicAndPhone = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'DL-AC40-PS012',
          facilityCategory: FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT,
          reportType: REPORT_TYPES.ASSISTANCE_ARRANGEMENT_GAP,
          description: 'Reported for EPIC ABC1234567, call 9876543210 for follow-up.',
        },
        { referenceDate: REF_DATE },
      );
      expect(withEmbeddedEpicAndPhone.accepted).toBe(false);
      expect(
        withEmbeddedEpicAndPhone.violations.some((v) => v.code === 'EPIC_PATTERN'),
      ).toBe(true);
      expect(
        withEmbeddedEpicAndPhone.violations.some((v) => v.code === 'INDIAN_PHONE_PATTERN'),
      ).toBe(true);
    });

    it('never infers or stores a person’s disability via fields or free-text attributions', () => {
      const fieldInference = enforcePrivacyAndNonDisabilityInference({
        stationId: 'DL-AC40-PS012',
        inferredDisability: 'locomotor',
        udidNumber: 'DL1234567890',
        benchmarkDisabilityPercent: 60,
      });
      expect(fieldInference.valid).toBe(false);
      expect(
        fieldInference.violations.every((v) => v.category === 'DISABILITY_INFERENCE_PROHIBITED'),
      ).toBe(true);

      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });
      const textInference = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'DL-AC40-PS012',
          facilityCategory: FACILITY_CATEGORIES.BRAILLE_AND_TACTILE,
          reportType: REPORT_TYPES.MISSING_FACILITY,
          description: 'The voter is blind and asked for a Braille overlay at Booth 12.',
        },
        { referenceDate: REF_DATE },
      );
      expect(textInference.accepted).toBe(false);
      expect(
        textInference.violations.some((v) => v.category === 'DISABILITY_INFERENCE_PROHIBITED'),
      ).toBe(true);
    });

    it('rejects privacy or disability-inference attempts in query filters and moderation notes', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });
      expect(() =>
        queryPollingStationDirectory(dir, { epicNumber: 'ABC1234567' }),
      ).toThrow(/privacy\/non-inference safeguard/);

      const sub = submitFacilityCorrectionReport(
        dir,
        {
          stationId: 'UP-AC173-PS108',
          facilityCategory: FACILITY_CATEGORIES.ACCESSIBLE_TOILET,
          reportType: REPORT_TYPES.VERIFIED_FUNCTIONAL,
          description: 'Ground-floor accessible toilet door latch and ramp checked clear.',
        },
        { referenceDate: REF_DATE },
      );

      expect(() =>
        moderateFacilityReport(sub.directory, sub.observation.observationId, {
          targetStatus: MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
          moderatorRole: MODERATOR_ROLES.DEO_DATA_MODERATOR,
          moderationNote: 'Verified by voter 9876543210 who is wheelchair-bound.',
        }),
      ).toThrow(/privacy\/non-inference safeguard/);
    });
  });

  describe('Directory querying, official portals, and safe exports', () => {
    it('filters by state, required facilities, and official freshness', () => {
      const dir = createPollingStationDirectory(SEED_OFFICIAL_POLLING_STATIONS, {
        referenceDate: REF_DATE,
      });
      const dlOnly = queryPollingStationDirectory(
        dir,
        {
          stateCode: 'DL',
          requiredFacilities: [
            FACILITY_CATEGORIES.RAMP,
            FACILITY_CATEGORIES.ACCESSIBLE_TOILET,
            FACILITY_CATEGORIES.SIGNAGE,
            FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT,
          ],
        },
        { referenceDate: REF_DATE },
      );
      expect(dlOnly.totalStations).toBe(1);
      expect(dlOnly.stations[0].stationId).toBe('DL-AC40-PS012');

      const queue = getModerationQueue(dir);
      expect(queue.totalInQueue).toBe(0);
    });

    it('returns verified .gov.in / .nic.in accessibility channels and 1950 helpline', () => {
      const channels = getOfficialAccessibilityChannels(REF_DATE);
      expect(channels.portals.length).toBeGreaterThanOrEqual(5);
      for (const portal of channels.portals) {
        expect(portal.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
        expect(portal.freshness.fresh).toBe(true);
      }
      expect(channels.helplines.some((h) => h.contactNumber === '1950')).toBe(true);
    });

    it('produces privacy-safe JSON, formula-safe CSV, and XSS-escaped printable HTML', () => {
      const dir = createPollingStationDirectory([], { referenceDate: REF_DATE });
      const customImport = importOfficialFacilityRecords(
        dir,
        [
          {
            ...SEED_OFFICIAL_POLLING_STATIONS[0],
            stationName: '=HYPERLINK("https://evil.example") <script>alert(1)</script>',
          },
        ],
        { referenceDate: REF_DATE },
      );
      const sub = submitFacilityCorrectionReport(
        customImport.directory,
        {
          stationId: 'DL-AC40-PS012',
          facilityCategory: FACILITY_CATEGORIES.SIGNAGE,
          reportType: REPORT_TYPES.SIGNAGE_DEFICIENCY,
          description: 'Entry sign <img src=x onerror=alert(1)> needs contrast fix.',
        },
        { referenceDate: REF_DATE },
      );
      const approved = moderateFacilityReport(sub.directory, sub.observation.observationId, {
        targetStatus: MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
        moderatorRole: MODERATOR_ROLES.CIVIC_DIRECTORY_MODERATOR,
        moderationNote: 'Approved neutral signage observation.',
      });

      const jsonText = exportDirectoryJson(approved.directory, {}, { referenceDate: REF_DATE });
      const parsed = JSON.parse(jsonText);
      expect(parsed.metadata.exposesVoterIdentities).toBe(false);
      expect(parsed.metadata.infersPersonDisability).toBe(false);
      expect(parsed.stations[0].officialRecord.provenance).toBe(PROVENANCE_TYPES.OFFICIAL_SOURCE);
      expect(parsed.stations[0].citizenObservations.provenance).toBe(
        PROVENANCE_TYPES.CITIZEN_OBSERVATION,
      );

      const csv = exportDirectoryCsv(approved.directory, {}, { referenceDate: REF_DATE });
      expect(csv).toContain("'=HYPERLINK");

      const html = buildPrintablePollingDirectoryHtml(
        approved.directory,
        {},
        { referenceDate: REF_DATE },
      );
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('<img src=x');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('Official ECI / CEO / DEO Published Facility Listing');
      expect(html).toContain('Moderated Citizen Field Observation (Non-Official)');
    });
  });
});
