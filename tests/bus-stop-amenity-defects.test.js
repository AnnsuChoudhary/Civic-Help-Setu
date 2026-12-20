import { describe, it, expect, beforeEach } from 'vitest';
import handler, { resetBusStopAmenityDefectsForTesting } from '../api/_lib/handlers/bus-stop-amenity-defects.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('bus-stop-amenity-defects API handler (#3607)', () => {
  beforeEach(() => {
    resetBusStopAmenityDefectsForTesting();
  });

  it('lists verified stops with authority lookup, source URLs, jurisdiction, and verification date', async () => {
    const res = createMockRes();
    await handler(
      {
        method: 'GET',
        url: '/api/bus-stop-amenity-defects/stops?query=BMTC_1042',
        headers: { 'x-forwarded-for': '10.3.0.1' },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.stops).toHaveLength(1);
    const stop = res.body.stops[0];
    expect(stop.stopId).toBe('BMTC_1042');
    expect(stop.jurisdiction).toBe('Bengaluru, Karnataka');
    expect(stop.officialSourceUrl).toBe('https://mybmtc.karnataka.gov.in/');
    expect(stop.verificationDate).toBe('2026-11-18');
    expect(stop.authority.authorityName).toContain('BMTC');
    expect(res.body.privacyPolicy.collectsPersonalData).toBe(false);
  });

  it('rejects PII and unsafe/unstripped photos on POST /reports', async () => {
    const piiRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-stop-amenity-defects/reports',
        headers: { 'x-forwarded-for': '10.3.0.2' },
        body: {
          stopMode: 'verified',
          stopId: 'BMTC_1042',
          defects: [{ amenity: 'seating', condition: 'damaged' }],
          note: 'Reach me at resident@example.com',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.error).toBe('pii_rejected');

    const unsafePhotoRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-stop-amenity-defects/reports',
        headers: { 'x-forwarded-for': '10.3.0.3' },
        body: {
          stopMode: 'verified',
          stopId: 'BMTC_1042',
          defects: [{ amenity: 'shelter', condition: 'missing' }],
          photo: { exifStripped: false, facesAndPlatesRedacted: true },
        },
      },
      unsafePhotoRes
    );
    expect(unsafePhotoRes.statusCode).toBe(400);
    expect(unsafePhotoRes.body.error).toBe('photo_privacy_violation');
  });

  it('supports create, track by reference, correction (PATCH), single DELETE, and bulk DELETE', async () => {
    const createRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-stop-amenity-defects/reports',
        headers: { 'x-forwarded-for': '10.3.0.4' },
        body: {
          stopMode: 'unlisted',
          stopName: 'Indiranagar 100ft Rd Junction Bay',
          jurisdiction: 'Bengaluru, Karnataka',
          defects: [
            { amenity: 'lighting', condition: 'missing' },
            { amenity: 'accessible_boarding_space', condition: 'damaged' },
          ],
          note: 'Dark bay at night and uneven boarding kerb.',
          photo: {
            exifStripped: true,
            facesAndPlatesRedacted: true,
            mimeType: 'image/jpeg',
            byteSize: 2048,
            caption: 'Dark shelter bay only',
          },
        },
      },
      createRes
    );
    expect(createRes.statusCode).toBe(201);
    const ref = createRes.body.report.complaintRef;
    expect(ref).toMatch(/^BSR-\d{8}-0001$/);
    expect(createRes.body.report.authority.status).toBe('unknown_unverified');
    expect(createRes.body.report.authority.authorityName).toBeNull();

    // Filter by complaint reference
    const listRes = createMockRes();
    await handler(
      {
        method: 'GET',
        url: `/api/bus-stop-amenity-defects/reports?reference=${ref}`,
        headers: { 'x-forwarded-for': '10.3.0.5' },
      },
      listRes
    );
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.reports).toHaveLength(1);

    // Correct defect details and remove optional photo
    const patchRes = createMockRes();
    await handler(
      {
        method: 'PATCH',
        url: `/api/bus-stop-amenity-defects/reports/${ref}`,
        headers: { 'x-forwarded-for': '10.3.0.6' },
        body: {
          status: 'portal_submitted',
          externalComplaintRef: 'GBA/TR/2026/441',
          photo: null,
        },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.report.status).toBe('portal_submitted');
    expect(patchRes.body.report.externalComplaintRef).toBe('GBA/TR/2026/441');
    expect(patchRes.body.report.photo).toBeNull();

    // Delete individual report
    const delRes = createMockRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/bus-stop-amenity-defects/reports/${ref}`,
        headers: { 'x-forwarded-for': '10.3.0.7' },
      },
      delRes
    );
    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.deletedRef).toBe(ref);

    // Verify 404 after delete
    const getMissingRes = createMockRes();
    await handler(
      {
        method: 'GET',
        url: `/api/bus-stop-amenity-defects/reports/${ref}`,
        headers: { 'x-forwarded-for': '10.3.0.8' },
      },
      getMissingRes
    );
    expect(getMissingRes.statusCode).toBe(404);

    // Bulk delete
    await handler(
      {
        method: 'POST',
        url: '/api/bus-stop-amenity-defects/reports',
        headers: { 'x-forwarded-for': '10.3.0.9' },
        body: {
          stopMode: 'verified',
          stopId: 'DTC_4409',
          defects: [{ amenity: 'route_display', condition: 'damaged' }],
        },
      },
      createMockRes()
    );
    const clearRes = createMockRes();
    await handler(
      {
        method: 'DELETE',
        url: '/api/bus-stop-amenity-defects/reports',
        headers: { 'x-forwarded-for': '10.3.0.10' },
      },
      clearRes
    );
    expect(clearRes.statusCode).toBe(200);
    expect(clearRes.body.clearedCount).toBe(1);
  });
});
