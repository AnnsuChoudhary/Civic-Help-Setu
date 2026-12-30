export const COMPARISON_SCHEMA_VERSION = 1;
export const COMPARISON_REVIEW_INTERVAL_DAYS = 180;
export const COMPARISON_RECORDS = [
  {
    id: 'DTP-ASSAM-DIPHU-CBC',
    version: 1,
    testCode: 'CBC',
    testLabel: 'CBC / complete blood count',
    facilityId: 'ASSAM-DIPHU-MCH',
    facility: 'Diphu Medical College & Hospital',
    authority: 'Government of Assam · Diphu Medical College & Hospital',
    state: 'Assam',
    district: 'Karbi Anglong',
    jurisdictionLevel: 'state',
    sourceTestName: 'COMPLETE BLOOD COUNT (CBC)',
    listingStatus: 'listed_in_published_price_list',
    liveAvailability: 'unconfirmed',
    publishedPrice: { amount: 300, currency: 'INR', basis: 'per listed test' },
    eligibility: 'Not stated in this source. Confirm at the facility.',
    panelCaveat: 'Compare the exact panel and included components with the clinician or facility.',
    source: {
      title: 'CCL Pathology · Facilities Available / Rates',
      authority: 'Government of Assam · Diphu Medical College & Hospital',
      jurisdiction: 'Diphu, Karbi Anglong district, Assam',
      url: 'https://diphumch.assam.gov.in/department-highlights-level-three/ccl-pathology/facilities-available-rates/hospital',
      publicationDate: '2025-02-05',
      lastVerifiedDate: '2026-12-29',
      reviewStatus: 'verified',
    },
  },
  {
    id: 'DTP-ASSAM-TEZPUR-CBC',
    version: 1,
    testCode: 'CBC',
    testLabel: 'CBC / complete blood count',
    facilityId: 'ASSAM-TEZPUR-MCH',
    facility: 'Tezpur Medical College & Hospital',
    authority: 'Government of Assam · Tezpur Medical College & Hospital',
    state: 'Assam',
    district: 'Sonitpur',
    jurisdictionLevel: 'state',
    sourceTestName: 'Complete Blood Count (TC, DLC, HB%, PLT, PCV)',
    listingStatus: 'listed_in_published_price_list',
    liveAvailability: 'unconfirmed',
    publishedPrice: { amount: 150, currency: 'INR', basis: 'per listed test' },
    eligibility: 'Not stated in this source. Confirm at the facility.',
    panelCaveat: 'Compare the exact panel and included components with the clinician or facility.',
    source: {
      title: 'Pathology Tests · Facilities Available With Rates',
      authority: 'Government of Assam · Tezpur Medical College & Hospital',
      jurisdiction: 'Tezpur, Sonitpur district, Assam',
      url: 'https://tezpur-mch.assam.gov.in/department-highlights-level-three/pathology-tests-0/facilities-available-rates/hospital',
      publicationDate: '2025-03-11',
      lastVerifiedDate: '2026-12-29',
      reviewStatus: 'verified',
    },
  },
];

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

function validOfficialUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      !url.username && !url.password && !url.port &&
      (url.hostname.endsWith('.gov.in') || url.hostname.endsWith('.nic.in'));
  } catch {
    return false;
  }
}

export function validateComparisonRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return false;
  const strings = [
    record.id, record.testCode, record.testLabel, record.facilityId, record.facility,
    record.authority, record.state, record.district, record.sourceTestName,
    record.eligibility, record.panelCaveat, record.source?.title, record.source?.authority,
    record.source?.jurisdiction,
  ];
  return record.version === COMPARISON_SCHEMA_VERSION &&
    strings.every((value) => typeof value === 'string' && value.trim()) &&
    ['state', 'district', 'municipal', 'institutional', 'central'].includes(record.jurisdictionLevel) &&
    record.listingStatus === 'listed_in_published_price_list' &&
    record.liveAvailability === 'unconfirmed' &&
    Number.isSafeInteger(record.publishedPrice?.amount) && record.publishedPrice.amount >= 0 &&
    record.publishedPrice.currency === 'INR' &&
    record.publishedPrice.basis === 'per listed test' &&
    isDate(record.source.publicationDate) &&
    isDate(record.source.lastVerifiedDate) &&
    record.source.publicationDate <= record.source.lastVerifiedDate &&
    ['verified', 'needs_review', 'retired'].includes(record.source.reviewStatus) &&
    validOfficialUrl(record.source.url);
}

export function ingestComparisonRecords(records) {
  if (!Array.isArray(records)) throw new Error('Comparison catalog must be an array.');
  const indexed = new Map();
  for (const record of records) {
    if (!validateComparisonRecord(record)) throw new Error('Invalid diagnostic comparison record.');
    const existing = indexed.get(record.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(record)) {
      throw new Error('Conflicting diagnostic comparison record ID.');
    }
    indexed.set(record.id, record);
  }
  return [...indexed.values()].sort((a, b) =>
    a.testCode.localeCompare(b.testCode) ||
    a.facility.localeCompare(b.facility) ||
    a.id.localeCompare(b.id));
}

export function comparisonFreshness(record, now = new Date()) {
  if (!record || !validateComparisonRecord(record)) return 'unavailable';
  if (record.source.reviewStatus === 'retired') return 'retired';
  if (record.source.reviewStatus !== 'verified') return 'unverified';
  const date = Date.parse(record.source.publicationDate + 'T00:00:00Z');
  if (date > +now) return 'unverified';
  const age = (+now - date) / 86400000;
  return age >= COMPARISON_REVIEW_INTERVAL_DAYS ? 'stale' : 'current';
}

export function searchComparisons(records, filters = {}) {
  const rows = ingestComparisonRecords(records);
  const { query = '', state = '', district = '', facilityId = '', freshness = '' } = filters;
  if ([query, state, district, facilityId, freshness].some((value) => typeof value !== 'string')) return [];
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((record) => {
    const status = comparisonFreshness(record);
    const matchText = words.every((word) => [
      record.id, record.testCode, record.testLabel, record.sourceTestName,
      record.facility, record.facilityId, record.authority, record.state, record.district,
    ].join(' ').toLocaleLowerCase().includes(word));
    return matchText &&
      (!state || record.state === state) &&
      (!district || record.district === district) &&
      (!facilityId || record.facilityId === facilityId) &&
      (!freshness || status === freshness);
  });
}

export function compareFacilities(records) {
  const rows = ingestComparisonRecords(records);
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row.testCode) || {
      testCode: row.testCode,
      testLabel: row.testLabel,
      records: [],
    };
    group.records.push(row);
    groups.set(row.testCode, group);
  }
  return [...groups.values()].sort((a, b) => a.testCode.localeCompare(b.testCode));
}

export function correctionIssueUrl(record) {
  const title = 'Review diagnostic price record ' + record.id;
  const body = [
    'Please review this public diagnostic listing.',
    '',
    'Record ID: ' + record.id,
    'Reason: stale or potentially changed published price / facility listing',
    '',
    'Do not include patient information, medical details, identity numbers or private records.',
  ].join('\n');
  return 'https://github.com/GoldRay19/Civic-Help-Setu/issues/new?title=' +
    encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
}
