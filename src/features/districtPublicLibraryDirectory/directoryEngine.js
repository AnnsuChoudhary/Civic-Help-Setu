/**
 * @file directoryEngine.js
 * @description Pure domain logic for the District Public Library Directory (#6495):
 * source freshness/staleness evaluation, merging verified records with district
 * and department variations, filtering, membership checklist formatting,
 * privacy-safe feedback validation, duplicate detection, and plain-text slip export.
 */

import { VERIFIED_LIBRARY_FACILITIES } from '../../data/libraryFacilities.js';
import {
  CATALOG_REFERENCE_DATE,
  CATEGORY_LABELS,
  DEPARTMENT_VARIATIONS,
  DISCLAIMER_TEXT,
  FEEDBACK_CATEGORIES,
  ILLUSTRATIVE_SAMPLE_LIBRARIES,
  LIBRARY_OVERLAYS_BY_ID,
  LIBRARY_TYPE_LABELS,
} from './catalog.js';
import {
  minimizeSlipText,
  safeExternalLink,
  safeMailtoHref,
  safeShareableUrl,
  safeTelHref,
  sanitizeFeedbackDraft,
} from './privacy.js';

export const UNKNOWN_VALUE_LABEL = 'Not published in verified source — confirm with authority';

export const FORBIDDEN_LIVE_FIELDS = [
  'liveSeats',
  'availableSeats',
  'currentOccupancy',
  'waitingQueueCount',
  'booksOnShelfLive',
];

export const DEFAULT_FILTERS = {
  query: '',
  state: '',
  district: '',
  departmentType: 'all',
  libraryType: 'all',
  dataKind: 'all',
  freshness: 'all',
  accessibility: {
    wheelchair: false,
    braille: false,
    screenReader: false,
    audioBooks: false,
    accessibleRestrooms: false,
  },
  digitalOnly: false,
};

function parseIsoDateUtc(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return null;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Evaluates source provenance freshness as of `referenceDate` (YYYY-MM-DD).
 * Returns status: 'fresh' | 'aging' | 'stale' | 'overdue' | 'unavailable'.
 */
export function evaluateSourceFreshness(
  sourceUrl,
  lastVerified,
  sourceStatus = 'active',
  referenceDate = CATALOG_REFERENCE_DATE,
) {
  const safeUrl = safeExternalLink(sourceUrl);
  if (sourceStatus === 'unavailable' || !safeUrl) {
    return {
      status: 'unavailable',
      daysSince: null,
      label: 'Source Unavailable',
      warning: 'No reachable official source URL is recorded. Do not rely on unverified fees, hours, or eligibility rules.',
      isUsable: false,
    };
  }

  const verifiedDate = parseIsoDateUtc(lastVerified);
  const refDate = parseIsoDateUtc(referenceDate) || parseIsoDateUtc(CATALOG_REFERENCE_DATE);

  if (!verifiedDate || !refDate) {
    return {
      status: 'unavailable',
      daysSince: null,
      label: 'Date Missing',
      warning: 'Last-verified date is missing or invalid. Confirm current rules directly at the official portal.',
      isUsable: false,
    };
  }

  const diffDays = Math.floor((refDate.getTime() - verifiedDate.getTime()) / (1000 * 60 * 60 * 24));
  const clampedDays = Math.max(0, diffDays);

  if (clampedDays <= 90) {
    return {
      status: 'fresh',
      daysSince: clampedDays,
      label: 'Recently Verified',
      warning: '',
      isUsable: true,
    };
  }
  if (clampedDays <= 180) {
    return {
      status: 'aging',
      daysSince: clampedDays,
      label: 'Verified (Review Soon)',
      warning: '',
      isUsable: true,
    };
  }
  if (clampedDays <= 365) {
    return {
      status: 'stale',
      daysSince: clampedDays,
      label: 'Stale (>180 days)',
      warning: `Last verified ${clampedDays} days ago. Rules, fees, or opening notices may have changed — confirm on the official source.`,
      isUsable: true,
    };
  }

  return {
    status: 'overdue',
    daysSince: clampedDays,
    label: 'Audit Overdue (>365 days)',
    warning: `Last verified ${clampedDays} days ago (${lastVerified}). Treat all time-sensitive details as stale until re-verified.`,
    isUsable: true,
  };
}

function normalizeAccessibilityValue(val) {
  if (val === true) return 'available';
  if (val === false) return 'not_reported_available';
  return 'unknown';
}

function buildAuthoritySteps(record, departmentProfile) {
  const steps = [];
  steps.push({
    step: 1,
    title: 'Confirm managing authority & jurisdiction',
    detail: `This library is administered under "${record.managingAuthority}" (${departmentProfile.label}).`,
  });
  steps.push({
    step: 2,
    title: 'Review official membership rules & document list',
    detail:
      record.requiredDocuments.length > 0
        ? `Check ${record.requiredDocuments.length} listed document item(s) and confirm current eligibility criteria directly with the authority.`
        : 'Document requirements are not published in our verified source. Confirm required ID, address proof, and guarantor rules at the library desk or official portal.',
  });
  steps.push({
    step: 3,
    title: 'Verify fees, deposits & opening notices',
    detail:
      record.freshness.status === 'stale' ||
      record.freshness.status === 'overdue' ||
      record.freshness.status === 'unavailable'
        ? 'Because this source record is stale or unavailable, confirm exact fees, refundable deposits, and holiday closures before visiting.'
        : 'Verify whether fees, caution deposits, and holiday notices have been revised since the last-verified date.',
  });
  steps.push({
    step: 4,
    title: 'Submit application directly through the official channel',
    detail: record.officialFormsUrl
      ? 'Use the official portal/rules link or visit the library counter directly. Civic Help Setu does not submit applications or verify eligibility.'
      : 'Visit the library membership desk in person or contact the managing authority. Civic Help Setu does not submit applications or verify eligibility.',
  });
  return steps;
}

function normalizeRecord(raw, referenceDate) {
  const overlay = LIBRARY_OVERLAYS_BY_ID[raw.id] || {};
  const departmentType = raw.departmentType || overlay.departmentType || 'state_directorate';
  const departmentProfile =
    DEPARTMENT_VARIATIONS[departmentType] || DEPARTMENT_VARIATIONS.state_directorate;

  const audit = raw.auditMetadata || {};
  const sourceUrl = safeExternalLink(audit.sourceUrl);
  const lastVerified = audit.lastVerified || '';
  const sourceStatus = audit.sourceStatus || (sourceUrl ? 'active' : 'unavailable');
  const freshness = evaluateSourceFreshness(sourceUrl, lastVerified, sourceStatus, referenceDate);

  const contact = raw.officialContact || {};
  const portalUrl = safeExternalLink(contact.portalUrl);
  const opacUrl = safeExternalLink(contact.opacCatalogueUrl);
  const officialFormsUrl = safeExternalLink(raw.officialFormsUrl ?? overlay.officialFormsUrl ?? '');
  const statusNoticeUrl = safeExternalLink(raw.statusNoticeUrl ?? overlay.statusNoticeUrl ?? portalUrl);

  const phones = Array.isArray(contact.phone)
    ? contact.phone.map((p) => ({ value: p, href: safeTelHref(p) })).filter((p) => p.href)
    : [];
  const emailHref = safeMailtoHref(contact.email || '');

  const rawAcc = raw.accessibility || {};
  const accessibilityAudit = [
    { key: 'wheelchairAccessible', label: 'Wheelchair / Ramp Access', status: normalizeAccessibilityValue(rawAcc.wheelchairAccessible) },
    { key: 'accessibleRestrooms', label: 'Accessible Restrooms', status: normalizeAccessibilityValue(rawAcc.accessibleRestrooms) },
    { key: 'brailleSection', label: 'Braille Section', status: normalizeAccessibilityValue(rawAcc.brailleSection) },
    { key: 'screenReaderWorkstations', label: 'Screen-Reader Workstations', status: normalizeAccessibilityValue(rawAcc.screenReaderWorkstations) },
    { key: 'audioBooksAvailable', label: 'Audio Books / DAISY', status: normalizeAccessibilityValue(rawAcc.audioBooksAvailable) },
    { key: 'tactilePathways', label: 'Tactile Pathways / Signage', status: 'unknown' },
  ];

  const digitalResources = (Array.isArray(raw.digitalLearningResources) ? raw.digitalLearningResources : []).map(
    (res) => ({
      name: res.name,
      provider: res.provider || 'Official provider',
      accessType: res.accessType || 'unknown',
      url: safeExternalLink(res.url),
      description: res.description || '',
    }),
  );

  const openingNotices = (raw.openingNotices || overlay.openingNotices || []).map((notice) => ({
    title: notice.title,
    detail: notice.detail,
    effectiveDate: notice.effectiveDate || '',
    sourceUrl: safeExternalLink(notice.sourceUrl),
    status: notice.status || 'published',
  }));

  const publicResourceAvailability = raw.publicResourceAvailability || overlay.publicResourceAvailability || [
    {
      resource: 'Live Reading-Hall Seat Vacancy',
      availability: 'not_published',
      note: 'Not published via live official feed.',
    },
  ];

  const record = {
    id: raw.id,
    dataKind: raw.dataKind || 'official_reference',
    name: raw.name,
    libraryType: raw.libraryType || 'district_central_library',
    libraryTypeLabel: LIBRARY_TYPE_LABELS[raw.libraryType] || 'Public Library',
    departmentType,
    departmentProfile,
    managingAuthority: raw.managingAuthority || UNKNOWN_VALUE_LABEL,
    jurisdictionLabel: `${raw.district || 'Unknown District'}, ${raw.state || 'Unknown State'}`,
    state: raw.state || 'Unknown',
    district: raw.district || 'Unknown',
    address: raw.address || '',
    contact: {
      phones,
      email: emailHref ? contact.email : '',
      emailHref,
      portalUrl,
      opacUrl,
    },
    officialFormsUrl,
    statusNoticeUrl,
    operatingHours: {
      hours: raw.operatingHours?.hours || null,
      readingRoomHours: raw.operatingHours?.readingRoomHours || null,
      closedDays: Array.isArray(raw.operatingHours?.closedDays) ? raw.operatingHours.closedDays : [],
    },
    membershipCategories: (Array.isArray(raw.membershipCategories) ? raw.membershipCategories : []).map((m) => ({
      ...m,
      label: CATEGORY_LABELS[m.category] || m.category,
    })),
    statutoryCharges: raw.statutoryCharges || {
      isFree: null,
      feeSchedule: [],
      cautionDeposit: { amount: null, refundable: null, refundTimeline: null },
      lateFinesPerDay: null,
    },
    renewalRules: raw.renewalRules || {
      loanPeriodDays: null,
      maxRenewalsAllowed: null,
      onlineRenewalAvailable: null,
      renewalWindowDays: null,
      conditions: '',
    },
    requiredDocuments: Array.isArray(raw.requiredDocuments) ? raw.requiredDocuments : [],
    digitalLearningResources: digitalResources,
    accessibility: rawAcc,
    accessibilityAudit,
    openingNotices,
    publicResourceAvailability,
    escalationChannel: raw.escalationChannel || overlay.escalationChannel || departmentProfile.grievancePath,
    auditMetadata: {
      sourceUrl,
      effectiveDate: audit.effectiveDate || '',
      lastVerified,
      verifiedBy: audit.verifiedBy || 'Unattributed',
      sourceStatus,
    },
    freshness,
  };

  record.authoritySteps = buildAuthoritySteps(record, departmentProfile);
  return record;
}

/**
 * Merges verified repository library records with illustrative sample entries
 * demonstrating district variations, stale audits, and unavailable sources.
 */
export function buildDirectoryRecords({
  baseLibraries = VERIFIED_LIBRARY_FACILITIES,
  sampleLibraries = ILLUSTRATIVE_SAMPLE_LIBRARIES,
  referenceDate = CATALOG_REFERENCE_DATE,
} = {}) {
  const combined = [
    ...(Array.isArray(baseLibraries) ? baseLibraries : []),
    ...(Array.isArray(sampleLibraries) ? sampleLibraries : []),
  ];
  return combined.map((item) => normalizeRecord(item, referenceDate));
}

export function getFilterOptions(records = []) {
  const states = new Set();
  const districts = new Set();
  const departments = new Map();
  const libraryTypes = new Map();

  for (const r of records) {
    if (r.state) states.add(r.state);
    if (r.district) districts.add(r.district);
    departments.set(r.departmentType, r.departmentProfile.label);
    libraryTypes.set(r.libraryType, r.libraryTypeLabel);
  }

  return {
    states: Array.from(states).sort(),
    districts: Array.from(districts).sort(),
    departments: Array.from(departments.entries()).map(([id, label]) => ({ id, label })),
    libraryTypes: Array.from(libraryTypes.entries()).map(([id, label]) => ({ id, label })),
  };
}

export function filterDirectoryRecords(records = [], filters = DEFAULT_FILTERS) {
  const q = String(filters.query || '').trim().toLowerCase();
  const acc = filters.accessibility || {};

  return records.filter((r) => {
    if (filters.state && r.state !== filters.state) return false;
    if (filters.district && r.district !== filters.district) return false;
    if (filters.departmentType && filters.departmentType !== 'all' && r.departmentType !== filters.departmentType) {
      return false;
    }
    if (filters.libraryType && filters.libraryType !== 'all' && r.libraryType !== filters.libraryType) {
      return false;
    }
    if (filters.dataKind && filters.dataKind !== 'all' && r.dataKind !== filters.dataKind) {
      return false;
    }
    if (filters.freshness === 'fresh' && r.freshness.status !== 'fresh' && r.freshness.status !== 'aging') {
      return false;
    }
    if (filters.freshness === 'stale_or_overdue' && r.freshness.status !== 'stale' && r.freshness.status !== 'overdue') {
      return false;
    }
    if (filters.freshness === 'unavailable' && r.freshness.status !== 'unavailable') {
      return false;
    }
    if (filters.digitalOnly && !r.contact.opacUrl && r.digitalLearningResources.length === 0) {
      return false;
    }
    if (acc.wheelchair && r.accessibility.wheelchairAccessible !== true) return false;
    if (acc.braille && r.accessibility.brailleSection !== true) return false;
    if (acc.screenReader && r.accessibility.screenReaderWorkstations !== true) return false;
    if (acc.audioBooks && r.accessibility.audioBooksAvailable !== true) return false;
    if (acc.accessibleRestrooms && r.accessibility.accessibleRestrooms !== true) return false;

    if (q) {
      const haystack = [
        r.name,
        r.state,
        r.district,
        r.managingAuthority,
        r.departmentProfile.label,
        r.libraryTypeLabel,
        ...r.digitalLearningResources.map((d) => d.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function formatCurrencyOrUnknown(amount) {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return amount === 0 ? 'Free (₹0)' : `₹${amount}`;
  }
  return UNKNOWN_VALUE_LABEL;
}

/**
 * Checks whether an almost-identical feedback draft already exists locally.
 */
export function findDuplicateFeedback(existingEntries = [], candidate) {
  const normZone = String(candidate.locationZone || '').trim().toLowerCase();
  return existingEntries.find(
    (entry) =>
      entry.libraryId === candidate.libraryId &&
      entry.category === candidate.category &&
      String(entry.locationZone || '').trim().toLowerCase() === normZone &&
      normZone.length > 0,
  ) || null;
}

/**
 * Validates and sanitizes a structured feedback draft.
 */
export function validateFeedbackDraft(rawDraft = {}, existingEntries = []) {
  const { draft, redactions, readingHistoryDetected } = sanitizeFeedbackDraft(rawDraft);
  const errors = {};

  if (!draft.libraryId) {
    errors.libraryId = 'Please select a library (or choose "Unlisted / Custom Library").';
  }
  if (draft.libraryId === 'custom' && draft.customLibraryName.length < 3) {
    errors.customLibraryName = 'Please enter the library name (at least 3 characters).';
  }
  if (!FEEDBACK_CATEGORIES.some((c) => c.id === draft.category)) {
    errors.category = 'Please choose a valid accessibility or service issue category.';
  }
  if (draft.locationZone.length < 2) {
    errors.locationZone = 'Specify the affected area (e.g., Main entrance ramp, OPAC page, Ground-floor restroom).';
  }
  if (draft.description.length < 15) {
    errors.description = 'Describe the barrier or non-functional service in at least 15 characters.';
  }
  if (rawDraft.evidenceUrl && !draft.evidenceUrl) {
    errors.evidenceUrl = 'Reference URL must start with http:// or https:// and contain no embedded credentials.';
  }
  if (readingHistoryDetected) {
    errors.description =
      'Do not include borrowed book titles, ISBNs, or reading/borrowing history. Describe only the facility or service barrier.';
  }

  const duplicate = findDuplicateFeedback(existingEntries, draft);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitizedDraft: draft,
    redactions,
    readingHistoryDetected,
    duplicate,
  };
}

function buildLocalPreviewCode(seedString = '') {
  let hash = 0;
  for (let i = 0; i < seedString.length; i += 1) {
    hash = (hash * 31 + seedString.charCodeAt(i)) >>> 0;
  }
  const suffix = (hash % 0xffffff).toString(16).toUpperCase().padStart(6, '0');
  return `LOCAL-LIB-${suffix}`;
}

export function createFeedbackEntry(sanitizedDraft, library, nowIso = '2026-12-27T00:00:00Z') {
  const categoryObj = FEEDBACK_CATEGORIES.find((c) => c.id === sanitizedDraft.category);
  const libraryName =
    sanitizedDraft.libraryId === 'custom'
      ? sanitizedDraft.customLibraryName
      : library?.name || sanitizedDraft.libraryId;
  const jurisdictionLabel =
    sanitizedDraft.libraryId === 'custom'
      ? sanitizedDraft.customJurisdiction || 'Not specified'
      : library?.jurisdictionLabel || 'Not specified';

  const idSeed = `${sanitizedDraft.libraryId}|${sanitizedDraft.category}|${sanitizedDraft.locationZone}|${nowIso}`;
  const previewCode = buildLocalPreviewCode(idSeed);

  return {
    id: `${previewCode}-${Date.now()}`,
    previewCode,
    libraryId: sanitizedDraft.libraryId,
    libraryName,
    jurisdictionLabel,
    managingAuthority:
      sanitizedDraft.libraryId === 'custom'
        ? UNKNOWN_VALUE_LABEL
        : library?.managingAuthority || UNKNOWN_VALUE_LABEL,
    category: sanitizedDraft.category,
    categoryLabel: categoryObj?.label || sanitizedDraft.category,
    severity: sanitizedDraft.severity,
    locationZone: sanitizedDraft.locationZone,
    description: sanitizedDraft.description,
    userReferenceNote: sanitizedDraft.userReferenceNote,
    evidenceUrl: sanitizedDraft.evidenceUrlStripped || sanitizedDraft.evidenceUrl,
    observedDate: sanitizedDraft.observedDate,
    sourceUrl: safeShareableUrl(library?.auditMetadata?.sourceUrl || ''),
    sourceLastVerified: library?.auditMetadata?.lastVerified || '',
    sourceFreshnessLabel: library?.freshness?.label || 'Not verified',
    submissionStatus: 'draft_local',
    submittedToGovernment: false,
    eligibilityVerified: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Generates a plain-text, privacy-minimized authority feedback slip for copying or printing.
 * Explicitly states it is NOT an official submission receipt.
 */
export function formatFeedbackSlip(entry, library = null) {
  const lines = [
    '=== PUBLIC LIBRARY FACILITY & ACCESSIBILITY FEEDBACK DRAFT ===',
    `Local Reference (NOT an official ticket): ${entry.previewCode}`,
    `Notice: ${DISCLAIMER_TEXT}`,
    '',
    `Library: ${entry.libraryName}`,
    `Jurisdiction: ${entry.jurisdictionLabel}`,
    `Managing Authority: ${entry.managingAuthority}`,
    `Escalation Path: ${library?.escalationChannel || 'Verify official grievance channel at authority portal'}`,
    `Official Source URL: ${entry.sourceUrl || UNKNOWN_VALUE_LABEL}`,
    `Source Last Verified: ${entry.sourceLastVerified || 'Unknown'} (${entry.sourceFreshnessLabel})`,
    '',
    `Category: ${entry.categoryLabel}`,
    `Severity: ${entry.severity.toUpperCase()}`,
    `Affected Area / Zone: ${entry.locationZone}`,
    `Observed Date: ${entry.observedDate || 'Not specified'}`,
    `Description: ${entry.description}`,
  ];

  if (entry.userReferenceNote) {
    lines.push(`Non-identifying Note: ${entry.userReferenceNote}`);
  }
  if (entry.evidenceUrl) {
    lines.push(`Reference Link (query stripped): ${entry.evidenceUrl}`);
  }

  lines.push('');
  lines.push('Privacy Check: No Aadhaar, PAN, phone, email, library card ID, or reading history included.');
  lines.push('Status: LOCAL DRAFT ONLY — Submit manually via the official authority channel above.');

  return minimizeSlipText(lines.join('\n'));
}

export function buildSourceAuditRows(records = [], systemReferences = [], referenceDate = CATALOG_REFERENCE_DATE) {
  const refRows = systemReferences.map((ref) => ({
    id: `sys-${ref.id}`,
    title: ref.title,
    authority: ref.authority,
    jurisdiction: ref.jurisdiction,
    dataKind: 'official_reference',
    sourceUrl: safeExternalLink(ref.sourceUrl),
    lastVerified: ref.lastVerified,
    freshness: evaluateSourceFreshness(ref.sourceUrl, ref.lastVerified, ref.sourceStatus, referenceDate),
    note: ref.note,
  }));

  const libraryRows = records.map((rec) => ({
    id: `lib-${rec.id}`,
    title: rec.name,
    authority: rec.managingAuthority,
    jurisdiction: rec.jurisdictionLabel,
    dataKind: rec.dataKind,
    sourceUrl: rec.auditMetadata.sourceUrl,
    lastVerified: rec.auditMetadata.lastVerified,
    freshness: rec.freshness,
    note: rec.freshness.warning || 'Source URL and verification date recorded.',
  }));

  return [...refRows, ...libraryRows];
}
