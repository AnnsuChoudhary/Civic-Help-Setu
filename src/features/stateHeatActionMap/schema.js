import { safeOfficialHttpsUrl } from './privacy.js';

export const ALLOWED_CATEGORIES = Object.freeze([
  'heat_advisory',
  'cooling_centre',
  'drinking_water',
  'ward_measure',
]);

export const ALLOWED_DEPARTMENTS = Object.freeze([
  'disaster_management',
  'municipal_corporation',
  'water_supply',
  'health',
  'labour',
  'education',
]);

export const ALLOWED_ORIGINS = Object.freeze([
  'official_reference',
  'illustrative_demo',
]);

export const ALLOWED_VERSION_STATES = Object.freeze([
  'published',
  'amended',
  'conflict',
  'cancelled',
  'unavailable',
]);

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().startsWith(value);
}

export function isIsoTimestamp(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return false;
  return Number.isFinite(Date.parse(value));
}

export function isValidSchematicCoord(coord) {
  if (coord === null || coord === undefined) return true;
  return (
    typeof coord === 'object' &&
    typeof coord.x === 'number' &&
    typeof coord.y === 'number' &&
    Number.isFinite(coord.x) &&
    Number.isFinite(coord.y) &&
    coord.x >= 5 &&
    coord.x <= 95 &&
    coord.y >= 8 &&
    coord.y <= 92
  );
}

function validateVersion(version, recordOrigin) {
  if (!version || typeof version !== 'object') {
    throw new Error('Invalid version object');
  }
  if (!ALLOWED_VERSION_STATES.includes(version.state)) {
    throw new Error(`Unsupported version state: ${version.state}`);
  }
  if (!isIsoDate(version.lastVerified)) {
    throw new Error(`Invalid lastVerified date: ${version.lastVerified}`);
  }
  if (version.published !== null && !isIsoDate(version.published)) {
    throw new Error(`Invalid published date: ${version.published}`);
  }
  if (version.published && version.published > version.lastVerified) {
    throw new Error('Published date cannot be after lastVerified date');
  }
  if (
    (version.effectiveFrom !== null && !isIsoDate(version.effectiveFrom)) ||
    (version.effectiveTo !== null && !isIsoDate(version.effectiveTo))
  ) {
    throw new Error('Invalid effective period date');
  }
  if (version.effectiveTo && (!version.effectiveFrom || version.effectiveFrom > version.effectiveTo)) {
    throw new Error('effectiveFrom must precede effectiveTo');
  }
  if (!isIsoTimestamp(version.statusCheckedAt)) {
    throw new Error('Invalid statusCheckedAt timestamp');
  }
  if (!version.title?.en?.trim() || !version.title?.hi?.trim()) {
    throw new Error('Version must include bilingual title');
  }
  if (!version.summary?.en?.trim() || !version.summary?.hi?.trim()) {
    throw new Error('Version must include bilingual summary');
  }

  if (recordOrigin === 'official_reference') {
    if (!safeOfficialHttpsUrl(version.sourceUrl)) {
      throw new Error(`Official reference requires valid HTTPS sourceUrl: ${version.sourceUrl}`);
    }
  } else if (recordOrigin === 'illustrative_demo') {
    // Sample demo items must never masquerade as live official URLs unless explicitly referencing a general portal
    if (version.sourceUrl !== null && version.sourceUrl !== undefined && !safeOfficialHttpsUrl(version.sourceUrl)) {
      throw new Error('Sample demo sourceUrl must be null or valid HTTPS');
    }
  }

  if (Array.isArray(version.extraLinks)) {
    for (const link of version.extraLinks) {
      if (!link?.label?.trim() || !safeOfficialHttpsUrl(link.url)) {
        throw new Error('Extra link must include label and valid HTTPS URL');
      }
    }
  }
}

export function validateHeatCatalog(records) {
  if (!Array.isArray(records)) {
    throw new Error('Heat catalog must be an array');
  }
  const seenIds = new Set();

  for (const record of records) {
    if (!record || typeof record !== 'object') {
      throw new Error('Catalog entry must be an object');
    }
    if (!record.id?.trim() || seenIds.has(record.id)) {
      throw new Error(`Duplicate or missing record id: ${record.id}`);
    }
    seenIds.add(record.id);

    if (!ALLOWED_CATEGORIES.includes(record.category)) {
      throw new Error(`Invalid category: ${record.category}`);
    }
    if (!ALLOWED_DEPARTMENTS.includes(record.department)) {
      throw new Error(`Invalid department: ${record.department}`);
    }
    if (!ALLOWED_ORIGINS.includes(record.dataOrigin)) {
      throw new Error(`Invalid dataOrigin: ${record.dataOrigin}`);
    }
    if (!record.stateCode?.trim() || !record.state?.trim() || !record.district?.trim() || !record.ward?.trim()) {
      throw new Error(`Record ${record.id} missing jurisdiction fields`);
    }
    if (!record.authority?.trim()) {
      throw new Error(`Record ${record.id} missing authority`);
    }
    if (!isValidSchematicCoord(record.schematicCoord)) {
      throw new Error(`Record ${record.id} has out-of-bounds schematicCoord`);
    }
    if (!Array.isArray(record.history) || record.history.length === 0) {
      throw new Error(`Record ${record.id} must have at least one version`);
    }

    let previousDate = '';
    for (const version of record.history) {
      validateVersion(version, record.dataOrigin);
      if (version.lastVerified < previousDate) {
        throw new Error(`Record ${record.id} history must be oldest-first`);
      }
      previousDate = version.lastVerified;
    }
  }

  return records;
}
