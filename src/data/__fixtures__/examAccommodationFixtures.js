/**
 * Deterministic test fixtures for Public Examination Accommodation Request and
 * Appeal Journey Planner (#3833).
 *
 * Covers:
 * - Boundary dates (exact 180-day verification window vs 181-day expiry, effectiveTo boundary)
 * - Expired sources
 * - Changed notices
 * - Conflicting rules across national and state authorities
 * - Stale/broken links
 * - Duplicate official records and duplicate community reports
 * - Missing data and unavailable services
 */

export const FIXTURE_NOW_ISO = '2026-12-19T00:00:00.000Z';
export const FIXTURE_NOW_MS = new Date(FIXTURE_NOW_ISO).getTime();

export const FIXTURE_BOUNDARY_VALID_180D_RULE = Object.freeze({
  id: 'fixture-boundary-180d',
  authorityId: 'cbse',
  jurisdiction: { level: 'national', state: 'All India', examBoard: 'CBSE Board Exams (Class X / XII)' },
  examYear: '2026-27',
  effectiveFrom: '2026-06-22',
  effectiveTo: '2026-12-19',
  serviceType: 'extra_time',
  title: 'Boundary 180-day rule (valid through exact effectiveTo date)',
  plainLanguageSummary: 'Valid on exact 180th day and exact effectiveTo date.',
  eligibilityScope: 'Test boundary scope',
  advanceRequestWindow: '30 days prior',
  feeRule: { amountInr: 0, summary: 'INR 0', sourceUrl: 'https://www.cbse.gov.in', verifiedAt: '2026-06-22T00:00:00.000Z' },
  procedureSteps: [{ stepNumber: 1, text: 'Submit via school.', sourceUrl: 'https://www.cbse.gov.in' }],
  documentChecklist: ['UDID card'],
  appealProcedure: { steps: ['Appeal to Regional Officer'], deadlineDays: 7, appellateAuthority: 'CBSE', sourceUrl: 'https://www.cbse.gov.in', verifiedAt: '2026-06-22T00:00:00.000Z' },
  officialSource: {
    title: 'CBSE Boundary Notice',
    url: 'https://www.cbse.gov.in/circular.pdf',
    circularRef: 'CBSE/BND/180',
    publishedDate: '2026-06-22',
    verifiedAt: '2026-06-22T00:00:00.000Z',
  },
  status: 'verified',
  changedNotice: null,
  conflictGroupId: null,
  staleLink: false,
  unavailableFields: [],
});

export const FIXTURE_EXPIRED_181D_RULE = Object.freeze({
  ...FIXTURE_BOUNDARY_VALID_180D_RULE,
  id: 'fixture-expired-181d',
  title: 'Expired 181-day verification rule',
  officialSource: {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE.officialSource,
    verifiedAt: '2026-06-21T00:00:00.000Z',
  },
});

export const FIXTURE_PAST_EFFECTIVE_TO_RULE = Object.freeze({
  ...FIXTURE_BOUNDARY_VALID_180D_RULE,
  id: 'fixture-past-effective-to',
  title: 'Closed exam window rule (effectiveTo passed)',
  effectiveTo: '2026-12-18',
  officialSource: {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE.officialSource,
    verifiedAt: '2026-12-01T00:00:00.000Z',
  },
});

export const FIXTURE_CHANGED_NOTICE_RULE = Object.freeze({
  ...FIXTURE_BOUNDARY_VALID_180D_RULE,
  id: 'fixture-changed-notice',
  authorityId: 'nta',
  title: 'Changed Notice Rule',
  officialSource: {
    title: 'NTA Updated Notice',
    url: 'https://www.nta.ac.in/notice-2026',
    circularRef: 'NTA/2026/REV2',
    publishedDate: '2026-12-05',
    verifiedAt: '2026-12-10T00:00:00.000Z',
  },
  status: 'changed_notice',
  changedNotice: {
    previousCircularRef: 'NTA/2025/OLD',
    changedOn: '2026-12-05',
    summary: 'Updated scribe undertaking form.',
  },
});

export const FIXTURE_STALE_LINK_RULE = Object.freeze({
  ...FIXTURE_BOUNDARY_VALID_180D_RULE,
  id: 'fixture-stale-link',
  title: 'Stale Official Link Rule',
  officialSource: {
    title: 'Broken Circular Link',
    url: 'http://insecure.example.com/old.pdf',
    circularRef: 'TEST/OLD',
    publishedDate: '2026-11-01',
    verifiedAt: '2026-12-01T00:00:00.000Z',
  },
  staleLink: true,
});

export const FIXTURE_UNAVAILABLE_SERVICE_RULE = Object.freeze({
  id: 'fixture-unavailable-service',
  authorityId: 'bihar-bseb',
  jurisdiction: { level: 'state', state: 'Bihar', examBoard: 'Bihar Matric / Intermediate Board' },
  examYear: '2026-27',
  effectiveFrom: null,
  effectiveTo: null,
  serviceType: 'assistive_device',
  title: 'Unavailable Service Fixture',
  plainLanguageSummary: 'No official procedure verified yet.',
  eligibilityScope: '',
  advanceRequestWindow: '',
  feeRule: { amountInr: null, summary: 'Unavailable', sourceUrl: null, verifiedAt: null },
  procedureSteps: [],
  documentChecklist: [],
  appealProcedure: { steps: [], deadlineDays: null, appellateAuthority: '', sourceUrl: null, verifiedAt: null },
  officialSource: { title: 'Missing source', url: null, circularRef: null, publishedDate: null, verifiedAt: null },
  status: 'unavailable',
  changedNotice: null,
  conflictGroupId: null,
  staleLink: false,
  unavailableFields: ['Official circular URL', 'Submission deadline'],
});

export const FIXTURE_DUPLICATE_RULES = Object.freeze([
  FIXTURE_BOUNDARY_VALID_180D_RULE,
  {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE,
    id: 'fixture-boundary-180d-dup-id',
  },
  {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE,
  },
]);

export const FIXTURE_CONFLICTING_PAIR = Object.freeze([
  {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE,
    id: 'fixture-conflict-national',
    authorityId: 'depwd-national',
    jurisdiction: { level: 'national', state: 'All India', examBoard: 'National Baseline Guidelines' },
    serviceType: 'scribe',
    conflictGroupId: 'own-scribe-qualification-rule',
    officialSource: {
      ...FIXTURE_BOUNDARY_VALID_180D_RULE.officialSource,
      url: 'https://depwd.gov.in/om',
      verifiedAt: '2026-12-01T00:00:00.000Z',
    },
  },
  {
    ...FIXTURE_BOUNDARY_VALID_180D_RULE,
    id: 'fixture-conflict-state',
    authorityId: 'tamilnadu-dge',
    jurisdiction: { level: 'state', state: 'Tamil Nadu', examBoard: 'Tamil Nadu SSLC / HSC Board' },
    serviceType: 'scribe',
    status: 'conflicting',
    conflictGroupId: 'own-scribe-qualification-rule',
    conflictSummary: 'State G.O. requires CEO-assigned junior scribe.',
    officialSource: {
      ...FIXTURE_BOUNDARY_VALID_180D_RULE.officialSource,
      url: 'https://www.dge.tn.gov.in/go',
      verifiedAt: '2026-12-01T00:00:00.000Z',
    },
  },
]);
