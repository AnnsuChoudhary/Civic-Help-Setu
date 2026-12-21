/**
 * Pure Domain Service for Indian PCC for Overseas Use Workflow (#3947)
 *
 * Responsibilities:
 * - Country-pair routing with explicit unknown, conflicting_source, stale, and unsupported handling
 * - Explicit separation of Indian central, Indian state, destination law, and private-provider rules
 * - Source freshness checks, version history access, and stale-content warnings
 * - Address history validation (date order, gaps, overlaps) without storing sensitive IDs
 * - Local sensitive-data detection (blocks/warns on passwords, OTPs, Aadhaar, PAN, passport numbers)
 * - Workflow finite state machine transitions
 * - Retention-aware local save/resume (sessionStorage / localStorage) with safe clearing
 * - Sanitized checklist & timeline exports + consent-gated shareable summary
 */

import {
  APPLICANT_LOCATIONS,
  APPOINTMENT_READINESS_ITEMS,
  AUTHENTICATION_PATHWAYS,
  COUNTRY_PAIR_MAP,
  DISCLAIMER_STATEMENTS,
  EXPIRING_SOON_DAYS,
  JURISDICTION_LAYERS,
  JURISDICTION_LAYER_META,
  PCC_PURPOSES,
  PCC_SOURCES,
  PCC_SOURCE_MAP,
  RETENTION_OPTIONS,
  RULE_CONFIDENCE_STATES,
  SCHEMA_VERSION,
  SOURCE_FRESHNESS_STATES,
  STALE_SOURCE_MAX_AGE_DAYS,
  STATUS_INTERPRETATION_GUIDE,
  WORKFLOW_STATES,
  WORKFLOW_TRANSITIONS,
} from './__fixtures__/index.js'

export const STORAGE_KEY = 'civic_help_setu_pcc_3947_draft_v1'

const DAY_MS = 24 * 60 * 60 * 1000

const SENSITIVE_PATTERNS = Object.freeze([
  { id: 'password_keyword', label: 'password/login credential', regex: /\b(password|passwd|pwd|passcode|pin)\b/i },
  { id: 'otp_keyword', label: 'OTP / verification code', regex: /\b(otp|one[- ]time password|verification code)\b/i },
  { id: 'aadhaar_number', label: '12-digit number (possible Aadhaar)', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan_number', label: 'PAN-like identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { id: 'passport_number', label: 'possible Indian passport number', regex: /\b[A-Z]\d{7}\b/i },
])

/**
 * Validate that an external URL uses https:// before rendering as a link.
 */
export function isSafeHttpsUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Parse a YYYY-MM-DD date string strictly into a UTC midnight Date, or null if invalid.
 */
export function parseIsoDate(value) {
  if (typeof value !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

/**
 * Evaluate how fresh a single source citation is relative to a reference date.
 */
export function evaluateSourceFreshness(source, referenceDate = new Date()) {
  if (!source || !source.lastVerifiedDate) {
    return {
      sourceId: source?.id ?? null,
      state: SOURCE_FRESHNESS_STATES.UNKNOWN,
      ageDays: null,
      warning: 'Verification date is missing. Confirm directly with the official authority.',
    }
  }
  const verified = parseIsoDate(source.lastVerifiedDate)
  const ref =
    referenceDate instanceof Date
      ? new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()))
      : parseIsoDate(referenceDate)

  if (!verified || !ref) {
    return {
      sourceId: source.id,
      state: SOURCE_FRESHNESS_STATES.UNKNOWN,
      ageDays: null,
      warning: 'Invalid verification date format. Treat as unverified until reviewed.',
    }
  }

  const ageDays = Math.floor((ref.getTime() - verified.getTime()) / DAY_MS)
  if (ageDays < 0) {
    return {
      sourceId: source.id,
      state: SOURCE_FRESHNESS_STATES.UNKNOWN,
      ageDays,
      warning: 'Verification date is in the future. Reviewer check required.',
    }
  }
  if (ageDays > STALE_SOURCE_MAX_AGE_DAYS) {
    return {
      sourceId: source.id,
      state: SOURCE_FRESHNESS_STATES.STALE,
      ageDays,
      warning: `Source was last verified ${ageDays} days ago (exceeds ${STALE_SOURCE_MAX_AGE_DAYS}-day threshold). Re-verify on the official portal.`,
    }
  }
  if (ageDays >= EXPIRING_SOON_DAYS) {
    return {
      sourceId: source.id,
      state: SOURCE_FRESHNESS_STATES.EXPIRING_SOON,
      ageDays,
      warning: `Source was last verified ${ageDays} days ago and is approaching re-verification.`,
    }
  }
  return {
    sourceId: source.id,
    state: SOURCE_FRESHNESS_STATES.FRESH,
    ageDays,
    warning: null,
  }
}

/**
 * Detect conflicting sources sharing the same conflictGroup.
 */
export function detectSourceConflicts(sources = []) {
  const groups = new Map()
  for (const source of sources) {
    if (!source || !source.conflictGroup) continue
    const list = groups.get(source.conflictGroup) ?? []
    list.push(source)
    groups.set(source.conflictGroup, list)
  }
  const conflicts = []
  for (const [conflictGroup, members] of groups.entries()) {
    if (members.length >= 2) {
      conflicts.push({
        conflictGroup,
        sourceIds: members.map((m) => m.id),
        summaries: members.map((m) => ({
          id: m.id,
          title: m.title,
          issuingAuthority: m.issuingAuthority,
          canonicalUrl: m.canonicalUrl,
          conflictSummary: m.conflictSummary,
          lastVerifiedDate: m.lastVerifiedDate,
        })),
      })
    }
  }
  return conflicts
}

/**
 * Group an array of source objects into the 4 required jurisdiction layers.
 */
export function groupSourcesByLayer(sources = []) {
  const grouped = {
    [JURISDICTION_LAYERS.INDIAN_CENTRAL]: [],
    [JURISDICTION_LAYERS.INDIAN_STATE]: [],
    [JURISDICTION_LAYERS.DESTINATION_LAW]: [],
    [JURISDICTION_LAYERS.PRIVATE_PROVIDER]: [],
  }
  for (const source of sources) {
    if (source && grouped[source.jurisdictionLayer]) {
      grouped[source.jurisdictionLayer].push(source)
    }
  }
  return grouped
}

/**
 * Resolve a country-pair + purpose + applicant location into scoped guidance.
 * Never fabricates rules for unsupported destinations or unknown inputs.
 */
export function resolvePccGuidance({
  destinationCode,
  purpose = 'immigration',
  applicantLocation = 'india',
  referenceDate = new Date(),
} = {}) {
  const normalizedCode = typeof destinationCode === 'string' ? destinationCode.trim().toUpperCase() : ''
  const validPurpose = PCC_PURPOSES.some((p) => p.id === purpose) ? purpose : 'other'
  const validLocation = APPLICANT_LOCATIONS.some((l) => l.id === applicantLocation)
    ? applicantLocation
    : 'india'

  const locationMeta = APPLICANT_LOCATIONS.find((l) => l.id === validLocation)
  const purposeMeta = PCC_PURPOSES.find((p) => p.id === validPurpose)

  const baselineSources = [
    PCC_SOURCE_MAP.src_mea_psp,
    PCC_SOURCE_MAP.src_mea_missions,
    PCC_SOURCE_MAP.src_mea_apostille,
    PCC_SOURCE_MAP.src_state_police_general,
    PCC_SOURCE_MAP.src_private_outsourcing_policy,
  ].filter(Boolean)

  if (!normalizedCode) {
    return {
      status: 'empty',
      confidenceState: RULE_CONFIDENCE_STATES.UNKNOWN,
      supported: false,
      pairKey: null,
      destinationCode: '',
      destinationName: '',
      purpose: validPurpose,
      purposeLabel: purposeMeta.label,
      applicantLocation: validLocation,
      applicationChannel: locationMeta.channelLabel,
      guidance: null,
      sources: baselineSources,
      sourcesByLayer: groupSourcesByLayer(baselineSources),
      freshnessReports: baselineSources.map((s) => evaluateSourceFreshness(s, referenceDate)),
      staleSourceIds: baselineSources
        .filter((s) => evaluateSourceFreshness(s, referenceDate).state === SOURCE_FRESHNESS_STATES.STALE)
        .map((s) => s.id),
      conflicts: [],
      disclaimers: DISCLAIMER_STATEMENTS,
      nextActionNote: 'Select a destination country and purpose to receive scoped PCC guidance.',
    }
  }

  const rule = COUNTRY_PAIR_MAP[normalizedCode]
  if (!rule) {
    const fallbackReports = baselineSources.map((s) => evaluateSourceFreshness(s, referenceDate))
    return {
      status: 'unsupported',
      confidenceState: RULE_CONFIDENCE_STATES.UNSUPPORTED,
      supported: false,
      pairKey: `IN-${normalizedCode}`,
      destinationCode: normalizedCode,
      destinationName: normalizedCode === 'XX' ? 'Other / Unlisted Country' : normalizedCode,
      purpose: validPurpose,
      purposeLabel: purposeMeta.label,
      applicantLocation: validLocation,
      applicationChannel: locationMeta.channelLabel,
      guidance: {
        authenticationPathway: AUTHENTICATION_PATHWAYS.UNKNOWN,
        authenticationSummary:
          'This destination country is not yet curated in Civic-Help-Setu. Do not assume apostille or attestation requirements. Check the official HCCH status table and the destination country’s official immigration/consular authority.',
        hagueMember: null,
        hagueNote: 'Unverified — confirm directly on the official HCCH status table.',
        purposeGuidance:
          'Obtain written instructions from the official foreign receiving authority specifying whether an Indian PCC, authentication, or certified translation is required.',
        stateProcedureNote:
          'If applying in India, State/UT police verification steps vary locally and must be confirmed directly via Passport Seva / local police.',
        privateProviderNotes: [
          'Do not rely on private agents or unofficial blogs for uncurated jurisdictions.',
        ],
        taxAndFeeNote:
          'Confirm official government fees directly on MEA and destination-country portals.',
        unknowns: [
          `Destination rules for ${normalizedCode} are not yet verified in this release.`,
          'Authentication pathway (apostille vs embassy attestation) must be verified manually.',
        ],
      },
      sources: [...baselineSources, PCC_SOURCE_MAP.src_hcch_status].filter(Boolean),
      sourcesByLayer: groupSourcesByLayer([...baselineSources, PCC_SOURCE_MAP.src_hcch_status].filter(Boolean)),
      freshnessReports: fallbackReports,
      staleSourceIds: fallbackReports
        .filter((r) => r.state === SOURCE_FRESHNESS_STATES.STALE)
        .map((r) => r.sourceId),
      conflicts: [],
      disclaimers: DISCLAIMER_STATEMENTS,
      nextActionNote:
        'Verify destination receiving requirements directly with the foreign embassy/immigration authority and the HCCH status table.',
    }
  }

  const ruleSources = rule.sourceIds.map((id) => PCC_SOURCE_MAP[id]).filter(Boolean)
  const freshnessReports = ruleSources.map((s) => evaluateSourceFreshness(s, referenceDate))
  const staleSourceIds = freshnessReports
    .filter((r) => r.state === SOURCE_FRESHNESS_STATES.STALE)
    .map((r) => r.sourceId)
  const conflicts = detectSourceConflicts(ruleSources)

  let effectiveConfidence = rule.confidenceState
  if (conflicts.length > 0) {
    effectiveConfidence = RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE
  } else if (staleSourceIds.length > 0 && effectiveConfidence === RULE_CONFIDENCE_STATES.VERIFIED) {
    effectiveConfidence = RULE_CONFIDENCE_STATES.STALE
  }

  return {
    status: conflicts.length > 0 ? 'conflicting_source' : 'supported',
    confidenceState: effectiveConfidence,
    supported: true,
    pairKey: rule.pairKey,
    destinationCode: rule.destinationCode,
    destinationName: rule.destinationName,
    purpose: validPurpose,
    purposeLabel: purposeMeta.label,
    applicantLocation: validLocation,
    applicationChannel: locationMeta.channelLabel,
    guidance: {
      hagueMember: rule.hagueMember,
      hagueNote: rule.hagueNote,
      authenticationPathway: rule.authenticationPathway,
      authenticationSummary: rule.authenticationSummary,
      receivingAuthorities: rule.receivingAuthorities,
      purposeGuidance: rule.purposeGuidance[validPurpose] ?? rule.purposeGuidance.other,
      stateProcedureNote: rule.stateProcedureNote,
      privateProviderNotes: rule.privateProviderNotes,
      taxAndFeeNote: rule.taxAndFeeNote,
      unknowns: rule.unknowns,
      translationNote: rule.translationNote,
      conflictDetails: rule.conflictDetails,
      lastReviewedDate: rule.lastReviewedDate,
    },
    sources: ruleSources,
    sourcesByLayer: groupSourcesByLayer(ruleSources),
    freshnessReports,
    staleSourceIds,
    conflicts,
    disclaimers: DISCLAIMER_STATEMENTS,
    nextActionNote:
      conflicts.length > 0
        ? 'Conflicting official nuances detected. Verify directly with the destination authority before paying for authentication.'
        : 'Confirm document specifics on the linked official portals before booking appointments or paying fees.',
  }
}

/**
 * Check if a workflow state transition is allowed by the finite state machine.
 */
export function isValidWorkflowTransition(fromState, toState) {
  if (!fromState || !toState) return false
  const allowed = WORKFLOW_TRANSITIONS[fromState]
  return Array.isArray(allowed) && allowed.includes(toState)
}

/**
 * Transition workflow state safely, returning next state and whether transition succeeded.
 */
export function transitionWorkflowState(currentState, targetState) {
  if (currentState === targetState) {
    return { ok: true, state: currentState, changed: false, error: null }
  }
  if (!isValidWorkflowTransition(currentState, targetState)) {
    return {
      ok: false,
      state: currentState,
      changed: false,
      error: `Invalid workflow transition from "${currentState}" to "${targetState}".`,
    }
  }
  return { ok: true, state: targetState, changed: true, error: null }
}

/**
 * Detect accidental entry of passwords, OTPs, Aadhaar, PAN, or passport numbers
 * in user-provided free-text fields.
 */
export function detectSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitiveData: false, findings: [] }
  }
  const findings = []
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.regex.test(text)) {
      findings.push({ id: pattern.id, label: pattern.label })
    }
  }
  return {
    hasSensitiveData: findings.length > 0,
    findings,
  }
}

/**
 * Validate chronological address history entries for gaps, overlaps, invalid dates,
 * and accidental sensitive-data entry.
 */
export function validateAddressHistory(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      valid: false,
      empty: true,
      errors: [],
      gaps: [],
      overlaps: [],
      sensitiveWarnings: [],
      sortedEntries: [],
    }
  }

  const errors = []
  const sensitiveWarnings = []
  const normalized = []

  for (const entry of entries) {
    const label = (entry.label ?? '').trim()
    const country = (entry.country ?? '').trim()
    const stateOrRegion = (entry.stateOrRegion ?? '').trim()
    const start = parseIsoDate(entry.startDate)
    const end = parseIsoDate(entry.endDate)

    const combinedText = `${label} ${stateOrRegion} ${entry.notes ?? ''}`
    const sens = detectSensitiveInput(combinedText)
    if (sens.hasSensitiveData) {
      sensitiveWarnings.push({
        entryId: entry.id,
        findings: sens.findings,
        message: `Remove sensitive data (${sens.findings.map((f) => f.label).join(', ')}) from "${label || 'address entry'}".`,
      })
    }

    if (!label) {
      errors.push({ entryId: entry.id, message: 'Provide a short non-sensitive label (e.g., "Pune apartment").' })
    }
    if (!country) {
      errors.push({ entryId: entry.id, message: `Select or enter a country for "${label || 'address entry'}".` })
    }
    if (!start || !end) {
      errors.push({ entryId: entry.id, message: `Provide valid start and end dates (YYYY-MM-DD) for "${label || 'address entry'}".` })
      continue
    }
    if (end.getTime() < start.getTime()) {
      errors.push({ entryId: entry.id, message: `End date cannot precede start date for "${label || 'address entry'}".` })
      continue
    }

    normalized.push({
      id: entry.id,
      label: label || 'Unnamed period',
      country,
      stateOrRegion,
      startDate: entry.startDate,
      endDate: entry.endDate,
      startMs: start.getTime(),
      endMs: end.getTime(),
    })
  }

  const sortedEntries = [...normalized].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs)
  const gaps = []
  const overlaps = []

  for (let i = 1; i < sortedEntries.length; i += 1) {
    const prev = sortedEntries[i - 1]
    const curr = sortedEntries[i]
    const diffDays = Math.floor((curr.startMs - prev.endMs) / DAY_MS)
    if (diffDays > 1) {
      gaps.push({
        fromDate: prev.endDate,
        toDate: curr.startDate,
        gapDays: diffDays - 1,
        message: `${diffDays - 1}-day gap between "${prev.label}" (ended ${prev.endDate}) and "${curr.label}" (started ${curr.startDate}).`,
      })
    } else if (diffDays < 0) {
      overlaps.push({
        firstLabel: prev.label,
        secondLabel: curr.label,
        overlapDays: Math.abs(diffDays) + 1,
        message: `Date overlap (${Math.abs(diffDays) + 1} day(s)) between "${prev.label}" and "${curr.label}". Confirm whether concurrent addresses are expected.`,
      })
    }
  }

  return {
    valid: errors.length === 0 && gaps.length === 0 && sensitiveWarnings.length === 0,
    empty: false,
    errors,
    gaps,
    overlaps,
    sensitiveWarnings,
    sortedEntries,
  }
}

/**
 * Match a portal status ID to plain-language interpretation (defaults to explicit unknown).
 */
export function interpretPccStatus(statusId) {
  const match = STATUS_INTERPRETATION_GUIDE.find((s) => s.id === statusId)
  if (!match) {
    return STATUS_INTERPRETATION_GUIDE.find((s) => s.id === 'status_unknown')
  }
  return match
}

/**
 * Create a clean default draft object.
 */
export function createDefaultDraft() {
  return {
    schemaVersion: SCHEMA_VERSION,
    workflowState: WORKFLOW_STATES.SELECT_SCOPE,
    destinationCode: '',
    purpose: 'immigration',
    applicantLocation: 'india',
    checkedItems: {},
    selectedStatusId: 'status_submitted',
    addressEntries: [],
    retentionId: '7_days',
    consentToShare: false,
    savedAt: null,
    expiresAt: null,
  }
}

function getStorageBackend(retentionId, storageOverride) {
  if (storageOverride) return storageOverride
  if (typeof window === 'undefined') return null
  return retentionId === 'session_only' ? window.sessionStorage : window.localStorage
}

/**
 * Save draft locally with retention TTL and sensitive-data guard.
 */
export function saveWorkflowDraft(draft, { storageOverride = null, now = new Date() } = {}) {
  const retention = RETENTION_OPTIONS.find((r) => r.id === draft.retentionId) ?? RETENTION_OPTIONS[1]
  const backend = getStorageBackend(retention.id, storageOverride)
  if (!backend) {
    return { ok: false, error: 'Browser storage is unavailable in this environment.' }
  }

  // Never persist drafts containing detected sensitive patterns
  const validation = validateAddressHistory(draft.addressEntries ?? [])
  if (validation.sensitiveWarnings.length > 0) {
    return {
      ok: false,
      error: 'Blocked save: remove detected sensitive details (passwords, OTPs, Aadhaar/PAN/passport numbers) first.',
    }
  }

  const savedAt = now.toISOString()
  const expiresAt =
    retention.days > 0 ? new Date(now.getTime() + retention.days * DAY_MS).toISOString() : null

  const record = {
    schemaVersion: SCHEMA_VERSION,
    workflowState: draft.workflowState ?? WORKFLOW_STATES.SELECT_SCOPE,
    destinationCode: draft.destinationCode ?? '',
    purpose: draft.purpose ?? 'immigration',
    applicantLocation: draft.applicantLocation ?? 'india',
    checkedItems: { ...(draft.checkedItems ?? {}) },
    selectedStatusId: draft.selectedStatusId ?? 'status_submitted',
    addressEntries: (draft.addressEntries ?? []).map((e) => ({
      id: e.id,
      label: e.label ?? '',
      country: e.country ?? '',
      stateOrRegion: e.stateOrRegion ?? '',
      startDate: e.startDate ?? '',
      endDate: e.endDate ?? '',
    })),
    retentionId: retention.id,
    consentToShare: Boolean(draft.consentToShare),
    savedAt,
    expiresAt,
  }

  try {
    backend.setItem(STORAGE_KEY, JSON.stringify(record))
    return { ok: true, savedAt, expiresAt, retentionId: retention.id }
  } catch {
    return { ok: false, error: 'Unable to save locally (storage quota exceeded or blocked).' }
  }
}

/**
 * Load draft from storage, enforcing schema version and TTL expiration.
 */
export function loadWorkflowDraft({ storageOverride = null, now = new Date() } = {}) {
  const candidates = storageOverride
    ? [storageOverride]
    : typeof window !== 'undefined'
      ? [window.sessionStorage, window.localStorage]
      : []

  for (const backend of candidates) {
    if (!backend) continue
    try {
      const raw = backend.getItem(STORAGE_KEY)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
        backend.removeItem(STORAGE_KEY)
        continue
      }
      if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() < now.getTime()) {
        backend.removeItem(STORAGE_KEY)
        return { found: false, expired: true, draft: null }
      }
      return { found: true, expired: false, draft: parsed }
    } catch {
      return { found: false, expired: false, draft: null, error: 'Saved draft was corrupted and could not be read.' }
    }
  }
  return { found: false, expired: false, draft: null }
}

/**
 * Delete saved drafts from both sessionStorage and localStorage.
 */
export function clearWorkflowDraft({ storageOverride = null } = {}) {
  if (storageOverride) {
    storageOverride.removeItem(STORAGE_KEY)
    return { ok: true }
  }
  if (typeof window !== 'undefined') {
    window.sessionStorage?.removeItem(STORAGE_KEY)
    window.localStorage?.removeItem(STORAGE_KEY)
  }
  return { ok: true }
}

/**
 * Build a sanitized checklist & timeline export payload (never includes notes,
 * credentials, IDs, or unconsented raw address labels).
 */
export function buildExportPayload({ draft, resolution, referenceDate = new Date() }) {
  const checklist = APPOINTMENT_READINESS_ITEMS.map((item) => ({
    id: item.id,
    label: item.label,
    layer: JURISDICTION_LAYER_META[item.jurisdictionLayer]?.shortLabel ?? item.jurisdictionLayer,
    required: item.required,
    completed: Boolean(draft?.checkedItems?.[item.id]),
    sourceUrl: PCC_SOURCE_MAP[item.sourceId]?.canonicalUrl ?? null,
    lastVerifiedDate: PCC_SOURCE_MAP[item.sourceId]?.lastVerifiedDate ?? null,
  }))

  const addressValidation = validateAddressHistory(draft?.addressEntries ?? [])
  const timelineSummary = addressValidation.sortedEntries.map((entry) => ({
    country: entry.country,
    stateOrRegion: entry.stateOrRegion || 'Unspecified',
    startDate: entry.startDate,
    endDate: entry.endDate,
  }))

  return {
    exportSchema: 'civic-help-setu-pcc-export-v1',
    generatedAt: referenceDate.toISOString(),
    pairKey: resolution?.pairKey ?? null,
    destination: resolution?.destinationName || 'Unselected',
    purpose: resolution?.purposeLabel ?? draft?.purpose,
    applicantLocation: draft?.applicantLocation ?? 'india',
    confidenceState: resolution?.confidenceState ?? RULE_CONFIDENCE_STATES.UNKNOWN,
    authenticationPathway: resolution?.guidance?.authenticationPathway ?? AUTHENTICATION_PATHWAYS.UNKNOWN,
    checklist,
    timelineSummary,
    timelineGapsCount: addressValidation.gaps.length,
    timelineOverlapsCount: addressValidation.overlaps.length,
    sources: (resolution?.sources ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      issuingAuthority: s.issuingAuthority,
      jurisdictionLayer: s.jurisdictionLayer,
      canonicalUrl: s.canonicalUrl,
      effectiveDate: s.effectiveDate,
      lastVerifiedDate: s.lastVerifiedDate,
      version: s.version,
    })),
    staleSourceIds: resolution?.staleSourceIds ?? [],
    disclaimers: DISCLAIMER_STATEMENTS,
  }
}

/**
 * Format a printable plain-text / Markdown timeline and checklist export.
 */
export function buildTimelineMarkdown({ draft, resolution, referenceDate = new Date() }) {
  const payload = buildExportPayload({ draft, resolution, referenceDate })
  const lines = [
    '# Indian PCC for Overseas Use — Preparation Checklist & Timeline',
    `Generated: ${payload.generatedAt.slice(0, 10)}`,
    `Route: IN -> ${payload.destination} (${payload.pairKey ?? 'unselected'})`,
    `Purpose: ${payload.purpose}`,
    `Rule Status: ${payload.confidenceState}`,
    `Authentication Pathway: ${payload.authenticationPathway}`,
    '',
    '## Readiness Checklist',
    ...payload.checklist.map((item) => `- [${item.completed ? 'x' : ' '}] ${item.label} (${item.layer})`),
    '',
    '## Non-Sensitive Address Timeline Summary',
    ...(payload.timelineSummary.length > 0
      ? payload.timelineSummary.map(
          (row) => `- ${row.startDate} to ${row.endDate}: ${row.country}${row.stateOrRegion ? ` (${row.stateOrRegion})` : ''}`
        )
      : ['- No timeline periods added.']),
    ...(payload.timelineGapsCount > 0 ? [`- Warning: ${payload.timelineGapsCount} gap(s) detected.`] : []),
    '',
    '## Official Sources Cited',
    ...payload.sources.map(
      (s) => `- ${s.title} — ${s.issuingAuthority} (Verified: ${s.lastVerifiedDate}) ${s.canonicalUrl}`
    ),
    '',
    '## Important Disclaimers',
    ...payload.disclaimers.map((d) => `- ${d}`),
  ]
  return lines.join('\n')
}

/**
 * Build a minimal consent-gated shareable summary (no address labels, no PII, no URL params).
 */
export function buildShareableSummary({ draft, resolution }) {
  if (!draft?.consentToShare) {
    return {
      ok: false,
      error: 'Explicit opt-in consent is required before generating a shareable summary.',
      summary: null,
    }
  }
  const doneCount = APPOINTMENT_READINESS_ITEMS.filter((i) => draft?.checkedItems?.[i.id]).length
  return {
    ok: true,
    error: null,
    summary: [
      `PCC Prep Summary (${resolution?.pairKey ?? 'IN-unselected'})`,
      `Purpose: ${resolution?.purposeLabel ?? draft?.purpose}`,
      `Authentication pathway: ${resolution?.guidance?.authenticationPathway ?? 'unknown'}`,
      `Checklist progress: ${doneCount}/${APPOINTMENT_READINESS_ITEMS.length}`,
      'Note: Preparation checklist only — not an official filing, approval, or legal advice.',
    ].join(' | '),
  }
}

export function getAllSources() {
  return PCC_SOURCES
}
