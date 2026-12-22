// Data contract and validation for Municipal Water-Tanker Allocation, Schedule & Delivery records (#724, #4311).
// All records must link to dated official government/municipal sources.
// Live GPS tracking, speculative queue estimation, and citizen PII are strictly prohibited.

import { validateJurisdiction as validateAppJurisdiction } from '../services/jurisdictionService.js';
import {
  REVIEW_STATUSES,
  SUPPORT_STATUSES,
  SOURCE_FRESHNESS_INTERVALS_DAYS,
} from '../constants/waterTanker.js';

export const WATER_TANKER_SCHEMA_VERSION = 2;
export const SUPPORTED_WATER_TANKER_SCHEMA_VERSIONS = Object.freeze([1, 2]);

export const OFFICIAL_CHANNEL_TYPES = [
  'portal',
  'helpline',
  'app',
  'ward_office',
];

export const REQUEST_STATUS_TYPES = [
  'requested',
  'acknowledged',
  'vehicle_assigned',
  'delivered',
  'delayed',
  'rejected',
];

export const RECORD_CATEGORIES = Object.freeze([
  'schedule',
  'tariff',
  'free_quota',
  'paid_booking',
  'grievance',
  'emergency',
]);

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const SCHEDULE_PUBLICATION_STATUSES = Object.freeze([
  'published',
  'missing',
  'conflicting',
  'unverified',
  'unavailable',
]);

export const REQUEST_STATUS_LABELS = {
  requested: 'Request Logged (Pending Acknowledgement)',
  acknowledged: 'Acknowledged by Water Authority',
  vehicle_assigned: 'Tanker Dispatched / In Transit',
  delivered: 'Water Delivered & Sump Filled',
  delayed: 'Overdue / Escalation Triggered (>24h)',
  rejected: 'Request Rejected / Out of Supply Area',
};

// Citizen privacy & anti-speculation forbidden fields:
// Personal IDs, exact flat/door numbers, payment credentials, and live vehicle telemetry are rejected.
export const FORBIDDEN_TANKER_FIELDS = [
  'userId',
  'email_personal',
  'phone_personal',
  'password',
  'token',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'bankAccount',
  'cardNumber',
  'cvv',
  'upiPin',
  'consumerPin',
  'exactHouseNo',
  'doorNo',
  'flatNo',
  'driverPersonalPhone',
  'residentAddress',
  'personalIdentifiers',
  'liveTankerLocation',
  'liveGpsTracking',
  'currentQueueWaitMinutes',
  'currentLiveWaitMinutes',
  'liveStockLitres',
  'realtimeWaitEstimate',
];

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
export const isHttpsUrl = (v) => {
  if (typeof v !== 'string' || v.trim().length === 0) return false;
  try {
    const parsed = new URL(v);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
};

export const isRealDate = (v) => {
  const match = typeof v === 'string' && DATE_PATTERN.exec(v);
  if (!match) return false;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

function scanForbidden(node, path, fail) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => scanForbidden(item, `${path}[${index}]`, fail));
    return;
  }
  if (!isObject(node)) return;

  Object.entries(node).forEach(([k, v]) => {
    const next = path ? `${path}.${k}` : k;
    if (FORBIDDEN_TANKER_FIELDS.includes(k)) {
      fail(next, 'Field is forbidden by water-tanker privacy or anti-hallucination policies.');
    }
    scanForbidden(v, next, fail);
  });
}

function validateChangelog(changelog, fail) {
  if (!Array.isArray(changelog)) {
    fail('changelog', 'changelog must be an array when provided.');
    return;
  }
  changelog.forEach((entry, idx) => {
    if (!isObject(entry)) {
      fail(`changelog[${idx}]`, 'Changelog entry must be an object.');
      return;
    }
    if (!isText(entry.timestamp) || Number.isNaN(Date.parse(entry.timestamp))) {
      fail(`changelog[${idx}].timestamp`, 'Valid ISO timestamp is required.');
    }
    if (!isText(entry.reason)) {
      fail(`changelog[${idx}].reason`, 'Change reason is required.');
    }
    if (!isText(entry.action)) {
      fail(`changelog[${idx}].action`, 'Change action is required.');
    }
    if (entry.reviewer !== undefined && !isText(entry.reviewer)) {
      fail(`changelog[${idx}].reviewer`, 'Reviewer attribution must be non-empty text when provided.');
    }
  });
}

/**
 * Validates a single Municipal Water Authority record against the v1/v2 data contract.
 * Returns an array of error objects: [{ field: string, message: string }].
 */
export function validateWaterTankerAuthorityRecord(authority, options = {}) {
  const { now = new Date() } = options;
  const errors = [];
  const fail = (field, message) => errors.push({ field, message });

  if (!isObject(authority)) {
    return [{ field: 'root', message: 'Authority record must be an object.' }];
  }

  // Deep scan for forbidden PII / live tracking fields
  scanForbidden(authority, '', fail);

  // Optional schemaVersion validation (defaults to v1 compatibility)
  if (
    authority.schemaVersion !== undefined &&
    !SUPPORTED_WATER_TANKER_SCHEMA_VERSIONS.includes(authority.schemaVersion)
  ) {
    fail(
      'schemaVersion',
      `Unsupported schemaVersion "${authority.schemaVersion}". Supported: ${SUPPORTED_WATER_TANKER_SCHEMA_VERSIONS.join(', ')}.`
    );
  }

  // Core Identity
  if (!isText(authority.id) || !ID_PATTERN.test(authority.id)) {
    fail('id', `Must be a lowercase alphanumeric kebab-case slug, received "${authority.id}".`);
  }
  if (!isText(authority.name)) {
    fail('name', 'Authority name is required.');
  }
  if (!isText(authority.shortCode)) {
    fail('shortCode', 'Authority short code (e.g. DJB, BWSSB, CMWSSB) is required.');
  }
  if (!isText(authority.managingAuthority)) {
    fail('managingAuthority', 'Full statutory municipal/water board authority name is required.');
  }
  if (!isText(authority.city)) {
    fail('city', 'City name is required.');
  }
  if (!isText(authority.state)) {
    fail('state', 'State or Union Territory name is required.');
  }

  // Optional v2 authority level
  if (authority.authorityLevel !== undefined && !AUTHORITY_LEVELS.includes(authority.authorityLevel)) {
    fail('authorityLevel', `Must be one of: ${AUTHORITY_LEVELS.join(', ')}.`);
  }

  // Optional v2 categories
  if (authority.categories !== undefined) {
    if (!Array.isArray(authority.categories)) {
      fail('categories', 'categories must be an array.');
    } else {
      authority.categories.forEach((cat, idx) => {
        if (!RECORD_CATEGORIES.includes(cat)) {
          fail(`categories[${idx}]`, `Invalid category "${cat}". Allowed: ${RECORD_CATEGORIES.join(', ')}.`);
        }
      });
    }
  }

  // Jurisdiction check
  if (!isObject(authority.jurisdiction)) {
    fail('jurisdiction', 'Must be a valid structured jurisdiction object.');
  } else {
    const jErrors = validateAppJurisdiction(authority.jurisdiction);
    for (const msg of jErrors) {
      fail('jurisdiction', msg);
    }
  }

  // Zones and Wards
  if (!Array.isArray(authority.zones) || authority.zones.length === 0) {
    fail('zones', 'Must list at least one covered municipal zone.');
  }
  if (!Array.isArray(authority.wards) || authority.wards.length === 0) {
    fail('wards', 'Must list covered municipal wards.');
  }

  // Official Channels
  if (!Array.isArray(authority.officialChannels) || authority.officialChannels.length === 0) {
    fail('officialChannels', 'Must provide at least one official booking channel.');
  } else {
    authority.officialChannels.forEach((ch, idx) => {
      if (!isObject(ch)) {
        fail(`officialChannels[${idx}]`, 'Channel must be an object.');
        return;
      }
      if (!OFFICIAL_CHANNEL_TYPES.includes(ch.type)) {
        fail(`officialChannels[${idx}].type`, `Type must be one of: ${OFFICIAL_CHANNEL_TYPES.join(', ')}.`);
      }
      if (!isText(ch.name)) {
        fail(`officialChannels[${idx}].name`, 'Channel name is required.');
      }
      if (ch.url && !isHttpsUrl(ch.url)) {
        fail(`officialChannels[${idx}].url`, 'Channel URL must use secure https:// protocol.');
      }
    });
  }

  // Eligibility conditions
  if (!isObject(authority.eligibilityConditions)) {
    fail('eligibilityConditions', 'Must provide structured eligibility conditions.');
  } else {
    if (!isText(authority.eligibilityConditions.freeSupplyCriteria)) {
      fail('eligibilityConditions.freeSupplyCriteria', 'Free supply eligibility criteria must be stated.');
    }
    if (!isText(authority.eligibilityConditions.paidTankerRules)) {
      fail('eligibilityConditions.paidTankerRules', 'Paid tanker booking rules must be stated.');
    }
    if (typeof authority.eligibilityConditions.consumerIdRequired !== 'boolean') {
      fail('eligibilityConditions.consumerIdRequired', 'Must explicitly state if Consumer Connection ID is required.');
    }
    if (typeof authority.eligibilityConditions.maxLitresPerOrder !== 'number' || authority.eligibilityConditions.maxLitresPerOrder <= 0) {
      fail('eligibilityConditions.maxLitresPerOrder', 'Max tanker capacity in litres must be a positive number.');
    }
  }

  // Pricing structure
  if (!isObject(authority.pricingStructure)) {
    fail('pricingStructure', 'Must provide structured pricing rules.');
  } else {
    if (typeof authority.pricingStructure.isFreeRationed !== 'boolean') {
      fail('pricingStructure.isFreeRationed', 'isFreeRationed flag must be a boolean.');
    }
    if (typeof authority.pricingStructure.standardRateInr !== 'number' || authority.pricingStructure.standardRateInr < 0) {
      fail('pricingStructure.standardRateInr', 'Standard rate in INR must be a non-negative number.');
    }
    if (authority.pricingStructure.officialOrderUrl && !isHttpsUrl(authority.pricingStructure.officialOrderUrl)) {
      fail('pricingStructure.officialOrderUrl', 'Official rate circular URL must use https:// protocol.');
    }
  }

  // Escalation Matrix
  if (!Array.isArray(authority.escalationMatrix) || authority.escalationMatrix.length === 0) {
    fail('escalationMatrix', 'Must provide at least one escalation tier for unfulfilled requests.');
  } else {
    authority.escalationMatrix.forEach((esc, idx) => {
      if (!isObject(esc)) {
        fail(`escalationMatrix[${idx}]`, 'Escalation tier must be an object.');
        return;
      }
      if (typeof esc.tier !== 'number' || esc.tier < 1) {
        fail(`escalationMatrix[${idx}].tier`, 'Escalation tier number must be a positive integer.');
      }
      if (!isText(esc.role)) {
        fail(`escalationMatrix[${idx}].role`, 'Escalation officer role/designation is required.');
      }
      if (!isText(esc.authority)) {
        fail(`escalationMatrix[${idx}].authority`, 'Escalation department/office is required.');
      }
      if (esc.authorityLevel !== undefined && !AUTHORITY_LEVELS.includes(esc.authorityLevel)) {
        fail(`escalationMatrix[${idx}].authorityLevel`, `Must be one of: ${AUTHORITY_LEVELS.join(', ')}.`);
      }
      if (esc.grievancePortalUrl && !isHttpsUrl(esc.grievancePortalUrl)) {
        fail(`escalationMatrix[${idx}].grievancePortalUrl`, 'Grievance portal URL must use https:// protocol.');
      }
      if (typeof esc.statutorySlaHours !== 'number' || esc.statutorySlaHours <= 0) {
        fail(`escalationMatrix[${idx}].statutorySlaHours`, 'SLA hours must be a positive number.');
      }
    });
  }

  // Published Schedule (v2)
  if (authority.publishedSchedule !== undefined) {
    const sched = authority.publishedSchedule;
    if (!isObject(sched)) {
      fail('publishedSchedule', 'publishedSchedule must be an object.');
    } else {
      if (!SCHEDULE_PUBLICATION_STATUSES.includes(sched.status)) {
        fail(
          'publishedSchedule.status',
          `Must be one of: ${SCHEDULE_PUBLICATION_STATUSES.join(', ')}.`
        );
      }
      if (sched.sourceUrl && !isHttpsUrl(sched.sourceUrl)) {
        fail('publishedSchedule.sourceUrl', 'Schedule source URL must use https:// protocol.');
      }
      if (sched.lastPublished && !isRealDate(sched.lastPublished)) {
        fail('publishedSchedule.lastPublished', 'lastPublished must be a valid YYYY-MM-DD date string.');
      }
    }
  }

  // Data status / maintainer notes (v2)
  if (authority.dataStatus !== undefined && !SUPPORT_STATUSES.includes(authority.dataStatus)) {
    fail('dataStatus', `Must be one of: ${SUPPORT_STATUSES.join(', ')}.`);
  }
  if (authority.reviewStatus !== undefined && !REVIEW_STATUSES.includes(authority.reviewStatus)) {
    fail('reviewStatus', `Must be one of: ${REVIEW_STATUSES.join(', ')}.`);
  }
  if (authority.maintainerNotes !== undefined && typeof authority.maintainerNotes !== 'string') {
    fail('maintainerNotes', 'maintainerNotes must be a string when provided.');
  }
  if (authority.freshnessIntervalDays !== undefined) {
    if (
      typeof authority.freshnessIntervalDays !== 'number' ||
      !Number.isInteger(authority.freshnessIntervalDays) ||
      authority.freshnessIntervalDays < 1 ||
      authority.freshnessIntervalDays > 365
    ) {
      fail('freshnessIntervalDays', 'freshnessIntervalDays must be an integer between 1 and 365.');
    }
  }
  if (authority.changelog !== undefined) {
    validateChangelog(authority.changelog, fail);
  }

  // Audit Metadata (Provenance)
  if (!isObject(authority.auditMetadata)) {
    fail('auditMetadata', 'auditMetadata is required.');
  } else {
    const meta = authority.auditMetadata;
    if (authority.schemaVersion === 2) {
      if (!isText(meta.sourceTitle)) {
        fail('auditMetadata.sourceTitle', 'sourceTitle is required for v2 records.');
      }
      if (!isText(meta.issuingAuthority)) {
        fail('auditMetadata.issuingAuthority', 'issuingAuthority is required for v2 records.');
      }
      if (!isRealDate(meta.publicationDate)) {
        fail('auditMetadata.publicationDate', 'publicationDate must be a valid YYYY-MM-DD date string for v2 records.');
      }
    } else {
      if (meta.publicationDate !== undefined && !isRealDate(meta.publicationDate)) {
        fail('auditMetadata.publicationDate', 'publicationDate must be a valid YYYY-MM-DD date string.');
      }
    }

    if (!isHttpsUrl(meta.sourceUrl)) {
      fail('auditMetadata.sourceUrl', 'Official government sourceUrl must use https:// protocol.');
    }
    if (!isRealDate(meta.effectiveDate)) {
      fail('auditMetadata.effectiveDate', 'effectiveDate must be a valid YYYY-MM-DD date string.');
    }
    if (!isRealDate(meta.lastVerified)) {
      fail('auditMetadata.lastVerified', 'lastVerified must be a valid YYYY-MM-DD date string.');
    }
    if (!isText(meta.verifiedBy)) {
      fail('auditMetadata.verifiedBy', 'verifiedBy reviewer identity or designation is required.');
    }
    if (meta.volatility !== undefined && !(meta.volatility in SOURCE_FRESHNESS_INTERVALS_DAYS)) {
      fail(
        'auditMetadata.volatility',
        `Must be one of: ${Object.keys(SOURCE_FRESHNESS_INTERVALS_DAYS).join(', ')}.`
      );
    }

    // Chronological sanity checks
    const nowTime = now instanceof Date ? now.getTime() : Date.parse(now);
    if (isRealDate(meta.publicationDate) && isRealDate(meta.lastVerified)) {
      if (Date.parse(`${meta.publicationDate}T00:00:00Z`) > Date.parse(`${meta.lastVerified}T00:00:00Z`)) {
        fail('auditMetadata.publicationDate', 'publicationDate cannot be later than lastVerified date.');
      }
    }
    if (isRealDate(meta.effectiveDate) && isRealDate(meta.lastVerified)) {
      if (Date.parse(`${meta.effectiveDate}T00:00:00Z`) > Date.parse(`${meta.lastVerified}T00:00:00Z`)) {
        fail('auditMetadata.effectiveDate', 'effectiveDate cannot be later than lastVerified date.');
      }
    }
    if (Number.isFinite(nowTime) && isRealDate(meta.lastVerified)) {
      // Allow up to 1 day skew for timezone differences
      if (Date.parse(`${meta.lastVerified}T00:00:00Z`) > nowTime + 86400000) {
        fail('auditMetadata.lastVerified', 'lastVerified date cannot be in the future.');
      }
    }
  }

  return errors;
}

/**
 * Detects duplicate IDs and conflicting records across a list of authorities.
 */
export function detectWaterTankerConflicts(records = []) {
  if (!Array.isArray(records)) return [];
  const byId = new Map();
  const conflicts = [];

  records.forEach((record, index) => {
    if (!record || !record.id) return;
    const existing = byId.get(record.id);
    if (!existing) {
      byId.set(record.id, { record, index });
      return;
    }

    const differingFields = [];
    if (existing.record.pricingStructure?.standardRateInr !== record.pricingStructure?.standardRateInr) {
      differingFields.push('pricingStructure.standardRateInr');
    }
    if (existing.record.pricingStructure?.capacityLitres !== record.pricingStructure?.capacityLitres) {
      differingFields.push('pricingStructure.capacityLitres');
    }
    if (existing.record.auditMetadata?.sourceUrl !== record.auditMetadata?.sourceUrl) {
      differingFields.push('auditMetadata.sourceUrl');
    }
    if (existing.record.auditMetadata?.lastVerified !== record.auditMetadata?.lastVerified) {
      differingFields.push('auditMetadata.lastVerified');
    }
    if (existing.record.managingAuthority !== record.managingAuthority) {
      differingFields.push('managingAuthority');
    }

    conflicts.push({
      id: record.id,
      type: differingFields.length > 0 ? 'conflicting_duplicate' : 'exact_duplicate',
      firstIndex: existing.index,
      duplicateIndex: index,
      differingFields,
    });
  });

  return conflicts;
}

/**
 * Validates an entire directory of Municipal Water Authority records.
 * Ensures all entries adhere to contract and have unique IDs.
 */
export function validateWaterTankerDirectory(records, options = {}) {
  if (!Array.isArray(records)) {
    return { valid: false, errors: { directory: ['Directory must be an array of records.'] }, conflicts: [] };
  }

  const errors = {};
  const seenIds = new Set();

  records.forEach((record, idx) => {
    const key = record?.id || `entry_${idx}`;
    const recordErrors = validateWaterTankerAuthorityRecord(record, options);

    if (record?.id) {
      if (seenIds.has(record.id)) {
        recordErrors.push({ field: 'id', message: `Duplicate authority id "${record.id}".` });
      }
      seenIds.add(record.id);
    }

    if (recordErrors.length > 0) {
      errors[key] = recordErrors.map((e) => `${e.field}: ${e.message}`);
    }
  });

  const conflicts = detectWaterTankerConflicts(records);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    conflicts,
  };
}

