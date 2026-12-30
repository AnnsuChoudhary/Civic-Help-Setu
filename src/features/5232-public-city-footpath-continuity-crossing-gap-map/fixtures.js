/**
 * Synthetic edge-case test fixtures for Issue #5232.
 * Covers stale sources, conflicting records, duplicate reports, missing fields,
 * invalid uploads, cross-jurisdiction writes, unverified gap without evidence,
 * reporter raw location leakage attempts, and geometry edge cases.
 */

import {
  RECORD_TIERS,
  RECORD_TYPES,
  SEGMENT_STATUSES,
  CONTINUITY_STATES,
  FEATURE_STATUSES,
} from './catalog.js';

export const STALE_SOURCE_RECORD = {
  stableId: 'FGC-KA-BBMP-2025-901',
  version: 1,
  schemaVersion: 1,
  corridorId: 'COR-TEST-STALE',
  title: 'Stale Segment Verification Record',
  jurisdiction: 'KA',
  locality: 'Bengaluru · Ward 100',
  authority: 'KA_BBMP',
  recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
  recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
  sourceTitle: 'BBMP Archive Notice',
  sourceUrl: 'https://bbmp.gov.in/',
  publicationDate: '2025-01-10',
  lastVerifiedDate: '2025-02-01',
  status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
  continuityState: CONTINUITY_STATES.PARTIAL_GAP,
  geometry: {
    startNodeId: 'N-STALE-1',
    endNodeId: 'N-STALE-2',
    start: { lat: 12.97, lng: 77.63 },
    end: { lat: 12.971, lng: 77.631 },
    lengthMeters: 155,
  },
  accessibleFeatures: {
    continuousSurface: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2025-02-01', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Old inspection' },
  },
  verifiedObservations: [{ id: 'VO-STALE-1', date: '2025-02-01', authority: 'KA_BBMP', sourceUrl: 'https://bbmp.gov.in/', summary: 'Older verification' }],
  communityObservations: [],
  repairCommitments: [],
  relationships: { amendments: [], referrals: [], followUpActions: [], linkedDuplicates: [], crossingIds: [] },
  history: [],
};

export const CONFLICTING_RECORDS = [
  {
    stableId: 'FGC-KA-BBMP-2026-902',
    version: 1,
    schemaVersion: 1,
    corridorId: 'COR-TEST-CONFLICT',
    title: 'Conflicting Corridor Audit Record (Same Segment Span)',
    jurisdiction: 'KA',
    locality: 'Bengaluru · Ward 80',
    authority: 'KA_BBMP',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    sourceUrl: 'https://bbmp.gov.in/',
    publicationDate: '2026-12-01',
    lastVerifiedDate: '2026-12-10',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.CONTINUOUS,
    geometry: {
      startNodeId: 'N-CONF-1',
      endNodeId: 'N-CONF-2',
      start: { lat: 12.975, lng: 77.635 },
      end: { lat: 12.976, lng: 77.636 },
      lengthMeters: 155,
    },
    accessibleFeatures: {
      curbRampAtEnds: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-10', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Verified continuous' },
    },
    verifiedObservations: [{ id: 'VO-C1', date: '2026-12-10', authority: 'KA_BBMP', sourceUrl: 'https://bbmp.gov.in/', summary: 'Marked continuous' }],
    communityObservations: [
      {
        id: 'CO-C1',
        observationTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
        featureKey: 'curbRampAtEnds',
        reportedFeatureStatus: FEATURE_STATUSES.MISSING,
        summary: 'Community report flags broken east ramp.',
        observedDate: '2026-12-20',
      },
    ],
    repairCommitments: [
      { id: 'RC-OVERDUE', authority: 'KA_BBMP', title: 'Overdue ramp repair', status: 'committed', targetCompletionDate: '2026-11-01' },
    ],
    relationships: { amendments: [], referrals: [], followUpActions: [], linkedDuplicates: [], crossingIds: [] },
    history: [],
  },
  {
    stableId: 'FGC-KA-DULT-2026-903',
    version: 1,
    schemaVersion: 1,
    corridorId: 'COR-TEST-CONFLICT',
    title: 'Conflicting Corridor Audit Record (Same Span Marked Severed)',
    jurisdiction: 'KA',
    locality: 'Bengaluru · Ward 80',
    authority: 'KA_DULT',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    sourceUrl: 'https://dult.karnataka.gov.in/',
    publicationDate: '2026-12-05',
    lastVerifiedDate: '2026-12-15',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.SEVERED_GAP,
    geometry: {
      startNodeId: 'N-CONF-1',
      endNodeId: 'N-CONF-2',
      start: { lat: 12.975, lng: 77.635 },
      end: { lat: 12.976, lng: 77.636 },
      lengthMeters: 155,
    },
    accessibleFeatures: {
      curbRampAtEnds: { status: FEATURE_STATUSES.MISSING, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Missing curb ramp' },
    },
    verifiedObservations: [{ id: 'VO-C2', date: '2026-12-15', authority: 'KA_DULT', sourceUrl: 'https://dult.karnataka.gov.in/', summary: 'Marked severed' }],
    communityObservations: [],
    repairCommitments: [],
    relationships: { amendments: [], referrals: [], followUpActions: [], linkedDuplicates: [], crossingIds: [] },
    history: [],
  },
];

export const MISSING_FIELDS_RECORD = {
  stableId: '',
  title: '',
  jurisdiction: 'KA',
  locality: '',
  authority: 'MH_BMC', // Cross-jurisdiction mismatch!
  sourceUrl: 'http://insecure.example.com',
  publicationDate: '2026-02-30', // Impossible calendar date!
  lastVerifiedDate: '2026-12-20',
  recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
  recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
};

export const UNASSESSED_GAP_WITHOUT_EVIDENCE = {
  stableId: 'FGC-MH-BMC-2026-904',
  version: 1,
  schemaVersion: 1,
  corridorId: 'COR-TEST-UNASSESSED',
  title: 'Gap Without Supporting Evidence',
  jurisdiction: 'MH',
  locality: 'Mumbai · Ward A',
  authority: 'MH_BMC',
  recordTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
  recordType: RECORD_TYPES.CROSSING_GAP,
  sourceUrl: 'https://portal.mcgm.gov.in/',
  publicationDate: '2026-12-10',
  lastVerifiedDate: null,
  status: SEGMENT_STATUSES.COMMUNITY_FLAGGED,
  continuityState: CONTINUITY_STATES.UNASSESSED,
  safetyClaimOverride: 'safe', // Attempting to assert "safe" without evidence — must be blocked!
  geometry: {
    startNodeId: 'N-UNASSESSED-1',
    endNodeId: 'N-UNASSESSED-2',
    start: { lat: 19.01, lng: 72.84 },
    end: { lat: 19.011, lng: 72.841 },
    lengthMeters: 155,
  },
  accessibleFeatures: {
    tactileWarningBlocks: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null },
    curbCutBothSides: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null },
  },
  verifiedObservations: [],
  communityObservations: [],
  repairCommitments: [],
  relationships: { amendments: [], referrals: [], followUpActions: [], linkedDuplicates: [], crossingIds: [] },
  history: [],
};

export const GEOMETRY_EDGE_CASE_RECORDS = {
  zeroLength: {
    stableId: 'FGC-KA-BBMP-2026-910',
    corridorId: 'COR-GEOM-EDGE',
    sequenceOrder: 1,
    title: 'Zero-Length Degenerate Segment',
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    geometry: {
      startNodeId: 'N-SAME',
      endNodeId: 'N-SAME',
      start: { lat: 12.97, lng: 77.64 },
      end: { lat: 12.97, lng: 77.64 },
      lengthMeters: 0,
    },
  },
  disconnectedA: {
    stableId: 'FGC-KA-BBMP-2026-911',
    corridorId: 'COR-GEOM-EDGE',
    sequenceOrder: 1,
    title: 'Chain Segment 1',
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    geometry: {
      startNodeId: 'N-A',
      endNodeId: 'N-B',
      start: { lat: 12.97, lng: 77.64 },
      end: { lat: 12.971, lng: 77.641 },
      lengthMeters: 155,
    },
  },
  disconnectedB: {
    stableId: 'FGC-KA-BBMP-2026-912',
    corridorId: 'COR-GEOM-EDGE',
    sequenceOrder: 2,
    title: 'Disconnected Segment 2 (Gap from N-B to N-C)',
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    geometry: {
      startNodeId: 'N-C',
      endNodeId: 'N-D',
      start: { lat: 12.974, lng: 77.644 },
      end: { lat: 12.975, lng: 77.645 },
      lengthMeters: 155,
    },
  },
  collinearPair: [
    {
      stableId: 'FGC-COL-1',
      title: 'Collinear East-West Segment 1',
      recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
      continuityState: CONTINUITY_STATES.CONTINUOUS,
      status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
      geometry: {
        startNodeId: 'N-C1',
        endNodeId: 'N-C2',
        start: { lat: 12.97, lng: 77.64 },
        end: { lat: 12.97, lng: 77.642 },
        lengthMeters: 217,
      },
    },
  ],
  invalidCoords: {
    stableId: 'FGC-BAD-GEO',
    title: 'Out-of-Bounds Coordinate Segment',
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    geometry: {
      startNodeId: 'N-X1',
      endNodeId: 'N-X2',
      start: { lat: 95, lng: 200 },
      end: { lat: NaN, lng: 77.64 },
      lengthMeters: 100,
    },
  },
  orphanedCrossing: {
    stableId: 'FGC-ORPHAN-CROSS',
    corridorId: 'COR-GEOM-EDGE',
    sequenceOrder: 3,
    title: 'Orphaned Crossing With No Adjacent Segment',
    recordType: RECORD_TYPES.CROSSING_GAP,
    geometry: {
      startNodeId: 'N-ORPHAN-1',
      endNodeId: 'N-ORPHAN-2',
      start: { lat: 12.98, lng: 77.65 },
      end: { lat: 12.9802, lng: 77.6502 },
      lengthMeters: 25,
    },
    relationships: { crossingIds: [] },
  },
};

export const INVALID_UPLOAD_FIXTURES = {
  svgAttack: { name: 'map-overlay.svg', type: 'image/svg+xml', size: 1024, bytes: new Uint8Array([0x3c, 0x73, 0x76, 0x67]) },
  htmlPolyglot: { name: 'fake.png', type: 'image/png', size: 512, bytes: new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e]) },
  oversizedPdf: { name: 'huge.pdf', type: 'application/pdf', size: 3 * 1024 * 1024, bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]) },
};
