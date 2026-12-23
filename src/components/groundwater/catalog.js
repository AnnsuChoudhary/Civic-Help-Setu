// Verified official public authority catalog for groundwater extraction and borewell compliance (#3839).
// Keep pure ESM with no browser-only globals so api/_lib/handlers/groundwater-reviews.js can import under Node.

export const ALLOWED_OFFICIAL_HOST_SUFFIXES = ['.gov.in', '.nic.in'];

export const SERVICE_CATEGORIES = [
  'domestic_exempt_check',
  'new_borewell_noc',
  'renewal_expansion',
  'drilling_rig_registration',
  'telemetry_compliance',
];

export const ZONE_STATUSES = [
  'safe',
  'semi_critical',
  'critical',
  'over_exploited',
  'notified_restricted',
  'unknown',
];

export const REVIEW_REASONS = ['location', 'correction', 'conflict'];

const CHECKED_DATE = '2026-12-23';

export const GROUNDWATER_RECORDS = [
  {
    id: 'ka-bengaluru-urban-notified',
    name: 'Bengaluru Urban · Notified Area Domestic & Non-Bulk Borewell',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    authority: 'Karnataka Ground Water Authority (KGWA)',
    zoneStatus: 'over_exploited',
    restrictedArea: true,
    supportedCategories: [
      'domestic_exempt_check',
      'new_borewell_noc',
      'renewal_expansion',
      'drilling_rig_registration',
    ],
    portalUrl: 'https://antharjala.karnataka.gov.in/',
    registryUrl: 'https://cgwb.gov.in/',
    noticeUrl: 'https://antharjala.karnataka.gov.in/',
    sourceTitle: 'KGWA Antharjala Notified Area Guidelines & Form Pathways',
    sourceDate: '2025-02-10',
    lastVerified: CHECKED_DATE,
    validFrom: null,
    validTo: null,
    renewalWindowDays: 90,
    restrictedNotice:
      'Notified/over-exploited urban area: verify whether prior KGWA permission and licensed rig registration are required before drilling.',
    hasConflict: false,
    conflictNote: '',
    revision: 1,
    mapCoords: { x: 35, y: 74 },
  },
  {
    id: 'ka-bengaluru-urban-bulk',
    name: 'Bengaluru Urban · Commercial / Industrial / Bulk Extraction Unit',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    authority: 'Karnataka Ground Water Authority (KGWA) · District Screening Committee',
    zoneStatus: 'over_exploited',
    restrictedArea: true,
    supportedCategories: [
      'new_borewell_noc',
      'renewal_expansion',
      'drilling_rig_registration',
      'telemetry_compliance',
    ],
    portalUrl: 'https://antharjala.karnataka.gov.in/',
    registryUrl: 'https://cgwb.gov.in/',
    noticeUrl: 'https://antharjala.karnataka.gov.in/',
    sourceTitle: 'KGWA Commercial & Industrial Extraction Conditions (Form 1B / Telemetry)',
    sourceDate: '2025-02-10',
    lastVerified: CHECKED_DATE,
    validFrom: '2025-02-10',
    validTo: null,
    renewalWindowDays: 90,
    restrictedNotice:
      'Bulk commercial/industrial extraction in notified blocks requires metered flow logs, rainwater recharge structures, and periodic renewal checks.',
    hasConflict: false,
    conflictNote: '',
    revision: 1,
    mapCoords: { x: 39, y: 77 },
  },
  {
    id: 'up-lucknow-notified',
    name: 'Lucknow · UPGWD Notified Block & Urban Borewell Compliance',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    authority: 'Uttar Pradesh Ground Water Department (UPGWD) / District Ground Water Management Council',
    zoneStatus: 'critical',
    restrictedArea: true,
    supportedCategories: [
      'domestic_exempt_check',
      'new_borewell_noc',
      'renewal_expansion',
      'drilling_rig_registration',
      'telemetry_compliance',
    ],
    portalUrl: 'https://upgwd.gov.in/',
    registryUrl: 'https://cgwb.gov.in/',
    noticeUrl: 'https://upgwd.gov.in/',
    sourceTitle: 'UP Ground Water Management & Regulation Rules / District Council Notices',
    sourceDate: '2024-11-18',
    lastVerified: CHECKED_DATE,
    validFrom: null,
    validTo: null,
    renewalWindowDays: 60,
    restrictedNotice:
      'Critical/notified block notices require verifying existing well registration, rig authorization, and rainwater harvesting conditions with UPGWD.',
    hasConflict: false,
    conflictNote: '',
    revision: 1,
    mapCoords: { x: 56, y: 34 },
  },
  {
    id: 'mh-pune-cgwa',
    name: 'Pune · CGWA Bhu-Neer Regulated Assessment Unit',
    state: 'Maharashtra',
    district: 'Pune',
    authority: 'Central Ground Water Authority (CGWA) · Ministry of Jal Shakti',
    zoneStatus: 'semi_critical',
    restrictedArea: false,
    supportedCategories: [
      'domestic_exempt_check',
      'new_borewell_noc',
      'renewal_expansion',
      'telemetry_compliance',
    ],
    portalUrl: 'https://cgwa-bhuneer.mowr.gov.in/',
    registryUrl:
      'https://cgwb.gov.in/cgwbpnm/public/uploads/documents/168682522245941330file.pdf',
    noticeUrl:
      'https://www.mpcb.gov.in/sites/default/files/water-quality/standards-protocols/Ground_Water_NewGuidelinesNotifiedeng24092021102020.pdf',
    sourceTitle: 'CGWA Notification S.O. 3289(E) (2020) & Amendment S.O. 1509(E) (2023)',
    sourceDate: '2023-03-29',
    lastVerified: CHECKED_DATE,
    validFrom: '2020-09-24',
    validTo: null,
    renewalWindowDays: 90,
    restrictedNotice:
      'Regulated under CGWA Bhu-Neer framework; industrial, infrastructure, and mining extractors must verify current block category and digital flow-meter norms.',
    hasConflict: true,
    conflictNote:
      'Compare base CGWA guidelines S.O. 3289(E) (2020-09-24) with Amendment S.O. 1509(E) (2023-03-29) and current Bhu-Neer circulars before relying on exemption or telemetry thresholds.',
    revision: 1,
    mapCoords: { x: 28, y: 58 },
  },
  {
    id: 'dl-south-delhi-djb',
    name: 'South Delhi · Notified Borewell Restricted Zone (DJB / DM)',
    state: 'Delhi',
    district: 'South Delhi',
    authority: 'Delhi Jal Board (DJB) & District Advisory Committee (Revenue Dept., GNCTD)',
    zoneStatus: 'notified_restricted',
    restrictedArea: true,
    supportedCategories: [
      'domestic_exempt_check',
      'new_borewell_noc',
      'renewal_expansion',
    ],
    portalUrl: 'https://delhijalboard.delhi.gov.in/',
    registryUrl: 'https://cgwb.gov.in/',
    noticeUrl: 'https://delhijalboard.delhi.gov.in/',
    sourceTitle: 'DJB Ground Water Extraction Forms & District Advisory Committee Notices',
    sourceDate: '2024-06-15',
    lastVerified: CHECKED_DATE,
    validFrom: null,
    validTo: null,
    renewalWindowDays: 60,
    restrictedNotice:
      'Restricted zone: prior written permission from the District Advisory Committee / DJB is required, and voluntary disclosure rules may apply to existing tubewells.',
    hasConflict: false,
    conflictNote: '',
    revision: 1,
    mapCoords: { x: 43, y: 26 },
  },
];

export function isOfficialAuthorityUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_OFFICIAL_HOST_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix),
    );
  } catch {
    return false;
  }
}

export function lookupJurisdiction(state, district, unitId, records = GROUNDWATER_RECORDS) {
  if (!state || !district) return { error: 'incomplete' };
  if (!Array.isArray(records)) return { error: 'failed' };
  const districtMatches = records.filter(
    (entry) => entry && entry.state === state && entry.district === district,
  );
  if (!districtMatches.length) return { error: 'missing' };
  const matches = unitId ? districtMatches.filter((entry) => entry.id === unitId) : districtMatches;
  if (!matches.length) return { error: 'missing' };
  if (matches.length > 1 || !unitId) return { error: 'ambiguous', candidates: districtMatches };

  const record = matches[0];
  if (
    !record.authority ||
    !record.sourceTitle ||
    !Array.isArray(record.supportedCategories) ||
    !record.supportedCategories.length ||
    !isOfficialAuthorityUrl(record.portalUrl) ||
    !isOfficialAuthorityUrl(record.registryUrl) ||
    !isOfficialAuthorityUrl(record.noticeUrl)
  ) {
    return { error: 'failed' };
  }
  return { record };
}

export function reviewKey(body, records = GROUNDWATER_RECORDS) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    body.consent !== true ||
    Object.keys(body).length !== 5 ||
    !SERVICE_CATEGORIES.includes(body.category) ||
    !REVIEW_REASONS.includes(body.reason)
  ) {
    return null;
  }
  const record = records.find(
    (entry) => entry.id === body.recordId && entry.revision === body.revision,
  );
  if (!record || !record.supportedCategories.includes(body.category)) return null;
  return [record.id, record.revision, body.category, body.reason].join('_');
}
