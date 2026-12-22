// Edge-case test fixtures for Municipal Water Tanker Allocation & Delivery Transparency Tracker (#4311).
// Covers: missing fields, conflicting records, stale sources, invalid dates, unavailable authorities, and legacy v1 schema.

export const V1_LEGACY_AUTHORITY_FIXTURE = {
  id: 'legacy-demo-water-board',
  name: 'Legacy Demo Water Board',
  shortCode: 'LDWB',
  managingAuthority: 'Legacy Demo Water Board, Govt. of Maharashtra',
  city: 'Pune',
  state: 'Maharashtra',
  jurisdiction: {
    level: 'local',
    states: ['Maharashtra'],
    districts: ['Pune'],
    localBody: 'Pune Municipal Corporation',
  },
  zones: ['Zone 1'],
  wards: ['Ward 12 - Shivajinagar'],
  officialChannels: [
    {
      type: 'helpline',
      name: 'Demo Water Helpline',
      url: 'https://pmc.gov.in/water-supply',
      phone: '020-25501000',
      hours: '08:00 AM - 08:00 PM',
      instructions: 'Call official municipal water control room.',
    },
  ],
  eligibilityConditions: {
    freeSupplyCriteria: 'Free emergency supply during notified pipeline repair.',
    paidTankerRules: 'Paid booking per municipal tariff.',
    consumerIdRequired: false,
    maxLitresPerOrder: 10000,
  },
  pricingStructure: {
    isFreeRationed: true,
    standardRateInr: 700,
    capacityLitres: 10000,
    officialOrderUrl: 'https://pmc.gov.in/water-tariff',
    perKilolitreRateInr: 70,
    currency: 'INR',
  },
  escalationMatrix: [
    {
      tier: 1,
      role: 'Junior Engineer (Water Supply)',
      authority: 'Ward Water Depot',
      grievancePortalUrl: 'https://pmc.gov.in/grievance',
      statutorySlaHours: 24,
      phone: '020-25501000',
    },
  ],
  editorialGuidance: 'Confirm road access before tanker arrival.',
  auditMetadata: {
    sourceUrl: 'https://pmc.gov.in/water-supply',
    effectiveDate: '2025-01-01',
    lastVerified: '2026-03-01',
    verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
  },
};

export const MISSING_FIELDS_FIXTURE = {
  id: 'missing-fields-authority',
  name: 'Incomplete Water Authority',
  city: 'Jaipur',
  state: 'Rajasthan',
  // Missing shortCode, managingAuthority, jurisdiction, officialChannels, eligibilityConditions, pricingStructure, escalationMatrix, auditMetadata
};

export const CONFLICTING_RECORDS_FIXTURE = [
  {
    ...V1_LEGACY_AUTHORITY_FIXTURE,
    id: 'conflict-tariff-board',
    schemaVersion: 2,
    authorityLevel: 'municipal',
    categories: ['tariff'],
    publishedSchedule: {
      status: 'conflicting',
      summary: 'Two circulars list different 10kL tanker fees for this zone.',
      lastPublished: null,
      sourceUrl: 'https://pmc.gov.in/water-tariff',
    },
    dataStatus: 'conflicting',
    pricingStructure: {
      ...V1_LEGACY_AUTHORITY_FIXTURE.pricingStructure,
      standardRateInr: 700,
    },
    auditMetadata: {
      sourceTitle: 'Tariff Circular A',
      issuingAuthority: 'Pune Municipal Corporation',
      sourceUrl: 'https://pmc.gov.in/water-tariff-a',
      publicationDate: '2025-01-01',
      effectiveDate: '2025-01-01',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Audit Desk',
      volatility: 'tariff',
    },
  },
  {
    ...V1_LEGACY_AUTHORITY_FIXTURE,
    id: 'conflict-tariff-board',
    schemaVersion: 2,
    authorityLevel: 'municipal',
    categories: ['tariff'],
    publishedSchedule: {
      status: 'conflicting',
      summary: 'Alternate circular lists a higher fee pending reconciliation.',
      lastPublished: null,
      sourceUrl: 'https://pmc.gov.in/water-tariff-b',
    },
    dataStatus: 'conflicting',
    pricingStructure: {
      ...V1_LEGACY_AUTHORITY_FIXTURE.pricingStructure,
      standardRateInr: 950,
    },
    auditMetadata: {
      sourceTitle: 'Tariff Circular B',
      issuingAuthority: 'Pune Municipal Corporation',
      sourceUrl: 'https://pmc.gov.in/water-tariff-b',
      publicationDate: '2025-06-01',
      effectiveDate: '2025-06-01',
      lastVerified: '2026-04-01',
      verifiedBy: 'Civic Help Setu Audit Desk',
      volatility: 'tariff',
    },
  },
];

export const STALE_SOURCE_FIXTURE = {
  ...V1_LEGACY_AUTHORITY_FIXTURE,
  id: 'stale-source-water-board',
  schemaVersion: 2,
  authorityLevel: 'municipal',
  categories: ['schedule', 'tariff'],
  publishedSchedule: {
    status: 'missing',
    summary: 'No current public schedule circular verified within the freshness window.',
    lastPublished: null,
    sourceUrl: null,
  },
  dataStatus: 'unverified',
  reviewStatus: 'needs_correction',
  freshnessIntervalDays: 30,
  auditMetadata: {
    sourceTitle: 'Outdated Water Supply Circular 2023',
    issuingAuthority: 'Legacy Municipal Water Department',
    sourceUrl: 'https://pmc.gov.in/archive-2023',
    publicationDate: '2023-01-10',
    effectiveDate: '2023-01-15',
    lastVerified: '2023-04-01',
    verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    volatility: 'schedule',
  },
};

export const INVALID_DATES_FIXTURE = {
  ...V1_LEGACY_AUTHORITY_FIXTURE,
  id: 'invalid-dates-water-board',
  schemaVersion: 2,
  authorityLevel: 'municipal',
  categories: ['schedule'],
  auditMetadata: {
    sourceTitle: 'Invalid Dates Charter',
    issuingAuthority: 'Demo Municipal Board',
    sourceUrl: 'https://pmc.gov.in/charter',
    publicationDate: '2026-02-30', // Impossible calendar date
    effectiveDate: '2030-01-01', // Later than lastVerified
    lastVerified: '2029-12-31', // Future date
    verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    volatility: 'charter',
  },
};

export const UNAVAILABLE_AUTHORITY_FIXTURE = {
  ...V1_LEGACY_AUTHORITY_FIXTURE,
  id: 'unavailable-authority-water-board',
  name: 'Unavailable District Water Board (Source Offline)',
  schemaVersion: 2,
  authorityLevel: 'district',
  categories: ['emergency', 'grievance'],
  dataStatus: 'unavailable',
  reviewStatus: 'approved',
  publishedSchedule: {
    status: 'unavailable',
    summary: 'Official portal did not publish a machine-readable or static tanker schedule. Check directly with the ward office.',
    lastPublished: null,
    sourceUrl: null,
  },
  officialChannels: [
    {
      type: 'ward_office',
      name: 'District Water Control Room (Walk-in)',
      hours: 'Unavailable from official circulars',
      instructions: 'Visit the district water office to confirm active booking timings.',
    },
  ],
  maintainerNotes: 'Official portal endpoint returned unavailable during latest manual check. Re-verification scheduled.',
  auditMetadata: {
    sourceTitle: 'District Water Control Room Directory Entry',
    issuingAuthority: 'District Collectorate Water Cell',
    sourceUrl: 'https://pmc.gov.in/offline-notice',
    publicationDate: '2025-05-01',
    effectiveDate: '2025-05-01',
    lastVerified: '2026-03-01',
    verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    volatility: 'helpline',
  },
};
