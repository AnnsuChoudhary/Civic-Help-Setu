import { describe, it, expect } from 'vitest';
import {
  BENCH_USER_STORAGE_KEY,
  BenchInventoryError,
  buildWardAccessibilitySummary,
  computeRestPointConfidence,
  createBenchInventoryStore,
  detectSensitivePII,
  evaluateVerificationFreshness,
  exportWardObservationsCsv,
  exportWardObservationsJson,
  filterRestPoints,
  isPrivateSeatingRecord,
  listPublicRestPoints,
  redactSensitivePII,
} from './benchRestPointService.js';

const createMemoryStorage = () => {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
    _raw: map,
  };
};

describe('benchRestPointService (#3610)', () => {
  const refDate = new Date('2026-12-18T00:00:00Z');

  it('never lists private seating in public inventory queries', () => {
    const raw = [
      {
        id: 'pub-1',
        ward: 'Ward 1',
        corridorName: 'Public Market Corridor',
        landmark: 'North bus shelter',
        ownershipType: 'public_municipal',
      },
      {
        id: 'priv-1',
        ward: 'Ward 1',
        corridorName: 'Cafe Terrace',
        landmark: 'Customers only seating',
        ownershipType: 'private_cafe',
      },
      {
        id: 'priv-2',
        ward: 'Ward 1',
        corridorName: 'Shopfront seating along lane',
        landmark: 'Outside retail counter',
        ownershipType: 'public_municipal',
        notes: 'Private shopfront bench for customers only',
      },
    ];

    expect(isPrivateSeatingRecord(raw[1])).toBe(true);
    expect(isPrivateSeatingRecord(raw[2])).toBe(true);
    const listed = listPublicRestPoints(raw, refDate);
    expect(listed.map((item) => item.id)).toEqual(['pub-1']);
  });

  it('rejects private seating submissions and PII in observations', () => {
    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => refDate,
    });

    expect(() =>
      store.addObservation({
        ward: 'Ward 10',
        corridorName: 'Main Street',
        landmark: 'Private cafe courtyard bench',
        ownershipType: 'private_cafe',
      })
    ).toThrow(BenchInventoryError);

    expect(() =>
      store.addObservation({
        ward: 'Ward 10',
        corridorName: 'Public Hospital Walkway',
        landmark: 'East gate bench',
        notes: 'Contact 9876543210 or citizen@example.org for details',
      })
    ).toThrow(/Personal data/);

    expect(detectSensitivePII('Aadhaar 1234 5678 9012 and PAN ABCDE1234F')).toEqual([
      'Aadhaar-like number',
      'PAN identifier',
    ]);
    expect(redactSensitivePII('Call +91 9876543210')).toBe('Call [REDACTED-PHONE]');
  });

  it('clearly labels unknown and unverified fields and evaluates freshness/confidence', () => {
    expect(evaluateVerificationFreshness(null, refDate).status).toBe('unverified');
    expect(evaluateVerificationFreshness('2026-12-01', refDate).status).toBe('verified');
    expect(evaluateVerificationFreshness('2026-08-01', refDate).status).toBe('stale');
    expect(evaluateVerificationFreshness('2027-01-15', refDate).label).toContain('future');

    const high = computeRestPointConfidence(
      {
        verificationDate: '2026-12-05',
        officialSourceUrl: 'https://mohua.gov.in/',
        seatingCondition: 'good',
        shadeStatus: 'full_shade',
        stepFreeApproach: 'step_free',
      },
      refDate
    );
    expect(high.level).toBe('high');

    const unverified = computeRestPointConfidence(
      {
        verificationDate: null,
        officialSourceUrl: '',
        seatingCondition: 'unknown',
        shadeStatus: 'unknown',
        stepFreeApproach: 'unknown',
      },
      refDate
    );
    expect(unverified.level).toBe('unverified');
  });

  it('supports adding, correcting, and deleting user observations and defect reports', () => {
    const storage = createMemoryStorage();
    const store = createBenchInventoryStore({
      storage,
      now: () => refDate,
    });

    const createdObs = store.addObservation({
      ward: 'Ward 8 — Civic Link',
      corridorName: 'Public Library Feeder Path',
      landmark: 'South corner shaded bench',
      jurisdiction: 'Sample Municipal Works',
      ownershipType: 'public_municipal',
      seatingCondition: 'fair',
      shadeStatus: 'partial_shade',
      stepFreeApproach: 'step_free',
      officialSourceUrl: 'https://smartcities.gov.in/',
      verificationDate: '2026-12-10',
      notes: 'Usable seat near crossing',
    });

    expect(createdObs.confidenceLevel).toBe('high');
    expect(store.listUserObservations()).toHaveLength(1);

    const correctedObs = store.updateObservation(createdObs.id, {
      seatingCondition: 'damaged',
      notes: 'Left wooden slat cracked after rain',
    });
    expect(correctedObs.seatingCondition).toBe('damaged');

    const defect = store.submitDefectReport({
      restPointId: createdObs.id,
      category: 'broken_seating',
      severity: 'high',
      observedCondition: 'damaged',
      observedStepFree: 'step_free',
      description: 'Left wooden slat fractured and sharp edge exposed.',
    });
    expect(defect.status).toBe('reported_unverified');
    expect(store.listDefectReports()).toHaveLength(1);

    const correctedDefect = store.updateDefectReport(defect.id, {
      severity: 'medium',
      description: 'Updated: left slat loose, step-free approach still clear.',
    });
    expect(correctedDefect.severity).toBe('medium');

    expect(store.deleteDefectReport(defect.id)).toBe(true);
    expect(store.listDefectReports()).toHaveLength(0);

    // Re-add defect and confirm deleting observation cascades cleanly
    store.submitDefectReport({
      restPointId: createdObs.id,
      category: 'approach_blocked',
      severity: 'medium',
      description: 'Debris blocking the level approach ramp.',
    });
    expect(store.deleteObservation(createdObs.id)).toBe(true);
    expect(store.listUserObservations()).toHaveLength(0);
    expect(store.listDefectReports()).toHaveLength(0);

    // Add one report on seed point and test clearUserStoredData
    store.submitDefectReport({
      restPointId: 'bench-seed-101',
      category: 'shade_loss',
      severity: 'low',
      description: 'Shade canopy corner bolt is loose.',
    });
    const cleared = store.clearUserStoredData();
    expect(cleared).toEqual({ clearedObservations: 0, clearedDefectReports: 1 });
    expect(storage.getItem(BENCH_USER_STORAGE_KEY)).toBeNull();
  });

  it('rejects defect reports containing PII or invalid rest point ids', () => {
    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => refDate,
    });

    expect(() =>
      store.submitDefectReport({
        restPointId: 'non-existent-id',
        category: 'broken_seating',
        severity: 'low',
        description: 'Broken plank on bench.',
      })
    ).toThrow(/not found/);

    expect(() =>
      store.submitDefectReport({
        restPointId: 'bench-seed-101',
        category: 'broken_seating',
        severity: 'low',
        description: 'Call me at 9876543210 about this bench.',
      })
    ).toThrow(/Remove personal data/);
  });

  it('aggregates ward-level observations and exports formula-safe CSV and PII-free JSON', () => {
    const points = [
      {
        id: 'p1',
        ward: '=CMD("calc") Ward 5',
        corridorName: 'Hospital Walk',
        landmark: 'Gate 1',
        jurisdiction: 'Municipal Corp',
        ownershipType: 'public_municipal',
        seatingCondition: 'good',
        shadeStatus: 'full_shade',
        stepFreeApproach: 'step_free',
        officialSourceUrl: 'https://mohua.gov.in/',
        verificationDate: '2026-12-10',
      },
      {
        id: 'p2',
        ward: '=CMD("calc") Ward 5',
        corridorName: 'Hospital Walk',
        landmark: 'Gate 2',
        jurisdiction: 'Municipal Corp',
        ownershipType: 'public_municipal',
        seatingCondition: 'unknown',
        shadeStatus: 'unknown',
        stepFreeApproach: 'not_step_free',
        verificationDate: null,
      },
    ];
    const reports = [
      { id: 'd1', restPointId: 'p2', ward: '=CMD("calc") Ward 5', category: 'broken_seating' },
    ];

    const summary = buildWardAccessibilitySummary(points, reports);
    expect(summary).toHaveLength(1);
    expect(summary[0].totalPublicRestPoints).toBe(2);
    expect(summary[0].stepFreeCount).toBe(1);
    expect(summary[0].notStepFreeCount).toBe(1);
    expect(summary[0].openDefectReportCount).toBe(1);
    expect(summary[0].latestVerificationDate).toBe('2026-12-10');

    const csv = exportWardObservationsCsv(points, reports);
    // Formula injection prefix neutralized with leading single quote
    expect(csv).toContain(`"'=CMD(""calc"") Ward 5"`);

    const jsonText = exportWardObservationsJson(points, reports, {
      generatedAt: '2026-12-18T10:00:00Z',
    });
    const parsed = JSON.parse(jsonText);
    expect(parsed.excludesPrivateSeating).toBe(true);
    expect(parsed.containsPersonalData).toBe(false);
    expect(parsed.wards).toHaveLength(1);
    expect(parsed.publicRestPoints).toHaveLength(2);
  });

  it('filters rest points by ward, condition, shade, step-free, confidence, and query', () => {
    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => refDate,
    });
    const all = store.listRestPoints();

    const stepFreeGood = filterRestPoints(all, {
      condition: 'good',
      stepFree: 'step_free',
    });
    expect(stepFreeGood.map((i) => i.id)).toEqual(['bench-seed-101']);

    const unverified = filterRestPoints(all, { confidence: 'unverified' });
    expect(unverified.map((i) => i.id)).toEqual(['bench-seed-105']);
  });
});
