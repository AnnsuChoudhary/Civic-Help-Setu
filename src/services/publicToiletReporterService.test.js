import { describe, it, expect, beforeEach } from 'vitest';
import {
  LOCATION_MODES,
  REPORT_STATUS,
  REPORTER_ISSUE_TYPES,
  VERIFIED_AUTHORITY_CONTACTS,
  addFollowUpLogEntry,
  canTransitionReportStatus,
  evaluateContactVerification,
  generateReferenceNumber,
  getReportByReference,
  maskReportForPublicView,
  resetReporterStorage,
  resolveVerifiedAuthorityContact,
  submitToiletIncidentReport,
  transitionReportStatus,
  validateReporterSubmission,
} from './publicToiletReporterService.js';
import { SEED_PUBLIC_TOILETS } from '../data/publicToilets.js';
import { METADATA_REMOVAL_STATUS } from '../utils/imageMetadataStripper.js';

describe('publicToiletReporterService (#3586)', () => {
  beforeEach(() => {
    resetReporterStorage();
  });

  it('supports all 6 required issue types', () => {
    expect(REPORTER_ISSUE_TYPES.map((t) => t.id)).toEqual([
      'cleanliness',
      'water',
      'lighting',
      'lock',
      'accessibility',
      'safety',
    ]);
  });

  it('validates mapped facility submissions and manual location submissions', () => {
    const mappedOk = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[0].id,
        issueType: 'water',
        severity: 'high',
        description: 'All washbasin taps have no running water.',
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(mappedOk.valid).toBe(true);

    const manualOk = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MANUAL,
        manualLocation: {
          placeOrLandmark: 'Majestic Bus Stand Platform 4 Toilet',
          cityOrDistrict: 'Bengaluru',
          ward: 'Ward 94',
        },
        issueType: 'lock',
        severity: 'high',
        description: 'Main gate padlocked during daytime hours.',
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(manualOk.valid).toBe(true);

    const manualMissing = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MANUAL,
        manualLocation: { placeOrLandmark: 'x', cityOrDistrict: '' },
        issueType: 'unknown_type',
        description: 'bad',
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(manualMissing.valid).toBe(false);
    expect(manualMissing.fieldErrors.placeOrLandmark).toBeTruthy();
    expect(manualMissing.fieldErrors.cityOrDistrict).toBeTruthy();
    expect(manualMissing.fieldErrors.issueType).toBeTruthy();
    expect(manualMissing.fieldErrors.description).toBeTruthy();
  });

  it('rejects PII, reporter identity fields, and unstripped photo evidence', () => {
    const withPii = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[0].id,
        issueType: 'safety',
        description: 'Call me at 9876543210 or email citizen@example.com for details.',
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(withPii.valid).toBe(false);
    expect(withPii.fieldErrors.description).toContain('personal info');

    const withIdentity = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[0].id,
        issueType: 'cleanliness',
        description: 'Floor flooded and overflowing bins.',
        reporterName: 'Asha Devi',
        userLocationHistory: [{ lat: 12.9, lon: 77.6 }],
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(withIdentity.valid).toBe(false);
    expect(withIdentity.fieldErrors.privacy).toBeTruthy();

    const withUnstrippedPhoto = validateReporterSubmission(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[0].id,
        issueType: 'lighting',
        description: 'Interior tube light is flickering.',
        photoEvidence: {
          metadataStatus: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
          exif: { gps: '12.9,77.6' },
        },
      },
      { facilities: SEED_PUBLIC_TOILETS },
    );
    expect(withUnstrippedPhoto.valid).toBe(false);
    expect(withUnstrippedPhoto.fieldErrors.photoEvidence).toBeTruthy();
  });

  it('routes mapped and manual reports to verified local authorities and falls back safely', () => {
    const ndmcRoute = resolveVerifiedAuthorityContact(
      { facility: SEED_PUBLIC_TOILETS[2] },
      { referenceDate: new Date('2026-12-18T00:00:00Z') },
    );
    expect(ndmcRoute.matched).toBe(true);
    expect(ndmcRoute.contact.id).toBe('auth-ndmc-sanitation');
    expect(ndmcRoute.verificationStatus).toBe('verified');

    const manualMumbai = resolveVerifiedAuthorityContact(
      { manualLocation: { placeOrLandmark: 'Market Toilet', cityOrDistrict: 'Mumbai' } },
      { referenceDate: new Date('2026-12-18T00:00:00Z') },
    );
    expect(manualMumbai.matched).toBe(true);
    expect(manualMumbai.contact.id).toBe('auth-bmc-swm');

    const unknownCity = resolveVerifiedAuthorityContact(
      { manualLocation: { placeOrLandmark: 'Town Hall Toilet', cityOrDistrict: 'Shimla' } },
      { referenceDate: new Date('2026-12-18T00:00:00Z') },
    );
    expect(unknownCity.matched).toBe(false);
    expect(unknownCity.matchType).toBe('fallback_national_helpline');
    expect(unknownCity.contact.id).toBe('auth-swachhata-national');
  });

  it('flags stale verification contacts and withholds direct channels when unverified', () => {
    const stale = evaluateContactVerification(
      VERIFIED_AUTHORITY_CONTACTS[0],
      new Date('2028-01-01T00:00:00Z'),
    );
    expect(stale.status).toBe('stale');

    const unverifiedRoute = resolveVerifiedAuthorityContact(
      { manualLocation: { placeOrLandmark: 'Test', cityOrDistrict: 'TestCity' } },
      {
        contacts: [
          {
            id: 'unverified-test',
            authorityName: 'Test ULB',
            department: 'Sanitation',
            state: 'Test',
            district: 'TestCity',
            matchKeywords: ['testcity'],
            helpline: '9999999999',
            email: 'test@example.org',
            portalUrl: 'https://mohua.gov.in/',
            sourceName: 'Test',
            sourceUrl: '',
            lastVerifiedAt: '',
            hours: '9-5',
          },
        ],
      },
    );
    expect(unverifiedRoute.verificationStatus).toBe('unverified');
    expect(unverifiedRoute.contact.helpline).toBe('');
    expect(unverifiedRoute.contact.email).toBe('');
  });

  it('submits reports without account creation, issues a reference number, and handles offline/API failure', async () => {
    const ref = generateReferenceNumber(new Date('2026-12-18T00:00:00Z'), 'TEST01');
    expect(ref).toBe('PTR-20261218-TEST01');

    const offlineRes = await submitToiletIncidentReport(
      {
        locationMode: LOCATION_MODES.MANUAL,
        manualLocation: {
          placeOrLandmark: 'Railway East Gate Toilet',
          cityOrDistrict: 'Hyderabad',
        },
        issueType: 'accessibility',
        severity: 'high',
        description: 'Wheelchair ramp blocked by parked scooters.',
        photoEvidence: {
          sanitizedFilename: 'sanitized-evidence.jpg',
          mimeType: 'image/jpeg',
          byteLength: 4096,
          metadataStatus: METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY,
          removedSegments: ['APP1(EXIF/XMP)'],
        },
      },
      {
        facilities: SEED_PUBLIC_TOILETS,
        isOnline: false,
        now: new Date('2026-12-18T10:00:00Z'),
        referenceNumber: ref,
      },
    );

    expect(offlineRes.ok).toBe(true);
    expect(offlineRes.referenceNumber).toBe('PTR-20261218-TEST01');
    expect(offlineRes.report.status).toBe(REPORT_STATUS.QUEUED_OFFLINE);
    expect(offlineRes.report.anonymousSubmission).toBe(true);
    expect(offlineRes.report.followUpLog).toHaveLength(2);
    expect(offlineRes.failureNotice).toContain('offline');

    const fetched = getReportByReference('PTR-20261218-TEST01');
    expect(fetched?.referenceNumber).toBe('PTR-20261218-TEST01');

    const apiFailRes = await submitToiletIncidentReport(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[0].id,
        issueType: 'cleanliness',
        severity: 'medium',
        description: 'Soap dispenser empty and floor muddy.',
      },
      {
        facilities: SEED_PUBLIC_TOILETS,
        isOnline: true,
        apiSubmit: async () => { throw new Error('503 Unavailable'); },
        now: new Date('2026-12-18T10:05:00Z'),
      },
    );
    expect(apiFailRes.ok).toBe(true);
    expect(apiFailRes.syncState).toBe('api_sync_unavailable');
    expect(apiFailRes.failureNotice).toContain('saved locally');
  });

  it('enforces report status state transitions and zero-PII follow-up log updates', async () => {
    expect(canTransitionReportStatus(REPORT_STATUS.ROUTED, REPORT_STATUS.ESCALATED)).toBe(true);
    expect(canTransitionReportStatus(REPORT_STATUS.CLOSED, REPORT_STATUS.REOPENED)).toBe(false);

    const submitted = await submitToiletIncidentReport(
      {
        locationMode: LOCATION_MODES.MAPPED,
        facilityId: SEED_PUBLIC_TOILETS[1].id,
        issueType: 'lighting',
        severity: 'high',
        description: 'Corridor entrance light is completely off.',
      },
      {
        facilities: SEED_PUBLIC_TOILETS,
        isOnline: true,
        now: new Date('2026-12-18T08:00:00Z'),
        referenceNumber: 'PTR-20261218-LIGHT1',
      },
    );

    // Invalid PII in follow-up note is rejected
    const badNote = addFollowUpLogEntry('PTR-20261218-LIGHT1', {
      outcomeId: 'still_unresolved',
      note: 'Call 9876543210 if needed',
    });
    expect(badNote.ok).toBe(false);

    // Valid transition: routed -> resolved -> closed
    const resolved = addFollowUpLogEntry('PTR-20261218-LIGHT1', {
      outcomeId: 'resolved_verified',
      note: 'Tube light replaced and working.',
    });
    expect(resolved.ok).toBe(true);
    expect(resolved.report.status).toBe(REPORT_STATUS.RESOLVED);
    expect(resolved.report.followUpLog).toHaveLength(3);

    const closed = addFollowUpLogEntry('PTR-20261218-LIGHT1', {
      outcomeId: 'close_confirmed',
    });
    expect(closed.ok).toBe(true);
    expect(closed.report.status).toBe(REPORT_STATUS.CLOSED);

    // Terminal state rejects further transitions
    expect(() => transitionReportStatus(closed.report, REPORT_STATUS.REOPENED)).toThrow();
    expect(submitted.report.reporterIdentity).toBeUndefined();

    const masked = maskReportForPublicView({
      ...closed.report,
      reporterEmail: 'private@example.com',
      reporterIp: '10.0.0.1',
      photoSummary: { attached: true, exif: { gps: '1,2' }, originalFilename: 'secret.jpg' },
    });
    expect(masked.reporterEmail).toBeUndefined();
    expect(masked.reporterIp).toBeUndefined();
    expect(masked.photoSummary.exif).toBeUndefined();
    expect(masked.photoSummary.originalFilename).toBeUndefined();
  });
});
