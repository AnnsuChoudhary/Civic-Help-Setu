import { describe, it, expect } from 'vitest';
import {
  BUS_STOP_AMENITY_TYPES,
  BusStopAmenityDefectStore,
  buildComplaintReference,
  findDisallowedPersonalData,
  getVerifiedStopCatalog,
  lookupBusStops,
  lookupResponsibleAuthority,
  validateDefectReportInput,
  validatePhotoEvidence,
} from './busStopAmenityDefectService.js';

describe('busStopAmenityDefectService (#3607)', () => {
  it('defines all five required bus-stop amenity categories', () => {
    const codes = BUS_STOP_AMENITY_TYPES.map((item) => item.code);
    expect(codes).toEqual([
      'seating',
      'shelter',
      'route_display',
      'lighting',
      'accessible_boarding_space',
    ]);
  });

  it('exposes official sources, jurisdiction, and verification dates for verified stops without fabricating contacts or fees', () => {
    const catalog = getVerifiedStopCatalog();
    const bmtc = catalog.find((s) => s.stopId === 'BMTC_1042');
    expect(bmtc).toBeTruthy();
    expect(bmtc.jurisdiction).toBe('Bengaluru, Karnataka');
    expect(bmtc.officialSourceUrl).toBe('https://mybmtc.karnataka.gov.in/');
    expect(bmtc.verificationDate).toBe('2026-11-18');
    expect(bmtc.authority.status).toBe('verified_transit_operator');
    expect(bmtc.authority.authorityName).toContain('BMTC');
    expect(bmtc.authority.fees).toBe('Not specified / Unverified');
    expect(bmtc.authority.deadline).toBe('Not specified / Unverified');
    expect(bmtc.authority.legalRequirement).toBe('Not specified / Unverified');
  });

  it('never guesses authority ownership for pending-inspection or unlisted stops', () => {
    const mtcAuthority = lookupResponsibleAuthority('MTC_803');
    expect(mtcAuthority.status).toBe('unknown_unverified');
    expect(mtcAuthority.authorityName).toBeNull();
    expect(mtcAuthority.officialSourceUrl).toBeNull();
    expect(mtcAuthority.verificationDate).toBeNull();
    expect(mtcAuthority.disclaimer).toContain('not guessed');

    const unlistedAuthority = lookupResponsibleAuthority('UNKNOWN_999');
    expect(unlistedAuthority.status).toBe('unknown_unverified');
    expect(unlistedAuthority.authorityName).toBeNull();
    expect(unlistedAuthority.jurisdiction).toBe('Unknown / Unverified');
    expect(unlistedAuthority.disclaimer).toContain('never guessed');
  });

  it('filters verified bus stops by query, jurisdiction, and verification status', () => {
    const byName = lookupBusStops({ query: 'AIIMS' });
    expect(byName).toHaveLength(1);
    expect(byName[0].stopId).toBe('DTC_4409');

    const pending = lookupBusStops({ verificationStatus: 'PENDING_INSPECTION' });
    expect(pending.every((s) => s.stopId === 'MTC_803')).toBe(true);
  });

  it('rejects personal data keys and PII values in report payloads', () => {
    expect(findDisallowedPersonalData({ phone: '9876543210' }).length).toBeGreaterThan(0);

    const piiResult = validateDefectReportInput({
      stopMode: 'verified',
      stopId: 'BMTC_1042',
      defects: [{ amenity: 'lighting', condition: 'damaged' }],
      note: 'Broken tube light, call 9876543210 for details',
    });
    expect(piiResult.valid).toBe(false);
    expect(piiResult.errors[0]).toContain('sensitive personal identifiers');

    const keyResult = validateDefectReportInput({
      stopMode: 'verified',
      stopId: 'BMTC_1042',
      defects: [{ amenity: 'seating', condition: 'missing' }],
      reporterName: 'Resident Name',
    });
    expect(keyResult.valid).toBe(false);
    expect(keyResult.code).toBe('pii_rejected');
  });

  it('enforces privacy-safe photo checks (EXIF stripped, faces/plates redacted, blocks SVG data URLs)', () => {
    expect(validatePhotoEvidence(null).valid).toBe(true);

    const unstripped = validatePhotoEvidence({
      exifStripped: false,
      facesAndPlatesRedacted: true,
    });
    expect(unstripped.valid).toBe(false);

    const svgBlocked = validatePhotoEvidence({
      exifStripped: true,
      facesAndPlatesRedacted: true,
      previewDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    });
    expect(svgBlocked.valid).toBe(false);

    const safePhoto = validatePhotoEvidence({
      exifStripped: true,
      facesAndPlatesRedacted: true,
      previewDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      caption: 'Broken bench frame only',
    });
    expect(safePhoto.valid).toBe(true);
    expect(safePhoto.photo.mimeType).toBe('image/png');
  });

  it('supports create, complaint-reference tracking, correction, and deletion in BusStopAmenityDefectStore', () => {
    const fixedClock = () => new Date('2026-12-18T10:00:00.000Z');
    const store = new BusStopAmenityDefectStore({ now: fixedClock });

    expect(buildComplaintReference(1, fixedClock())).toBe('BSR-20261218-0001');

    const created = store.createReport({
      stopMode: 'unlisted',
      stopName: 'Outer Ring Road Service Lane Bay',
      jurisdiction: 'Bengaluru East',
      defects: [
        { amenity: 'shelter', condition: 'missing' },
        { amenity: 'accessible_boarding_space', condition: 'damaged' },
      ],
      note: 'Kerb tiles broken and no shelter roof.',
      externalComplaintRef: 'BMTC/2026/8841',
    });
    expect(created.success).toBe(true);
    expect(created.report.complaintRef).toBe('BSR-20261218-0001');
    expect(created.report.stop.verificationStatus).toBe('unverified');
    expect(created.report.authority.status).toBe('unknown_unverified');
    expect(created.report.authority.authorityName).toBeNull();

    // Lookup by external ref
    const filtered = store.listReports({ query: 'BMTC/2026/8841' });
    expect(filtered).toHaveLength(1);

    // Correction
    const updated = store.updateReport('BSR-20261218-0001', {
      status: 'portal_submitted',
      defects: [{ amenity: 'shelter', condition: 'damaged' }],
      note: 'Corrected: roof frame bent rather than missing.',
      photo: null,
    });
    expect(updated.success).toBe(true);
    expect(updated.report.status).toBe('portal_submitted');
    expect(updated.report.defects[0].condition).toBe('damaged');
    expect(updated.report.correctionHistory).toHaveLength(1);
    expect(updated.report.correctionHistory[0].fieldsUpdated).toContain('defects');

    // Single deletion
    const deleted = store.deleteReport('BSR-20261218-0001');
    expect(deleted.success).toBe(true);
    expect(store.listReports()).toHaveLength(0);

    // Clear all reports
    store.createReport({
      stopMode: 'verified',
      stopId: 'BMTC_1042',
      defects: [{ amenity: 'route_display', condition: 'missing' }],
    });
    expect(store.listReports()).toHaveLength(1);
    const cleared = store.clearReports();
    expect(cleared.clearedCount).toBe(1);
    expect(store.listReports()).toHaveLength(0);
  });
});
