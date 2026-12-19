/**
 * Heatwave Relief, Cooling-Shelter and Worker Protection Action Dashboard (#3813)
 *
 * Domain models, jurisdiction-aware official fixtures, edge-case fixtures
 * (stale, conflicting, incomplete, unavailable), plain-language steps,
 * glossary, role-specific checklists, and multilingual UI copy.
 *
 * Design invariants:
 * - Authority, geography, service category, and effective period are explicit on every record.
 * - Official source URLs and publication / effective / verification dates are retained.
 * - Official records are strictly distinguished from community-submitted observations.
 * - Missing, unknown, unavailable, and conflicting values are explicitly surfaced — never inferred.
 * - Zero sensitive personal data or credentials in fixtures.
 */

export const HEATWAVE_MODULE_METADATA = Object.freeze({
  issueNumber: 3813,
  title: 'Heatwave Relief, Cooling-Shelter and Worker Protection Action Dashboard',
  domain: 'heatwave-relief-worker-protection',
  schemaVersion: '1.0.0',
  collectsSensitivePII: false,
  officialReferenceHub: 'https://ndma.gov.in/Natural-Hazards/Heat-Wave',
});

export const SERVICE_CATEGORIES = Object.freeze({
  HEAT_ALERT: 'heat_alert',
  COOLING_CENTRE: 'cooling_centre',
  WATER_POINT: 'water_point',
  WORKER_ADVISORY: 'worker_advisory',
});

export const SERVICE_CATEGORY_LABELS = Object.freeze({
  heat_alert: 'Official Heat Alert',
  cooling_centre: 'Cooling Centre / Shelter',
  water_point: 'Potable Water & ORS Point',
  worker_advisory: 'Outdoor Worker Advisory',
});

export const RECORD_ORIGIN = Object.freeze({
  OFFICIAL: 'official_record',
  COMMUNITY: 'community_observation',
});

export const DATA_TRUST_STATUS = Object.freeze({
  CURRENT: 'current',
  STALE: 'stale',
  EXPIRED: 'expired',
  CONFLICTING: 'conflicting',
  INCOMPLETE: 'incomplete',
  UNKNOWN: 'unknown',
  UNAVAILABLE: 'unavailable',
});

export const HEAT_ALERT_SEVERITY = Object.freeze({
  NORMAL: 'normal',
  WATCH: 'heat_watch',
  ALERT: 'heat_alert',
  SEVERE: 'severe_emergency',
  UNKNOWN: 'unknown',
});

export const SUPPORTED_LANGUAGES = Object.freeze(['en', 'hi', 'ta', 'bn']);

export const WORKER_ROLES = Object.freeze([
  'outdoor_worker',
  'employer_supervisor',
  'vulnerable_resident',
  'civic_responder',
]);

/**
 * Jurisdictions modeled across states/districts, including an intentionally sparse/unavailable
 * jurisdiction (OD-SAMBALPUR) for verifying explicit unavailable & unknown handling.
 */
export const JURISDICTIONS = Object.freeze([
  {
    code: 'UP-LUCKNOW',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    label: 'Lucknow, Uttar Pradesh (LMC / DDMA)',
    authorityName: 'Lucknow District Disaster Management Authority (DDMA) & LMC',
    officialPortalUrl: 'https://lucknow.nic.in/disaster-management/',
    emergencyHelpline: '1077',
    ambulanceHelpline: '108',
    labourHelpline: '1800-180-5160',
  },
  {
    code: 'GJ-AHMEDABAD',
    state: 'Gujarat',
    district: 'Ahmedabad',
    label: 'Ahmedabad, Gujarat (AMC Heat Action Plan)',
    authorityName: 'Ahmedabad Municipal Corporation (AMC) & GSDMA',
    officialPortalUrl: 'https://ahmedabadcity.gov.in/',
    emergencyHelpline: '1077',
    ambulanceHelpline: '108',
    labourHelpline: '155372',
  },
  {
    code: 'DL-NEWDELHI',
    state: 'NCT of Delhi',
    district: 'New Delhi',
    label: 'New Delhi, NCT of Delhi (DDMA)',
    authorityName: 'Delhi Disaster Management Authority (DDMA)',
    officialPortalUrl: 'https://ddma.delhi.gov.in/',
    emergencyHelpline: '1077',
    ambulanceHelpline: '102',
    labourHelpline: '155214',
  },
  {
    code: 'MH-NAGPUR',
    state: 'Maharashtra',
    district: 'Nagpur',
    label: 'Nagpur, Maharashtra (NMC / DDMA)',
    authorityName: 'Nagpur Municipal Corporation (NMC) & District Collectorate',
    officialPortalUrl: 'https://www.nmcnagpur.gov.in/',
    emergencyHelpline: '1077',
    ambulanceHelpline: '108',
    labourHelpline: '1800-233-0100',
  },
  {
    code: 'OD-SAMBALPUR',
    state: 'Odisha',
    district: 'Sambalpur',
    label: 'Sambalpur, Odisha (Sparse / Unverified Feed Fixture)',
    authorityName: null,
    officialPortalUrl: null,
    emergencyHelpline: '1077',
    ambulanceHelpline: '108',
    labourHelpline: null,
  },
]);

/**
 * Official records across all 4 service categories.
 * Deliberately includes:
 * - Current authoritative records with complete dates & URLs
 * - A conflicting heat alert pair in UP-LUCKNOW
 * - A stale facility record (>14 days since verification)
 * - An expired temporary water point
 * - An incomplete record in DL-NEWDELHI (missing verificationDate / unknown capacity)
 * - Missing/unavailable worker compensation terms (null, never inferred)
 */
export const OFFICIAL_HEATWAVE_RECORDS = Object.freeze([
  // --- UP-LUCKNOW ---
  {
    id: 'ha-up-lko-2026-01',
    title: 'Lucknow Severe Heatwave Red Alert Bulletin',
    serviceCategory: SERVICE_CATEGORIES.HEAT_ALERT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'All Municipal Wards (Zone 1–8)',
    },
    authority: {
      name: 'India Meteorological Department (IMD Lucknow) & Lucknow DDMA',
      department: 'State & District Disaster Management Authority',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://mausam.imd.gov.in/lucknow/',
    effectivePeriod: {
      publicationDate: '2026-05-18',
      effectiveFrom: '2026-05-18',
      effectiveUntil: '2026-05-25',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 5,
    },
    alertSeverity: HEAT_ALERT_SEVERITY.SEVERE,
    maxTempCelsius: 45.8,
    summary: 'Severe heatwave conditions forecast between 11:30 and 16:00 IST. Public cooling shelters activated across Zone 1–8.',
    eligibilityNote: 'Open to all residents, commuters, and outdoor workers without documentation.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
    conflictGroupId: 'conflict-lko-alert-window',
  },
  {
    id: 'ha-up-lko-2026-02-conflict',
    title: 'LMC Zone-4 Supplementary Heatwave Orange Advisory',
    serviceCategory: SERVICE_CATEGORIES.HEAT_ALERT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'Zone 4 (Gomti Nagar & Chinhat)',
    },
    authority: {
      name: 'Lucknow Municipal Corporation (LMC) Health Wing',
      department: 'Municipal Health & Sanitation',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://lmc.up.nic.in/heat-action-plan',
    effectivePeriod: {
      publicationDate: '2026-05-17',
      effectiveFrom: '2026-05-17',
      effectiveUntil: '2026-05-24',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 5,
    },
    alertSeverity: HEAT_ALERT_SEVERITY.ALERT,
    maxTempCelsius: 43.9,
    summary: 'Orange alert bulletin listing 43.9°C threshold and 12:00–15:30 advisory window; differs from DDMA Red Alert bulletin.',
    eligibilityNote: 'Public cooling shelter access open to all residents without ID.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
    conflictGroupId: 'conflict-lko-alert-window',
  },
  {
    id: 'cc-up-lko-01',
    title: 'Charbagh Municipal Cooling Hall & Transit Shelter',
    serviceCategory: SERVICE_CATEGORIES.COOLING_CENTRE,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'Ward 14 — Charbagh Station Road',
    },
    authority: {
      name: 'Lucknow Municipal Corporation (LMC)',
      department: 'Urban Shelter & Disaster Cell',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://lmc.up.nic.in/cooling-shelters',
    effectivePeriod: {
      publicationDate: '2026-05-10',
      effectiveFrom: '2026-04-15',
      effectiveUntil: '2026-07-15',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 14,
    },
    operationalStatus: 'open',
    operatingHours: '09:00 – 20:00 IST',
    wheelchairAccessible: true,
    hasDrinkingWater: true,
    hasOrsPackets: true,
    hasShadedRestBeds: true,
    capacityEstimate: '120 persons',
    summary: 'Air-cooled municipal hall with mist fans, potable cold water, ORS counter, and step-free ramp access.',
  },
  {
    id: 'cc-up-lko-02-stale',
    title: 'Alambagh Bus Stand Temporary Shade Pavilion',
    serviceCategory: SERVICE_CATEGORIES.COOLING_CENTRE,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'Ward 28 — Alambagh',
    },
    authority: {
      name: 'UPSRTC & Lucknow DDMA',
      department: 'Transport & Disaster Relief',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://upsrtc.up.gov.in/summer-relief',
    effectivePeriod: {
      publicationDate: '2026-04-01',
      effectiveFrom: '2026-04-01',
      effectiveUntil: '2026-06-30',
      verificationDate: '2026-04-20',
      stalenessThresholdDays: 14,
    },
    operationalStatus: 'open',
    operatingHours: '08:00 – 19:00 IST',
    wheelchairAccessible: false,
    hasDrinkingWater: true,
    hasOrsPackets: null,
    hasShadedRestBeds: false,
    capacityEstimate: '45 persons',
    summary: 'Shaded waiting pavilion near platform 2; verification date is older than 14 days and ORS stock is unknown.',
  },
  {
    id: 'wp-up-lko-01',
    title: 'Hazratganj Chilled Piyau & ORS Booth',
    serviceCategory: SERVICE_CATEGORIES.WATER_POINT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'Ward 05 — Hazratganj',
    },
    authority: {
      name: 'UP Jal Nigam & LMC Water Works',
      department: 'Municipal Drinking Water Supply',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://upjn.org/summer-piyau-directory',
    effectivePeriod: {
      publicationDate: '2026-05-12',
      effectiveFrom: '2026-04-10',
      effectiveUntil: '2026-07-10',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 10,
    },
    operationalStatus: 'open',
    operatingHours: '07:00 – 21:00 IST',
    wheelchairAccessible: true,
    hasDrinkingWater: true,
    hasOrsPackets: true,
    summary: 'Verified chilled RO drinking water booth and free ORS sachets managed by municipal staff.',
  },
  {
    id: 'wp-up-lko-02-expired',
    title: 'Gomti Barrage Seasonal Water Tanker Halt',
    serviceCategory: SERVICE_CATEGORIES.WATER_POINT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'Ward 42 — Gomti Nagar',
    },
    authority: {
      name: 'LMC Mobile Water Tanker Unit',
      department: 'Municipal Water Supply',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://lmc.up.nic.in/water-tankers',
    effectivePeriod: {
      publicationDate: '2026-04-01',
      effectiveFrom: '2026-04-01',
      effectiveUntil: '2026-05-10',
      verificationDate: '2026-05-05',
      stalenessThresholdDays: 10,
    },
    operationalStatus: 'temporarily_closed',
    operatingHours: '08:00 – 14:00 IST',
    wheelchairAccessible: null,
    hasDrinkingWater: false,
    hasOrsPackets: false,
    summary: 'Temporary deployment window ended on 2026-05-10; pending renewal order.',
  },
  {
    id: 'wa-up-lko-01',
    title: 'UP Outdoor & Construction Worker Midday Heat Protection Order',
    serviceCategory: SERVICE_CATEGORIES.WORKER_ADVISORY,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'UP-LUCKNOW',
    geography: {
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      wardOrZone: 'District-wide Worksites',
    },
    authority: {
      name: 'Office of Labour Commissioner, Uttar Pradesh & Lucknow DDMA',
      department: 'Labour Welfare & Disaster Management',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://uplabour.gov.in/heatwave-advisory-2026',
    effectivePeriod: {
      publicationDate: '2026-05-15',
      effectiveFrom: '2026-05-15',
      effectiveUntil: '2026-06-30',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 14,
    },
    recommendedRestWindow: '12:00 – 15:30 IST (staggered outdoor shift schedule)',
    mandatoryEmployerProvisions: [
      'Shaded rest shelter at construction and public works sites',
      'Cool potable drinking water and ORS packets within easy reach',
      'Rescheduling strenuous outdoor work away from peak afternoon hours',
    ],
    eligibilityNote: 'Applies to outdoor construction, sanitation, and municipal contract worksites under UP Labour Commissioner advisory.',
    deadlineNote: 'Report workplace non-compliance on UP Labour Helpline 1800-180-5160 during effective heatwave period.',
    amountNote: null,
    legalOutcomeNote: null,
    summary: 'Advisory directing shaded rest pauses, drinking water, ORS, and staggered shift timings for outdoor workers during Red/Orange alerts.',
  },

  // --- GJ-AHMEDABAD ---
  {
    id: 'ha-gj-amd-01',
    title: 'Ahmedabad Heat Action Plan (HAP) Red Alert',
    serviceCategory: SERVICE_CATEGORIES.HEAT_ALERT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'GJ-AHMEDABAD',
    geography: {
      state: 'Gujarat',
      district: 'Ahmedabad',
      wardOrZone: 'AMC Central & East Zones',
    },
    authority: {
      name: 'Ahmedabad Municipal Corporation (AMC) & IMD Ahmedabad',
      department: 'AMC Health & Heat Action Cell',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://ahmedabadcity.gov.in/HeatActionPlan',
    effectivePeriod: {
      publicationDate: '2026-05-17',
      effectiveFrom: '2026-05-17',
      effectiveUntil: '2026-05-24',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 5,
    },
    alertSeverity: HEAT_ALERT_SEVERITY.SEVERE,
    maxTempCelsius: 45.2,
    summary: 'AMC Red Alert activated. Municipal gardens, urban health centres, and cooling shelters open with extended afternoon hours.',
    eligibilityNote: 'Open access to municipal cooling shelters and UHCs.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
  },
  {
    id: 'cc-gj-amd-01',
    title: 'Lal Darwaja AMTS Cooling Shelter & UHC',
    serviceCategory: SERVICE_CATEGORIES.COOLING_CENTRE,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'GJ-AHMEDABAD',
    geography: {
      state: 'Gujarat',
      district: 'Ahmedabad',
      wardOrZone: 'Ward Khadia — Central Zone',
    },
    authority: {
      name: 'Ahmedabad Municipal Corporation (AMC)',
      department: 'AMC Urban Health & Transit Relief',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://ahmedabadcity.gov.in/CoolingShelters',
    effectivePeriod: {
      publicationDate: '2026-05-12',
      effectiveFrom: '2026-04-01',
      effectiveUntil: '2026-06-30',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 14,
    },
    operationalStatus: 'open',
    operatingHours: '10:00 – 19:00 IST',
    wheelchairAccessible: true,
    hasDrinkingWater: true,
    hasOrsPackets: true,
    hasShadedRestBeds: true,
    capacityEstimate: '90 persons',
    summary: 'Air-cooled municipal transit waiting room with ORS station and medical triage nurse.',
  },
  {
    id: 'wp-gj-amd-01',
    title: 'Kalupur Junction Shaded Drinking Water Kiosk',
    serviceCategory: SERVICE_CATEGORIES.WATER_POINT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'GJ-AHMEDABAD',
    geography: {
      state: 'Gujarat',
      district: 'Ahmedabad',
      wardOrZone: 'Ward Saraspur — East Zone',
    },
    authority: {
      name: 'AMC Water Supply Department',
      department: 'Public Drinking Water',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://ahmedabadcity.gov.in/WaterPoints',
    effectivePeriod: {
      publicationDate: '2026-05-14',
      effectiveFrom: '2026-04-10',
      effectiveUntil: '2026-06-30',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 14,
    },
    operationalStatus: 'open',
    operatingHours: '06:30 – 22:00 IST',
    wheelchairAccessible: true,
    hasDrinkingWater: true,
    hasOrsPackets: true,
    summary: 'Continuous chilled potable water station and ORS distribution desk.',
  },
  {
    id: 'wa-gj-amd-01',
    title: 'AMC & Gujarat Labour Dept Outdoor & Gig Worker Heat Protocol',
    serviceCategory: SERVICE_CATEGORIES.WORKER_ADVISORY,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'GJ-AHMEDABAD',
    geography: {
      state: 'Gujarat',
      district: 'Ahmedabad',
      wardOrZone: 'All AMC Zones',
    },
    authority: {
      name: 'Commissioner of Labour, Gujarat & AMC Heat Cell',
      department: 'Labour & Employment Department',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://labour.gujarat.gov.in/heat-protection-advisory',
    effectivePeriod: {
      publicationDate: '2026-05-16',
      effectiveFrom: '2026-05-16',
      effectiveUntil: '2026-06-25',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 14,
    },
    recommendedRestWindow: '12:00 – 16:00 IST (mandatory shade & hydration breaks)',
    mandatoryEmployerProvisions: [
      'Split shift scheduling avoiding 12:00–16:00 direct sun exposure where feasible',
      'Shaded rest canopies and chilled drinking water at work and delivery staging hubs',
      'On-site ORS supply and immediate transport to UHC for heat exhaustion signs',
    ],
    eligibilityNote: 'Covers outdoor construction workers, street vendors, and platform delivery hubs operating under AMC HAP.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
    summary: 'Municipal Heat Action Plan worker protection protocol with split shifts, shaded rest zones, and UHC medical escalation.',
  },

  // --- DL-NEWDELHI (includes incomplete record fixture) ---
  {
    id: 'ha-dl-nd-01',
    title: 'Delhi DDMA Heatwave Watch (Yellow)',
    serviceCategory: SERVICE_CATEGORIES.HEAT_ALERT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'DL-NEWDELHI',
    geography: {
      state: 'NCT of Delhi',
      district: 'New Delhi',
      wardOrZone: 'NDMC & Central Delhi',
    },
    authority: {
      name: 'Delhi Disaster Management Authority (DDMA)',
      department: 'Revenue & Disaster Management',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://ddma.delhi.gov.in/heat-action-plan',
    effectivePeriod: {
      publicationDate: '2026-05-16',
      effectiveFrom: '2026-05-16',
      effectiveUntil: '2026-05-23',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 7,
    },
    alertSeverity: HEAT_ALERT_SEVERITY.WATCH,
    maxTempCelsius: 42.4,
    summary: 'Yellow Heatwave Watch issued by IMD/DDMA. Daytime hydration points active across NDMC markets.',
    eligibilityNote: 'All public water kiosks open to residents and commuters.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
  },
  {
    id: 'cc-dl-nd-02-incomplete',
    title: 'Connaught Place Metro-Adjacent Cooling Room (Incomplete Record)',
    serviceCategory: SERVICE_CATEGORIES.COOLING_CENTRE,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'DL-NEWDELHI',
    geography: {
      state: 'NCT of Delhi',
      district: 'New Delhi',
      wardOrZone: 'NDMC Circle 3',
    },
    authority: {
      name: 'New Delhi Municipal Council (NDMC)',
      department: 'Civil Relief',
      tier: 'official_authority',
    },
    officialSourceUrl: null,
    effectivePeriod: {
      publicationDate: '2026-05-10',
      effectiveFrom: '2026-05-10',
      effectiveUntil: null,
      verificationDate: null,
      stalenessThresholdDays: 14,
    },
    operationalStatus: null,
    operatingHours: null,
    wheelchairAccessible: null,
    hasDrinkingWater: true,
    hasOrsPackets: null,
    hasShadedRestBeds: null,
    capacityEstimate: null,
    summary: 'Listed in preliminary NDMC circular without official source URL, verification date, or confirmed hours.',
  },
  {
    id: 'wa-dl-nd-01',
    title: 'Delhi Labour Welfare Heat Break Circular',
    serviceCategory: SERVICE_CATEGORIES.WORKER_ADVISORY,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'DL-NEWDELHI',
    geography: {
      state: 'NCT of Delhi',
      district: 'New Delhi',
      wardOrZone: 'NCT-wide',
    },
    authority: {
      name: 'Labour Department, Govt. of NCT of Delhi',
      department: 'Construction & Unorganised Worker Board',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://labour.delhi.gov.in/heat-advisory',
    effectivePeriod: {
      publicationDate: '2026-05-14',
      effectiveFrom: '2026-05-14',
      effectiveUntil: '2026-06-30',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 14,
    },
    recommendedRestWindow: '12:00 – 15:00 IST (advisory rest break)',
    mandatoryEmployerProvisions: [
      'Drinking water and temporary shade structures at construction sites',
      'Flexible rest intervals for outdoor workers when temperature exceeds 42°C',
    ],
    eligibilityNote: 'Applies to registered and unorganised outdoor site workers.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
    summary: 'Official circular recommending afternoon rest breaks and water/shade access; compensation amounts are not specified in this circular.',
  },

  // --- MH-NAGPUR (stale worker advisory fixture) ---
  {
    id: 'ha-mh-ngp-01',
    title: 'Nagpur District Heatwave Orange Alert',
    serviceCategory: SERVICE_CATEGORIES.HEAT_ALERT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'MH-NAGPUR',
    geography: {
      state: 'Maharashtra',
      district: 'Nagpur',
      wardOrZone: 'NMC Zones 1–10',
    },
    authority: {
      name: 'IMD Nagpur & Nagpur DDMA',
      department: 'District Disaster Management Cell',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://nagpur.gov.in/heat-action-plan',
    effectivePeriod: {
      publicationDate: '2026-05-17',
      effectiveFrom: '2026-05-17',
      effectiveUntil: '2026-05-24',
      verificationDate: '2026-05-19',
      stalenessThresholdDays: 5,
    },
    alertSeverity: HEAT_ALERT_SEVERITY.ALERT,
    maxTempCelsius: 44.3,
    summary: 'Orange Alert for Vidarbha heatwave conditions. NMC cool zones and drinking water kiosks operational.',
    eligibilityNote: 'Public access open without registration.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
  },
  {
    id: 'wp-mh-ngp-01',
    title: 'Sitabuldi Zero-Mile Water & ORS Canopy',
    serviceCategory: SERVICE_CATEGORIES.WATER_POINT,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'MH-NAGPUR',
    geography: {
      state: 'Maharashtra',
      district: 'Nagpur',
      wardOrZone: 'Zone 4 — Sitabuldi',
    },
    authority: {
      name: 'Nagpur Municipal Corporation (NMC)',
      department: 'NMC Water & Health Wing',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://www.nmcnagpur.gov.in/cooling-points',
    effectivePeriod: {
      publicationDate: '2026-05-12',
      effectiveFrom: '2026-04-01',
      effectiveUntil: '2026-06-20',
      verificationDate: '2026-05-18',
      stalenessThresholdDays: 14,
    },
    operationalStatus: 'open',
    operatingHours: '08:00 – 20:00 IST',
    wheelchairAccessible: true,
    hasDrinkingWater: true,
    hasOrsPackets: true,
    summary: 'Shaded drinking water booth and ORS sachet point at Sitabuldi interchange.',
  },
  {
    id: 'wa-mh-ngp-02-stale',
    title: 'Nagpur District Outdoor Worksite Advisory (2025 Archived Order)',
    serviceCategory: SERVICE_CATEGORIES.WORKER_ADVISORY,
    recordOrigin: RECORD_ORIGIN.OFFICIAL,
    jurisdictionCode: 'MH-NAGPUR',
    geography: {
      state: 'Maharashtra',
      district: 'Nagpur',
      wardOrZone: 'Nagpur Urban & Rural',
    },
    authority: {
      name: 'Nagpur Labour Commissionerate',
      department: 'Labour Welfare',
      tier: 'official_authority',
    },
    officialSourceUrl: 'https://mahakamgar.maharashtra.gov.in/',
    effectivePeriod: {
      publicationDate: '2025-04-10',
      effectiveFrom: '2025-04-10',
      effectiveUntil: '2025-06-15',
      verificationDate: '2025-04-20',
      stalenessThresholdDays: 14,
    },
    recommendedRestWindow: '12:00 – 15:30 IST',
    mandatoryEmployerProvisions: ['Drinking water and shade'],
    eligibilityNote: 'From prior season (2025); requires current 2026 renewal verification.',
    deadlineNote: null,
    amountNote: null,
    legalOutcomeNote: null,
    summary: 'Prior-year advisory order; expired and awaiting 2026 re-verification.',
  },
]);

/**
 * Plain-language civic action steps for heatwaves.
 */
export const PLAIN_LANGUAGE_STEPS = Object.freeze([
  {
    stepNumber: 1,
    id: 'step-check-alert',
    title: 'Check today’s official heat alert for your district',
    description: 'Select your city or district to see whether an official Yellow Watch, Orange Alert, or Red Emergency bulletin is currently active and when it was last verified.',
    caution: 'If a record shows "Stale", "Conflicting", or "Unavailable", confirm via the official source URL or helpline 1077 before relying on timings.',
  },
  {
    stepNumber: 2,
    id: 'step-find-shelter-water',
    title: 'Locate the nearest verified cooling centre or water point',
    description: 'Filter by Cooling Centre or Potable Water & ORS Point. Check wheelchair access, ORS availability, and operating hours. Turn on Low-Bandwidth mode on slow mobile data.',
    caution: 'Community observations are clearly marked separately from official records and remain private until moderated.',
  },
  {
    stepNumber: 3,
    id: 'step-worker-protection',
    title: 'Apply official outdoor worker rest & hydration advisories',
    description: 'Outdoor, construction, street-vendor, and delivery workers should review the active midday rest-shade-water advisory for their jurisdiction and log any gaps.',
    caution: 'Do not assume wage compensation amounts, legal penalties, or statutory deadlines unless explicitly listed in a current official source.',
  },
  {
    stepNumber: 4,
    id: 'step-report-correction',
    title: 'Submit a facility correction or log a private case milestone',
    description: 'If a cooling centre is locked, out of water, or closed, submit a non-PII facility correction report (private by default) and track your personal actions in your downloadable chronology.',
    caution: 'Never enter Aadhaar numbers, phone numbers, OTPs, passwords, or personal identity documents.',
  },
  {
    stepNumber: 5,
    id: 'step-emergency',
    title: 'Escalate heat-stroke symptoms immediately',
    description: 'High body temperature (>40°C), hot dry skin without sweating, confusion, or fainting are medical emergencies. Move the person to shade, cool with wet cloths, and call 108 immediately.',
    caution: 'This civic dashboard is an informational tool and does not replace medical triage.',
  },
]);

/**
 * Plain-language glossary of heatwave civic terms.
 */
export const HEATWAVE_GLOSSARY = Object.freeze([
  {
    id: 'gl-hap',
    term: 'Heat Action Plan (HAP)',
    category: 'Governance',
    plainLanguage: 'A city or district emergency plan published by municipal corporations and disaster authorities (DDMA/SDMA) listing heat alert thresholds, cooling centres, water points, and worker shift advisories.',
  },
  {
    id: 'gl-alert-tiers',
    term: 'Heat Watch (Yellow) vs Heat Alert (Orange) vs Severe Emergency (Red)',
    category: 'Meteorology',
    plainLanguage: 'IMD colour-coded warnings: Yellow indicates moderate heat watch; Orange advises avoiding midday sun and activating cooling spaces; Red signals severe heatwave emergency requiring immediate shelter and work pauses.',
  },
  {
    id: 'gl-ors',
    term: 'ORS (Oral Rehydration Salts) / Piyau',
    category: 'Relief Facility',
    plainLanguage: 'ORS packets mixed in clean drinking water replace salts and fluids lost through sweating. Public "Piyau" booths distribute free potable water during summer months.',
  },
  {
    id: 'gl-official-vs-community',
    term: 'Official Record vs Community Observation',
    category: 'Data Provenance',
    plainLanguage: 'Official Records come directly from IMD, NDMA, SDMA, DDMA, or municipal corporations with an authoritative URL. Community Observations are user-submitted field updates kept private until moderated.',
  },
  {
    id: 'gl-stale-record',
    term: 'Stale or Expired Record',
    category: 'Data Quality',
    plainLanguage: 'A listing whose verification date exceeds its freshness threshold or whose effective end date has passed. Stale records trigger an alert and enter the human review queue.',
  },
  {
    id: 'gl-midday-rest',
    term: 'Midday Rest-Shade-Water Window',
    category: 'Worker Protection',
    plainLanguage: 'The peak afternoon window (commonly 12:00–15:30 or 12:00–16:00 IST, varying by state order) when official advisories recommend pausing strenuous outdoor labour and providing shade and chilled water.',
  },
]);

/**
 * Role-specific actionable checklists.
 */
export const ROLE_CHECKLISTS = Object.freeze({
  outdoor_worker: {
    roleId: 'outdoor_worker',
    roleTitle: 'Outdoor, Gig & Construction Worker',
    summary: 'Practical hydration, shade, and shift-protection steps during heatwave advisories.',
    items: [
      { id: 'ow-1', text: 'Check today’s district alert level and recommended midday rest window before starting shift.' },
      { id: 'ow-2', text: 'Bookmark nearest verified drinking water / ORS point along your route or worksite.' },
      { id: 'ow-3', text: 'Take scheduled shade and water breaks every 30–45 minutes during Orange or Red alerts.' },
      { id: 'ow-4', text: 'Watch co-workers for dizziness, cessation of sweating, or confusion; call 108 immediately if suspected.' },
      { id: 'ow-5', text: 'Log missing worksite shade/water in your private chronology (without sharing personal IDs).' },
    ],
  },
  employer_supervisor: {
    roleId: 'employer_supervisor',
    roleTitle: 'Employer, Contractor & Site Supervisor',
    summary: 'Worksite readiness and worker-protection compliance checklist under active Heat Action Plans.',
    items: [
      { id: 'es-1', text: 'Verify current state Labour Department and DDMA heat advisory effective dates for your site district.' },
      { id: 'es-2', text: 'Set up shaded rest areas with ventilation and continuous cool drinking water + ORS sachets.' },
      { id: 'es-3', text: 'Reschedule heavy outdoor tasks to early morning or late afternoon outside peak heat hours.' },
      { id: 'es-4', text: 'Brief site supervisors on heat-exhaustion vs heat-stroke emergency referral (108 / nearest UHC).' },
      { id: 'es-5', text: 'Do not deduct wages or penalize hydration pauses where prohibited by active state orders (verify exact official circular).' },
    ],
  },
  vulnerable_resident: {
    roleId: 'vulnerable_resident',
    roleTitle: 'Senior Citizen, Caregiver & Vulnerable Household',
    summary: 'Household preparedness and cooling-shelter access steps for high-risk individuals.',
    items: [
      { id: 'vr-1', text: 'Identify the nearest wheelchair-accessible cooling centre with confirmed operating hours.' },
      { id: 'vr-2', text: 'Keep ORS sachets, clean water, and wet cotton cloths ready at home during power outages.' },
      { id: 'vr-3', text: 'Avoid unverified facility listings marked Stale, Expired, or Incomplete without calling 1077 first.' },
      { id: 'vr-4', text: 'Schedule essential clinic or ration visits before 10:30 IST or after 17:00 IST.' },
    ],
  },
  civic_responder: {
    roleId: 'civic_responder',
    roleTitle: 'Municipal Staff, Volunteer & Ward Responder',
    summary: 'Field verification, queue moderation, and stale-data audit workflow.',
    items: [
      { id: 'cr-1', text: 'Audit records flagged as Stale or Conflicting in the Human Review Queue every 48 hours.' },
      { id: 'cr-2', text: 'Verify physical water availability, ORS stock, and ramp access before marking a facility re-verified.' },
      { id: 'cr-3', text: 'Review private citizen correction reports and redact any accidental PII before public approval.' },
      { id: 'cr-4', text: 'Retain official source URLs and verification dates on every approved status update.' },
    ],
  },
});

/**
 * Multilingual UI dictionary (English, Hindi, Tamil, Bengali).
 */
export const DASHBOARD_TRANSLATIONS = Object.freeze({
  en: {
    languageName: 'English',
    eyebrow: 'Jurisdiction-Aware Heatwave Relief & Worker Action',
    title: 'Heatwave Relief, Cooling-Shelter & Worker Protection Dashboard',
    subtitle: 'Verified official heat alerts, cooling centres, potable water points, outdoor worker advisories, private case chronologies, and human-moderated facility corrections.',
    jurisdictionLabel: 'Select Jurisdiction',
    languageLabel: 'Language',
    lowBandwidthLabel: 'Low-Bandwidth Mode',
    officialBadge: 'Official Record',
    communityBadge: 'Community Observation',
    privateBadge: 'Private (Not Shared)',
    staleAlertHeading: 'Stale & Outdated Data Alerts',
    conflictAlertHeading: 'Conflicting Official Bulletins Detected',
    unavailableNotice: 'Unavailable in current authoritative sources — never inferred.',
    unknownValue: 'Unknown / Not Specified',
    noInferenceNotice: 'Eligibility, deadlines, compensation amounts, and legal outcomes are never inferred without a current authoritative source.',
    privacyNotice: 'Do not enter Aadhaar, phone numbers, OTPs, passwords, or personal identity records. User reports remain private until explicitly shared and moderated.',
    tabs: {
      overview: 'Alerts & Facilities',
      workers: 'Worker Advisories',
      guidance: 'Steps, Checklists & Glossary',
      report: 'Report Correction',
      chronology: 'Private Milestones',
      review: 'Human Review Queue',
    },
  },
  hi: {
    languageName: 'हिन्दी (Hindi)',
    eyebrow: 'क्षेत्राधिकार-आधारित हीटवेव राहत और श्रमिक सुरक्षा',
    title: 'हीटवेव राहत, कूलिंग-शेल्टर और श्रमिक सुरक्षा एक्शन डैशबोर्ड',
    subtitle: 'आधिकारिक हीट अलर्ट, कूलिंग सेंटर, पेयजल केंद्र, बाहरी श्रमिक परामर्श, निजी केस टाइमलाइन और मानव-समीक्षित सुधार।',
    jurisdictionLabel: 'क्षेत्र चुनें',
    languageLabel: 'भाषा',
    lowBandwidthLabel: 'लो-बैंडविड्थ मोड',
    officialBadge: 'आधिकारिक रिकॉर्ड',
    communityBadge: 'समुदाय अवलोकन',
    privateBadge: 'निजी (साझा नहीं)',
    staleAlertHeading: 'पुरानी / अप्रचलित डेटा चेतावनी',
    conflictAlertHeading: 'परस्पर विरोधी आधिकारिक बुलेटिन',
    unavailableNotice: 'वर्तमान आधिकारिक स्रोत में उपलब्ध नहीं — अनुमान नहीं लगाया गया।',
    unknownValue: 'अज्ञात / निर्दिष्ट नहीं',
    noInferenceNotice: 'पात्रता, समय-सीमा, राशि या कानूनी परिणाम बिना वर्तमान आधिकारिक स्रोत के अनुमानित नहीं किए जाते।',
    privacyNotice: 'आधार, फोन नंबर, ओटीपी, पासवर्ड या व्यक्तिगत पहचान विवरण दर्ज न करें। रिपोर्ट साझा और समीक्षित होने तक निजी रहती हैं।',
    tabs: {
      overview: 'अलर्ट और केंद्र',
      workers: 'श्रमिक परामर्श',
      guidance: 'कदम, चेकलिस्ट और शब्दावली',
      report: 'सुधार रिपोर्ट',
      chronology: 'निजी मील के पत्थर',
      review: 'मानव समीक्षा कतार',
    },
  },
  ta: {
    languageName: 'தமிழ் (Tamil)',
    eyebrow: 'மாவட்ட வாரியான வெப்ப அலை நிவாரணம் & தொழிலாளர் பாதுகாப்பு',
    title: 'வெப்ப அலை நிவாரணம், குளிர் தங்குமிடம் & தொழிலாளர் பாதுகாப்பு டாஷ்போர்டு',
    subtitle: 'அதிகாரப்பூர்வ வெப்ப எச்சரிக்கைகள், குளிர் மையங்கள், குடிநீர் நிலையங்கள், தொழிலாளர் அறிவுறுத்தல்கள் மற்றும் மனித மதிப்பாய்வு வரிசை.',
    jurisdictionLabel: 'பகுதியைத் தேர்ந்தெடுக்கவும்',
    languageLabel: 'மொழி',
    lowBandwidthLabel: 'குறைந்த அலைவரிசை முறை',
    officialBadge: 'அதிகாரப்பூர்வ பதிவு',
    communityBadge: 'சமூக தகவல்',
    privateBadge: 'தனிப்பட்டது (பகிரப்படவில்லை)',
    staleAlertHeading: 'காலாவதியான / பழைய தரவு எச்சரிக்கைகள்',
    conflictAlertHeading: 'முரண்படும் அதிகாரப்பூர்வ அறிவிப்புகள்',
    unavailableNotice: 'தற்போதைய அதிகாரப்பூர்வ மூலத்தில் இல்லை — யூகிக்கப்படவில்லை.',
    unknownValue: 'தெரியவில்லை / குறிப்பிடப்படவில்லை',
    noInferenceNotice: 'தகுதி, காலக்கெடு, தொகை அல்லது சட்ட முடிவுகள் தற்போதைய அதிகாரப்பூர்வ ஆதாரமின்றி யூகிக்கப்படாது.',
    privacyNotice: 'ஆதார், தொலைபேசி எண், OTP அல்லது கடவுச்சொற்களை உள்ளிட வேண்டாம். அறிக்கைகள் பகிர்ந்து மதிப்பாய்வு செய்யப்படும் வரை தனிப்பட்டதாக இருக்கும்.',
    tabs: {
      overview: 'எச்சரிக்கை & மையங்கள்',
      workers: 'தொழிலாளர் அறிவுரை',
      guidance: 'படிகள் & சொற்களஞ்சியம்',
      report: 'திருத்தப் புகார்',
      chronology: 'தனிப்பட்ட காலவரிசை',
      review: 'மனித மதிப்பாய்வு',
    },
  },
  bn: {
    languageName: 'বাংলা (Bengali)',
    eyebrow: 'এলাকাভিত্তিক তাপপ্রবাহ ত্রাণ ও শ্রমিক সুরক্ষা',
    title: 'তাপপ্রবাহ ত্রাণ, কুলিং শেল্টার ও শ্রমিক সুরক্ষা অ্যাকশন ড্যাশবোর্ড',
    subtitle: 'সরকারি তাপপ্রবাহ সতর্কতা, কুলিং সেন্টার, পানীয় জলের কেন্দ্র, শ্রমিক নির্দেশিকা এবং মানব-পর্যালোচনা সারি।',
    jurisdictionLabel: 'এলাকা নির্বাচন করুন',
    languageLabel: 'ভাষা',
    lowBandwidthLabel: 'লো-ব্যান্ডউইথ মোড',
    officialBadge: 'সরকারি নথি',
    communityBadge: 'কমিউনিটি পর্যবেক্ষণ',
    privateBadge: 'ব্যক্তিগত (শেয়ার করা হয়নি)',
    staleAlertHeading: 'পুরনো বা মেয়াদোত্তীর্ণ তথ্যের সতর্কতা',
    conflictAlertHeading: 'পরস্পরবিরোধী সরকারি বিজ্ঞপ্তি',
    unavailableNotice: 'বর্তমান সরকারি সূত্রে উপলব্ধ নয় — অনুমান করা হয়নি।',
    unknownValue: 'অজানা / উল্লেখ নেই',
    noInferenceNotice: 'বর্তমান প্রামাণ্য সূত্র ছাড়া যোগ্যতা, সময়সীমা, অর্থের পরিমাণ বা আইনি ফলাফল অনুমান করা হয় না।',
    privacyNotice: 'আধার, ফোন নম্বর, OTP বা পাসওয়ার্ড লিখবেন না। শেয়ার ও পর্যালোচিত না হওয়া পর্যন্ত রিপোর্ট ব্যক্তিগত থাকে।',
    tabs: {
      overview: 'সতর্কতা ও কেন্দ্র',
      workers: 'শ্রমিক নির্দেশিকা',
      guidance: 'ধাপ, চেকলিস্ট ও শব্দকোষ',
      report: 'সংশোধন রিপোর্ট',
      chronology: 'ব্যক্তিগত সময়রেখা',
      review: 'মানব পর্যালোচনা সারি',
    },
  },
});
