/**
 * Public Office Signage and Counter-Direction Clarity Reporter Service (#3621)
 *
 * Pure, dependency-free domain logic for:
 * - Resolving public building directories with visible jurisdiction, official source, and verification dates
 * - Capturing building / floor / counter / signage issue reports without collecting visitor case details
 * - Evaluating multilingual, high-contrast (including WCAG 2.1 luminance ratio), and accessible signage checks
 * - Routing privacy-minimized signage defect packets to building administration
 * - Supporting visitor record correction and full correction-status lifecycle tracking
 *
 * Guarantees:
 * - Unknown information is explicitly labelled as "Unknown" / "Not recorded"; never fabricates fees,
 *   deadlines, contacts, or legal mandates.
 * - Personal identifiers and visitor case details (names, phones, emails, Aadhaar/PAN, application/token
 *   numbers) are actively rejected by validation and never stored.
 */

import { CIVIC_OFFICES } from '../data/locationOffices.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const SCHEMA_VERSION = 1;
export const STALE_VERIFICATION_DAYS = 180;

export const SIGNAGE_ISSUE_TYPES = Object.freeze([
  {
    id: 'missing',
    label: 'Missing directional or counter signage',
    description: 'No sign exists at an entrance, lobby, corridor, stairs, lift, or counter.',
  },
  {
    id: 'contradictory',
    label: 'Contradictory or outdated directions',
    description: 'Two signs point in different directions or list conflicting counter numbers.',
  },
  {
    id: 'unreadable',
    label: 'Unreadable, faded, or low-contrast sign',
    description: 'Text is too small, faded, glared, obscured, or lacks sufficient colour contrast.',
  },
  {
    id: 'inaccessible',
    label: 'Inaccessible signage or route cues',
    description: 'Missing Braille/tactile cues, unreachable height, or missing step-free/accessible counter directions.',
  },
]);

export const FLOOR_OPTIONS = Object.freeze([
  'Ground Floor',
  'Mezzanine / Upper Ground',
  '1st Floor',
  '2nd Floor',
  '3rd Floor or Above',
  'Basement',
  'Outdoor / Compound Entrance',
  'Unknown',
]);

export const CHECK_STATUS = Object.freeze({
  PASS: 'pass',
  FAIL: 'fail',
  UNKNOWN: 'unknown',
});

export const CHECK_STATUS_LABELS = Object.freeze({
  pass: 'Present / Adequate',
  fail: 'Missing / Inadequate',
  unknown: 'Unknown / Not observed',
});

export const SIGNAGE_CHECK_GROUPS = Object.freeze([
  {
    groupId: 'multilingual',
    title: 'Multilingual signage checks',
    items: [
      { id: 'primaryOfficialScript', label: 'Primary official/state language script is shown clearly' },
      { id: 'secondaryScript', label: 'Secondary/English or common visitor language is also shown' },
      { id: 'consistentNumeralsAndLabels', label: 'Counter numbers and floor labels match across languages' },
    ],
  },
  {
    groupId: 'highContrast',
    title: 'High-contrast & legibility checks',
    items: [
      { id: 'contrastRatio', label: 'Text/arrows stand out clearly from sign background (high contrast)' },
      { id: 'legibleFontAndDistance', label: 'Font size and directional arrows are readable from corridor distance' },
      { id: 'lightingAndObstruction', label: 'Sign is well lit and not blocked by furniture, banners, or glare' },
    ],
  },
  {
    groupId: 'accessible',
    title: 'Accessible signage checks',
    items: [
      { id: 'brailleOrTactile', label: 'Braille or raised tactile lettering is provided where needed' },
      { id: 'reachableMounting', label: 'Sign height and floor space allow close inspection without barriers' },
      { id: 'stepFreePictograms', label: 'Pictograms clearly mark step-free paths (ramps, lifts, accessible counters)' },
    ],
  },
]);

export const CORRECTION_STATUSES = Object.freeze([
  'submitted',
  'routed_to_admin',
  'acknowledged',
  'correction_in_progress',
  'resolved',
  'cannot_verify',
]);

export const CORRECTION_STATUS_LABELS = Object.freeze({
  submitted: 'Submitted (Manual Admin Routing Needed)',
  routed_to_admin: 'Routed to Building Administration',
  acknowledged: 'Acknowledged by Building Admin',
  correction_in_progress: 'Signage Correction in Progress',
  resolved: 'Corrected & Verified',
  cannot_verify: 'Cannot Verify / Unconfirmed',
});

export const CORRECTION_TRANSITIONS = Object.freeze({
  submitted: ['routed_to_admin', 'acknowledged', 'cannot_verify'],
  routed_to_admin: ['acknowledged', 'correction_in_progress', 'resolved', 'cannot_verify'],
  acknowledged: ['correction_in_progress', 'resolved', 'cannot_verify'],
  correction_in_progress: ['resolved', 'cannot_verify'],
  resolved: ['routed_to_admin'],
  cannot_verify: ['routed_to_admin'],
});

export const OFFICIAL_SIGNAGE_REFERENCES = Object.freeze([
  {
    id: 'mohua-hg-2021',
    title: 'Harmonised Guidelines and Standards for Universal Accessibility in India (2021)',
    jurisdiction: 'India (National Guidance)',
    publisher: 'Ministry of Housing and Urban Affairs (MoHUA) / CPWD',
    url: 'https://cpwd.gov.in',
    verificationDate: '2026-03-01',
    note: 'Referenced for general wayfinding, high-contrast, tactile, and accessible signage concepts; specific municipal deadlines or penalties are not claimed.',
  },
  {
    id: 'depwd-sugamya',
    title: 'Department of Empowerment of Persons with Disabilities (DEPwD) Accessibility Resources',
    jurisdiction: 'India (National Guidance)',
    publisher: 'Ministry of Social Justice & Empowerment',
    url: 'https://depwd.gov.in',
    verificationDate: '2026-03-01',
    note: 'Official portal for national disability accessibility guidance. Local building compliance schedules vary by state and department and are labelled unknown unless published.',
  },
]);

export const NON_FABRICATION_NOTICE =
  'Unknown building contacts, repair deadlines, fees, and local legal mandates are labelled "Unknown" and never fabricated. This tool tracks signage clarity without collecting visitor case details.';

const VALID_ISSUE_IDS = new Set(SIGNAGE_ISSUE_TYPES.map((t) => t.id));
const VALID_CHECK_VALUES = new Set(Object.values(CHECK_STATUS));
const VALID_STATUS_SET = new Set(CORRECTION_STATUSES);

const ALL_CHECK_ITEMS = SIGNAGE_CHECK_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, groupId: group.groupId })),
);

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){10,12}\b/;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/i;
const CASE_ID_RE = /\b(?:case|application|app|token|grievance|ticket|acknowledgement|ack|receipt|file|complaint)\s*(?:no\.?|number|id|#|:)?\s*(?=[A-Z0-9-]*\d)[A-Z0-9-]{2,}/i;
const PREFIX_CASE_CODE_RE = /\b(?:SRV|APP|GRV|ACK|TKT|CASE|RTI|UID)-[A-Z0-9]{3,}\b/i;
const PERSONAL_DISCLOSURE_RE = /\b(?:my\s+name\s+is|i\s+am\s+applying\s+for|my\s+(?:ration|passport|pension|aadhaar|birth|income|caste|license|licence)\s+(?:case|application|file|card\s+no)|applicant\s+name)\b/i;

export class SignageReporterError extends Error {
  constructor(code, message, fieldErrors = {}) {
    super(message);
    this.name = 'SignageReporterError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function createDefaultChecks() {
  const checks = {};
  for (const group of SIGNAGE_CHECK_GROUPS) {
    checks[group.groupId] = {};
    for (const item of group.items) {
      checks[group.groupId][item.id] = CHECK_STATUS.UNKNOWN;
    }
  }
  return checks;
}

export function normalizeHexColor(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '';
}

function channelLuminance(c8) {
  const s = c8 / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex) {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (e.g. #111827 and #FFFFFF).
 * Returns null if either color is missing or invalid.
 */
export function computeContrastRatio(foregroundHex, backgroundHex) {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function evaluateWcagContrast(foregroundHex, backgroundHex) {
  const fg = normalizeHexColor(foregroundHex);
  const bg = normalizeHexColor(backgroundHex);
  if (!fg || !bg) {
    return {
      status: 'unknown',
      ratio: null,
      rating: 'Unknown',
      summary: 'Enter valid 3- or 6-digit hex colours to measure contrast.',
    };
  }
  const ratio = computeContrastRatio(fg, bg);
  if (ratio >= 7) {
    return {
      status: 'pass',
      ratio,
      rating: 'High contrast (AAA >= 7:1)',
      summary: `${ratio}:1 meets high-contrast signage legibility (>= 7:1).`,
    };
  }
  if (ratio >= 4.5) {
    return {
      status: 'pass',
      ratio,
      rating: 'Adequate contrast (AA >= 4.5:1)',
      summary: `${ratio}:1 meets minimum AA contrast (>= 4.5:1); 7:1+ is preferred for distant wayfinding.`,
    };
  }
  return {
    status: 'fail',
    ratio,
    rating: 'Low contrast (< 4.5:1)',
    summary: `${ratio}:1 is below the 4.5:1 legibility threshold and may be hard to read.`,
  };
}

/**
 * Detects personal identifiers or visitor case details so they are never collected or stored.
 * Returns an array of violation codes/messages.
 */
export function detectPersonalOrCaseDetails(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  if (EMAIL_RE.test(text)) findings.push('email address');
  if (AADHAAR_RE.test(text)) findings.push('12-digit ID / Aadhaar-like number');
  if (PHONE_RE.test(text)) findings.push('phone number');
  if (PAN_RE.test(text)) findings.push('PAN-like identifier');
  if (CASE_ID_RE.test(text) || PREFIX_CASE_CODE_RE.test(text)) findings.push('visitor case, token, or application number');
  if (PERSONAL_DISCLOSURE_RE.test(text)) findings.push('personal identity or case narrative');
  return findings;
}

export function isVerificationStale(verificationDate, referenceDate = new Date()) {
  if (typeof verificationDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(verificationDate)) return true;
  const parsed = Date.parse(`${verificationDate}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return true;
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate));
  if (!Number.isFinite(refMs)) return true;
  const ageDays = Math.floor((refMs - parsed) / (1000 * 60 * 60 * 24));
  return ageDays > STALE_VERIFICATION_DAYS;
}

/**
 * Builds the public-building directory from CIVIC_OFFICES, labelling missing metadata as unknown.
 */
export function buildBuildingDirectory(offices = CIVIC_OFFICES, referenceDate = new Date()) {
  return (Array.isArray(offices) ? offices : []).map((office) => {
    const audit = office.auditMetadata || {};
    const verificationDate = typeof audit.reviewDate === 'string' && audit.reviewDate.trim() ? audit.reviewDate.trim() : null;
    const sourceUrl = safeHttpUrl(audit.sourceUrl || office.contact?.portalUrl || '');
    const portalUrl = safeHttpUrl(office.contact?.portalUrl || '');
    const jurisdictionParts = [office.city, office.district, office.state].filter(Boolean);
    const jurisdiction = jurisdictionParts.length > 0 ? jurisdictionParts.join(', ') : 'Unknown jurisdiction';

    return {
      id: office.id,
      name: sanitizePlainText(office.name || 'Unnamed public office', { max: 140, multiline: false }),
      officeType: sanitizePlainText(office.type || 'Unknown building type', { max: 80, multiline: false }),
      jurisdiction,
      state: office.state || 'Unknown',
      district: office.district || 'Unknown',
      address: sanitizePlainText(office.address || '', { max: 200, multiline: false }) || 'Unknown address',
      adminOffice: {
        unitName: office.officerInCharge
          ? `Building Administration — ${sanitizePlainText(office.officerInCharge, { max: 100, multiline: false })}`
          : 'Building Administration (Desk name unknown)',
        phone: office.contact?.phone ? sanitizePlainText(office.contact.phone, { max: 40, multiline: false }) : null,
        email: office.contact?.email ? sanitizePlainText(office.contact.email, { max: 80, multiline: false }) : null,
        portalUrl: portalUrl || null,
        routingMethod: office.contact?.email || portalUrl ? 'directory_verified_desk' : 'manual_facility_desk',
      },
      officialSource: {
        verifiedBy: audit.verifiedBy ? sanitizePlainText(audit.verifiedBy, { max: 120, multiline: false }) : null,
        verificationDate,
        sourceUrl: sourceUrl || null,
        isStale: isVerificationStale(verificationDate, referenceDate),
        sourceKind: verificationDate && sourceUrl ? 'official_directory' : 'unverified_record',
      },
      signageBaseline: {
        supportedLanguages: Array.isArray(office.languageCoverage?.supportedLanguages)
          ? office.languageCoverage.supportedLanguages
          : null,
        brailleSignage:
          office.accessibility?.brailleSignage === true
            ? 'present'
            : office.accessibility?.brailleSignage === false
              ? 'absent'
              : 'unknown',
        tactilePaving:
          office.accessibility?.tactilePaving === true
            ? 'present'
            : office.accessibility?.tactilePaving === false
              ? 'absent'
              : 'unknown',
      },
    };
  });
}

export function normalizeChecks(rawChecks) {
  const normalized = createDefaultChecks();
  if (!rawChecks || typeof rawChecks !== 'object') return normalized;
  for (const group of SIGNAGE_CHECK_GROUPS) {
    const groupInput = rawChecks[group.groupId] || {};
    for (const item of group.items) {
      const value = groupInput[item.id];
      normalized[group.groupId][item.id] = VALID_CHECK_VALUES.has(value) ? value : CHECK_STATUS.UNKNOWN;
    }
  }
  return normalized;
}

export function validateSignageReport(input = {}) {
  const fieldErrors = {};
  const buildingId = sanitizePlainText(input.buildingId || '', { max: 80, multiline: false });
  const customBuildingName = sanitizePlainText(input.customBuildingName || '', { max: 120, multiline: false });
  const customJurisdiction = sanitizePlainText(input.customJurisdiction || '', { max: 120, multiline: false });
  const floor = sanitizePlainText(input.floor || '', { max: 60, multiline: false });
  const counterOrZone = sanitizePlainText(input.counterOrZone || '', { max: 80, multiline: false });
  const issueType = sanitizePlainText(input.issueType || '', { max: 40, multiline: false });
  const description = sanitizePlainText(input.description || '', { max: 400, multiline: true });
  const signLanguageObserved = sanitizePlainText(input.signLanguageObserved || '', { max: 80, multiline: false });
  const expectedLanguage = sanitizePlainText(input.expectedLanguage || '', { max: 80, multiline: false });

  if (!buildingId) {
    fieldErrors.buildingId = 'Select a public service building or choose "Other unlisted public building".';
  }
  if (buildingId === 'custom' && customBuildingName.length < 3) {
    fieldErrors.customBuildingName = 'Enter the building name (at least 3 characters) without personal case details.';
  }
  if (!floor) {
    fieldErrors.floor = 'Select the floor or area where the signage problem occurs.';
  }
  if (counterOrZone.length < 2) {
    fieldErrors.counterOrZone = 'Enter the counter, room, or corridor zone (at least 2 characters).';
  }
  if (!VALID_ISSUE_IDS.has(issueType)) {
    fieldErrors.issueType = 'Select a valid signage issue category.';
  }
  if (description.length < 10) {
    fieldErrors.description = 'Describe the signage or direction issue in 10 to 400 characters (without personal details).';
  }

  const textFieldsToCheck = [
    ['customBuildingName', customBuildingName],
    ['customJurisdiction', customJurisdiction],
    ['counterOrZone', counterOrZone],
    ['description', description],
    ['signLanguageObserved', signLanguageObserved],
    ['expectedLanguage', expectedLanguage],
  ];
  for (const [key, value] of textFieldsToCheck) {
    const violations = detectPersonalOrCaseDetails(value);
    if (violations.length > 0) {
      fieldErrors[key] = `Remove personal or visitor case details (${violations.join(', ')}). Only report signage/location facts.`;
    }
  }

  const checks = normalizeChecks(input.checks);
  const fgHex = normalizeHexColor(input.foregroundHex || '');
  const bgHex = normalizeHexColor(input.backgroundHex || '');
  if ((input.foregroundHex && !fgHex) || (input.backgroundHex && !bgHex)) {
    fieldErrors.contrastSample = 'Provide valid hex colours (such as #1F2937 and #FFFFFF) or leave both blank.';
  }
  const contrastAudit = fgHex && bgHex ? evaluateWcagContrast(fgHex, bgHex) : null;

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    sanitized: {
      buildingId,
      customBuildingName,
      customJurisdiction: customJurisdiction || 'Unknown jurisdiction',
      floor,
      counterOrZone,
      issueType,
      description,
      signLanguageObserved: signLanguageObserved || 'Unknown',
      expectedLanguage: expectedLanguage || 'Unknown',
      checks,
      contrastSample: fgHex && bgHex ? { foregroundHex: fgHex, backgroundHex: bgHex, ...contrastAudit } : null,
    },
  };
}

export function summarizeChecks(checks) {
  let pass = 0;
  let fail = 0;
  let unknown = 0;
  const failedItems = [];
  const unknownItems = [];

  for (const item of ALL_CHECK_ITEMS) {
    const status = checks?.[item.groupId]?.[item.id] || CHECK_STATUS.UNKNOWN;
    if (status === CHECK_STATUS.PASS) pass += 1;
    else if (status === CHECK_STATUS.FAIL) {
      fail += 1;
      failedItems.push({ ...item });
    } else {
      unknown += 1;
      unknownItems.push({ ...item });
    }
  }
  return { pass, fail, unknown, total: ALL_CHECK_ITEMS.length, failedItems, unknownItems };
}

export function computeSignageSeverity(report) {
  const summary = summarizeChecks(report.checks);
  const hasAccessibleFail = summary.failedItems.some((item) => item.groupId === 'accessible');
  const hasContrastFail =
    summary.failedItems.some((item) => item.groupId === 'highContrast') ||
    report.contrastSample?.status === 'fail';
  const hasMultilingualFail = summary.failedItems.some((item) => item.groupId === 'multilingual');

  if (report.issueType === 'inaccessible' || report.issueType === 'missing' || hasAccessibleFail || summary.fail >= 3) {
    return {
      priority: 'high',
      reason: 'Missing, contradictory, or inaccessible wayfinding blocks visitors from reaching the right counter.',
      failedCount: summary.fail,
      unknownCount: summary.unknown,
      dimensionsFlagged: [
        hasMultilingualFail ? 'multilingual' : null,
        hasContrastFail ? 'highContrast' : null,
        hasAccessibleFail ? 'accessible' : null,
      ].filter(Boolean),
    };
  }
  if (report.issueType === 'contradictory' || hasContrastFail || hasMultilingualFail || summary.fail >= 1) {
    return {
      priority: 'medium',
      reason: 'Conflicting, low-contrast, or single-language signage creates counter confusion.',
      failedCount: summary.fail,
      unknownCount: summary.unknown,
      dimensionsFlagged: [
        hasMultilingualFail ? 'multilingual' : null,
        hasContrastFail ? 'highContrast' : null,
        hasAccessibleFail ? 'accessible' : null,
      ].filter(Boolean),
    };
  }
  return {
    priority: 'low',
    reason: 'General signage clarity observation recorded for facility review.',
    failedCount: summary.fail,
    unknownCount: summary.unknown,
    dimensionsFlagged: [],
  };
}

export function routeSignageReportToAdmin(report, building) {
  const resolvedBuilding = building && building.id === report.buildingId ? building : null;
  const adminOffice = resolvedBuilding?.adminOffice || null;
  const hasKnownContact = Boolean(adminOffice?.email || adminOffice?.portalUrl || adminOffice?.phone);

  return {
    buildingId: report.buildingId,
    buildingName: resolvedBuilding ? resolvedBuilding.name : report.customBuildingName || 'Unlisted public building',
    jurisdiction: resolvedBuilding ? resolvedBuilding.jurisdiction : report.customJurisdiction || 'Unknown jurisdiction',
    targetUnit: adminOffice?.unitName || 'Building Administration (Unknown desk — hand-deliver or inquire at reception)',
    contactEmail: adminOffice?.email || null,
    contactPhone: adminOffice?.phone || null,
    portalUrl: adminOffice?.portalUrl || null,
    routingMode: hasKnownContact ? 'verified_admin_desk' : 'manual_desk_routing',
    verificationDate: resolvedBuilding?.officialSource?.verificationDate || null,
    officialSourceUrl: resolvedBuilding?.officialSource?.sourceUrl || null,
    isSourceStale: resolvedBuilding ? resolvedBuilding.officialSource.isStale : true,
    visitorDataIncluded: false,
    disclaimer: NON_FABRICATION_NOTICE,
  };
}

export function generateTrackingCode(randomFn = Math.random) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[Math.floor(randomFn() * alphabet.length) % alphabet.length];
  }
  return `SGN-${suffix}`;
}

export function createSignageReport(input, { building = null, now = new Date().toISOString(), idGenerator } = {}) {
  const validation = validateSignageReport(input);
  if (!validation.valid) {
    throw new SignageReporterError('validation_failed', 'Please fix the highlighted signage report fields.', validation.fieldErrors);
  }

  const data = validation.sanitized;
  const routing = routeSignageReportToAdmin(data, building);
  const severity = computeSignageSeverity(data);
  const initialStatus = routing.routingMode === 'verified_admin_desk' ? 'routed_to_admin' : 'submitted';
  const id = typeof idGenerator === 'function' ? idGenerator() : generateTrackingCode();

  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    trackingCode: id,
    ...data,
    buildingName: routing.buildingName,
    jurisdiction: routing.jurisdiction,
    severity,
    routing,
    status: initialStatus,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        at: now,
        status: initialStatus,
        actorRole: 'visitor',
        note:
          initialStatus === 'routed_to_admin'
            ? `Report prepared and routed to ${routing.targetUnit} without visitor case details.`
            : 'Report recorded; building administration contact is unknown and requires manual desk routing.',
      },
    ],
  };
}

export function correctSignageReport(existingReport, updates, { building = null, now = new Date().toISOString() } = {}) {
  if (!existingReport || typeof existingReport !== 'object') {
    throw new SignageReporterError('not_found', 'Signage report record not found.');
  }
  const mergedInput = {
    buildingId: updates.buildingId ?? existingReport.buildingId,
    customBuildingName: updates.customBuildingName ?? existingReport.customBuildingName,
    customJurisdiction: updates.customJurisdiction ?? existingReport.customJurisdiction,
    floor: updates.floor ?? existingReport.floor,
    counterOrZone: updates.counterOrZone ?? existingReport.counterOrZone,
    issueType: updates.issueType ?? existingReport.issueType,
    description: updates.description ?? existingReport.description,
    signLanguageObserved: updates.signLanguageObserved ?? existingReport.signLanguageObserved,
    expectedLanguage: updates.expectedLanguage ?? existingReport.expectedLanguage,
    checks: updates.checks ?? existingReport.checks,
    foregroundHex:
      updates.foregroundHex !== undefined ? updates.foregroundHex : existingReport.contrastSample?.foregroundHex || '',
    backgroundHex:
      updates.backgroundHex !== undefined ? updates.backgroundHex : existingReport.contrastSample?.backgroundHex || '',
  };

  const validation = validateSignageReport(mergedInput);
  if (!validation.valid) {
    throw new SignageReporterError('validation_failed', 'Corrected report details failed validation.', validation.fieldErrors);
  }

  const data = validation.sanitized;
  const routing = routeSignageReportToAdmin(data, building);
  const severity = computeSignageSeverity(data);

  return {
    ...existingReport,
    ...data,
    buildingName: routing.buildingName,
    jurisdiction: routing.jurisdiction,
    severity,
    routing,
    updatedAt: now,
    history: [
      {
        at: now,
        status: existingReport.status,
        actorRole: 'visitor',
        note: 'Visitor corrected stored signage report fields.',
      },
      ...(Array.isArray(existingReport.history) ? existingReport.history : []),
    ].slice(0, 50),
  };
}

export function transitionCorrectionStatus(
  report,
  nextStatus,
  { actorRole = 'building_admin', note = '', verificationDate = '', now = new Date().toISOString() } = {},
) {
  if (!report || !VALID_STATUS_SET.has(nextStatus)) {
    throw new SignageReporterError('invalid_status', 'Invalid correction tracking status.');
  }
  const allowedNext = CORRECTION_TRANSITIONS[report.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new SignageReporterError(
      'invalid_transition',
      `Cannot move status from "${CORRECTION_STATUS_LABELS[report.status] || report.status}" to "${CORRECTION_STATUS_LABELS[nextStatus]}".`,
    );
  }

  const cleanNote = sanitizePlainText(note || '', { max: 240, multiline: false });
  const violations = detectPersonalOrCaseDetails(cleanNote);
  if (violations.length > 0) {
    throw new SignageReporterError(
      'pii_rejected',
      `Status update note cannot include personal or case details (${violations.join(', ')}).`,
      { adminNote: 'Remove personal or case details from the status note.' },
    );
  }
  if (nextStatus === 'resolved' && cleanNote.length < 5) {
    throw new SignageReporterError(
      'note_required',
      'Provide a brief factual note describing what signage correction was completed.',
      { adminNote: 'Describe the completed signage correction (at least 5 characters).' },
    );
  }

  const cleanVerifyDate =
    typeof verificationDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(verificationDate.trim())
      ? verificationDate.trim()
      : now.slice(0, 10);

  return {
    ...report,
    status: nextStatus,
    updatedAt: now,
    correctionVerificationDate: nextStatus === 'resolved' ? cleanVerifyDate : report.correctionVerificationDate || null,
    history: [
      {
        at: now,
        status: nextStatus,
        actorRole: sanitizePlainText(actorRole, { max: 40, multiline: false }) || 'building_admin',
        note: cleanNote || `Status updated to ${CORRECTION_STATUS_LABELS[nextStatus]}.`,
      },
      ...(Array.isArray(report.history) ? report.history : []),
    ].slice(0, 50),
  };
}

export function formatAdminRoutingSummaryText(report) {
  const checksSummary = summarizeChecks(report.checks);
  const failedLabels = checksSummary.failedItems.map((i) => `- [FAIL] ${i.label}`).join('\n');
  const unknownLabels = checksSummary.unknownItems.map((i) => `- [UNKNOWN] ${i.label}`).join('\n');
  const lines = [
    `PUBLIC OFFICE SIGNAGE & COUNTER-DIRECTION REPORT (${report.trackingCode})`,
    `Status: ${CORRECTION_STATUS_LABELS[report.status] || report.status}`,
    `Priority: ${report.severity?.priority?.toUpperCase() || 'UNKNOWN'}`,
    `Building: ${report.buildingName}`,
    `Jurisdiction: ${report.jurisdiction}`,
    `Location: ${report.floor} — ${report.counterOrZone}`,
    `Issue Category: ${SIGNAGE_ISSUE_TYPES.find((t) => t.id === report.issueType)?.label || report.issueType}`,
    `Signage Description: ${report.description}`,
    `Observed Language: ${report.signLanguageObserved} | Expected Language: ${report.expectedLanguage}`,
    report.contrastSample
      ? `Measured Contrast Sample: ${report.contrastSample.foregroundHex} on ${report.contrastSample.backgroundHex} (${report.contrastSample.rating})`
      : 'Measured Contrast Sample: Not measured',
    `Target Building Administration: ${report.routing?.targetUnit || 'Unknown'}`,
    `Directory Contact: ${report.routing?.contactEmail || report.routing?.contactPhone || report.routing?.portalUrl || 'Unknown (manual routing required)'}`,
    `Directory Last Verified: ${report.routing?.verificationDate || 'Unknown'}`,
    `Official Source: ${report.routing?.officialSourceUrl || 'Unknown'}`,
    `Visitor Case Details Collected: None (privacy-minimized report)`,
    '',
    'Failed Checks:',
    failedLabels || '- None recorded',
    '',
    'Unobserved / Unknown Checks:',
    unknownLabels || '- None',
    '',
    `Note: ${NON_FABRICATION_NOTICE}`,
  ];
  return lines.join('\n');
}
