import { STATE_AUTHORITY_GUIDES, NATIONAL_OFFICIAL_LINKS } from './catalog.js';
import { validateHeatCatalog } from './schema.js';

export const REVIEW_WINDOW_DAYS = Object.freeze({
  cooling_centre: 14,
  drinking_water: 14,
  heat_advisory: 30,
  ward_measure: 90,
});

export function getTodayIstIso(nowMs = Date.now()) {
  return new Date(nowMs + 330 * 60000).toISOString().slice(0, 10);
}

/**
 * Returns the latest snapshot for a record along with earlier history versions.
 */
export function getLatestVersion(record) {
  return record.history[record.history.length - 1];
}

/**
 * Evaluates source freshness, date completeness, conflict, cancellation, and availability.
 */
export function evaluateRecordStatus(record, today = getTodayIstIso()) {
  const latest = getLatestVersion(record);
  const windowDays = REVIEW_WINDOW_DAYS[record.category] ?? 30;
  const ageDays = Math.floor(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${latest.lastVerified}T00:00:00Z`)) / 86400000,
  );

  const flags = [];
  if (latest.state === 'conflict') flags.push('conflict');
  if (latest.state === 'cancelled') flags.push('cancelled');
  if (latest.state === 'unavailable') flags.push('unavailable');
  if (ageDays < 0 || ageDays > windowDays) flags.push('stale');
  if (latest.effectiveFrom && today < latest.effectiveFrom) flags.push('future');
  if (latest.effectiveTo && today > latest.effectiveTo) flags.push('expired');
  if (!latest.effectiveFrom || !latest.effectiveTo) flags.push('incomplete');

  const isSevereFlag =
    flags.includes('conflict') ||
    flags.includes('cancelled') ||
    flags.includes('unavailable') ||
    flags.includes('stale') ||
    flags.includes('expired');

  let primaryStatus = 'current';
  if (flags.includes('unavailable')) primaryStatus = 'unavailable';
  else if (flags.includes('cancelled')) primaryStatus = 'cancelled';
  else if (flags.includes('conflict')) primaryStatus = 'conflict';
  else if (flags.includes('stale')) primaryStatus = 'stale';
  else if (flags.includes('expired')) primaryStatus = 'expired';
  else if (flags.includes('future')) primaryStatus = 'future';
  else if (flags.includes('incomplete')) primaryStatus = 'incomplete';

  return {
    primaryStatus,
    flags,
    ageDays,
    windowDays,
    isSevereFlag,
  };
}

/**
 * Parses and validates catalog data once when loaded.
 */
export function parseAndEnrichCatalog(records, today = getTodayIstIso()) {
  const validated = validateHeatCatalog(records);
  return validated.map((record) => ({
    ...record,
    latest: getLatestVersion(record),
    status: evaluateRecordStatus(record, today),
  }));
}

/**
 * Filters enriched records by jurisdiction, department, category, freshness, accessibility, and query.
 */
export function filterHeatRecords(records, filters = {}) {
  const query = (filters.search || '').trim().toLowerCase();

  return records.filter((record) => {
    if (filters.stateCode && record.stateCode !== filters.stateCode) return false;
    if (filters.district && record.district !== filters.district) return false;
    if (filters.department && record.department !== filters.department) return false;
    if (filters.category && record.category !== filters.category) return false;
    if (filters.status && record.status.primaryStatus !== filters.status) return false;
    if (filters.accessibleOnly && record.amenities?.stepFree !== true) return false;
    if (filters.waterOnly && record.amenities?.water !== true) return false;

    if (query) {
      const haystack = [
        record.state,
        record.district,
        record.ward,
        record.authority,
        record.latest.title.en,
        record.latest.title.hi,
        record.latest.summary.en,
        record.latest.summary.hi,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Resolves an accessible alternative record if the selected site is not step-free,
 * cancelled, unavailable, conflict-flagged, or stale.
 */
export function resolveAccessibleAlternative(record, allRecords) {
  if (!record) return null;
  if (record.accessibleAlternativeId) {
    const linked = allRecords.find((item) => item.id === record.accessibleAlternativeId);
    if (linked && linked.id !== record.id) return linked;
  }
  const needsAlt =
    record.amenities?.stepFree === false ||
    record.status?.primaryStatus === 'cancelled' ||
    record.status?.primaryStatus === 'unavailable';
  if (!needsAlt) return null;

  return (
    allRecords.find(
      (item) =>
        item.id !== record.id &&
        item.amenities?.stepFree === true &&
        item.status?.primaryStatus !== 'cancelled' &&
        item.status?.primaryStatus !== 'unavailable' &&
        (item.stateCode === record.stateCode || item.category === 'cooling_centre'),
    ) || null
  );
}

/**
 * Computes summary metrics for the currently filtered dataset.
 */
export function summarizeRecords(records) {
  return records.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.dataOrigin === 'official_reference') acc.official += 1;
      else acc.sample += 1;
      if (item.status.isSevereFlag) acc.flagged += 1;
      return acc;
    },
    { total: 0, official: 0, sample: 0, flagged: 0 },
  );
}

/**
 * Resolves state/UT authority routing with explicit national fallback for unlisted states/UTs.
 */
export function resolveAuthorityGuide(stateCode) {
  const match = STATE_AUTHORITY_GUIDES.find((g) => g.stateCode === stateCode);
  if (match) {
    return {
      isFallback: false,
      ...match,
    };
  }
  return {
    isFallback: true,
    stateCode: 'OTHER',
    stateName: 'Other / Unlisted State or UT (National Fallback)',
    primaryAuthority: 'Your State Disaster Management Authority (SDMA), District DDMA & local ULB',
    departmentNote: {
      en: 'Ward-level records for this state/UT are not yet indexed here. Use the national NDMA Heat Wave hub, NDMA SACHET alert portal, and CPGRAMS for official contacts and advisories.',
      hi: 'इस राज्य/UT के वार्ड रिकॉर्ड अभी यहाँ अनुक्रमित नहीं हैं। आधिकारिक संपर्क और सलाह के लिए NDMA हीट वेव पोर्टल, SACHET और CPGRAMS का उपयोग करें।',
    },
    portalUrl: NATIONAL_OFFICIAL_LINKS[0].url,
    lastVerified: NATIONAL_OFFICIAL_LINKS[0].lastVerified,
    escalationPath: {
      en: 'Municipal Ward Office → District Magistrate / DDMA → State SDMA → NDMA / CPGRAMS.',
      hi: 'नगर वार्ड कार्यालय → जिला मजिस्ट्रेट / DDMA → राज्य SDMA → NDMA / CPGRAMS।',
    },
  };
}

/**
 * Builds a privacy-safe, plain-text summary suitable for copying or printing.
 */
export function buildPrintableSummary({ record, notes = [], today = getTodayIstIso() }) {
  const lines = [
    'Civic Help Setu — State Heat Action Plan Ward Summary (Non-Real-Time)',
    `Generated date (IST): ${today}`,
    'Notice: Verify hours and active alerts directly with the issuing authority before travel.',
  ];

  if (record) {
    lines.push(
      '',
      `Entry: ${record.latest.title.en}`,
      `Origin: ${record.dataOrigin === 'official_reference' ? 'Official published reference' : 'Sample demo (not live data)'}`,
      `Jurisdiction: ${record.state} · ${record.district} · ${record.ward}`,
      `Authority: ${record.authority}`,
      `Freshness status: ${record.status.primaryStatus}`,
      `Published: ${record.latest.published || 'Not confirmed'}`,
      `Last verified: ${record.latest.lastVerified}`,
      `Effective window: ${record.latest.effectiveFrom || 'Unconfirmed'} to ${record.latest.effectiveTo || 'Unconfirmed'}`,
      `Hours: ${record.latest.hoursNote || 'Unconfirmed — verify with authority'}`,
    );
    if (record.latest.sourceUrl) {
      lines.push(`Official source: ${record.latest.sourceUrl}`);
    }
  }

  if (notes.length > 0) {
    lines.push('', 'Saved local redacted notes:');
    for (const item of notes) {
      const refPart = item.maskedReference ? `[Ref: ${item.maskedReference}] ` : '';
      lines.push(`- ${refPart}${item.note || 'Reference saved'} (${item.createdAt.slice(0, 10)})`);
    }
  }

  return lines.join('\n');
}
