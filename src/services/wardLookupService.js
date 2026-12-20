import { createJurisdictionRegistry } from './geospatialJurisdictionResolverService';

export const WARD_LOOKUP_FIXTURE_NOTICE =
  'Illustrative fixtures only. They are not official municipal boundaries and must not be used for an official determination.';

export const WARD_LOOKUP_LOCALITIES = [
  { id: 'fixture-north', name: 'North Test Locality', lat: 28.6105, lng: 77.2005, note: 'Synthetic map point' },
  { id: 'fixture-central', name: 'Central Test Locality', lat: 28.6055, lng: 77.2055, note: 'Synthetic map point' },
];

export function sanitizeCoordinate(value, min, max) {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

export function normalizeLocalityQuery(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 120);
}

export function createWardLookupFixture() {
  const registry = createJurisdictionRegistry({
    now: () => '2026-12-20T00:00:00.000Z',
    minBufferM: 15,
  });
  const admin = { id: 'fixture-admin', role: 'boundary_admin' };
  registry.publishBoundary(admin, {
    boundaryId: 'fixture-north',
    wardId: 'WARD-N',
    wardName: 'Fixture North Ward',
    department: 'FIXTURE-PUBLIC-WORKS',
    source: 'Clearly marked synthetic test fixture; no official source.',
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    polygon: [[
      [77.198, 28.608],
      [77.203, 28.608],
      [77.203, 28.613],
      [77.198, 28.613],
      [77.198, 28.608],
    ]],
  });
  registry.publishBoundary(admin, {
    boundaryId: 'fixture-central',
    wardId: 'WARD-C',
    wardName: 'Fixture Central Ward',
    department: 'FIXTURE-SANITATION',
    source: 'Clearly marked synthetic test fixture; no official source.',
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    polygon: [[
      [77.203, 28.603],
      [77.208, 28.603],
      [77.208, 28.608],
      [77.203, 28.608],
      [77.203, 28.603],
    ]],
  });
  return registry;
}

export function resolveFixtureLocation(registry, lat, lng, accuracyM = 0) {
  return registry.resolve(
    { id: 'fixture-citizen', role: 'citizen' },
    { lat, lng, accuracyM, at: '2026-12-20T00:00:00.000Z' }
  );
}
