/**
 * Pure Domain Service for Overseas Indian Document Loss and Replacement
 * Action Planner (#3915).
 *
 * Responsibilities:
 * - Scenario selection (passport loss, visa stolen abroad, residence-permit loss, other)
 * - Country-pair routing with explicit unknown, conflicting_source, stale, and unsupported handling
 * - Explicit separation of Indian central, Indian Embassy, destination law, airline,
 *   employer, university, insurer, and private-provider rules
 * - Source freshness checks, version history access, and stale-content warnings
 * - Sensitive-data detection (blocks/warns on passwords, OTPs, Aadhaar, PAN, passport numbers)
 * - Workflow finite state machine transitions for document-loss replacement journeys
 * - Retention-aware local save/resume (sessionStorage / localStorage) with safe clearing
 * - Sanitized checklist & timeline exports + consent-gated shareable summary
 * - Safe error, empty, offline, unsupported-country, and conflicting-source states with clear next steps
 */

import {
  ALL_DESTINATION_OPTIONS,
  APPOINTMENT_READINESS_ITEMS,
  AUTHENTICATION_PATHWAYS,
  JURISDICTION_LAYERS,
  JURISDICTION_LAYER_META,
  PCC_SOURCES,
  PCC_SOURCE_MAP,
  RETENTION_OPTIONS,
  RULE_CONFIDENCE_STATES,
  SCENARIO_TYPES,
  SERVICE_CATEGORIES,
  SOURCE_FRESHNESS_STATES,
  STALE_SOURCE_MAX_AGE_DAYS,
  WORKFLOW_STATES,
  WORKFLOW_STEPS,
  WORKFLOW_TRANSITIONS,
} from './__fixtures__/index.js'

export const STORAGE_KEY = 'civic_help_setu_docloss_3915_draft_v1'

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
      ? new Date(
          Date.UTC(
            referenceDate.getUTCFullYear(),
            referenceDate.getUTCMonth(),
            referenceDate.getUTCDate()
          )
        )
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
 * Group an array of source objects into the 8 required jurisdiction layers.
 */
export function groupSourcesByLayer(sources = []) {
  const grouped = {
    [JURISDICTION_LAYERS.INDIAN_CENTRAL]: [],
    [JURISDICTION_LAYERS.INDIAN_EMBASY]: [],
    [JURISDICTION_LAYERS.DESTINATION_LAW]: [],
    [JURISDICTION_LAYERS.AIRLINE_POLICY]: [],
    [JURISDICTION_LAYERS.EMPLOYER_POLICY]: [],
    [JURISDICTION_LAYERS.UNIVERSITY_POLICY]: [],
    [JURISDICTION_LAYERS.INSURER_POLICY]: [],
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
 * Resolve a scenario + destination country + purpose into scoped guidance.
 * Never fabricates rules for unsupported destinations or unknown inputs.
 */
export function resolveDocumentLossGuidance({
  scenario,
  destinationCode,
  referenceDate = new Date(),
} = {}) {
  // Normalise scenario
  const validScenario =
    Object.values(SCENARIO_TYPES).includes(scenario) ? scenario : SCENARIO_TYPES.OTHER_DOCUMENT_LOSS

  // Normalise destination code
  const normalizedCode =
    typeof destinationCode === 'string' ? destinationCode.trim().toUpperCase() : ''

  if (!normalizedCode) {
    return {
      status: 'empty',
      confidenceState: RULE_CONFIDENCE_STATES.UNKNOWN,
      supported: false,
      pairKey: null,
      destinationCode: '',
      destinationName: '',
      scenario: validScenario,
      scenarioLabel: validScenario,
      guidance: null,
      sources: [],
      sourcesByLayer: {},
      freshnessReports: [],
      staleSourceIds: [],
      conflicts: [],
      disclaimers: DISCLAIMER_STATEMENTS,
      nextActionNote: 'Select a scenario and destination country to receive scoped document-loss replacement guidance.',
    }
  }

  // Look up the country-pair rule for this scenario + destination
  const rule = COUNTRY_PAIR_MAP[normalizedCode]
  if (!rule) {
    // Destination not curated for this scenario
    const fallbackReports = []
    return {
      status: 'unsupported',
      confidenceState: RULE_CONFIDENCE_STATES.UNSUPPORTED,
      supported: false,
      pairKey: `IN-${normalizedCode}`,
      destinationCode: normalizedCode,
      destinationName:
        normalizedCode === 'XX'
          ? 'Other / Unlisted Country'
          : normalizedCode === 'JP'
          ? 'Japan (not yet curated)'
          : normalizedCode === 'KR'
          ? 'South Korea (not yet curated)'
          : normalizedCode,
      scenario: validScenario,
      scenarioLabel: validScenario,
      guidance: {
        indianCentralGuidance:
          'This destination country is not yet curated for the selected scenario. Do not assume any specific Indian central rules. Check the official MEA and embassy websites for the latest guidance.',
        embassyGuidance:
          'Contact the nearest Indian Embassy or Consulate for guidance specific to your destination and scenario. They can provide emergency travel document (ETD) issuance and attestation guidance.',
        destinationLawGuidance:
          'Check the official immigration/consular authority of the destination country for document replacement requirements. Do not rely on generalised or outdated information.',
        airlinePolicyGuidance:
          'Verify the specific airline\'s policy on accepting replacement passports or emergency travel documents. Policies vary by carrier and route.',
        employerPolicyGuidance:
          'Confirm with your employer or sponsoring organisation whether they accept a replacement document or an attestation chain. Policies are company-specific.',
        universityPolicyGuidance:
          'Confirm with the educational institution whether they accept a replacement document or an attestation chain. Requirements are institution-specific.',
        insurerPolicyGuidance:
          'Confirm with your insurance provider whether they accept a police report and replacement document copy for claims. Requirements vary by policy.',
      },
      sources: [],
      sourcesByLayer: {},
      freshnessReports: fallbackReports,
      staleSourceIds: [],
      conflicts: [],
      disclaimers: DISCLAIMER_STATEMENTS,
      nextActionNote:
        'Verify destination receiving requirements directly with the foreign embassy/immigration authority and the HCCH status table.',
    }
  }

  // Rule found — build source list and freshness reports
  const ruleSources = rule.sourceIds.map((id) => PCC_SOURCE_MAP[id]).filter(Boolean)
  const freshnessReports = ruleSources.map((s) => evaluateSourceFreshness(s, referenceDate))
  const staleSourceIds = freshnessReports
    .filter((r) => r.state === SOURCE_FRESHNESS_STATES.STALE)
    .map((r) => r.sourceId)
  const conflicts = detectSourceConflicts(ruleSources)

  // Compute effective confidence state
  let effectiveConfidence = rule.confidenceState
  if (conflicts.length > 0) {
    effectiveConfidence = RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE
  } else if (
    staleSourceIds.length > 0 &&
    effectiveConfidence === RULE_CONFIDENCE_STATES.VERIFIED
  ) {
    effectiveConfidence = RULE_CONFIDENCE_STATES.STALE
  }

  // Build guidance object — layer‑by‑layer plain-language summaries
  const guidance = {
    indianCentralGuidance: rule.indianCentralGuidance,
    embassyGuidance: rule.embassyGuidance,
    destinationLawGuidance: rule.destinationLawGuidance,
    airlinePolicyGuidance: rule.airlinePolicyGuidance,
    employerPolicyGuidance: rule.employerPolicyGuidance,
    universityPolicyGuidance: rule.universityPolicyGuidance,
    insurerPolicyGuidance: rule.insurerPolicyGuidance,
  }

  return {
    status: conflicts.length > 0 ? 'conflicting_source' : 'supported',
    confidenceState: effectiveConfidence,
    supported: true,
    pairKey: rule.pairKey,
    destinationCode: rule.destinationCode,
    destinationName: rule.destinationName,
    scenario: validScenario,
    scenarioLabel: validScenario,
    guidance,
    sources: ruleSources,
    sourcesByLayer: groupSourcesByLayer(ruleSources),
    freshnessReports,
    staleSourceIds,
    conflicts,
    disclaimers: DISCLAIMER_STATEMENTS,
    nextActionNote:
      conflicts.length > 0
        ? 'Conflicting official nuances detected. Verify directly with the destination authority before paying for authentication or initiating any replacement process.'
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
 * Validate chronological evidence entries for gaps, overlaps, invalid dates,
 * and accidental sensitive-data entry.
 */
export function validateEvidenceHistory(entries = []) {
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
    const start = parseIsoDate(entry.startDate)
    const end = parseIsoDate(entry.endDate)

    const combinedText = `${label} ${entry.notes ?? ''}`
    const sens = detectSensitiveInput(combinedText)
    if (sens.hasSensitiveData) {
      sensitiveWarnings.push({
        entryId: entry.id,
        findings: sens.findings,
        message: `Remove sensitive data (${sens.findings.map((f) => f.label).join(', ')}) from "${label || 'evidence entry'}".`,
      })
    }

    if (!label) {
      errors.push({ entryId: entry.id, message: 'Provide a short non-sensitive label (e.g., "Police station FIR").' })
    }
    if (!country) {
      errors.push({ entryId: entry.id, message: `Select or enter a country for "${label || 'evidence entry'}".` })
    }
    if (!start || !end) {
      errors.push({ entryId: entry.id, message: `Provide valid start and end dates (YYYY-MM-DD) for "${label || 'evidence entry'}".` })
      continue
    }
    if (end.getTime() < start.getTime()) {
      errors.push({ entryId: entry.id, message: `End date cannot precede start date for "${label || 'evidence entry'}".` })
      continue
    }

    normalized.push({
      id: entry.id,
      label: label || 'Unnamed period',
      country,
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
        message: `Date overlap (${Math.abs(diffDays) + 1} day(s)) between "${prev.label}" and "${curr.label}". Confirm whether concurrent periods are expected.`,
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
 * (Placeholder for this feature; document-loss workflows use evidence items
 * rather than portal status categories.)
 */
export function interpretDocumentStatus(statusId) {
  // Document-loss workflows do not use portal status categories in the same way;
  // return an explicit unknown default.
  return {
    id: 'status_unknown',
    portalLabel: 'Other / Unrecognised Status Text',
    plainMeaning:
      'The exact portal wording is not covered by this general guide.',
    recommendedNextStep:
      'Check the official Passport Seva Helpdesk or jurisdictional Indian Mission contact page directly. Do not paste sensitive ARN/passport numbers into untrusted tools.',
    uncertaintyNote:
      'Explicitly treated as unknown rather than guessed.',
    sourceId: 'src_mea_missions',
  }
}

/**
 * Create a clean default draft object.
 */
export function createDefaultDraft() {
  return {
    schemaVersion: '1.0.0',
    workflowState: WORKFLOW_STATES.SELECT_SCENARIO,
    scenario: SCENARIO_TYPES.OTHER_DOCUMENT_LOSS,
    destinationCode: '',
    destinationName: '',
    checkedItems: {},
    selectedEvidenceId: null,
    evidenceEntries: [],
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
  const validation = validateEvidenceHistory(draft.evidenceEntries ?? [])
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
    schemaVersion: '1.0.0',
    workflowState: draft.workflowState ?? WORKFLOW_STATES.SELECT_SCENARIO,
    scenario: draft.scenario ?? SCENARIO_TYPES.OTHER_DOCUMENT_LOSS,
    destinationCode: draft.destinationCode ?? '',
    destinationName: draft.destinationName ?? '',
    checkedItems: { ...(draft.checkedItems ?? {}) },
    selectedEvidenceId: draft.selectedEvidenceId ?? null,
    evidenceEntries: (draft.evidenceEntries ?? []).map((e) => ({
      id: e.id,
      label: e.label ?? '',
      country: e.country ?? '',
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
      if (!parsed || parsed.schemaVersion !== '1.0.0') {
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
  const checklist = APOINTMENT_READINESS_ITEMS.map((item) => ({
    id: item.id,
    label: item.label,
    layer: JURISDICTION_LAYER_META[item.jurisdictionLayer]?.shortLabel ?? item.jurisdictionLayer,
    required: item.required,
    completed: Boolean(draft?.checkedItems?.[item.id]),
    sourceUrl: PCC_SOURCE_MAP[item.sourceId]?.canonicalUrl ?? null,
    lastVerifiedDate: PCC_SOURCE_MAP[item.sourceId]?.lastVerifiedDate ?? null,
  }))

  const addressValidation = validateEvidenceHistory(draft?.evidenceEntries ?? [])
  const timelineSummary = addressValidation.sortedEntries.map((entry) => ({
    country: entry.country,
    startDate: entry.startDate,
    endDate: entry.endDate,
  }))

  return {
    exportSchema: 'civic-help-setu-docloss-export-v1',
    generatedAt: referenceDate.toISOString(),
    pairKey: resolution?.pairKey ?? null,
    destination: resolution?.destinationName ?? 'Unselected',
    scenario: resolution?.scenario ?? draft?.scenario,
    applicantLocation: draft?.applicantLocation ?? 'india',
    confidenceState: resolution?.confidenceState ?? RULE_CONFIDENCE_STATES.UNKNOWN,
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
    '# Indian Document Loss & Replacement — Preparation Checklist & Timeline',
    `Generated: ${payload.generatedAt.slice(0, 10)}`,
    `Route: IN -> ${payload.destination} (${payload.pairKey ?? 'unselected'})`,
    `Scenario: ${payload.scenario}`,
    `Rule Status: ${payload.confidenceState}`,
    '',
    '## Readiness Checklist',
    ...payload.checklist.map((item) => `- [${item.completed ? 'x' : ' '}] ${item.label} (${item.layer})`),
    '',
    '## Non-Sensitive Address Timeline Summary',
    ...(payload.timelineSummary.length > 0
      ? payload.timelineSummary.map(
          (row) => `- ${row.startDate} to ${row.endDate}: ${row.country}`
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
  return {
    ok: true,
    error: null,
    summary: [
      `Document Loss Prep Summary (${resolution?.pairKey ?? 'IN-unselected'})`,
      `Scenario: ${resolution?.scenario ?? draft?.scenario}`,
      `Destination: ${resolution?.destinationName ?? draft?.destinationName ?? 'Unselected'}`,
      `Checklist progress: ${
        APPOINTMENT_READINESS_ITEMS.filter((i) => draft?.checkedItems?.[i.id]).length
      }/${APPOINTMENT_READINESS_ITEMS.length}`,
      'Note: Preparation checklist only — not an official filing, approval, or legal advice.',
    ].join(' | '),
  }
}

/**
 * Get all sources (for testing / data‑source introspection).
 */
export function getAllSources() {
  return PCC_SOURCES
}