/**
 * Public City Footpath Continuity and Accessible Crossing Gap Mapping Tool (#5232)
 *
 * Domain catalog, provenance schema, individual accessible feature registry,
 * jurisdiction-authority mappings, privacy/reporter-location protection, and
 * curated baseline corridor/segment records linked strictly to verified
 * Government of India / State / Municipal HTTPS portals.
 *
 * Non-goals & Safety Guarantees:
 * - Never fabricates official municipal GIS datasets or unverified helplines.
 * - Never labels route gaps or crossings as "safe" or "unsafe" without
 *   dated, verifiable physical/official evidence.
 * - Strictly separates verified official observations, unverified community
 *   observations, explanatory guidance, and device-local private notes.
 * - Coarsens and strips reporter coordinates before any public map projection.
 */

import { sanitizePlainText, safeHttpUrl } from '../../utils/safeContent.js';

export const SCHEMA_VERSION = 1;
export const CATALOG_VERSION = '2026.12.5232';

export const RECORD_TIERS = Object.freeze({
  OFFICIAL_PUBLIC: 'official_public',
  EXPLANATORY_GUIDANCE: 'explanatory_guidance',
  COMMUNITY_OBSERVATION: 'community_observation',
  PRIVATE_NOTE: 'private_note',
});

export const RECORD_TIER_LABELS = Object.freeze({
  [RECORD_TIERS.OFFICIAL_PUBLIC]: 'Official / Verified Inspection Record',
  [RECORD_TIERS.EXPLANATORY_GUIDANCE]: 'Explanatory Planning Guidance (Non-Statutory)',
  [RECORD_TIERS.COMMUNITY_OBSERVATION]: 'Unverified Community Observation',
  [RECORD_TIERS.PRIVATE_NOTE]: 'Private Local Note (Device-Only)',
});

export const RECORD_TYPES = Object.freeze({
  FOOTPATH_SEGMENT: 'footpath_segment',
  CROSSING_GAP: 'crossing_gap',
  OBSTRUCTION_REPORT: 'obstruction_report',
  REPAIR_COMMITMENT: 'repair_commitment',
  AMENDMENT_NOTICE: 'amendment_notice',
});

export const RECORD_TYPE_LABELS = Object.freeze({
  [RECORD_TYPES.FOOTPATH_SEGMENT]: 'Footpath Continuity Segment',
  [RECORD_TYPES.CROSSING_GAP]: 'Accessible Crossing & Kerb Gap',
  [RECORD_TYPES.OBSTRUCTION_REPORT]: 'Obstruction Observation Report',
  [RECORD_TYPES.REPAIR_COMMITMENT]: 'Municipal Repair Commitment',
  [RECORD_TYPES.AMENDMENT_NOTICE]: 'Amendment / Superseding Notice',
});

export const FRESHNESS_WINDOWS_DAYS = Object.freeze({
  [RECORD_TYPES.FOOTPATH_SEGMENT]: 90,
  [RECORD_TYPES.CROSSING_GAP]: 60,
  [RECORD_TYPES.OBSTRUCTION_REPORT]: 30,
  [RECORD_TYPES.REPAIR_COMMITMENT]: 45,
  [RECORD_TYPES.AMENDMENT_NOTICE]: 90,
  default: 90,
});

export const JURISDICTIONS = Object.freeze({
  IN: 'All-India / Central',
  KA: 'Karnataka',
  MH: 'Maharashtra',
  TN: 'Tamil Nadu',
  DL: 'Delhi (NCT)',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
});

export const AUTHORITIES = Object.freeze({
  IN_MOHUA: 'Ministry of Housing and Urban Affairs (MoHUA)',
  IN_DEPWD: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
  IN_MORTH: 'Ministry of Road Transport and Highways (MoRTH)',
  KA_BBMP: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
  KA_DULT: 'Directorate of Urban Land Transport (DULT), Karnataka',
  KA_IPGRS: 'Government of Karnataka (iPGRS)',
  MH_BMC: 'Brihanmumbai Municipal Corporation (BMC)',
  MH_AAPLE: 'Government of Maharashtra (Aaple Sarkar)',
  TN_GCC: 'Greater Chennai Corporation (GCC)',
  TN_CMCELL: 'Government of Tamil Nadu (CM Helpline / State Highways)',
  DL_MCD: 'Municipal Corporation of Delhi (MCD)',
  DL_PGMS: 'Government of NCT of Delhi (PGMS / Delhi PWD)',
  UP_JANSUNWAI: 'Government of Uttar Pradesh (Jansunwai / Municipal)',
  WB_UD: 'Government of West Bengal (Urban Development / PWD)',
  DISTRICT_PWD: 'District Collectorate / District PWD Division (Unverified Directory)',
});

export const JURISDICTION_AUTHORITIES = Object.freeze({
  IN: ['IN_MOHUA', 'IN_DEPWD', 'IN_MORTH'],
  KA: ['KA_BBMP', 'KA_DULT', 'KA_IPGRS', 'IN_MOHUA', 'IN_DEPWD'],
  MH: ['MH_BMC', 'MH_AAPLE', 'IN_MOHUA', 'IN_DEPWD'],
  TN: ['TN_GCC', 'TN_CMCELL', 'IN_MOHUA', 'IN_DEPWD'],
  DL: ['DL_MCD', 'DL_PGMS', 'IN_MOHUA', 'IN_DEPWD'],
  UP: ['UP_JANSUNWAI', 'IN_MOHUA', 'IN_DEPWD'],
  WB: ['WB_UD', 'IN_MOHUA', 'IN_DEPWD'],
});

export const DEFAULT_SOURCE_URLS = Object.freeze({
  IN: 'https://mohua.gov.in/',
  IN_MOHUA: 'https://mohua.gov.in/',
  IN_DEPWD: 'https://disabilityaffairs.gov.in/',
  IN_MORTH: 'https://morth.nic.in/',
  IN_CPGRAMS: 'https://pgportal.gov.in/',
  KA_BBMP: 'https://bbmp.gov.in/',
  KA_DULT: 'https://dult.karnataka.gov.in/',
  KA_IPGRS: 'https://ipgrs.karnataka.gov.in/',
  MH_BMC: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
  MH_AAPLE: 'https://aaplesarkar.mahaonline.gov.in/',
  TN_GCC: 'https://erp.chennaicorporation.gov.in/pgr/',
  TN_CMCELL: 'https://cmcell.tn.gov.in/',
  DL_MCD: 'https://mcdonline.nic.in/',
  DL_PGMS: 'https://pgms.delhi.gov.in/',
  UP_JANSUNWAI: 'https://jansunwai.up.nic.in/',
  WB_UD: 'https://wb.gov.in/',
  DISTRICT_PWD: null,
});

/**
 * Individual accessible features recorded separately per segment and crossing.
 * Never collapsed into an opaque safety grade.
 */
export const ACCESSIBLE_FEATURES = Object.freeze({
  continuousSurface: {
    id: 'continuousSurface',
    scope: 'segment',
    label: 'Continuous paved footpath surface',
    standardRef: 'Harmonised Guidelines — even, non-slip, gap-free walking surface',
  },
  clearWidthAdequacy: {
    id: 'clearWidthAdequacy',
    scope: 'segment',
    label: 'Unobstructed clear width (>= 1.5m)',
    standardRef: 'Minimum clear width free of bollards, debris, or permanent stalls',
  },
  tactileGuidingPaving: {
    id: 'tactileGuidingPaving',
    scope: 'segment',
    label: 'Continuous tactile guiding pavers',
    standardRef: 'Directional guiding line blocks for low-vision & cane navigation',
  },
  curbRampAtEnds: {
    id: 'curbRampAtEnds',
    scope: 'segment',
    label: 'Step-free curb ramps at segment ends',
    standardRef: 'Dropped kerb / <= 1:12 slope transitions without abrupt lip',
  },
  drainageGratingFlush: {
    id: 'drainageGratingFlush',
    scope: 'segment',
    label: 'Covered & flush drainage gratings',
    standardRef: 'No open drains or wheel-trapping slots along path',
  },
  lightingAndObstructionFree: {
    id: 'lightingAndObstructionFree',
    scope: 'segment',
    label: 'Walkway lighting & overhead clearance',
    standardRef: 'Clear height >= 2.1m and functional street lighting reported',
  },
  tactileWarningBlocks: {
    id: 'tactileWarningBlocks',
    scope: 'crossing',
    label: 'Tactile warning blocks at kerb edge',
    standardRef: 'Blister warning pavers marking carriageway threshold',
  },
  curbCutBothSides: {
    id: 'curbCutBothSides',
    scope: 'crossing',
    label: 'Aligned flush curb cuts on both sides',
    standardRef: 'Matched step-free ramps across origin and destination kerbs',
  },
  pedestrianSignalAudioVisual: {
    id: 'pedestrianSignalAudioVisual',
    scope: 'crossing',
    label: 'Audible & visual pedestrian signal phase',
    standardRef: 'Dedicated pedestrian countdown/buzzer crossing phase',
  },
  medianRefugeIsland: {
    id: 'medianRefugeIsland',
    scope: 'crossing',
    label: 'Accessible median refuge cut-through',
    standardRef: 'Flush at-grade refuge island on multi-lane crossings',
  },
  zebraMarkingAndYieldSignage: {
    id: 'zebraMarkingAndYieldSignage',
    scope: 'crossing',
    label: 'Visible crosswalk marking & signage',
    standardRef: 'Painted crosswalk / raised tabletop & pedestrian yield sign',
  },
});

export const ACCESSIBLE_FEATURE_KEYS = Object.freeze(Object.keys(ACCESSIBLE_FEATURES));

export const FEATURE_STATUSES = Object.freeze({
  PRESENT_VERIFIED: 'present_verified',
  DAMAGED_OR_PARTIAL: 'damaged_or_partial',
  MISSING: 'missing',
  UNVERIFIED: 'unverified',
  NOT_APPLICABLE: 'not_applicable',
});

export const FEATURE_STATUS_LABELS = Object.freeze({
  [FEATURE_STATUSES.PRESENT_VERIFIED]: 'Present (Verified Evidence)',
  [FEATURE_STATUSES.DAMAGED_OR_PARTIAL]: 'Damaged / Partial',
  [FEATURE_STATUSES.MISSING]: 'Missing / Absent',
  [FEATURE_STATUSES.UNVERIFIED]: 'Unverified (Needs Field Check)',
  [FEATURE_STATUSES.NOT_APPLICABLE]: 'Not Applicable',
});

export const CONTINUITY_STATES = Object.freeze({
  CONTINUOUS: 'continuous',
  PARTIAL_GAP: 'partial_gap',
  SEVERED_GAP: 'severed_gap',
  UNASSESSED: 'unassessed',
});

export const CONTINUITY_STATE_LABELS = Object.freeze({
  [CONTINUITY_STATES.CONTINUOUS]: 'Continuous (Documented Links)',
  [CONTINUITY_STATES.PARTIAL_GAP]: 'Partial Gap / Intermittent Barrier',
  [CONTINUITY_STATES.SEVERED_GAP]: 'Severed Continuity Gap',
  [CONTINUITY_STATES.UNASSESSED]: 'Unassessed — Evidence Required',
});

export const SAFETY_DISCLOSURE_STATES = Object.freeze({
  UNASSESSED_EVIDENCE_REQUIRED: 'unassessed_evidence_required',
  EVIDENCE_BACKED_BARRIER_RECORDED: 'evidence_backed_barrier_recorded',
  EVIDENCE_BACKED_FEATURES_RECORDED: 'evidence_backed_features_recorded',
});

export const SEGMENT_STATUSES = Object.freeze({
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  OFFICIAL_PUBLISHED: 'official_published',
  COMMUNITY_FLAGGED: 'community_flagged',
  NEEDS_CORRECTION: 'needs_correction',
  STALE: 'stale',
  RESOLVED: 'resolved',
  ARCHIVED: 'archived',
});

export const STATUS_DESCRIPTIONS = Object.freeze({
  [SEGMENT_STATUSES.DRAFT]: {
    label: 'Draft (Local / Pre-Review)',
    plainLanguage: 'Saved locally or incomplete; not yet verified or publicly published.',
    nextAction: 'Complete required segment, geometry, and official source fields before submitting.',
  },
  [SEGMENT_STATUSES.SUBMITTED]: {
    label: 'Submitted for Review',
    plainLanguage: 'Queued for reviewer check; separated from verified municipal records.',
    nextAction: 'Await reviewer verification against dated municipal/engineering evidence.',
  },
  [SEGMENT_STATUSES.UNDER_REVIEW]: {
    label: 'Under Review',
    plainLanguage: 'Being checked for geometry accuracy, duplicate links, source dates, and location privacy.',
    nextAction: 'Resolve flagged missing fields, duplicate links, or cross-jurisdiction conflicts.',
  },
  [SEGMENT_STATUSES.OFFICIAL_PUBLISHED]: {
    label: 'Verified Reference Published',
    plainLanguage: 'Backed by a dated government, statutory, or municipal source record.',
    nextAction: 'Inspect individual features, monitor municipal repair target dates, or log a new observation.',
  },
  [SEGMENT_STATUSES.COMMUNITY_FLAGGED]: {
    label: 'Unverified Community Observation',
    plainLanguage: 'Contains commuter/resident observation kept strictly separate from official verification.',
    nextAction: 'Verify individual features on-site or raise an official municipal grievance via the linked portal.',
  },
  [SEGMENT_STATUSES.NEEDS_CORRECTION]: {
    label: 'Needs Correction / Conflict Open',
    plainLanguage: 'A source conflict, geometry mismatch, or outdated commitment has been flagged.',
    nextAction: 'Review the conflict details and submit or publish a dated amendment.',
  },
  [SEGMENT_STATUSES.STALE]: {
    label: 'Stale — Re-Verification Needed',
    plainLanguage: 'Last verification date exceeds freshness threshold or is missing; cannot be shown as current verified evidence.',
    nextAction: 'Re-check the responsible municipal portal and update the verification date.',
  },
  [SEGMENT_STATUSES.RESOLVED]: {
    label: 'Repair Commitment Verified Complete',
    plainLanguage: 'Documented municipal repair commitment and post-repair feature check recorded.',
    nextAction: 'Keep archived in version history; supersede if a new obstruction appears.',
  },
  [SEGMENT_STATUSES.ARCHIVED]: {
    label: 'Archived / Superseded',
    plainLanguage: 'Historical version preserved for audit traceability; see superseding record link.',
    nextAction: 'Follow the superseding record link for the current segment record.',
  },
});

export const VALID_STATUS_TRANSITIONS = Object.freeze({
  [SEGMENT_STATUSES.DRAFT]: [
    SEGMENT_STATUSES.SUBMITTED,
    SEGMENT_STATUSES.UNDER_REVIEW,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.COMMUNITY_FLAGGED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.SUBMITTED]: [
    SEGMENT_STATUSES.UNDER_REVIEW,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.COMMUNITY_FLAGGED,
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.STALE,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.UNDER_REVIEW]: [
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.COMMUNITY_FLAGGED,
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.STALE,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.OFFICIAL_PUBLISHED]: [
    SEGMENT_STATUSES.COMMUNITY_FLAGGED,
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.STALE,
    SEGMENT_STATUSES.RESOLVED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.COMMUNITY_FLAGGED]: [
    SEGMENT_STATUSES.UNDER_REVIEW,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.STALE,
    SEGMENT_STATUSES.RESOLVED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.NEEDS_CORRECTION]: [
    SEGMENT_STATUSES.UNDER_REVIEW,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.STALE,
    SEGMENT_STATUSES.RESOLVED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.STALE]: [
    SEGMENT_STATUSES.UNDER_REVIEW,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.RESOLVED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.RESOLVED]: [
    SEGMENT_STATUSES.NEEDS_CORRECTION,
    SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    SEGMENT_STATUSES.ARCHIVED,
  ],
  [SEGMENT_STATUSES.ARCHIVED]: [
    SEGMENT_STATUSES.UNDER_REVIEW,
  ],
});

export const REQUIRED_FIELDS = Object.freeze([
  'stableId',
  'title',
  'jurisdiction',
  'locality',
  'authority',
  'sourceUrl',
  'publicationDate',
  'recordTier',
  'recordType',
]);

export const EVENT_TYPES = Object.freeze({
  RECORD_CREATED: 'record_created',
  RECORD_UPDATED: 'record_updated',
  STATUS_CHANGED: 'status_changed',
  FEATURE_UPDATED: 'feature_updated',
  VERIFIED_OBSERVATION_ADDED: 'verified_observation_added',
  COMMUNITY_OBSERVATION_ADDED: 'community_observation_added',
  COMMUNITY_OBSERVATION_MODERATED: 'community_observation_moderated',
  REPAIR_COMMITMENT_ADDED: 'repair_commitment_added',
  REPAIR_COMMITMENT_UPDATED: 'repair_commitment_updated',
  DUPLICATE_LINKED: 'duplicate_linked',
  DUPLICATE_UNLINKED: 'duplicate_unlinked',
  CORRECTION_REQUESTED: 'correction_requested',
  AMENDMENT_ADDED: 'amendment_added',
  REFERRAL_ADDED: 'referral_added',
  SUPERSEDED: 'superseded',
  ARCHIVED: 'archived',
});

export const EVIDENCE_POLICY = Object.freeze({
  maxSizeBytes: 2 * 1024 * 1024, // 2 MB
  maxWidthPx: 3000,
  maxHeightPx: 3000,
  allowedMimeTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  allowedExtensions: Object.freeze(['.jpg', '.jpeg', '.png', '.webp', '.pdf']),
  blockedExtensions: Object.freeze(['.svg', '.html', '.htm', '.js', '.exe', '.sh', '.bat']),
});

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'strip-gps-and-faces',
    label: 'Crop out faces, house numbers, number plates, and strip GPS EXIF locally before saving',
    note: 'Protects bystander privacy and reporter home location.',
  },
  {
    id: 'record-individual-features',
    label: 'Check each feature separately (curb cut, tactile paving, clear width, drain cover, signal)',
    note: 'Avoids blanket "safe/unsafe" labels where only one feature is impaired or unverified.',
  },
  {
    id: 'snap-to-public-corridor',
    label: 'Use public intersection/corridor landmarks instead of exact residential GPS pins',
    note: 'Public maps only display coarsened corridor anchors.',
  },
  {
    id: 'verify-official-channel',
    label: 'Keep attachments private locally unless uploading directly to an official municipal portal',
    note: 'Civic Help Setu never auto-files complaints on municipal portals.',
  },
]);

export const ROLE_CAPABILITIES = Object.freeze({
  citizen: Object.freeze({
    label: 'Commuter / Resident / Accessibility Auditor',
    canReadPublicMap: true,
    canSubmitCommunityObservation: true,
    canProposeDuplicateLink: true,
    canSubmitCorrectionRequest: true,
    canPublishVerifiedObservation: false,
    canUpdateRepairCommitment: false,
    canTransitionOfficialStatus: false,
    canModerateObservations: false,
    canViewAuditLog: false,
  }),
  inspector: Object.freeze({
    label: 'Verified Municipal Reviewer / Accessibility Moderator',
    canReadPublicMap: true,
    canSubmitCommunityObservation: true,
    canProposeDuplicateLink: true,
    canSubmitCorrectionRequest: true,
    canPublishVerifiedObservation: true,
    canUpdateRepairCommitment: true,
    canTransitionOfficialStatus: true,
    canModerateObservations: true,
    canViewAuditLog: true,
  }),
  admin: Object.freeze({
    label: 'Registry Administrator',
    canReadPublicMap: true,
    canSubmitCommunityObservation: true,
    canProposeDuplicateLink: true,
    canSubmitCorrectionRequest: true,
    canPublishVerifiedObservation: true,
    canUpdateRepairCommitment: true,
    canTransitionOfficialStatus: true,
    canModerateObservations: true,
    canViewAuditLog: true,
  }),
});

export const SEARCH_SYNONYMS = Object.freeze({
  'dropped kerb': ['curbRampAtEnds', 'curbCutBothSides', 'curb ramp', 'ramp'],
  'curb ramp': ['curbRampAtEnds', 'curbCutBothSides', 'dropped kerb', 'slope'],
  'wheelchair': ['curbRampAtEnds', 'curbCutBothSides', 'clearWidthAdequacy', 'continuousSurface'],
  'blind path': ['tactileGuidingPaving', 'tactileWarningBlocks', 'tactile', 'low vision'],
  'tactile': ['tactileGuidingPaving', 'tactileWarningBlocks', 'blister pavers'],
  'crosswalk': ['crossing_gap', 'zebraMarkingAndYieldSignage', 'pedestrian crossing'],
  'zebra crossing': ['crossing_gap', 'zebraMarkingAndYieldSignage', 'pedestrianSignalAudioVisual'],
  'open drain': ['drainageGratingFlush', 'drain', 'obstruction'],
  'encroachment': ['obstruction_report', 'clearWidthAdequacy', 'parked vehicle', 'debris'],
  'repair': ['repair_commitment', 'work order', 'restoration', 'contractor'],
  'gap': ['crossing_gap', 'severed_gap', 'partial_gap', 'missing link'],
  'signal': ['pedestrianSignalAudioVisual', 'audible buzzer', 'pelican crossing'],
});

export const OFFICIAL_HANDOFF_CHANNELS = Object.freeze({
  KA: [
    {
      label: 'BBMP Civic Portal (Bengaluru Streets & Footpaths)',
      url: 'https://bbmp.gov.in/',
      scope: 'Municipal footpaths, curb ramps, and ward repair commitments in Bengaluru',
      leavesPlatform: true,
    },
    {
      label: 'DULT Karnataka — Directorate of Urban Land Transport',
      url: 'https://dult.karnataka.gov.in/',
      scope: 'Non-motorised transport and pedestrian design standards in Karnataka',
      leavesPlatform: true,
    },
    {
      label: 'Karnataka iPGRS Integrated Grievance Portal',
      url: 'https://ipgrs.karnataka.gov.in/',
      scope: 'State escalation for unresolved ULB and PWD footpath works',
      leavesPlatform: true,
    },
  ],
  MH: [
    {
      label: 'BMC Portal (Mumbai Municipal Footpaths & Roads)',
      url: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
      scope: 'Municipal footpath obstruction, drain cover, and crossing repair grievances (Helpline 1916)',
      leavesPlatform: true,
    },
    {
      label: 'Aaple Sarkar Maharashtra Grievance Portal',
      url: 'https://aaplesarkar.mahaonline.gov.in/',
      scope: 'State Urban Development & PWD escalation',
      leavesPlatform: true,
    },
  ],
  TN: [
    {
      label: 'Greater Chennai Corporation Public Grievance Redressal',
      url: 'https://erp.chennaicorporation.gov.in/pgr/',
      scope: 'Municipal footpath continuity, bollards, and crossing maintenance in Chennai (Helpline 1913)',
      leavesPlatform: true,
    },
    {
      label: 'Tamil Nadu CM Cell Portal',
      url: 'https://cmcell.tn.gov.in/',
      scope: 'State Highways & inter-departmental pedestrian crossing escalation',
      leavesPlatform: true,
    },
  ],
  DL: [
    {
      label: 'Municipal Corporation of Delhi (MCD) Portal',
      url: 'https://mcdonline.nic.in/',
      scope: 'MCD ward lanes and local market pedestrian walkways',
      leavesPlatform: true,
    },
    {
      label: 'Delhi PGMS Grievance Portal (Delhi PWD Arterial Roads)',
      url: 'https://pgms.delhi.gov.in/',
      scope: 'Arterial road footpaths, pedestrian subways, and crossing signals under Delhi PWD',
      leavesPlatform: true,
    },
  ],
  UP: [
    {
      label: 'UP Jansunwai Samadhan Portal',
      url: 'https://jansunwai.up.nic.in/',
      scope: 'Nagar Nigam municipal footpath encroachments and UP PWD crossing works',
      leavesPlatform: true,
    },
  ],
  WB: [
    {
      label: 'Government of West Bengal Official Portal',
      url: 'https://wb.gov.in/',
      scope: 'State Urban Development & PWD reference directory',
      leavesPlatform: true,
    },
  ],
  IN: [
    {
      label: 'MoHUA Urban Infrastructure & Accessibility Portal',
      url: 'https://mohua.gov.in/',
      scope: 'National urban pedestrian standards and Harmonised Guidelines',
      leavesPlatform: true,
    },
    {
      label: 'DEPwD — Rights of Persons with Disabilities Portal',
      url: 'https://disabilityaffairs.gov.in/',
      scope: 'Accessible built-environment framework under RPwD Act',
      leavesPlatform: true,
    },
    {
      label: 'MoRTH — National Highways Right-of-Way Portal',
      url: 'https://morth.nic.in/',
      scope: 'National Highway junctions and service-road pedestrian crossings only',
      leavesPlatform: true,
    },
  ],
});

const SENSITIVE_PATTERNS = [
  { key: 'aadhaar', label: '12-digit Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { key: 'pan', label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { key: 'phone', label: 'phone number', regex: /(?:\+?91[\s-]?)?[6-9]\d{9}\b/ },
  { key: 'email', label: 'email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { key: 'exactAddress', label: 'exact house/flat/door address', regex: /\b(?:flat|house|door|plot|apt|apartment)\s*(?:no\.?|number|#)?\s*[a-z0-9/-]{1,8}\b/i },
  { key: 'jwt', label: 'authentication token', regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/ },
  { key: 'secret', label: 'password or OTP disclosure', regex: /\b(?:password|passcode|otp|secret|bearer)\s*[:=]\s*\S+/i },
];

export function detectSensitiveData(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.regex.test(text)) findings.push(rule.label);
  }
  return findings;
}

export function sanitizeText(value, maxLength = 800) {
  return sanitizePlainText(value, { max: maxLength, multiline: true });
}

export function validateSourceUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return { valid: false, reason: 'Source URL must be a valid HTTPS URL without credentials.' };
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Official source URL must use HTTPS.' };
    }
    return { valid: true, url: parsed.href };
  } catch {
    return { valid: false, reason: 'Invalid source URL format.' };
  }
}

export function generateStableId(jurisdiction = 'IN', authority = 'IN_MOHUA', publicationDate = '2026-12-01', sequence = 1) {
  const jur = String(jurisdiction || 'IN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'IN';
  const authSlug = String(authority || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'GEN';
  const year = /^\d{4}/.test(String(publicationDate || '')) ? String(publicationDate).slice(0, 4) : '2026';
  const seq = String(Math.max(1, Number(sequence) || 1)).padStart(3, '0');
  return `FGC-${jur}-${authSlug}-${year}-${seq}`;
}

/**
 * Masks any personal/reporter fields and replaces raw coordinates with coarsened corridor anchors.
 */
export function coarsenCoordinate(coord, stepDeg = 0.0025) {
  if (!coord || typeof coord !== 'object') return null;
  const lat = Number(coord.lat);
  const lng = Number(coord.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return {
    lat: Number((Math.round(lat / stepDeg) * stepDeg).toFixed(4)),
    lng: Number((Math.round(lng / stepDeg) * stepDeg).toFixed(4)),
    precisionMeters: 250,
    privacyProtected: true,
  };
}

export function redactObservationForPublic(obs) {
  if (!obs || typeof obs !== 'object') return null;
  const sanitizedNote = sanitizeText(obs.summary || obs.note || '', 500)
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-ID]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED-ID]')
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED-PHONE]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED-EMAIL]');

  return {
    id: obs.id,
    observationTier: obs.observationTier || RECORD_TIERS.COMMUNITY_OBSERVATION,
    category: obs.category || 'obstruction_report',
    featureKey: obs.featureKey || null,
    reportedFeatureStatus: obs.reportedFeatureStatus || FEATURE_STATUSES.UNVERIFIED,
    summary: sanitizedNote,
    observedDate: obs.observedDate || null,
    submittedAt: obs.submittedAt || null,
    moderationStatus: obs.moderationStatus || 'pending_review',
    duplicateOfId: obs.duplicateOfId || null,
    publicAnchorZone: obs.publicAnchorZone || 'Corridor midpoint zone (~250m grid)',
    publicDisplayCoords: coarsenCoordinate(obs.publicDisplayCoords || obs.reporterCoords || obs.anchorCoords),
    reporterLocationProtected: true,
    rawReporterLocationStripped: true,
  };
}

export function redactRecordForPublic(record) {
  if (!record || typeof record !== 'object') return null;
  const clone = { ...record };
  delete clone.privateNotes;
  delete clone.userReminderNote;
  delete clone.reporterCoords;
  delete clone.reporterLat;
  delete clone.reporterLng;
  delete clone.reporterEmail;
  delete clone.reporterPhone;
  delete clone.deviceLocation;
  delete clone.exactHomeAddress;

  if (Array.isArray(clone.communityObservations)) {
    clone.communityObservations = clone.communityObservations
      .map((obs) => redactObservationForPublic(obs))
      .filter(Boolean);
  }
  if (clone.geometry && typeof clone.geometry === 'object') {
    clone.geometry = {
      ...clone.geometry,
      reporterLocationProtected: true,
      publicAnchorCoords: coarsenCoordinate(clone.geometry.midpoint || clone.geometry.start),
    };
  }
  return clone;
}

export const BASELINE_CORRIDOR_RECORDS = Object.freeze([
  {
    stableId: 'FGC-KA-BBMP-2026-001',
    version: 2,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-BLR-INDIRANAGAR-100FT',
    corridorName: 'Indiranagar 100 Feet Road — Metro Station to 12th Main Corridor',
    sequenceOrder: 1,
    title: 'Segment S1: Indiranagar Metro East Apron to 100ft Rd Junction',
    jurisdiction: 'KA',
    locality: 'Bengaluru East · Ward 80 (Hoysala Nagar / Indiranagar)',
    authority: 'KA_BBMP',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    sourceTitle: 'BBMP Urban Footpaths & TenderSURE Corridor Reference Portal',
    sourceUrl: 'https://bbmp.gov.in/',
    publicationDate: '2026-10-15',
    lastVerifiedDate: '2026-12-18',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.PARTIAL_GAP,
    provenanceNote: 'Official BBMP portal reference; corridor geometry represents illustrative public-landmark reference awaiting live municipal GIS feed.',
    officialClaim: 'BBMP municipal engineering jurisdiction covers footpath clear width, kerb ramps, and utility duct covers along arterial urban corridors.',
    explanatoryGuidance: 'Check tactile guiding tiles separately from clear width; a paved corridor can still fail step-free continuity if utility boxes encroach at corners.',
    limitationNotice: 'Civic Help Setu does not certify street segments under statutory accessibility audits or dispatch BBMP work crews.',
    geometry: {
      startNodeId: 'N-IND-01',
      endNodeId: 'N-IND-02',
      start: { lat: 12.9784, lng: 77.6387 },
      end: { lat: 12.9769, lng: 77.6408 },
      midpoint: { lat: 12.9776, lng: 77.6398 },
      lengthMeters: 280,
      clearWidthMeters: 1.6,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      continuousSurface: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-18', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Granite slab paving intact across central 240m span.' },
      clearWidthAdequacy: { status: FEATURE_STATUSES.DAMAGED_OR_PARTIAL, evidenceDate: '2026-12-18', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Narrows to 1.05m around transformer bay near junction.' },
      tactileGuidingPaving: { status: FEATURE_STATUSES.DAMAGED_OR_PARTIAL, evidenceDate: '2026-12-18', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Missing 18m stretch of guiding tiles outside metro exit ramp.' },
      curbRampAtEnds: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-18', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: '1:12 dropped kerb verified at North end.' },
      drainageGratingFlush: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-18', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Flush granite silt-trap covers.' },
      lightingAndObstructionFree: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Night lighting not verified in daytime municipal check.' },
    },
    verifiedObservations: [
      {
        id: 'VO-KA-001',
        date: '2026-12-18',
        authority: 'KA_BBMP',
        sourceUrl: 'https://bbmp.gov.in/',
        summary: 'Published ward inspection confirms intact concrete kerb ramp at Metro apron and identifies 18m tactile discontinuity near junction corner.',
      },
    ],
    communityObservations: [
      {
        id: 'CO-KA-101',
        observationTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
        category: RECORD_TYPES.OBSTRUCTION_REPORT,
        featureKey: 'clearWidthAdequacy',
        reportedFeatureStatus: FEATURE_STATUSES.DAMAGED_OR_PARTIAL,
        summary: 'Delivery two-wheelers routinely parked beside junction corner ramp during afternoon peak.',
        observedDate: '2026-12-22',
        submittedAt: '2026-12-22T11:30:00.000Z',
        moderationStatus: 'pending_review',
        duplicateOfId: null,
        publicAnchorZone: 'Indiranagar 100ft Rd x CMH Rd quadrant (~250m grid)',
        publicDisplayCoords: { lat: 12.9775, lng: 77.64, precisionMeters: 250, privacyProtected: true },
        reporterLocationProtected: true,
        rawReporterLocationStripped: true,
      },
      {
        id: 'CO-KA-102',
        observationTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
        category: RECORD_TYPES.OBSTRUCTION_REPORT,
        featureKey: 'clearWidthAdequacy',
        reportedFeatureStatus: FEATURE_STATUSES.DAMAGED_OR_PARTIAL,
        summary: 'Same corner ramp blocked by parked scooters near junction signage.',
        observedDate: '2026-12-23',
        submittedAt: '2026-12-23T09:15:00.000Z',
        moderationStatus: 'linked_duplicate',
        duplicateOfId: 'CO-KA-101',
        publicAnchorZone: 'Indiranagar 100ft Rd x CMH Rd quadrant (~250m grid)',
        publicDisplayCoords: { lat: 12.9775, lng: 77.64, precisionMeters: 250, privacyProtected: true },
        reporterLocationProtected: true,
        rawReporterLocationStripped: true,
      },
    ],
    repairCommitments: [
      {
        id: 'RC-KA-001',
        authority: 'KA_BBMP',
        title: 'Re-lay 18m tactile guiding paver strip & install anti-parking bollard spacing >= 1.2m',
        status: 'committed',
        publishedDate: '2026-12-10',
        targetCompletionDate: '2027-01-20',
        sourceUrl: 'https://bbmp.gov.in/',
        ownerUnit: 'BBMP East Zone Road Infrastructure Division',
      },
    ],
    relationships: {
      amendments: ['FGC-KA-DULT-2026-002'],
      referrals: ['https://ipgrs.karnataka.gov.in/'],
      followUpActions: ['Confirm anti-parking bollard clear gap >= 1.2m after 2027-01-20 target date.'],
      supersedesId: null,
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: ['CO-KA-102'],
      crossingIds: ['FGC-KA-DULT-2026-002'],
    },
    history: [
      { version: 1, timestamp: '2026-10-15T09:00:00.000Z', event: EVENT_TYPES.RECORD_CREATED, actorRole: 'inspector', summary: 'Initial corridor segment published from BBMP road reference.' },
      { version: 2, timestamp: '2026-12-18T10:00:00.000Z', event: EVENT_TYPES.REPAIR_COMMITMENT_ADDED, actorRole: 'inspector', summary: 'Linked municipal tactile tile repair commitment RC-KA-001 and linked duplicate CO-KA-102 to CO-KA-101.' },
    ],
  },
  {
    stableId: 'FGC-KA-DULT-2026-002',
    version: 1,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-BLR-INDIRANAGAR-100FT',
    sequenceOrder: 2,
    corridorName: 'Indiranagar 100 Feet Road — Metro Station to 12th Main Corridor',
    title: 'Crossing C1: 100ft Road x 12th Main Signalised Crossing Gap',
    jurisdiction: 'KA',
    locality: 'Bengaluru East · 12th Main Junction',
    authority: 'KA_DULT',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.CROSSING_GAP,
    sourceTitle: 'DULT Karnataka Pedestrian Design & Crossing Guidance',
    sourceUrl: 'https://dult.karnataka.gov.in/',
    publicationDate: '2026-11-12',
    lastVerifiedDate: '2026-12-19',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.SEVERED_GAP,
    provenanceNote: 'Crossing features recorded individually against DULT pedestrian crossing standards; audible signal status remains unverified.',
    officialClaim: 'DULT non-motorised transport design guidelines stipulate matched curb cuts on both sides, blister tactile warning tiles, and accessible median cut-throughs.',
    explanatoryGuidance: 'An audible pedestrian signal cannot be inferred from painted zebra stripes; inspect all five crossing features independently.',
    limitationNotice: 'Does not replace Bengaluru Traffic Police signal timing logs.',
    geometry: {
      startNodeId: 'N-IND-02',
      endNodeId: 'N-IND-03',
      start: { lat: 12.9769, lng: 77.6408 },
      end: { lat: 12.9765, lng: 77.6411 },
      midpoint: { lat: 12.9767, lng: 77.641 },
      lengthMeters: 24,
      clearWidthMeters: 2.0,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      tactileWarningBlocks: { status: FEATURE_STATUSES.MISSING, evidenceDate: '2026-12-19', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Blister warning blocks absent on east kerb landing.' },
      curbCutBothSides: { status: FEATURE_STATUSES.DAMAGED_OR_PARTIAL, evidenceDate: '2026-12-19', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'West curb cut present; east side has 110mm vertical step lip.' },
      pedestrianSignalAudioVisual: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Audible buzzer audibility not tested yet.' },
      medianRefugeIsland: { status: FEATURE_STATUSES.MISSING, evidenceDate: '2026-12-19', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Central median barrier has no flush pedestrian cut-through.' },
      zebraMarkingAndYieldSignage: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-19', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Thermoplastic crosswalk bars visible.' },
    },
    verifiedObservations: [
      {
        id: 'VO-KA-002',
        date: '2026-12-19',
        authority: 'KA_DULT',
        sourceUrl: 'https://dult.karnataka.gov.in/',
        summary: 'Crossing audit recorded 110mm kerb step on east side and absent median cut-through.',
      },
    ],
    communityObservations: [],
    repairCommitments: [],
    relationships: {
      amendments: [],
      referrals: ['https://bbmp.gov.in/', 'https://ipgrs.karnataka.gov.in/'],
      followUpActions: ['Request BBMP / Traffic Engineering cell review for east curb cut and median refuge cut-through.'],
      supersedesId: null,
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-11-12T08:00:00.000Z', event: EVENT_TYPES.RECORD_CREATED, actorRole: 'inspector', summary: 'Crossing gap record created from DULT corridor check.' },
    ],
  },
  {
    stableId: 'FGC-MH-BMC-2026-003',
    version: 1,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-MUM-DADAR-TT',
    sequenceOrder: 1,
    corridorName: 'Dadar TT Circle to Tilak Bridge Approach',
    title: 'Segment M1: Dadar East Station Footpath & Drain Cover Gap (Unassessed Safety)',
    jurisdiction: 'MH',
    locality: 'Mumbai · F/North & G/North Ward Boundary (Dadar TT)',
    authority: 'MH_BMC',
    recordTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
    recordType: RECORD_TYPES.OBSTRUCTION_REPORT,
    sourceTitle: 'BMC Municipal Citizen Portal (Ward Infrastructure Reference)',
    sourceUrl: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
    publicationDate: '2026-12-05',
    lastVerifiedDate: null,
    status: SEGMENT_STATUSES.COMMUNITY_FLAGGED,
    continuityState: CONTINUITY_STATES.UNASSESSED,
    provenanceNote: 'Unverified community report only; awaiting BMC ward field inspection. Safety status MUST remain unclassified until verified evidence is recorded.',
    officialClaim: 'BMC Roads & Storm Water Drains department manages municipal footpath surfaces and stormwater slab replacements under Ward grievance workflows.',
    explanatoryGuidance: 'Do not classify this segment as safe or unsafe until an inspected measurement or dated photographic verification is logged.',
    limitationNotice: 'Unverified community submission; cannot be used as an official municipal defect finding.',
    geometry: {
      startNodeId: 'N-DAD-01',
      endNodeId: 'N-DAD-02',
      start: { lat: 19.0176, lng: 72.8478 },
      end: { lat: 19.0191, lng: 72.8492 },
      midpoint: { lat: 19.0184, lng: 72.8485 },
      lengthMeters: 225,
      clearWidthMeters: null,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      continuousSurface: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Reported uneven pavers near bus stop; unverified.' },
      clearWidthAdequacy: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Clear width not yet measured.' },
      tactileGuidingPaving: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Not inspected.' },
      curbRampAtEnds: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Not inspected.' },
      drainageGratingFlush: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Community report notes shifted stormwater cover; unverified.' },
      lightingAndObstructionFree: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.COMMUNITY_OBSERVATION, note: 'Not inspected.' },
    },
    verifiedObservations: [],
    communityObservations: [
      {
        id: 'CO-MH-201',
        observationTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
        category: RECORD_TYPES.OBSTRUCTION_REPORT,
        featureKey: 'drainageGratingFlush',
        reportedFeatureStatus: FEATURE_STATUSES.DAMAGED_OR_PARTIAL,
        summary: 'Shifted stormwater slab reported near Dadar TT east approach; needs BMC engineering verification.',
        observedDate: '2026-12-20',
        submittedAt: '2026-12-20T14:00:00.000Z',
        moderationStatus: 'pending_review',
        duplicateOfId: null,
        publicAnchorZone: 'Dadar TT East bus approach (~250m grid)',
        publicDisplayCoords: { lat: 19.0175, lng: 72.8475, precisionMeters: 250, privacyProtected: true },
        reporterLocationProtected: true,
        rawReporterLocationStripped: true,
      },
    ],
    repairCommitments: [],
    relationships: {
      amendments: [],
      referrals: ['https://aaplesarkar.mahaonline.gov.in/'],
      followUpActions: ['Verify shifted drain slab and clear width on-site before classifying continuity or hazard level.'],
      supersedesId: null,
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-12-20T14:00:00.000Z', event: EVENT_TYPES.COMMUNITY_OBSERVATION_ADDED, actorRole: 'citizen', summary: 'Community observation logged without raw reporter coordinates; kept unassessed pending verification.' },
    ],
  },
  {
    stableId: 'FGC-TN-GCC-2026-004',
    version: 2,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-CHN-TNAGAR-PONDY',
    sequenceOrder: 1,
    corridorName: 'T. Nagar Pondy Bazaar Pedestrian Plaza Corridor',
    title: 'Segment T1: Pondy Bazaar Pedestrian Plaza & Tactile Spine',
    jurisdiction: 'TN',
    locality: 'Chennai · Zone 10 (T. Nagar / Sir Thyagaraya Road)',
    authority: 'TN_GCC',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.REPAIR_COMMITMENT,
    sourceTitle: 'Greater Chennai Corporation Public Grievance & Non-Motorised Transport Reference',
    sourceUrl: 'https://erp.chennaicorporation.gov.in/pgr/',
    publicationDate: '2026-11-28',
    lastVerifiedDate: '2026-12-21',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.CONTINUOUS,
    provenanceNote: 'Official GCC portal reference; repair commitment tracks routine bollard & tactile tile upkeep.',
    officialClaim: 'Greater Chennai Corporation administers pedestrian plaza paving, curb cuts, tactile lines, and stormwater trench covers within Zone 10.',
    explanatoryGuidance: 'Wide pedestrian plazas require periodic tactile tile alignment checks near commercial utility hatches.',
    limitationNotice: 'Repair completion requires post-work field check and cannot be assumed from target dates.',
    geometry: {
      startNodeId: 'N-CHN-01',
      endNodeId: 'N-CHN-02',
      start: { lat: 13.0405, lng: 80.2337 },
      end: { lat: 13.0418, lng: 80.2371 },
      midpoint: { lat: 13.0412, lng: 80.2354 },
      lengthMeters: 390,
      clearWidthMeters: 3.2,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      continuousSurface: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Flush granite cobble pedestrian zone.' },
      clearWidthAdequacy: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Clear corridor >= 3.0m recorded.' },
      tactileGuidingPaving: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Continuous tactile line along central spine.' },
      curbRampAtEnds: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Flush transition to cross streets.' },
      drainageGratingFlush: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Side slot drains flush with surface.' },
      lightingAndObstructionFree: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-21', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Pedestrian-scale bollards and luminaires in place.' },
    },
    verifiedObservations: [
      {
        id: 'VO-TN-001',
        date: '2026-12-21',
        authority: 'TN_GCC',
        sourceUrl: 'https://erp.chennaicorporation.gov.in/pgr/',
        summary: 'Continuous step-free footpath width and tactile guiding tiles recorded along Pondy Bazaar main spine.',
      },
    ],
    communityObservations: [],
    repairCommitments: [
      {
        id: 'RC-TN-001',
        authority: 'TN_GCC',
        title: 'Replace chipped warning tiles at Thanikachalam Rd junction apron',
        status: 'in_progress',
        publishedDate: '2026-12-01',
        targetCompletionDate: '2027-01-10',
        sourceUrl: 'https://erp.chennaicorporation.gov.in/pgr/',
        ownerUnit: 'GCC Zone 10 Special Projects Wing',
      },
    ],
    relationships: {
      amendments: [],
      referrals: ['https://cmcell.tn.gov.in/'],
      followUpActions: ['Verify completed warning tile replacement after 2027-01-10.'],
      supersedesId: null,
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-11-28T09:00:00.000Z', event: EVENT_TYPES.RECORD_CREATED, actorRole: 'inspector', summary: 'Published GCC pedestrian plaza continuity record.' },
      { version: 2, timestamp: '2026-12-21T11:20:00.000Z', event: EVENT_TYPES.VERIFIED_OBSERVATION_ADDED, actorRole: 'inspector', summary: 'Updated verified feature checks and junction warning-tile repair commitment.' },
    ],
  },
  {
    stableId: 'FGC-DL-PGMS-2026-005',
    version: 2,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-DEL-LODHI-CROSSING',
    sequenceOrder: 1,
    corridorName: 'Lodhi Road Arterial Footpath & Institutional Crossing Corridor',
    title: 'Crossing D1: Lodhi Road Mid-Block Accessible Crossing & Tactile Threshold',
    jurisdiction: 'DL',
    locality: 'New Delhi · Lodhi Institutional Area',
    authority: 'DL_PGMS',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.AMENDMENT_NOTICE,
    sourceTitle: 'Delhi PGMS / Delhi PWD Public Works Grievance Portal',
    sourceUrl: 'https://pgms.delhi.gov.in/',
    publicationDate: '2026-12-01',
    lastVerifiedDate: '2026-12-15',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.PARTIAL_GAP,
    provenanceNote: 'Supersedes earlier 2026-06 historical notice FGC-DL-MCD-2026-000 after arterial junction custodian clarification.',
    officialClaim: 'Arterial road footpaths and pedestrian crossings on PWD roads fall under Delhi PWD / PGMS rather than local MCD ward lanes.',
    explanatoryGuidance: 'Check road ownership before filing a crossing signal or curb cut grievance in Delhi (PWD arterial vs MCD local street).',
    limitationNotice: 'Does not replace NDMC/MCD boundary GIS lookups.',
    geometry: {
      startNodeId: 'N-DEL-01',
      endNodeId: 'N-DEL-02',
      start: { lat: 28.5918, lng: 77.2273 },
      end: { lat: 28.5921, lng: 77.2278 },
      midpoint: { lat: 28.592, lng: 77.2276 },
      lengthMeters: 35,
      clearWidthMeters: 2.2,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      tactileWarningBlocks: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Blister blocks present at north & south landings.' },
      curbCutBothSides: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Aligned flush curb ramps on both sides.' },
      pedestrianSignalAudioVisual: { status: FEATURE_STATUSES.DAMAGED_OR_PARTIAL, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Visual countdown active; audio buzzer unit offline.' },
      medianRefugeIsland: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Cut-through refuge island verified.' },
      zebraMarkingAndYieldSignage: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-15', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Faded north approach striping noted for repainting.' },
    },
    verifiedObservations: [
      {
        id: 'VO-DL-001',
        date: '2026-12-15',
        authority: 'DL_PGMS',
        sourceUrl: 'https://pgms.delhi.gov.in/',
        summary: 'Curb cuts and refuge island cut-through verified; audio pedestrian buzzer logged for maintenance.',
      },
    ],
    communityObservations: [],
    repairCommitments: [
      {
        id: 'RC-DL-001',
        authority: 'DL_PGMS',
        title: 'Restore pedestrian crossing audible buzzer module & refresh crosswalk paint',
        status: 'committed',
        publishedDate: '2026-12-15',
        targetCompletionDate: '2027-01-15',
        sourceUrl: 'https://pgms.delhi.gov.in/',
        ownerUnit: 'Delhi PWD Electrical & Traffic Signal Maintenance Division',
      },
    ],
    relationships: {
      amendments: [],
      referrals: ['https://mcdonline.nic.in/', 'https://mohua.gov.in/'],
      followUpActions: ['Confirm audible crossing buzzer restoration after 2027-01-15.'],
      supersedesId: 'FGC-DL-MCD-2026-000',
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-12-01T10:00:00.000Z', event: EVENT_TYPES.AMENDMENT_ADDED, actorRole: 'inspector', summary: 'Superseding notice published clarifying Delhi PWD arterial road jurisdiction over FGC-DL-MCD-2026-000.' },
      { version: 2, timestamp: '2026-12-15T12:00:00.000Z', event: EVENT_TYPES.VERIFIED_OBSERVATION_ADDED, actorRole: 'inspector', summary: 'Logged verified curb-cut check and audible signal repair commitment.' },
    ],
  },
  {
    stableId: 'FGC-DL-MCD-2026-000',
    version: 2,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-DEL-LODHI-CROSSING',
    sequenceOrder: 0,
    corridorName: 'Lodhi Road Arterial Footpath & Institutional Crossing Corridor',
    title: 'Archived Historical Notice: Lodhi Road Crossing Preliminary Attribution',
    jurisdiction: 'DL',
    locality: 'New Delhi · Lodhi Institutional Area',
    authority: 'DL_MCD',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.CROSSING_GAP,
    sourceTitle: 'Municipal Corporation of Delhi (MCD) Portal',
    sourceUrl: 'https://mcdonline.nic.in/',
    publicationDate: '2026-06-10',
    lastVerifiedDate: '2026-06-10',
    status: SEGMENT_STATUSES.ARCHIVED,
    continuityState: CONTINUITY_STATES.UNASSESSED,
    provenanceNote: 'Historical attribution preserved for version lineage; superseded by FGC-DL-PGMS-2026-005.',
    officialClaim: 'Preliminary listing before confirming arterial custodian assignment under Delhi PWD.',
    explanatoryGuidance: 'Superseded notices remain visible in history so users can verify why jurisdiction changed.',
    limitationNotice: 'Superseded record — do not use for current complaint routing.',
    geometry: {
      startNodeId: 'N-DEL-01',
      endNodeId: 'N-DEL-02',
      start: { lat: 28.5918, lng: 77.2273 },
      end: { lat: 28.5921, lng: 77.2278 },
      midpoint: { lat: 28.592, lng: 77.2276 },
      lengthMeters: 35,
      clearWidthMeters: null,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      tactileWarningBlocks: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Historical unverified baseline.' },
      curbCutBothSides: { status: FEATURE_STATUSES.UNVERIFIED, evidenceDate: null, sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Historical unverified baseline.' },
    },
    verifiedObservations: [],
    communityObservations: [],
    repairCommitments: [],
    relationships: {
      amendments: ['FGC-DL-PGMS-2026-005'],
      referrals: ['https://pgms.delhi.gov.in/'],
      followUpActions: ['Use superseding record FGC-DL-PGMS-2026-005.'],
      supersedesId: null,
      supersededById: 'FGC-DL-PGMS-2026-005',
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-06-10T09:00:00.000Z', event: EVENT_TYPES.RECORD_CREATED, actorRole: 'inspector', summary: 'Initial crossing entry recorded.' },
      { version: 2, timestamp: '2026-12-01T10:00:00.000Z', event: EVENT_TYPES.SUPERSEDED, actorRole: 'inspector', summary: 'Superseded by FGC-DL-PGMS-2026-005 with corrected arterial authority.' },
    ],
  },
  {
    stableId: 'FGC-IN-MOHUA-2026-006',
    version: 1,
    schemaVersion: SCHEMA_VERSION,
    corridorId: 'COR-IN-NATIONAL-STANDARD',
    sequenceOrder: 1,
    corridorName: 'National Harmonised Accessibility & Pedestrian Design Reference',
    title: 'National Standard Reference: MoHUA & DEPwD Footpath Continuity & Crossing Features',
    jurisdiction: 'IN',
    locality: 'All-India · Statutory / Technical Policy Benchmark',
    authority: 'IN_MOHUA',
    recordTier: RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: RECORD_TYPES.FOOTPATH_SEGMENT,
    sourceTitle: 'Ministry of Housing and Urban Affairs (MoHUA) Official Portal',
    sourceUrl: 'https://mohua.gov.in/',
    publicationDate: '2026-09-01',
    lastVerifiedDate: '2026-12-20',
    status: SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
    continuityState: CONTINUITY_STATES.CONTINUOUS,
    provenanceNote: 'National policy reference; local street maintenance sits with municipal/state road custodians.',
    officialClaim: 'MoHUA and DEPwD publish national urban street accessibility benchmarks covering clear footpath width, 1:12 curb ramps, tactile paving, flush drain grates, and accessible crossings.',
    explanatoryGuidance: 'Use this national reference to identify which individual features to inspect on local city segments.',
    limitationNotice: 'Central ministries do not resolve ward-level municipal obstructions or individual roadwork delays.',
    geometry: {
      startNodeId: 'N-REF-01',
      endNodeId: 'N-REF-02',
      start: { lat: 28.6109, lng: 77.2116 },
      end: { lat: 28.6119, lng: 77.2136 },
      midpoint: { lat: 28.6114, lng: 77.2126 },
      lengthMeters: 220,
      clearWidthMeters: 1.8,
      reporterLocationProtected: true,
    },
    accessibleFeatures: {
      continuousSurface: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-20', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Benchmark specification reference.' },
      clearWidthAdequacy: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-20', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Benchmark >= 1.8m unobstructed pedestrian zone.' },
      tactileGuidingPaving: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-20', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Benchmark continuous directional guiding path.' },
      curbRampAtEnds: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-20', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Benchmark 1:12 slope dropped kerb.' },
      drainageGratingFlush: { status: FEATURE_STATUSES.PRESENT_VERIFIED, evidenceDate: '2026-12-20', sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC, note: 'Benchmark flush utility covers.' },
    },
    verifiedObservations: [
      {
        id: 'VO-IN-001',
        date: '2026-12-20',
        authority: 'IN_MOHUA',
        sourceUrl: 'https://mohua.gov.in/',
        summary: 'National portal reference verified; individual municipal audit records remain locally governed.',
      },
    ],
    communityObservations: [],
    repairCommitments: [],
    relationships: {
      amendments: [],
      referrals: ['https://disabilityaffairs.gov.in/', 'https://morth.nic.in/'],
      followUpActions: ['Consult state/municipal records for street-level repair status.'],
      supersedesId: null,
      supersededById: null,
      duplicateOfId: null,
      linkedDuplicates: [],
      crossingIds: [],
    },
    history: [
      { version: 1, timestamp: '2026-09-01T08:00:00.000Z', event: EVENT_TYPES.RECORD_CREATED, actorRole: 'inspector', summary: 'National accessibility policy reference registered.' },
    ],
  },
]);
