/**
 * Reusable Jurisdiction-Aware Data Structures, Contracts & Seed Fixtures
 * for Public Cremation & Burial Ground Booking Transparency and Fee Receipt Audit (#3830).
 *
 * Integrity & Privacy Guarantees:
 * - Zero live-slot fabrication or guaranteed service/eligibility/payment outcomes.
 * - Every rule, fee component, booking channel, status, and checklist requirement is linked
 *   to a dated official source provenance record (`sourceName`, `sourceUrl`, `lastVerified`, `schemeYear`).
 * - Explicitly models changed notices, missing data, conflicting rules, stale links,
 *   expired sources, and temporarily unavailable services.
 */

import { validateJurisdiction } from '../services/jurisdictionService.js';

export const CREMATION_AUDIT_SCHEMA_VERSION = '1.0.0';

export const FACILITY_SERVICE_TYPES = Object.freeze([
  'electric_crematorium',
  'cng_crematorium',
  'traditional_wood_crematorium',
  'burial_ground',
  'cemetery',
  'composite_facility',
]);

export const FACILITY_SERVICE_STATUSES = Object.freeze({
  AVAILABLE: 'available',
  TEMPORARILY_UNAVAILABLE: 'temporarily_unavailable',
  COUNTER_ONLY: 'counter_only',
  UNVERIFIED: 'unverified',
});

export const LINK_HEALTH_STATUSES = Object.freeze({
  ACTIVE: 'active',
  STALE: 'stale',
  BROKEN: 'broken',
  UNVERIFIED: 'unverified',
});

export const NOTICE_STATUSES = Object.freeze({
  CURRENT: 'current',
  CHANGED: 'changed',
  CONFLICTING: 'conflicting',
  MISSING: 'missing',
});

export const RECORD_ORIGINS = Object.freeze({
  OFFICIAL: 'official_published_record',
  USER_REPORT: 'user_submitted_report',
});

export const REPORT_CATEGORIES = Object.freeze([
  { id: 'overcharge_or_tout_demand', label: 'Overcharge or unauthorized tout / middleman demand' },
  { id: 'missing_or_improper_receipt', label: 'Missing, handwritten, or non-itemized fee receipt' },
  { id: 'incorrect_facility_or_fee_entry', label: 'Incorrect facility hours, channel, or published fee entry' },
  { id: 'changed_or_conflicting_notice', label: 'Changed municipal notice or conflicting signboard/circular' },
  { id: 'stale_or_broken_official_link', label: 'Stale circular or broken official portal link' },
  { id: 'accessibility_or_dignity_complaint', label: 'Water, lighting, ramp, or sensitive dignity complaint' },
]);

export const FORBIDDEN_RECORD_KEYS = Object.freeze([
  'otp',
  'password',
  'passcode',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'deceasedName',
  'causeOfDeath',
  'bankAccount',
  'upiId',
  'liveSlots',
  'availableSlots',
  'estimatedWaitMinutes',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PINCODE_RE = /^[1-9][0-9]{5}$/;

export function createEffectiveDateWindow({
  schemeYear = '2026-27',
  financialYear = 'FY 2026-27',
  effectiveFrom = null,
  validUntil = null,
  lastVerified = null,
  circularRef = 'Not published',
} = {}) {
  return {
    schemeYear: String(schemeYear || 'Unspecified').trim(),
    financialYear: String(financialYear || schemeYear || 'Unspecified').trim(),
    effectiveFrom: effectiveFrom || null,
    validUntil: validUntil || null,
    lastVerified: lastVerified || null,
    circularRef: String(circularRef || 'Not published').trim(),
  };
}

export function createSourceProvenance({
  sourceName = 'Official Municipal Circular',
  sourceUrl = '',
  circularRef = 'Not published',
  effectiveFrom = null,
  validUntil = null,
  lastVerified = null,
  schemeYear = '2026-27',
  linkStatus = LINK_HEALTH_STATUSES.ACTIVE,
} = {}) {
  return {
    recordOrigin: RECORD_ORIGINS.OFFICIAL,
    sourceName: String(sourceName || 'Official Source').trim(),
    sourceUrl: typeof sourceUrl === 'string' ? sourceUrl.trim() : '',
    circularRef: String(circularRef || 'Not published').trim(),
    effectiveFrom,
    validUntil,
    lastVerified,
    schemeYear: String(schemeYear || 'Unspecified').trim(),
    linkStatus: Object.values(LINK_HEALTH_STATUSES).includes(linkStatus)
      ? linkStatus
      : LINK_HEALTH_STATUSES.UNVERIFIED,
  };
}

export function createJurisdictionAuthority({
  id,
  name,
  authorityType = 'Municipal Corporation',
  jurisdiction,
  officialHelplines = [],
  officialPortalUrl = '',
  grievanceDeskUrl = '',
  sourceProvenance,
}) {
  return {
    id,
    name,
    authorityType,
    jurisdiction,
    officialHelplines: Array.isArray(officialHelplines) ? officialHelplines : [],
    officialPortalUrl: officialPortalUrl || '',
    grievanceDeskUrl: grievanceDeskUrl || '',
    sourceProvenance: sourceProvenance || createSourceProvenance(),
    recordOrigin: RECORD_ORIGINS.OFFICIAL,
  };
}

export function createBookingChannel({
  id,
  channelType,
  label,
  instructions,
  portalUrl = '',
  officeHours = 'Not published',
  outOfHoursNote = '',
  acceptsWalkIn = true,
  sourceProvenance,
}) {
  return {
    id,
    channelType,
    label,
    instructions,
    portalUrl,
    officeHours,
    outOfHoursNote,
    acceptsWalkIn: Boolean(acceptsWalkIn),
    liveSlotClaimed: false, // Invariant: live slot availability is never claimed
    sourceProvenance: sourceProvenance || createSourceProvenance(),
  };
}

export function createFeeComponent({
  id,
  item,
  category = 'statutory_base',
  amountInr = null,
  unit = 'per rites service',
  mandatory = true,
  exemptionRule = '',
  acceptedPaymentModes = [],
  receiptLineLabel = '',
  sourceProvenance,
}) {
  return {
    id,
    item,
    category,
    amountInr: typeof amountInr === 'number' && Number.isFinite(amountInr) ? amountInr : null,
    unit,
    mandatory: Boolean(mandatory),
    exemptionRule: exemptionRule || 'Verify exemption rules at municipal counter.',
    acceptedPaymentModes: Array.isArray(acceptedPaymentModes) ? acceptedPaymentModes : [],
    receiptLineLabel: receiptLineLabel || item,
    sourceProvenance: sourceProvenance || createSourceProvenance(),
  };
}

export function createFacilityServiceRecord({
  id,
  authorityId,
  facilityName,
  facilityType,
  jurisdiction,
  address,
  pincode,
  schemeYear = '2026-27',
  effectiveWindow,
  serviceStatus = FACILITY_SERVICE_STATUSES.AVAILABLE,
  serviceStatusReason = '',
  noticeStatus = NOTICE_STATUSES.CURRENT,
  changedNotice = null,
  conflictingRules = null,
  missingFields = [],
  bookingChannels = [],
  feeComponents = [],
  receiptRequirements = [],
  requiredDocuments = [],
  accessibility = {},
  sourceProvenance,
}) {
  return {
    id,
    authorityId,
    facilityName,
    facilityType,
    jurisdiction,
    address,
    pincode,
    schemeYear,
    effectiveWindow: effectiveWindow || createEffectiveDateWindow({ schemeYear }),
    serviceStatus,
    serviceStatusReason,
    noticeStatus,
    changedNotice,
    conflictingRules,
    missingFields: Array.isArray(missingFields) ? missingFields : [],
    bookingChannels: Array.isArray(bookingChannels) ? bookingChannels : [],
    feeComponents: feeComponents === null ? null : Array.isArray(feeComponents) ? feeComponents : [],
    receiptRequirements: Array.isArray(receiptRequirements) ? receiptRequirements : [],
    requiredDocuments: Array.isArray(requiredDocuments) ? requiredDocuments : [],
    accessibility,
    sourceProvenance: sourceProvenance || createSourceProvenance({ schemeYear }),
    recordOrigin: RECORD_ORIGINS.OFFICIAL,
  };
}

/**
 * Validates reusable jurisdiction-aware authority & facility dataset,
 * catching missing provenance, invalid jurisdictions, forbidden keys, and duplicates.
 */
export function validateBookingFeeAuditDataset({ authorities = [], facilities = [] } = {}) {
  const errors = [];
  const authorityIds = new Set();
  const facilityIds = new Set();
  const compositeKeys = new Set();

  for (const auth of authorities) {
    if (!auth || typeof auth !== 'object' || !auth.id) {
      errors.push({ scope: 'authority', id: auth?.id || '(unknown)', reason: 'Authority id is required.' });
      continue;
    }
    if (authorityIds.has(auth.id)) {
      errors.push({ scope: 'authority', id: auth.id, reason: `Duplicate authority id: ${auth.id}` });
    }
    authorityIds.add(auth.id);

    const jErrors = validateJurisdiction(auth.jurisdiction);
    if (jErrors.length > 0) {
      errors.push({ scope: 'authority', id: auth.id, reason: `Invalid jurisdiction: ${jErrors.join('; ')}` });
    }
    if (!auth.sourceProvenance?.sourceName) {
      errors.push({ scope: 'authority', id: auth.id, reason: 'Authority missing sourceProvenance.sourceName.' });
    }
  }

  for (const fac of facilities) {
    if (!fac || typeof fac !== 'object' || !fac.id) {
      errors.push({ scope: 'facility', id: fac?.id || '(unknown)', reason: 'Facility id is required.' });
      continue;
    }
    if (facilityIds.has(fac.id)) {
      errors.push({ scope: 'facility', id: fac.id, reason: `Duplicate facility id: ${fac.id}` });
    }
    facilityIds.add(fac.id);

    const composite = `${fac.authorityId || ''}::${String(fac.facilityName || '').trim().toLowerCase()}::${fac.pincode || ''}`;
    if (compositeKeys.has(composite)) {
      errors.push({ scope: 'facility', id: fac.id, reason: `Duplicate facility record signature: ${composite}` });
    }
    compositeKeys.add(composite);

    if (authorities.length > 0 && !authorityIds.has(fac.authorityId)) {
      errors.push({ scope: 'facility', id: fac.id, reason: `Unknown authorityId: ${fac.authorityId}` });
    }
    if (!FACILITY_SERVICE_TYPES.includes(fac.facilityType)) {
      errors.push({ scope: 'facility', id: fac.id, reason: `Invalid facilityType: ${fac.facilityType}` });
    }
    const jErrors = validateJurisdiction(fac.jurisdiction);
    if (jErrors.length > 0) {
      errors.push({ scope: 'facility', id: fac.id, reason: `Invalid jurisdiction: ${jErrors.join('; ')}` });
    }
    if (!PINCODE_RE.test(String(fac.pincode || ''))) {
      errors.push({ scope: 'facility', id: fac.id, reason: 'Invalid 6-digit Indian pincode.' });
    }
    for (const key of FORBIDDEN_RECORD_KEYS) {
      if (Object.prototype.hasOwnProperty.call(fac, key)) {
        errors.push({ scope: 'facility', id: fac.id, reason: `Forbidden field present: ${key}` });
      }
    }
    if (fac.effectiveWindow?.effectiveFrom && !ISO_DATE_RE.test(fac.effectiveWindow.effectiveFrom)) {
      errors.push({ scope: 'facility', id: fac.id, reason: 'effectiveWindow.effectiveFrom must be YYYY-MM-DD.' });
    }
    if (!fac.sourceProvenance?.sourceName) {
      errors.push({ scope: 'facility', id: fac.id, reason: 'Facility missing sourceProvenance.sourceName.' });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export const CREMATION_BURIAL_AUTHORITIES = [
  createJurisdictionAuthority({
    id: 'auth-delhi-mcd',
    name: 'Municipal Corporation of Delhi (MCD) - Public Health Wing',
    authorityType: 'Municipal Corporation',
    jurisdiction: {
      level: 'local',
      states: ['Delhi'],
      districts: ['Central Delhi'],
      localBody: 'Municipal Corporation of Delhi',
    },
    officialHelplines: ['1800-11-0033', '+91-11-2386-1234'],
    officialPortalUrl: 'https://mcdonline.nic.in/crematorium',
    grievanceDeskUrl: 'https://mcdonline.nic.in/grievance',
    sourceProvenance: createSourceProvenance({
      sourceName: 'MCD Public Health Department Fee & Booking Circular',
      sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      circularRef: 'MCD/PH/CREM/2026-27/14',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-01',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),
  createJurisdictionAuthority({
    id: 'auth-bengaluru-bbmp',
    name: 'Bruhat Bengaluru Mahanagara Palike (BBMP) - Health & Sanitation',
    authorityType: 'Municipal Corporation',
    jurisdiction: {
      level: 'local',
      states: ['Karnataka'],
      districts: ['Bengaluru Urban'],
      localBody: 'Bruhat Bengaluru Mahanagara Palike',
    },
    officialHelplines: ['1533', '+91-80-2266-0000'],
    officialPortalUrl: 'https://bbmp.gov.in/crematoria',
    grievanceDeskUrl: 'https://bbmp.gov.in/sahaya',
    sourceProvenance: createSourceProvenance({
      sourceName: 'BBMP Electric Crematoria Citizen Charter & Gazette',
      sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
      circularRef: 'BBMP/HLT/2026-27/09',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-28',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),
  createJurisdictionAuthority({
    id: 'auth-lucknow-lmc',
    name: 'Lucknow Municipal Corporation (Nagar Nigam Lucknow)',
    authorityType: 'Nagar Nigam',
    jurisdiction: {
      level: 'local',
      states: ['Uttar Pradesh'],
      districts: ['Lucknow'],
      localBody: 'Lucknow Municipal Corporation',
    },
    officialHelplines: ['1533', '+91-522-230-7780'],
    officialPortalUrl: 'https://lmc.up.nic.in/services',
    grievanceDeskUrl: 'https://jansunwai.up.nic.in/',
    sourceProvenance: createSourceProvenance({
      sourceName: 'UP Urban Local Bodies & LMC Cremation Ground Bye-Laws',
      sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
      circularRef: 'LMC/NN/2026/112',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-15',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),
  createJurisdictionAuthority({
    id: 'auth-mumbai-bmc',
    name: 'Brihanmumbai Municipal Corporation (BMC) - Public Health',
    authorityType: 'Municipal Corporation',
    jurisdiction: {
      level: 'local',
      states: ['Maharashtra'],
      districts: ['Mumbai City'],
      localBody: 'Brihanmumbai Municipal Corporation',
    },
    officialHelplines: ['1916', '+91-22-2262-0251'],
    officialPortalUrl: 'https://portal.mcgm.gov.in/',
    grievanceDeskUrl: 'https://portal.mcgm.gov.in/irj/portal/anonymous/qlcomplaint',
    sourceProvenance: createSourceProvenance({
      sourceName: 'BMC Public Health Cemeteries & Crematoria Manual (2025-26)',
      sourceUrl: 'https://portal.mcgm.gov.in/crematorium-fee-circular-2025',
      circularRef: 'BMC/HO/2025-26/44',
      effectiveFrom: '2025-04-01',
      validUntil: '2026-03-31',
      lastVerified: '2025-02-10',
      schemeYear: '2025-26',
      linkStatus: LINK_HEALTH_STATUSES.STALE,
    }),
  }),
  createJurisdictionAuthority({
    id: 'auth-chennai-gcc',
    name: 'Greater Chennai Corporation (GCC) - Health Department',
    authorityType: 'Municipal Corporation',
    jurisdiction: {
      level: 'local',
      states: ['Tamil Nadu'],
      districts: ['Chennai'],
      localBody: 'Greater Chennai Corporation',
    },
    officialHelplines: ['1913', '+91-44-2561-9206'],
    officialPortalUrl: 'https://chennaicorporation.gov.in/gcc/citizen-services/',
    grievanceDeskUrl: 'https://chennaicorporation.gov.in/gcc/grievance/',
    sourceProvenance: createSourceProvenance({
      sourceName: 'GCC Public Crematoria & Burial Grounds Notice',
      sourceUrl: 'https://chennaicorporation.gov.in/gcc/cremation-notice-2026',
      circularRef: 'GCC/HD/2026-27/31',
      effectiveFrom: '2026-05-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-05',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),
  createJurisdictionAuthority({
    id: 'auth-jaipur-jmc',
    name: 'Jaipur Municipal Corporation (Heritage) - Ward Health Desk',
    authorityType: 'Municipal Corporation',
    jurisdiction: {
      level: 'local',
      states: ['Rajasthan'],
      districts: ['Jaipur'],
      localBody: 'Jaipur Municipal Corporation Heritage',
    },
    officialHelplines: ['181', '+91-141-274-7400'],
    officialPortalUrl: '',
    grievanceDeskUrl: 'https://sampark.rajasthan.gov.in/',
    sourceProvenance: createSourceProvenance({
      sourceName: 'Rajasthan Sampark & Local Ward Register (Incomplete Online Schedule)',
      sourceUrl: 'https://sampark.rajasthan.gov.in/',
      circularRef: 'Not published online',
      effectiveFrom: '2026-04-01',
      validUntil: null,
      lastVerified: '2026-10-20',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.UNVERIFIED,
    }),
  }),
];

export const CREMATION_BURIAL_FACILITY_SERVICES = [
  createFacilityServiceRecord({
    id: 'delhi-mcd-nigambodh-electric-cng',
    authorityId: 'auth-delhi-mcd',
    facilityName: 'Nigambodh Ghat Composite Crematorium (Electric & CNG)',
    facilityType: 'composite_facility',
    jurisdiction: {
      level: 'local',
      states: ['Delhi'],
      districts: ['Central Delhi'],
      localBody: 'Municipal Corporation of Delhi',
    },
    address: 'Ring Road, Kashmere Gate, Yamuna Riverfront, Delhi',
    pincode: '110006',
    schemeYear: '2026-27',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2026-27',
      financialYear: 'FY 2026-27',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-01',
      circularRef: 'MCD/PH/CREM/2026-27/14',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.AVAILABLE,
    serviceStatusReason: 'Operational daily; live furnace slot queues are not tracked online.',
    noticeStatus: NOTICE_STATUSES.CURRENT,
    bookingChannels: [
      createBookingChannel({
        id: 'mcd-online-intimation',
        channelType: 'official_portal',
        label: 'MCD Official Cremation Intimation & Receipt Desk',
        instructions: 'Register informant details at the official MCD reception desk or municipal portal; collect serialized counter slip before payment.',
        portalUrl: 'https://mcdonline.nic.in/crematorium',
        officeHours: '07:00 AM - 09:00 PM (All 7 Days)',
        outOfHoursNote: 'Night caretaker stationed 09:00 PM - 07:00 AM for cold storage mortuary intake.',
        acceptsWalkIn: true,
        sourceProvenance: createSourceProvenance({
          sourceName: 'MCD Crematorium Admission Circular',
          sourceUrl: 'https://mcdonline.nic.in/crematorium',
          circularRef: 'MCD/PH/CREM/2026-27/14',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-01',
          schemeYear: '2026-27',
        }),
      }),
    ],
    feeComponents: [
      createFeeComponent({
        id: 'mcd-electric-fee',
        item: 'Electric Furnace Cremation Charge',
        category: 'statutory_base',
        amountInr: 500,
        unit: 'per cremation',
        mandatory: true,
        exemptionRule: 'INR 0 for BPL / Antyodaya / destitute families with valid ration card or ward endorsement.',
        acceptedPaymentModes: ['Official Municipal Cash Counter (with printed receipt)', 'MCD Digital QR / Portal'],
        receiptLineLabel: 'MCD-ELEC-STATUTORY',
        sourceProvenance: createSourceProvenance({
          sourceName: 'MCD Gazette Fee Schedule 2026-27',
          sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
          circularRef: 'MCD/PH/CREM/2026-27/14',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-01',
          schemeYear: '2026-27',
        }),
      }),
      createFeeComponent({
        id: 'mcd-cng-fee',
        item: 'CNG Furnace Cremation Charge',
        category: 'fuel_furnace',
        amountInr: 800,
        unit: 'per cremation',
        mandatory: false,
        exemptionRule: 'Optional if choosing CNG wing over Electric wing; BPL exemption applies.',
        acceptedPaymentModes: ['Official Municipal Cash Counter (with printed receipt)', 'MCD Digital QR / Portal'],
        receiptLineLabel: 'MCD-CNG-FURNACE',
        sourceProvenance: createSourceProvenance({
          sourceName: 'MCD Gazette Fee Schedule 2026-27',
          sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
          circularRef: 'MCD/PH/CREM/2026-27/14',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-01',
          schemeYear: '2026-27',
        }),
      }),
      createFeeComponent({
        id: 'mcd-mortuary-fee',
        item: 'Overnight Cold Storage Preservation (up to 24 hrs)',
        category: 'mortuary_storage',
        amountInr: 200,
        unit: 'per 24 hours',
        mandatory: false,
        exemptionRule: 'Applies only if overnight preservation chamber is requested.',
        acceptedPaymentModes: ['Official Municipal Cash Counter (with printed receipt)'],
        receiptLineLabel: 'MCD-MORTUARY-24H',
        sourceProvenance: createSourceProvenance({
          sourceName: 'MCD Gazette Fee Schedule 2026-27',
          sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
          circularRef: 'MCD/PH/CREM/2026-27/14',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-01',
          schemeYear: '2026-27',
        }),
      }),
    ],
    receiptRequirements: [
      {
        id: 'rec-mcd-serial',
        label: 'Printed MCD Cremation Entry Serial Number (required for Death Certificate within 21 days)',
        sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      },
      {
        id: 'rec-mcd-itemized',
        label: 'Separate fee lines for Electric/CNG charge vs optional Mortuary preservation',
        sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-mcd-mccd',
        name: 'Doctor / Hospital Death Report (Form 4 / Form 4A MCCD)',
        requirementType: 'required',
        note: 'Mandatory statutory certification before entry into register.',
        sourceUrl: 'https://mcdonline.nic.in/crematorium',
      },
      {
        id: 'doc-mcd-noc',
        name: 'Police Clearance / Post-Mortem NOC',
        requirementType: 'conditional',
        note: 'Mandatory only for unnatural, accidental, or medico-legal deaths.',
        sourceUrl: 'https://mcdonline.nic.in/crematorium',
      },
      {
        id: 'doc-mcd-bpl',
        name: 'BPL / Antyodaya Card (only if claiming fee exemption)',
        requirementType: 'conditional',
        note: 'Never required for paid statutory admission.',
        sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      },
    ],
    accessibility: {
      wheelchairAccessible: true,
      hearseAccess: true,
      mortuaryColdStorage: true,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'MCD Public Health Department Fee & Booking Circular',
      sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      circularRef: 'MCD/PH/CREM/2026-27/14',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-01',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),

  createFacilityServiceRecord({
    id: 'bengaluru-bbmp-wilson-garden',
    authorityId: 'auth-bengaluru-bbmp',
    facilityName: 'Wilson Garden Electric Crematorium',
    facilityType: 'electric_crematorium',
    jurisdiction: {
      level: 'local',
      states: ['Karnataka'],
      districts: ['Bengaluru Urban'],
      localBody: 'Bruhat Bengaluru Mahanagara Palike',
    },
    address: 'Hosur Main Road, Wilson Garden, Bengaluru',
    pincode: '560027',
    schemeYear: '2026-27',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2026-27',
      financialYear: 'FY 2026-27',
      effectiveFrom: '2026-07-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-28',
      circularRef: 'BBMP/HLT/2026-27/09',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.AVAILABLE,
    serviceStatusReason: 'Operational; notice updated effective 2026-07-01 with digital receipt mandate.',
    noticeStatus: NOTICE_STATUSES.CHANGED,
    changedNotice: {
      effectiveDate: '2026-07-01',
      previousCircularRef: 'BBMP/HLT/2024-25/02',
      previousSummary: 'Earlier circular permitted manual counter slips without itemized digital reference.',
      updatedSummary: 'Effective 2026-07-01, BBMP mandates printed/digital receipt with ₹250 flat electric charge and zero charge for BPL cards.',
      sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
    },
    bookingChannels: [
      createBookingChannel({
        id: 'bbmp-counter-desk',
        channelType: 'counter_and_helpline',
        label: 'BBMP Facility Superintendent Desk & 1533 Helpline',
        instructions: 'Report at facility reception with Form 4/4A; verify official BBMP receipt before paying any charge.',
        portalUrl: 'https://bbmp.gov.in/crematoria',
        officeHours: '07:00 AM - 07:00 PM',
        outOfHoursNote: 'Preservation chamber handover coordinated via BBMP 1533 control room.',
        acceptsWalkIn: true,
        sourceProvenance: createSourceProvenance({
          sourceName: 'BBMP Electric Crematoria Citizen Charter',
          sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
          circularRef: 'BBMP/HLT/2026-27/09',
          effectiveFrom: '2026-07-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-11-28',
          schemeYear: '2026-27',
        }),
      }),
    ],
    feeComponents: [
      createFeeComponent({
        id: 'bbmp-electric-base',
        item: 'BBMP Subsidized Electric Cremation Fee',
        category: 'statutory_base',
        amountInr: 250,
        unit: 'per cremation',
        mandatory: true,
        exemptionRule: 'INR 0 for BPL / Antyodaya cardholders; no additional furnace attendant tip permitted.',
        acceptedPaymentModes: ['Official BBMP Counter (printed receipt)', 'BBMP UPI Merchant QR'],
        receiptLineLabel: 'BBMP-ELEC-250',
        sourceProvenance: createSourceProvenance({
          sourceName: 'BBMP Notification 2026-27',
          sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
          circularRef: 'BBMP/HLT/2026-27/09',
          effectiveFrom: '2026-07-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-11-28',
          schemeYear: '2026-27',
        }),
      }),
    ],
    receiptRequirements: [
      {
        id: 'rec-bbmp-qr',
        label: 'BBMP Printed Receipt displaying Ward Code, Receipt Number, and ₹250 cap (or ₹0 BPL)',
        sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-bbmp-form4',
        name: 'Medical Certificate of Cause of Death (Form 4 / 4A)',
        requirementType: 'required',
        note: 'Issued by attending hospital or registered physician.',
        sourceUrl: 'https://bbmp.gov.in/crematoria',
      },
    ],
    accessibility: {
      wheelchairAccessible: true,
      hearseAccess: true,
      mortuaryColdStorage: true,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'BBMP Electric Crematoria Citizen Charter & Gazette',
      sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
      circularRef: 'BBMP/HLT/2026-27/09',
      effectiveFrom: '2026-07-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-28',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),

  createFacilityServiceRecord({
    id: 'lucknow-lmc-baikunth-dham-cng',
    authorityId: 'auth-lucknow-lmc',
    facilityName: 'Baikunth Dham CNG & Traditional Crematorium Ground',
    facilityType: 'composite_facility',
    jurisdiction: {
      level: 'local',
      states: ['Uttar Pradesh'],
      districts: ['Lucknow'],
      localBody: 'Lucknow Municipal Corporation',
    },
    address: 'Bhainsakund, Gomti Riverfront, Lucknow',
    pincode: '226001',
    schemeYear: '2026-27',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2026-27',
      financialYear: 'FY 2026-27',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-15',
      circularRef: 'LMC/NN/2026/112',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.AVAILABLE,
    serviceStatusReason: 'Operational, but conflicting municipal fee notices require counter confirmation.',
    noticeStatus: NOTICE_STATUSES.CONFLICTING,
    conflictingRules: {
      conflictTopic: 'CNG / Electric Cremation Statutory Rate',
      sourceA: {
        label: 'LMC Board Resolution Circular (2026-04-01)',
        ruleText: 'Fixed ₹500 statutory user fee for Electric/CNG cremation; free for BPL.',
        sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
        effectiveDate: '2026-04-01',
      },
      sourceB: {
        label: 'Ward Contractor Rate Board Notice (2025-10-12)',
        ruleText: 'Lists ₹800 bundled maintenance + gas fee on physical gate board.',
        sourceUrl: 'https://jansunwai.up.nic.in/',
        effectiveDate: '2025-10-12',
      },
      guidance: 'Pay only against an official Lucknow Municipal Corporation printed receipt; report any demand above ₹500 without a newer signed LMC order via the Sensitive Complaint tab or Jan Sunwai.',
    },
    bookingChannels: [
      createBookingChannel({
        id: 'lmc-gate-counter',
        channelType: 'counter_only',
        label: 'LMC Gate Supervisor Counter',
        instructions: 'Submit death memo at LMC counter inside Baikunth Dham. Demand printed municipal receipt before payment.',
        portalUrl: 'https://lmc.up.nic.in/services',
        officeHours: '06:00 AM - 08:00 PM',
        outOfHoursNote: 'Traditional pyre shed accessible; CNG unit follows shift hours.',
        acceptsWalkIn: true,
        sourceProvenance: createSourceProvenance({
          sourceName: 'LMC Cremation Ground Bye-Laws',
          sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
          circularRef: 'LMC/NN/2026/112',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-11-15',
          schemeYear: '2026-27',
        }),
      }),
    ],
    feeComponents: [
      createFeeComponent({
        id: 'lmc-cng-statutory',
        item: 'CNG Gasifier Statutory Charge (Board Rate)',
        category: 'fuel_furnace',
        amountInr: 500,
        unit: 'per cremation',
        mandatory: true,
        exemptionRule: 'BPL / Antyodaya exempt; conflicting ₹800 contractor board flagged for verification.',
        acceptedPaymentModes: ['LMC Official Receipt Counter'],
        receiptLineLabel: 'LMC-CNG-500',
        sourceProvenance: createSourceProvenance({
          sourceName: 'LMC Board Resolution Circular',
          sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
          circularRef: 'LMC/NN/2026/112',
          effectiveFrom: '2026-04-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-11-15',
          schemeYear: '2026-27',
        }),
      }),
    ],
    receiptRequirements: [
      {
        id: 'rec-lmc-serial',
        label: 'LMC Official Printed Receipt + Cremation Entry Register Number',
        sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-lmc-mccd',
        name: 'Doctor Death Memo / Form 4 or Ward Sabhasad Witness Note (if home death)',
        requirementType: 'required',
        note: 'Verify exact local form at LMC reception.',
        sourceUrl: 'https://lmc.up.nic.in/services',
      },
    ],
    accessibility: {
      wheelchairAccessible: false,
      hearseAccess: true,
      mortuaryColdStorage: false,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'UP Urban Local Bodies & LMC Cremation Ground Bye-Laws',
      sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
      circularRef: 'LMC/NN/2026/112',
      effectiveFrom: '2026-04-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-11-15',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),

  createFacilityServiceRecord({
    id: 'mumbai-bmc-chandanwadi-burial',
    authorityId: 'auth-mumbai-bmc',
    facilityName: 'Chandanwadi Municipal Crematorium & Marine Lines Burial Wing',
    facilityType: 'burial_ground',
    jurisdiction: {
      level: 'local',
      states: ['Maharashtra'],
      districts: ['Mumbai City'],
      localBody: 'Brihanmumbai Municipal Corporation',
    },
    address: 'Maharshi Karve Road, Marine Lines, Mumbai',
    pincode: '400002',
    schemeYear: '2025-26',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2025-26',
      financialYear: 'FY 2025-26',
      effectiveFrom: '2025-04-01',
      validUntil: '2026-03-31',
      lastVerified: '2025-02-10',
      circularRef: 'BMC/HO/2025-26/44',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.AVAILABLE,
    serviceStatusReason: 'Published 2025-26 circular has expired and source URL returned stale status; call 1916 before travel.',
    noticeStatus: NOTICE_STATUSES.CURRENT,
    bookingChannels: [
      createBookingChannel({
        id: 'bmc-ward-counter',
        channelType: 'counter_and_helpline',
        label: 'BMC Ward C Health Office & Gate Clerk Desk',
        instructions: 'Submit BMC Form 4/4A and burial/cremation pass request at gate clerk counter. Call 1916 to verify current 2026-27 tariff.',
        portalUrl: 'https://portal.mcgm.gov.in/crematorium-fee-circular-2025',
        officeHours: '07:00 AM - 10:00 PM',
        outOfHoursNote: 'Night admissions coordinated via BMC 1916 helpline.',
        acceptsWalkIn: true,
        sourceProvenance: createSourceProvenance({
          sourceName: 'BMC Public Health Manual (2025-26)',
          sourceUrl: 'https://portal.mcgm.gov.in/crematorium-fee-circular-2025',
          circularRef: 'BMC/HO/2025-26/44',
          effectiveFrom: '2025-04-01',
          validUntil: '2026-03-31',
          lastVerified: '2025-02-10',
          schemeYear: '2025-26',
          linkStatus: LINK_HEALTH_STATUSES.STALE,
        }),
      }),
    ],
    feeComponents: [
      createFeeComponent({
        id: 'bmc-burial-allocation',
        item: 'Municipal Burial Plot Allocation & Register Entry (2025-26 rate — expired)',
        category: 'statutory_base',
        amountInr: 300,
        unit: 'per burial',
        mandatory: true,
        exemptionRule: 'Source validity ended 2026-03-31; confirm revised 2026-27 BMC rate at counter.',
        acceptedPaymentModes: ['BMC Official Counter Receipt'],
        receiptLineLabel: 'BMC-BURIAL-BASE',
        sourceProvenance: createSourceProvenance({
          sourceName: 'BMC Public Health Manual (2025-26)',
          sourceUrl: 'https://portal.mcgm.gov.in/crematorium-fee-circular-2025',
          circularRef: 'BMC/HO/2025-26/44',
          effectiveFrom: '2025-04-01',
          validUntil: '2026-03-31',
          lastVerified: '2025-02-10',
          schemeYear: '2025-26',
          linkStatus: LINK_HEALTH_STATUSES.STALE,
        }),
      }),
    ],
    receiptRequirements: [
      {
        id: 'rec-bmc-pass',
        label: 'BMC Cremation/Burial Pass & Serial Number for Death Certificate',
        sourceUrl: 'https://portal.mcgm.gov.in/',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-bmc-form4',
        name: 'Hospital / Medical Death Certificate (Form 4 / 4A)',
        requirementType: 'required',
        note: 'Verify current ward documentation requirements via 1916.',
        sourceUrl: 'https://portal.mcgm.gov.in/',
      },
    ],
    accessibility: {
      wheelchairAccessible: true,
      hearseAccess: true,
      mortuaryColdStorage: false,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'BMC Public Health Cemeteries & Crematoria Manual (2025-26)',
      sourceUrl: 'https://portal.mcgm.gov.in/crematorium-fee-circular-2025',
      circularRef: 'BMC/HO/2025-26/44',
      effectiveFrom: '2025-04-01',
      validUntil: '2026-03-31',
      lastVerified: '2025-02-10',
      schemeYear: '2025-26',
      linkStatus: LINK_HEALTH_STATUSES.STALE,
    }),
  }),

  createFacilityServiceRecord({
    id: 'chennai-gcc-kannammapet-furnace',
    authorityId: 'auth-chennai-gcc',
    facilityName: 'Kannammapet Gasifier & Burial Ground (Maintenance Notice)',
    facilityType: 'cng_crematorium',
    jurisdiction: {
      level: 'local',
      states: ['Tamil Nadu'],
      districts: ['Chennai'],
      localBody: 'Greater Chennai Corporation',
    },
    address: 'South Usman Road, T. Nagar, Chennai',
    pincode: '600017',
    schemeYear: '2026-27',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2026-27',
      financialYear: 'FY 2026-27',
      effectiveFrom: '2026-05-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-05',
      circularRef: 'GCC/HD/2026-27/31',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.TEMPORARILY_UNAVAILABLE,
    serviceStatusReason: 'Gasifier chamber #1 & #2 under scheduled refractory maintenance per GCC Health notice; contact 1913 for nearest alternate GCC crematorium.',
    noticeStatus: NOTICE_STATUSES.CHANGED,
    changedNotice: {
      effectiveDate: '2026-12-01',
      previousCircularRef: 'GCC/HD/2026-27/12',
      previousSummary: 'Both gasifier chambers active during standard daylight hours.',
      updatedSummary: 'Temporarily unavailable for gasifier intake during maintenance; call GCC 1913 for redirected ward facility.',
      sourceUrl: 'https://chennaicorporation.gov.in/gcc/cremation-notice-2026',
    },
    bookingChannels: [
      createBookingChannel({
        id: 'gcc-helpline-redirect',
        channelType: 'helpline_redirect',
        label: 'GCC 1913 Control Room (Alternate Facility Redirect)',
        instructions: 'Do not travel without calling 1913 while gasifier maintenance is active. Request official alternate ward facility confirmation.',
        portalUrl: 'https://chennaicorporation.gov.in/gcc/citizen-services/',
        officeHours: '24x7 Helpline Redirect',
        outOfHoursNote: 'Control room provides alternate zone facility address.',
        acceptsWalkIn: false,
        sourceProvenance: createSourceProvenance({
          sourceName: 'GCC Public Crematoria & Burial Grounds Notice',
          sourceUrl: 'https://chennaicorporation.gov.in/gcc/cremation-notice-2026',
          circularRef: 'GCC/HD/2026-27/31',
          effectiveFrom: '2026-05-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-05',
          schemeYear: '2026-27',
        }),
      }),
    ],
    feeComponents: [
      createFeeComponent({
        id: 'gcc-subsidized-fee',
        item: 'GCC Gasifier Cremation Statutory Fee (when operational)',
        category: 'statutory_base',
        amountInr: 0,
        unit: 'per cremation',
        mandatory: true,
        exemptionRule: 'Free public municipal gasifier service under GCC circular.',
        acceptedPaymentModes: ['No payment required; printed zero-fee acknowledgement slip issued'],
        receiptLineLabel: 'GCC-FREE-ACK',
        sourceProvenance: createSourceProvenance({
          sourceName: 'GCC Citizen Services Charter',
          sourceUrl: 'https://chennaicorporation.gov.in/gcc/citizen-services/',
          circularRef: 'GCC/HD/2026-27/31',
          effectiveFrom: '2026-05-01',
          validUntil: '2027-03-31',
          lastVerified: '2026-12-05',
          schemeYear: '2026-27',
        }),
      }),
    ],
    receiptRequirements: [
      {
        id: 'rec-gcc-ack',
        label: 'Official GCC Zero-Fee Acknowledgement & Register Number',
        sourceUrl: 'https://chennaicorporation.gov.in/gcc/citizen-services/',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-gcc-mccd',
        name: 'Medical Certificate of Cause of Death (Form 4 / 4A)',
        requirementType: 'required',
        note: 'Required at alternate redirected GCC facility.',
        sourceUrl: 'https://chennaicorporation.gov.in/gcc/citizen-services/',
      },
    ],
    accessibility: {
      wheelchairAccessible: true,
      hearseAccess: true,
      mortuaryColdStorage: false,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'GCC Public Crematoria & Burial Grounds Notice',
      sourceUrl: 'https://chennaicorporation.gov.in/gcc/cremation-notice-2026',
      circularRef: 'GCC/HD/2026-27/31',
      effectiveFrom: '2026-05-01',
      validUntil: '2027-03-31',
      lastVerified: '2026-12-05',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.ACTIVE,
    }),
  }),

  createFacilityServiceRecord({
    id: 'jaipur-jmc-missing-fee-ground',
    authorityId: 'auth-jaipur-jmc',
    facilityName: 'Adarsh Nagar Public Cremation & Burial Ground',
    facilityType: 'traditional_wood_crematorium',
    jurisdiction: {
      level: 'local',
      states: ['Rajasthan'],
      districts: ['Jaipur'],
      localBody: 'Jaipur Municipal Corporation Heritage',
    },
    address: 'Adarsh Nagar Ward Sector, Jaipur',
    pincode: '302004',
    schemeYear: '2026-27',
    effectiveWindow: createEffectiveDateWindow({
      schemeYear: '2026-27',
      financialYear: 'FY 2026-27',
      effectiveFrom: '2026-04-01',
      validUntil: null,
      lastVerified: '2026-10-20',
      circularRef: 'Not published online',
    }),
    serviceStatus: FACILITY_SERVICE_STATUSES.COUNTER_ONLY,
    serviceStatusReason: 'No online booking portal or published fee schedule found online; verify directly at ward registrar counter.',
    noticeStatus: NOTICE_STATUSES.MISSING,
    missingFields: ['feeSchedule', 'onlineBookingChannel', 'bplExemptionCircular'],
    bookingChannels: [
      createBookingChannel({
        id: 'jmc-counter-only',
        channelType: 'counter_only',
        label: 'On-Site Ward Caretaker & Municipal Register Desk',
        instructions: 'Online booking portal is unavailable. Obtain printed counter receipt and ward register serial number directly at gate.',
        portalUrl: '',
        officeHours: 'Not officially published online (verify via 181)',
        outOfHoursNote: 'Unknown — verify via Rajasthan 181 helpline.',
        acceptsWalkIn: true,
        sourceProvenance: createSourceProvenance({
          sourceName: 'Rajasthan Sampark Portal Reference',
          sourceUrl: 'https://sampark.rajasthan.gov.in/',
          circularRef: 'Not published online',
          effectiveFrom: '2026-04-01',
          validUntil: null,
          lastVerified: '2026-10-20',
          schemeYear: '2026-27',
          linkStatus: LINK_HEALTH_STATUSES.UNVERIFIED,
        }),
      }),
    ],
    feeComponents: null, // Explicitly missing — never fabricated
    receiptRequirements: [
      {
        id: 'rec-jmc-written',
        label: 'Request written/printed municipal receipt showing ward register serial number before making any payment',
        sourceUrl: 'https://sampark.rajasthan.gov.in/',
      },
    ],
    requiredDocuments: [
      {
        id: 'doc-jmc-death-note',
        name: 'Medical Death Memo (Form 4 / 4A) & Informant ID',
        requirementType: 'required',
        note: 'Confirm local ward requirements directly with Jaipur Municipal Health Desk.',
        sourceUrl: 'https://sampark.rajasthan.gov.in/',
      },
    ],
    accessibility: {
      wheelchairAccessible: null,
      hearseAccess: true,
      mortuaryColdStorage: false,
      coveredWaitingArea: true,
      runningWater: true,
    },
    sourceProvenance: createSourceProvenance({
      sourceName: 'Rajasthan Sampark & Local Ward Register (Incomplete Online Schedule)',
      sourceUrl: 'https://sampark.rajasthan.gov.in/',
      circularRef: 'Not published online',
      effectiveFrom: '2026-04-01',
      validUntil: null,
      lastVerified: '2026-10-20',
      schemeYear: '2026-27',
      linkStatus: LINK_HEALTH_STATUSES.UNVERIFIED,
    }),
  }),
];

export const USER_JOURNEY_STAGES = Object.freeze([
  {
    id: 'stage-1-channel',
    order: 1,
    titleKey: 'journeyStage1Title',
    summaryKey: 'journeyStage1Desc',
    sourceUrl: 'https://www.india.gov.in/',
  },
  {
    id: 'stage-2-docs',
    order: 2,
    titleKey: 'journeyStage2Title',
    summaryKey: 'journeyStage2Desc',
    sourceUrl: 'https://crsorgi.gov.in/',
  },
  {
    id: 'stage-3-receipt',
    order: 3,
    titleKey: 'journeyStage3Title',
    summaryKey: 'journeyStage3Desc',
    sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
  },
  {
    id: 'stage-4-registration',
    order: 4,
    titleKey: 'journeyStage4Title',
    summaryKey: 'journeyStage4Desc',
    sourceUrl: 'https://crsorgi.gov.in/',
  },
  {
    id: 'stage-5-grievance',
    order: 5,
    titleKey: 'journeyStage5Title',
    summaryKey: 'journeyStage5Desc',
    sourceUrl: 'https://pgportal.gov.in/',
  },
]);

export const DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'doc-chk-mccd',
    mandatory: true,
    labelKey: 'docChkMccdLabel',
    whyKey: 'docChkMccdWhy',
    sourceName: 'Registration of Births & Deaths Act, 1969 (Form 4 / 4A)',
    sourceUrl: 'https://crsorgi.gov.in/',
    lastVerified: '2026-12-01',
  },
  {
    id: 'doc-chk-noc',
    mandatory: false,
    labelKey: 'docChkNocLabel',
    whyKey: 'docChkNocWhy',
    sourceName: 'CrPC / BNSS Inquest & Police Clearance Guidance',
    sourceUrl: 'https://www.india.gov.in/',
    lastVerified: '2026-12-01',
  },
  {
    id: 'doc-chk-informant',
    mandatory: true,
    labelKey: 'docChkInformantLabel',
    whyKey: 'docChkInformantWhy',
    sourceName: 'Municipal Cremation / Burial Admission Rules',
    sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
    lastVerified: '2026-12-01',
  },
  {
    id: 'doc-chk-bpl',
    mandatory: false,
    labelKey: 'docChkBplLabel',
    whyKey: 'docChkBplWhy',
    sourceName: 'Municipal BPL / Indigent Fee Waiver Rules',
    sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
    lastVerified: '2026-11-28',
  },
]);

export const RECEIPT_AUDIT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'rec-chk-serial',
    mandatory: true,
    labelKey: 'recChkSerialLabel',
    whyKey: 'recChkSerialWhy',
    sourceName: 'CRS / RBD Act 21-Day Death Registration Rule',
    sourceUrl: 'https://crsorgi.gov.in/',
    lastVerified: '2026-12-01',
  },
  {
    id: 'rec-chk-itemized',
    mandatory: true,
    labelKey: 'recChkItemizedLabel',
    whyKey: 'recChkItemizedWhy',
    sourceName: 'Municipal Fee Transparency Schedule',
    sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
    lastVerified: '2026-12-01',
  },
  {
    id: 'rec-chk-channel',
    mandatory: true,
    labelKey: 'recChkChannelLabel',
    whyKey: 'recChkChannelWhy',
    sourceName: 'Anti-Tout & Official Payment Channel Policy',
    sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
    lastVerified: '2026-11-28',
  },
  {
    id: 'rec-chk-bpl-waiver',
    mandatory: false,
    labelKey: 'recChkBplLabel',
    whyKey: 'recChkBplWhy',
    sourceName: 'Municipal BPL Zero-Fee Receipt Policy',
    sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
    lastVerified: '2026-11-28',
  },
]);

export const TERMINOLOGY_GLOSSARY = Object.freeze([
  {
    id: 'term-mccd',
    termKey: 'termMccdTitle',
    definitionKey: 'termMccdDef',
    sourceUrl: 'https://crsorgi.gov.in/',
  },
  {
    id: 'term-rbd-21',
    termKey: 'termRbdTitle',
    definitionKey: 'termRbdDef',
    sourceUrl: 'https://crsorgi.gov.in/',
  },
  {
    id: 'term-statutory-fee',
    termKey: 'termStatutoryFeeTitle',
    definitionKey: 'termStatutoryFeeDef',
    sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
  },
  {
    id: 'term-bpl-waiver',
    termKey: 'termBplTitle',
    definitionKey: 'termBplDef',
    sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
  },
  {
    id: 'term-conflict-notice',
    termKey: 'termConflictTitle',
    definitionKey: 'termConflictDef',
    sourceUrl: 'https://lmc.up.nic.in/cremation-schedule',
  },
]);

export const INITIAL_USER_REPORTS_SEED = Object.freeze([
  {
    reportId: 'rep-seed-lucknow-01',
    recordOrigin: RECORD_ORIGINS.USER_REPORT,
    facilityId: 'lucknow-lmc-baikunth-dham-cng',
    facilityName: 'Baikunth Dham CNG & Traditional Crematorium Ground',
    jurisdictionLabel: 'Lucknow Municipal Corporation, Lucknow, Uttar Pradesh',
    state: 'Uttar Pradesh',
    schemeYear: '2026-27',
    category: 'changed_or_conflicting_notice',
    claimedAmountInr: 800,
    officialCapInr: 500,
    paymentChannelObserved: 'Gate signboard notice (cash counter)',
    maskedReceiptRef: 'RCP-****-4419',
    summary: 'Gate signboard lists INR 800 while LMC 2026-27 circular states INR 500 for CNG cremation.',
    submittedAt: '2026-12-08T09:15:00Z',
    verificationStatus: 'pending_review',
    isSensitiveComplaint: true,
    verificationSeal: 'CB-FEE-7A31-10D2',
  },
  {
    reportId: 'rep-seed-mumbai-02',
    recordOrigin: RECORD_ORIGINS.USER_REPORT,
    facilityId: 'mumbai-bmc-chandanwadi-burial',
    facilityName: 'Chandanwadi Municipal Crematorium & Marine Lines Burial Wing',
    jurisdictionLabel: 'Brihanmumbai Municipal Corporation, Mumbai City, Maharashtra',
    state: 'Maharashtra',
    schemeYear: '2025-26',
    category: 'stale_or_broken_official_link',
    claimedAmountInr: null,
    officialCapInr: 300,
    paymentChannelObserved: 'Official BMC portal circular link',
    maskedReceiptRef: '',
    summary: 'Published 2025-26 circular URL returns stale archive page; 2026-27 municipal tariff link needed.',
    submittedAt: '2026-12-10T11:30:00Z',
    verificationStatus: 'pending_review',
    isSensitiveComplaint: false,
    verificationSeal: 'CB-FEE-9C04-55A8',
  },
]);

export const INITIAL_AUDIT_CORRECTION_HISTORY = Object.freeze([
  {
    historyId: 'hist-seed-01',
    targetId: 'bengaluru-bbmp-wilson-garden',
    targetLabel: 'Wilson Garden Electric Crematorium (BBMP)',
    action: 'notice_updated',
    previousStatus: 'current_2024_25',
    newStatus: 'changed_2026_27',
    reviewerRole: 'municipal_auditor',
    verificationNote: 'Updated fee schedule to ₹250 flat electric charge and added digital receipt requirement per BBMP circular.',
    sourceUrl: 'https://bbmp.gov.in/notifications/crematorium-fees-2026',
    timestamp: '2026-11-28T10:00:00Z',
    verificationSeal: 'CB-FEE-4E12-88B1',
  },
  {
    historyId: 'hist-seed-02',
    targetId: 'chennai-gcc-kannammapet-furnace',
    targetLabel: 'Kannammapet Gasifier & Burial Ground (GCC)',
    action: 'availability_marked_unavailable',
    previousStatus: 'available',
    newStatus: 'temporarily_unavailable',
    reviewerRole: 'admin',
    verificationNote: 'Marked gasifier temporarily unavailable during scheduled refractory maintenance; 1913 redirect added.',
    sourceUrl: 'https://chennaicorporation.gov.in/gcc/cremation-notice-2026',
    timestamp: '2026-12-05T07:45:00Z',
    verificationSeal: 'CB-FEE-2D90-61C4',
  },
]);
