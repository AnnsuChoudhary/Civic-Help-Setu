/**
 * src/services/parkEquipmentRepairService.js
 *
 * Public Park Equipment Repair and Inspection History Board (#3599).
 *
 * Reuses:
 * - src/data/publicParksDirectoryData.js (PUBLIC_PARKS_DIRECTORY)
 * - src/services/parkMaintenanceScheduleService.js (sanitizeParkText, validateParkZeroPii, verifyParkSourceProvenance)
 * - src/services/piiLeakageGuardService.js (inspectStringForPII)
 *
 * Privacy & Safety Guarantees:
 * - Zero child images, zero file/photo uploads, zero personal information (no names, phone numbers,
 *   emails, Aadhaar, PAN, voter IDs, child ages, schools, or exact home addresses).
 * - Timestamped defect reports with auditable user corrections (`revisionHistory`).
 * - Strict status state machine distinguishing: `reported` -> `acknowledged` -> `verified_repaired`.
 */

import { PUBLIC_PARKS_DIRECTORY } from '../data/publicParksDirectoryData.js';
import {
  sanitizeParkText,
  validateParkZeroPii,
  verifyParkSourceProvenance,
} from './parkMaintenanceScheduleService.js';
import { inspectStringForPII } from './piiLeakageGuardService.js';

export const PARK_EQUIPMENT_SCHEMA_VERSION = '1.0.0';

export const EQUIPMENT_REPAIR_STATUSES = Object.freeze({
  REPORTED: 'reported',
  ACKNOWLEDGED: 'acknowledged',
  VERIFIED_REPAIRED: 'verified_repaired',
});

export const STATUS_TRANSITIONS = Object.freeze({
  [EQUIPMENT_REPAIR_STATUSES.REPORTED]: [EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED],
  [EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED]: [EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED],
  [EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED]: [],
});

export const STATUS_LABELS = Object.freeze({
  [EQUIPMENT_REPAIR_STATUSES.REPORTED]: Object.freeze({
    id: 'reported',
    label: 'Reported',
    description: 'Defect submitted by visitor; awaiting official authority acknowledgement.',
    tone: 'warning',
  }),
  [EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED]: Object.freeze({
    id: 'acknowledged',
    label: 'Acknowledged',
    description: 'Confirmed by park maintenance authority; repair or cordoning scheduled.',
    tone: 'info',
  }),
  [EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED]: Object.freeze({
    id: 'verified_repaired',
    label: 'Verified Repaired',
    description: 'Post-repair safety inspection completed and published by authority.',
    tone: 'success',
  }),
});

export const EQUIPMENT_CATEGORIES = Object.freeze([
  { id: 'swings', label: 'Swings & Suspension Chains', childArea: true },
  { id: 'slides', label: 'Slides & Chute Guardrails', childArea: true },
  { id: 'climbing_frame', label: 'Climbing Frames & Monkey Bars', childArea: true },
  { id: 'seesaw_spring_rider', label: 'Seesaws & Spring Riders', childArea: true },
  { id: 'open_gym_fitness', label: 'Open-Gym Fitness Machines', childArea: false },
  { id: 'park_bench_seating', label: 'Park Benches & Seating', childArea: false },
  { id: 'drinking_water_fountain', label: 'Drinking Water Kiosks & Taps', childArea: false },
  { id: 'lighting_pole', label: 'Lighting Poles & Junction Boxes', childArea: false },
  { id: 'boundary_fencing_gate', label: 'Boundary Fencing, Gates & Railings', childArea: true },
  { id: 'pathway_surface', label: 'Play Surface & Walking Paths', childArea: true },
]);

export const INSPECTION_OUTCOMES = Object.freeze([
  { id: 'hazard_confirmed', label: 'Hazard Confirmed & Cordoned' },
  { id: 'repair_in_progress', label: 'Repair Work In Progress' },
  { id: 'safe_for_use', label: 'Verified Safe for Public Use' },
]);

export const CHILD_SAFETY_INSTRUCTION =
  'Safety Notice: Keep children away from visibly unsafe, broken, sharp, rusted, or cordoned-off equipment until the maintenance authority marks it Verified Repaired.';

export const PRIVACY_BOUNDARY_NOTICE =
  'Privacy Boundary: Do not upload or paste child photos, faces, names, ages, school names, phone numbers, emails, or personal IDs. Only non-identifying park equipment defect facts are stored.';

const FORBIDDEN_INPUT_KEYS = new Set([
  'photo',
  'photos',
  'image',
  'images',
  'imagedata',
  'childimage',
  'childphoto',
  'file',
  'files',
  'attachment',
  'attachments',
  'base64',
  'name',
  'fullname',
  'reportername',
  'childname',
  'childage',
  'child',
  'children',
  'student',
  'studentname',
  'school',
  'schoolname',
  'parent',
  'guardian',
  'phone',
  'mobile',
  'email',
  'aadhaar',
  'aadhar',
  'pan',
  'address',
  'gps',
  'exactlocation',
]);

const IMAGE_OR_MEDIA_PATTERNS = [
  /data:(?:image|video|application\/octet-stream)\/[a-z0-9.+-]+;base64,/i,
  /\b[\w-]+\.(?:png|jpe?g|webp|gif|heic|bmp|svg|mp4|mov)\b/i,
];

const CHILD_PII_PATTERNS = [
  /\b(?:[Mm]y|[Oo]ur|[Tt]he)\s+(?:[Ss]on|[Dd]aughter|[Kk]id|[Cc]hild|[Bb]oy|[Gg]irl)\s+[A-Z][a-z]{2,}\b/,
  /\b(?:child|student|kid)\s*(?:name|age)\s*[:=-]/i,
  /\b(?:age|aged)\s*\d{1,2}\s*(?:years?|yrs?|yo)\b/i,
  /\bclass\s*(?:[1-9]|1[0-2])\s+(?:student|pupil)\b/i,
];

const EMERGENCY_TERMS = [
  'bleeding',
  'unconscious',
  'electrocuted',
  'child is hurt',
  'child got hurt',
  'injured child',
  'badly hurt',
  'trapped',
];

const PARK_SUPPLEMENTAL_META = Object.freeze({
  park_ka_blr_001: {
    officialPortalUrl: 'https://horticulture.karnataka.gov.in/',
    rulesUrl: 'https://horticulture.karnataka.gov.in/',
    rulesProvenance: {
      source: 'Department of Horticulture Park Safety Guidelines (Directory Link)',
      jurisdiction: 'IN-KA-BLR',
      effectiveDate: '2026-03-15',
      lastVerifiedAt: '2026-12-10T10:00:00.000Z',
      verified: true,
    },
    parkRules: [
      'Play area equipment is for supervised children under posted age limits; do not use damaged or taped-off swings or slides.',
      'Report sharp edges, loose bolts, or exposed wiring immediately and keep children clear of the area.',
      'Do not climb boundary fencing or lighting poles; observe park open hours (06:00–19:00).',
    ],
  },
  park_ka_blr_002: {
    officialPortalUrl: 'https://bbmp.gov.in/',
    rulesUrl: 'https://bbmp.gov.in/',
    rulesProvenance: {
      source: 'BBMP South Zone Neighborhood Park Notice (Directory Link)',
      jurisdiction: 'IN-KA-BLR',
      effectiveDate: '2026-03-20',
      lastVerifiedAt: '2026-12-10T10:00:00.000Z',
      verified: true,
    },
    parkRules: [
      'Keep children off playground equipment marked under maintenance or bearing hazard tape.',
      'Open-gym fitness equipment is intended for ages 14+; report seized bearings or missing pins.',
      'Morning hours 05:30–10:00 and evening hours 16:30–20:30.',
    ],
  },
  park_dl_nd_001: {
    officialPortalUrl: 'https://www.ndmc.gov.in/',
    rulesUrl: 'https://www.ndmc.gov.in/',
    rulesProvenance: {
      source: 'NDMC Horticulture Wing Park Rules (Unverified Placeholder)',
      jurisdiction: 'IN-DL-ND',
      effectiveDate: '2026-03-18',
      lastVerifiedAt: '',
      verified: false,
    },
    parkRules: [
      'Stay on designated walking tracks and keep children clear of cordoned maintenance zones.',
      'Do not tamper with electrical lighting pillars or water dispenser fittings.',
      'Park timings 05:00–20:00 daily.',
    ],
  },
});

export class ParkEquipmentError extends Error {
  constructor(code, message, details = []) {
    super(message);
    this.name = 'ParkEquipmentError';
    this.code = code;
    this.details = details;
  }
}

export function getParkCatalog(nowMs = Date.now()) {
  return PUBLIC_PARKS_DIRECTORY.map((park) => {
    const extra = PARK_SUPPLEMENTAL_META[park.id] || {};
    const rulesMeta = verifyParkSourceProvenance(extra.rulesProvenance || {}, nowMs);
    return {
      parkId: park.id,
      name: park.name,
      jurisdictionId: park.jurisdictionId,
      wardNumber: park.wardNumber,
      wardName: park.wardName,
      address: park.address,
      timings: park.timings,
      amenities: [...(park.amenities || [])],
      maintenanceAuthority: {
        name: park.maintenanceAuthority?.name || 'Municipal Parks Wing',
        officerContact: park.maintenanceAuthority?.officerContact || 'Unpublished',
        inspectionCycle: park.maintenanceAuthority?.inspectionCycle || 'UNSPECIFIED',
        officialPortalUrl: extra.officialPortalUrl || '',
      },
      rulesUrl: extra.rulesUrl || '',
      parkRules: [...(extra.parkRules || [])],
      rulesProvenance: rulesMeta,
    };
  });
}

export function getParkById(parkId, catalog = getParkCatalog()) {
  return catalog.find((p) => p.parkId === parkId) || null;
}

export function getEquipmentCategoryLabel(categoryId) {
  return EQUIPMENT_CATEGORIES.find((c) => c.id === categoryId)?.label || categoryId;
}

export function getStatusMeta(status) {
  return STATUS_LABELS[status] || {
    id: status || 'unknown',
    label: 'Unknown',
    description: 'Unrecognized repair status.',
    tone: 'neutral',
  };
}

function isValidIsoCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function todayUtcDateString(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Enforces strict privacy boundaries: rejects child images, file uploads, personal identifiers,
 * and sensitive emergency/injury narratives.
 */
export function assertNoChildImagesOrPii(payload, contextLabel = 'report') {
  if (payload === null || payload === undefined) return;

  const violations = [];

  function walk(node, path) {
    if (node === null || node === undefined) return;
    if (typeof node === 'string') {
      for (const imgPat of IMAGE_OR_MEDIA_PATTERNS) {
        if (imgPat.test(node)) {
          violations.push(`${path}: image or media uploads/references are prohibited to protect child privacy.`);
          break;
        }
      }
      for (const childPat of CHILD_PII_PATTERNS) {
        if (childPat.test(node)) {
          violations.push(`${path}: child-identifying information is not permitted.`);
          break;
        }
      }
      const pii = inspectStringForPII(node);
      if (!pii.clean) {
        violations.push(`${path}: personal information (${pii.violations.map((v) => v.type).join(', ')}) is not permitted.`);
      }
      const lower = node.toLowerCase();
      for (const term of EMERGENCY_TERMS) {
        if (lower.includes(term)) {
          throw new ParkEquipmentError(
            'EMERGENCY_REDIRECT',
            'Active injury or medical emergency detected. Call 112 or local emergency services immediately; do not submit personal incident details here.'
          );
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${path}[${idx}]`));
      return;
    }
    if (typeof node === 'object') {
      for (const [key, val] of Object.entries(node)) {
        const normalizedKey = key.trim().toLowerCase();
        if (FORBIDDEN_INPUT_KEYS.has(normalizedKey)) {
          if (val !== undefined && val !== null && String(val).trim() !== '') {
            violations.push(`${path}.${key}: field '${key}' is prohibited (no child images or personal information).`);
          }
        }
        walk(val, `${path}.${key}`);
      }
    }
  }

  walk(payload, contextLabel);

  const zeroPii = validateParkZeroPii(payload, contextLabel);
  if (!zeroPii.valid) {
    for (const v of zeroPii.violations) {
      if (!violations.includes(v)) violations.push(v);
    }
  }

  if (violations.length > 0) {
    throw new ParkEquipmentError('PRIVACY_VIOLATION', violations[0], violations);
  }
}

/**
 * Validates user-submitted defect report fields.
 */
export function validateEquipmentReportInput(input, { catalog = getParkCatalog(), nowMs = Date.now() } = {}) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Report payload must be an object.', ['Report payload must be an object.']);
  }

  assertNoChildImagesOrPii(input, 'equipmentReport');

  const parkId = typeof input.parkId === 'string' ? input.parkId.trim() : '';
  if (!parkId || !getParkById(parkId, catalog)) {
    errors.push('Select a valid public park from the directory.');
  }

  const equipmentCategory = typeof input.equipmentCategory === 'string' ? input.equipmentCategory.trim() : '';
  if (!EQUIPMENT_CATEGORIES.some((c) => c.id === equipmentCategory)) {
    errors.push('Select a valid park equipment category.');
  }

  const observedDefect = sanitizeParkText(input.observedDefect || '', 280);
  if (observedDefect.length < 8) {
    errors.push('Observed defect description must be at least 8 characters.');
  }

  const observedDate = typeof input.observedDate === 'string' ? input.observedDate.trim() : '';
  if (!isValidIsoCalendarDate(observedDate)) {
    errors.push('Observed date must be a valid date in YYYY-MM-DD format.');
  } else if (observedDate > todayUtcDateString(nowMs)) {
    errors.push('Observed date cannot be in the future.');
  }

  if (errors.length > 0) {
    throw new ParkEquipmentError('VALIDATION_ERROR', errors[0], errors);
  }

  return {
    parkId,
    equipmentCategory,
    observedDefect,
    observedDate,
  };
}

/**
 * Creates a timestamped equipment defect report in the initial `reported` status.
 */
let reportSequence = 0;

export function createEquipmentReport(
  input,
  { reportId, catalog = getParkCatalog(), nowMs = Date.now() } = {}
) {
  const clean = validateEquipmentReportInput(input, { catalog, nowMs });
  const nowIso = new Date(nowMs).toISOString();
  const park = getParkById(clean.parkId, catalog);
  reportSequence += 1;
  const id =
    typeof reportId === 'string' && reportId.trim()
      ? reportId.trim()
      : `PER-${nowMs.toString(36).toUpperCase()}-${String(reportSequence).padStart(3, '0')}`;

  return {
    reportId: id,
    parkId: clean.parkId,
    parkName: park.name,
    equipmentCategory: clean.equipmentCategory,
    observedDefect: clean.observedDefect,
    observedDate: clean.observedDate,
    status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
    createdAt: nowIso,
    updatedAt: nowIso,
    acknowledgedAt: null,
    verifiedRepairedAt: null,
    authorityUnit: null,
    inspectionRef: null,
    correctionCount: 0,
    revisionHistory: [
      {
        version: 1,
        timestamp: nowIso,
        action: 'created',
        reason: 'Initial public report recorded',
        snapshot: { ...clean },
      },
    ],
    statusHistory: [
      {
        status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
        timestamp: nowIso,
        actorRole: 'visitor',
        authorityUnit: null,
        note: 'Broken or unsafe park equipment reported.',
      },
    ],
  };
}

/**
 * Applies a timestamped correction to an open report (`reported` or `acknowledged`).
 */
export function correctEquipmentReport(
  report,
  patch,
  { catalog = getParkCatalog(), nowMs = Date.now() } = {}
) {
  if (!report || typeof report !== 'object') {
    throw new ParkEquipmentError('NOT_FOUND', 'Report not found.');
  }
  if (report.status === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED) {
    throw new ParkEquipmentError(
      'INVALID_CORRECTION_STATE',
      'Reports marked Verified Repaired are locked and cannot be silently corrected.'
    );
  }
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Correction details are required.');
  }

  assertNoChildImagesOrPii(patch, 'correction');

  const reason = sanitizeParkText(patch.correctionReason || '', 200);
  if (reason.length < 4) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Correction reason must be at least 4 characters.');
  }

  const candidate = {
    parkId: patch.parkId !== undefined ? patch.parkId : report.parkId,
    equipmentCategory:
      patch.equipmentCategory !== undefined ? patch.equipmentCategory : report.equipmentCategory,
    observedDefect: patch.observedDefect !== undefined ? patch.observedDefect : report.observedDefect,
    observedDate: patch.observedDate !== undefined ? patch.observedDate : report.observedDate,
  };

  const validated = validateEquipmentReportInput(candidate, { catalog, nowMs });

  const changedFields = [];
  for (const field of ['parkId', 'equipmentCategory', 'observedDefect', 'observedDate']) {
    if (validated[field] !== report[field]) {
      changedFields.push({
        field,
        from: report[field],
        to: validated[field],
      });
    }
  }

  if (changedFields.length === 0) {
    throw new ParkEquipmentError(
      'VALIDATION_ERROR',
      'Change at least one field (park, category, defect, or date) to record a correction.'
    );
  }

  const nowIso = new Date(nowMs).toISOString();
  const park = getParkById(validated.parkId, catalog);
  const nextVersion = (report.revisionHistory?.length || 1) + 1;

  return {
    ...report,
    parkId: validated.parkId,
    parkName: park.name,
    equipmentCategory: validated.equipmentCategory,
    observedDefect: validated.observedDefect,
    observedDate: validated.observedDate,
    updatedAt: nowIso,
    correctionCount: (report.correctionCount || 0) + 1,
    revisionHistory: [
      ...(report.revisionHistory || []),
      {
        version: nextVersion,
        timestamp: nowIso,
        action: 'corrected',
        reason,
        changes: changedFields,
        snapshot: { ...validated },
      },
    ],
  };
}

/**
 * Transitions a report through `reported` -> `acknowledged` -> `verified_repaired`.
 */
export function transitionEquipmentReportStatus(
  report,
  { nextStatus, authorityUnit, note, inspectionRef } = {},
  { nowMs = Date.now() } = {}
) {
  if (!report || typeof report !== 'object') {
    throw new ParkEquipmentError('NOT_FOUND', 'Report not found.');
  }
  if (!Object.values(EQUIPMENT_REPAIR_STATUSES).includes(nextStatus)) {
    throw new ParkEquipmentError('INVALID_STATUS', `Unsupported repair status '${nextStatus}'.`);
  }

  const allowedNext = STATUS_TRANSITIONS[report.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ParkEquipmentError(
      'INVALID_TRANSITION',
      `Cannot transition report from '${report.status}' to '${nextStatus}'. Allowed next status: ${
        allowedNext.length ? allowedNext.join(', ') : 'none (terminal)'
      }.`
    );
  }

  assertNoChildImagesOrPii({ authorityUnit, note, inspectionRef }, 'statusTransition');

  const cleanUnit = sanitizeParkText(authorityUnit || '', 120);
  if (cleanUnit.length < 3) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Authority unit name must be at least 3 characters.');
  }

  const cleanNote = sanitizeParkText(note || '', 280);
  if (cleanNote.length < 5) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Authority status note must be at least 5 characters.');
  }

  const cleanRef = sanitizeParkText(inspectionRef || '', 64);
  if (nextStatus === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED && cleanRef.length < 3) {
    throw new ParkEquipmentError(
      'VALIDATION_ERROR',
      'Authority inspection reference ID is required to mark equipment Verified Repaired.'
    );
  }

  const nowIso = new Date(nowMs).toISOString();

  return {
    ...report,
    status: nextStatus,
    updatedAt: nowIso,
    acknowledgedAt:
      nextStatus === EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED ? nowIso : report.acknowledgedAt,
    verifiedRepairedAt:
      nextStatus === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED ? nowIso : report.verifiedRepairedAt,
    authorityUnit: cleanUnit,
    inspectionRef: cleanRef || report.inspectionRef || null,
    statusHistory: [
      ...(report.statusHistory || []),
      {
        status: nextStatus,
        timestamp: nowIso,
        actorRole: 'authority',
        authorityUnit: cleanUnit,
        inspectionRef: cleanRef || null,
        note: cleanNote,
      },
    ],
  };
}

/**
 * Publishes an authority inspection record for a park (optionally linked to a defect report).
 */
export function createAuthorityInspectionRecord(
  input,
  { catalog = getParkCatalog(), nowMs = Date.now() } = {}
) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ParkEquipmentError('VALIDATION_ERROR', 'Inspection payload must be an object.');
  }

  assertNoChildImagesOrPii(input, 'inspection');

  const errors = [];
  const parkId = typeof input.parkId === 'string' ? input.parkId.trim() : '';
  const park = getParkById(parkId, catalog);
  if (!park) {
    errors.push('Select a valid park for the inspection record.');
  }

  const inspectorUnit = sanitizeParkText(input.inspectorUnit || '', 120);
  if (inspectorUnit.length < 3) {
    errors.push('Inspector unit name must be at least 3 characters.');
  }

  const inspectionRef = sanitizeParkText(input.inspectionRef || '', 64);
  if (inspectionRef.length < 3) {
    errors.push('Authority inspection reference ID is required.');
  }

  const inspectedDate = typeof input.inspectedDate === 'string' ? input.inspectedDate.trim() : '';
  if (!isValidIsoCalendarDate(inspectedDate)) {
    errors.push('Inspection date must be in YYYY-MM-DD format.');
  } else if (inspectedDate > todayUtcDateString(nowMs)) {
    errors.push('Inspection date cannot be in the future.');
  }

  const outcome = typeof input.outcome === 'string' ? input.outcome.trim() : '';
  if (!INSPECTION_OUTCOMES.some((o) => o.id === outcome)) {
    errors.push('Select a valid authority inspection outcome.');
  }

  const summary = sanitizeParkText(input.summary || '', 280);
  if (summary.length < 8) {
    errors.push('Inspection findings summary must be at least 8 characters.');
  }

  if (errors.length > 0) {
    throw new ParkEquipmentError('VALIDATION_ERROR', errors[0], errors);
  }

  const nowIso = new Date(nowMs).toISOString();
  return {
    inspectionId: `INSP-${nowMs.toString(36).toUpperCase()}-${Math.floor(100 + (nowMs % 900))}`,
    parkId,
    parkName: park.name,
    reportId: typeof input.reportId === 'string' && input.reportId.trim() ? input.reportId.trim() : null,
    equipmentCategory:
      typeof input.equipmentCategory === 'string' && EQUIPMENT_CATEGORIES.some((c) => c.id === input.equipmentCategory)
        ? input.equipmentCategory
        : null,
    inspectorUnit,
    inspectionRef,
    inspectedDate,
    outcome,
    summary,
    publishedByAuthority: true,
    publishedAt: nowIso,
  };
}

export function getSeedBoardState() {
  const reports = [
    {
      reportId: 'PER-SEED-101',
      parkId: 'park_ka_blr_001',
      parkName: 'Cubbon Park (Sri Chamarajendra Park)',
      equipmentCategory: 'swings',
      observedDefect: 'Left swing S-hook worn thin and seat plank cracked near children play bay.',
      observedDate: '2026-12-15',
      status: EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED,
      createdAt: '2026-12-15T09:15:00.000Z',
      updatedAt: '2026-12-16T11:20:00.000Z',
      acknowledgedAt: '2026-12-16T11:20:00.000Z',
      verifiedRepairedAt: null,
      authorityUnit: 'Horticulture Maintenance Division - Central',
      inspectionRef: 'HORT-INSP-2026-412',
      correctionCount: 0,
      revisionHistory: [
        {
          version: 1,
          timestamp: '2026-12-15T09:15:00.000Z',
          action: 'created',
          reason: 'Initial public report recorded',
          snapshot: {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'swings',
            observedDefect: 'Left swing S-hook worn thin and seat plank cracked near children play bay.',
            observedDate: '2026-12-15',
          },
        },
      ],
      statusHistory: [
        {
          status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
          timestamp: '2026-12-15T09:15:00.000Z',
          actorRole: 'visitor',
          authorityUnit: null,
          note: 'Broken or unsafe park equipment reported.',
        },
        {
          status: EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED,
          timestamp: '2026-12-16T11:20:00.000Z',
          actorRole: 'authority',
          authorityUnit: 'Horticulture Maintenance Division - Central',
          inspectionRef: 'HORT-INSP-2026-412',
          note: 'Swing bay cordoned off with caution tape; replacement chain ordered.',
        },
      ],
    },
    {
      reportId: 'PER-SEED-102',
      parkId: 'park_ka_blr_002',
      parkName: 'Madhavan Park (Ward 143)',
      equipmentCategory: 'slides',
      observedDefect: 'Loose guardrail bolt at top ladder step of steel slide.',
      observedDate: '2026-12-10',
      status: EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED,
      createdAt: '2026-12-10T07:45:00.000Z',
      updatedAt: '2026-12-13T15:30:00.000Z',
      acknowledgedAt: '2026-12-11T10:00:00.000Z',
      verifiedRepairedAt: '2026-12-13T15:30:00.000Z',
      authorityUnit: 'BBMP South Zone Parks Engineering',
      inspectionRef: 'BBMP-S143-REP-089',
      correctionCount: 0,
      revisionHistory: [
        {
          version: 1,
          timestamp: '2026-12-10T07:45:00.000Z',
          action: 'created',
          reason: 'Initial public report recorded',
          snapshot: {
            parkId: 'park_ka_blr_002',
            equipmentCategory: 'slides',
            observedDefect: 'Loose guardrail bolt at top ladder step of steel slide.',
            observedDate: '2026-12-10',
          },
        },
      ],
      statusHistory: [
        {
          status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
          timestamp: '2026-12-10T07:45:00.000Z',
          actorRole: 'visitor',
          authorityUnit: null,
          note: 'Broken or unsafe park equipment reported.',
        },
        {
          status: EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED,
          timestamp: '2026-12-11T10:00:00.000Z',
          actorRole: 'authority',
          authorityUnit: 'BBMP South Zone Parks Engineering',
          inspectionRef: null,
          note: 'Assigned to Ward 143 welding crew for fastener replacement.',
        },
        {
          status: EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED,
          timestamp: '2026-12-13T15:30:00.000Z',
          actorRole: 'authority',
          authorityUnit: 'BBMP South Zone Parks Engineering',
          inspectionRef: 'BBMP-S143-REP-089',
          note: 'Stainless steel carriage bolts torqued and guardrail stability load-tested.',
        },
      ],
    },
    {
      reportId: 'PER-SEED-103',
      parkId: 'park_dl_nd_001',
      parkName: 'Lodhi Gardens',
      equipmentCategory: 'open_gym_fitness',
      observedDefect: 'Cross-trainer left pedal pivot pin missing; pedal hangs unevenly.',
      observedDate: '2026-12-17',
      status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
      createdAt: '2026-12-17T06:50:00.000Z',
      updatedAt: '2026-12-17T06:50:00.000Z',
      acknowledgedAt: null,
      verifiedRepairedAt: null,
      authorityUnit: null,
      inspectionRef: null,
      correctionCount: 0,
      revisionHistory: [
        {
          version: 1,
          timestamp: '2026-12-17T06:50:00.000Z',
          action: 'created',
          reason: 'Initial public report recorded',
          snapshot: {
            parkId: 'park_dl_nd_001',
            equipmentCategory: 'open_gym_fitness',
            observedDefect: 'Cross-trainer left pedal pivot pin missing; pedal hangs unevenly.',
            observedDate: '2026-12-17',
          },
        },
      ],
      statusHistory: [
        {
          status: EQUIPMENT_REPAIR_STATUSES.REPORTED,
          timestamp: '2026-12-17T06:50:00.000Z',
          actorRole: 'visitor',
          authorityUnit: null,
          note: 'Broken or unsafe park equipment reported.',
        },
      ],
    },
  ];

  // Note: park_dl_nd_001 intentionally has no published authority inspections yet
  // so the board demonstrates both published inspection history and unpublished state.
  const inspections = [
    {
      inspectionId: 'INSP-SEED-201',
      parkId: 'park_ka_blr_001',
      parkName: 'Cubbon Park (Sri Chamarajendra Park)',
      reportId: 'PER-SEED-101',
      equipmentCategory: 'swings',
      inspectorUnit: 'Horticulture Safety Inspector Unit',
      inspectionRef: 'HORT-INSP-2026-412',
      inspectedDate: '2026-12-16',
      outcome: 'hazard_confirmed',
      summary: 'Verified worn S-hook and cracked swing seat; bay cordoned off pending chain replacement.',
      publishedByAuthority: true,
      publishedAt: '2026-12-16T11:25:00.000Z',
    },
    {
      inspectionId: 'INSP-SEED-202',
      parkId: 'park_ka_blr_002',
      parkName: 'Madhavan Park (Ward 143)',
      reportId: 'PER-SEED-102',
      equipmentCategory: 'slides',
      inspectorUnit: 'BBMP Ward 143 Junior Engineer',
      inspectionRef: 'BBMP-S143-REP-089',
      inspectedDate: '2026-12-13',
      outcome: 'safe_for_use',
      summary: 'Slide ladder guardrail fasteners replaced and stability verified safe for children.',
      publishedByAuthority: true,
      publishedAt: '2026-12-13T15:35:00.000Z',
    },
  ];

  return {
    schemaVersion: PARK_EQUIPMENT_SCHEMA_VERSION,
    reports,
    inspections,
  };
}

export function migrateBoardState(raw) {
  const seed = getSeedBoardState();
  if (!raw || typeof raw !== 'object') {
    return seed;
  }
  return {
    schemaVersion: PARK_EQUIPMENT_SCHEMA_VERSION,
    reports: Array.isArray(raw.reports) ? raw.reports : seed.reports,
    inspections: Array.isArray(raw.inspections) ? raw.inspections : seed.inspections,
  };
}

export function filterBoardItems({ reports = [], inspections = [], parkId = 'all', status = 'all', category = 'all' }) {
  const filteredReports = reports.filter((r) => {
    if (parkId !== 'all' && r.parkId !== parkId) return false;
    if (status !== 'all' && r.status !== status) return false;
    if (category !== 'all' && r.equipmentCategory !== category) return false;
    return true;
  });

  const filteredInspections = inspections.filter((insp) => {
    if (parkId !== 'all' && insp.parkId !== parkId) return false;
    if (category !== 'all' && insp.equipmentCategory && insp.equipmentCategory !== category) return false;
    return Boolean(insp.publishedByAuthority);
  });

  return {
    reports: filteredReports,
    inspections: filteredInspections,
  };
}
