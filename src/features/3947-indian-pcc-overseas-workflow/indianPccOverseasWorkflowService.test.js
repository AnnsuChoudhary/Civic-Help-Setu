import { describe, expect, it } from 'vitest'
import {
  AUTHENTICATION_PATHWAYS,
  JURISDICTION_LAYERS,
  PCC_SOURCES,
  RULE_CONFIDENCE_STATES,
  SOURCE_FRESHNESS_STATES,
  SUPPORTED_COUNTRY_PAIRS,
  WORKFLOW_STATES,
} from './__fixtures__/index.js'
import {
  buildExportPayload,
  buildShareableSummary,
  buildTimelineMarkdown,
  clearWorkflowDraft,
  createDefaultDraft,
  detectSensitiveInput,
  detectSourceConflicts,
  evaluateSourceFreshness,
  interpretPccStatus,
  isSafeHttpsUrl,
  isValidWorkflowTransition,
  loadWorkflowDraft,
  parseIsoDate,
  resolvePccGuidance,
  saveWorkflowDraft,
  transitionWorkflowState,
  validateAddressHistory,
} from './indianPccOverseasWorkflowService.js'

const REF_DATE = new Date(Date.UTC(2026, 11, 21)) // 2026-12-21

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  }
}

describe('Indian PCC Overseas Workflow Service (#3947)', () => {
  describe('Source integrity & URL safety', () => {
    it('every cited source has a safe https canonical URL, authority, verified date, version, and reviewer note', () => {
      expect(PCC_SOURCES.length).toBeGreaterThanOrEqual(10)
      for (const source of PCC_SOURCES) {
        expect(isSafeHttpsUrl(source.canonicalUrl)).toBe(true)
        expect(source.issuingAuthority.length).toBeGreaterThan(3)
        expect(parseIsoDate(source.lastVerifiedDate)).not.toBeNull()
        expect(source.version).toMatch(/^\d+\.\d+\.\d+$/)
        expect(Object.values(JURISDICTION_LAYERS)).toContain(source.jurisdictionLayer)
      }
    })

    it('rejects unsafe URL schemes', () => {
      expect(isSafeHttpsUrl('http://example.com')).toBe(false)
      expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false)
      expect(isSafeHttpsUrl('data:text/html,hi')).toBe(false)
      expect(isSafeHttpsUrl('')).toBe(false)
      expect(isSafeHttpsUrl('not-a-url')).toBe(false)
    })
  })

  describe('Country-pair routing & 4-layer separation', () => {
    it('returns explicit empty state when no destination is selected', () => {
      const res = resolvePccGuidance({ destinationCode: '', referenceDate: REF_DATE })
      expect(res.status).toBe('empty')
      expect(res.supported).toBe(false)
      expect(res.confidenceState).toBe(RULE_CONFIDENCE_STATES.UNKNOWN)
    })

    it('routes Hague Apostille countries (US, GB, CA, AU, SG) to apostille pathway', () => {
      for (const code of ['US', 'GB', 'CA', 'AU', 'SG']) {
        const res = resolvePccGuidance({
          destinationCode: code,
          purpose: 'employment',
          applicantLocation: 'india',
          referenceDate: REF_DATE,
        })
        expect(res.supported).toBe(true)
        expect(res.guidance.authenticationPathway).toBe(AUTHENTICATION_PATHWAYS.APOSTILLE)
        expect(res.sourcesByLayer[JURISDICTION_LAYERS.INDIAN_CENTRAL].length).toBeGreaterThan(0)
        expect(res.sourcesByLayer[JURISDICTION_LAYERS.INDIAN_STATE].length).toBeGreaterThan(0)
        expect(res.sourcesByLayer[JURISDICTION_LAYERS.DESTINATION_LAW].length).toBeGreaterThan(0)
        expect(res.sourcesByLayer[JURISDICTION_LAYERS.PRIVATE_PROVIDER].length).toBeGreaterThan(0)
      }
    })

    it('routes non-Hague destination UAE (AE) to embassy attestation pathway', () => {
      const res = resolvePccGuidance({
        destinationCode: 'AE',
        purpose: 'employment',
        applicantLocation: 'abroad',
        referenceDate: REF_DATE,
      })
      expect(res.supported).toBe(true)
      expect(res.guidance.hagueMember).toBe(false)
      expect(res.guidance.authenticationPathway).toBe(AUTHENTICATION_PATHWAYS.EMBASSY_ATTESTATION)
      expect(res.applicationChannel).toContain('Embassy')
    })

    it('flags Germany (DE) with explicit conflicting_source status', () => {
      const res = resolvePccGuidance({
        destinationCode: 'DE',
        purpose: 'immigration',
        referenceDate: REF_DATE,
      })
      expect(res.status).toBe('conflicting_source')
      expect(res.confidenceState).toBe(RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE)
      expect(res.conflicts.length).toBe(1)
      expect(res.conflicts[0].conflictGroup).toBe('de_apostille_acceptance')
      expect(res.guidance.authenticationPathway).toBe(AUTHENTICATION_PATHWAYS.DIRECT_OR_VERIFY)
    })

    it('handles unsupported jurisdictions (XX, JP, BR) without fabricating rules', () => {
      for (const code of ['XX', 'JP', 'BR', 'ZZ']) {
        const res = resolvePccGuidance({ destinationCode: code, referenceDate: REF_DATE })
        expect(res.status).toBe('unsupported')
        expect(res.supported).toBe(false)
        expect(res.confidenceState).toBe(RULE_CONFIDENCE_STATES.UNSUPPORTED)
        expect(res.guidance.authenticationPathway).toBe(AUTHENTICATION_PATHWAYS.UNKNOWN)
        expect(res.guidance.hagueMember).toBeNull()
        expect(res.guidance.unknowns.length).toBeGreaterThan(0)
      }
    })

    it('includes fixtures for at least 7 supported country pairs', () => {
      expect(SUPPORTED_COUNTRY_PAIRS.length).toBeGreaterThanOrEqual(7)
    })
  })

  describe('Source freshness & conflict detection', () => {
    it('classifies fresh, expiring_soon, stale, and unknown verification dates', () => {
      const fresh = evaluateSourceFreshness({ id: 'a', lastVerifiedDate: '2026-12-10' }, REF_DATE)
      expect(fresh.state).toBe(SOURCE_FRESHNESS_STATES.FRESH)

      const expiring = evaluateSourceFreshness({ id: 'b', lastVerifiedDate: '2026-10-15' }, REF_DATE)
      expect(expiring.state).toBe(SOURCE_FRESHNESS_STATES.EXPIRING_SOON)

      const stale = evaluateSourceFreshness({ id: 'c', lastVerifiedDate: '2026-08-10' }, REF_DATE)
      expect(stale.state).toBe(SOURCE_FRESHNESS_STATES.STALE)
      expect(stale.warning).toContain('exceeds 90-day threshold')

      const missing = evaluateSourceFreshness({ id: 'd', lastVerifiedDate: null }, REF_DATE)
      expect(missing.state).toBe(SOURCE_FRESHNESS_STATES.UNKNOWN)

      const future = evaluateSourceFreshness({ id: 'e', lastVerifiedDate: '2027-01-01' }, REF_DATE)
      expect(future.state).toBe(SOURCE_FRESHNESS_STATES.UNKNOWN)
    })

    it('surfaces stale-source warning in US guidance via state police notice', () => {
      const res = resolvePccGuidance({ destinationCode: 'US', referenceDate: REF_DATE })
      expect(res.staleSourceIds).toContain('src_state_police_general')
      expect(res.confidenceState).toBe(RULE_CONFIDENCE_STATES.STALE)
    })

    it('detects conflict groups with 2+ sources', () => {
      const conflicts = detectSourceConflicts(PCC_SOURCES)
      expect(conflicts.length).toBe(1)
      expect(conflicts[0].sourceIds.length).toBe(2)
    })
  })

  describe('Workflow finite state machine', () => {
    it('allows valid transitions and rejects unknown states', () => {
      expect(isValidWorkflowTransition(WORKFLOW_STATES.SELECT_SCOPE, WORKFLOW_STATES.ADDRESS_HISTORY)).toBe(true)
      expect(isValidWorkflowTransition(WORKFLOW_STATES.SELECT_SCOPE, 'nonexistent')).toBe(false)

      const ok = transitionWorkflowState(WORKFLOW_STATES.SELECT_SCOPE, WORKFLOW_STATES.CHECKLIST_READY)
      expect(ok.ok).toBe(true)
      expect(ok.state).toBe(WORKFLOW_STATES.CHECKLIST_READY)
      expect(ok.changed).toBe(true)

      const noop = transitionWorkflowState(WORKFLOW_STATES.SELECT_SCOPE, WORKFLOW_STATES.SELECT_SCOPE)
      expect(noop.ok).toBe(true)
      expect(noop.changed).toBe(false)

      const bad = transitionWorkflowState(WORKFLOW_STATES.SELECT_SCOPE, 'hacked_step')
      expect(bad.ok).toBe(false)
      expect(bad.state).toBe(WORKFLOW_STATES.SELECT_SCOPE)
    })
  })

  describe('Sensitive-data guardrails & address history validation', () => {
    it('detects passwords, OTPs, Aadhaar, PAN, and passport numbers', () => {
      expect(detectSensitiveInput('my password is 123').hasSensitiveData).toBe(true)
      expect(detectSensitiveInput('otp 456789').hasSensitiveData).toBe(true)
      expect(detectSensitiveInput('1234 5678 9012').hasSensitiveData).toBe(true)
      expect(detectSensitiveInput('ABCDE1234F').hasSensitiveData).toBe(true)
      expect(detectSensitiveInput('A1234567').hasSensitiveData).toBe(true)
      expect(detectSensitiveInput('Pune apartment near park').hasSensitiveData).toBe(false)
    })

    it('detects chronological gaps, overlaps, invalid ranges, and sensitive labels', () => {
      const result = validateAddressHistory([
        { id: '1', label: 'Pune home', country: 'India', startDate: '2020-01-01', endDate: '2021-01-01' },
        { id: '2', label: 'Delhi PG', country: 'India', startDate: '2021-02-01', endDate: '2022-01-01' },
        { id: '3', label: 'Overlap', country: 'India', startDate: '2021-12-20', endDate: '2022-06-01' },
      ])
      expect(result.gaps.length).toBe(1)
      expect(result.gaps[0].gapDays).toBe(30)
      expect(result.overlaps.length).toBe(1)
      expect(result.valid).toBe(false)

      const clean = validateAddressHistory([
        { id: 'a', label: 'Mumbai flat', country: 'India', startDate: '2022-01-01', endDate: '2023-12-31' },
        { id: 'b', label: 'London flat', country: 'UK', startDate: '2024-01-01', endDate: '2025-12-31' },
      ])
      expect(clean.valid).toBe(true)
      expect(clean.gaps.length).toBe(0)
      expect(clean.overlaps.length).toBe(0)

      const invalidRange = validateAddressHistory([
        { id: 'x', label: 'Bad dates', country: 'India', startDate: '2024-05-01', endDate: '2024-01-01' },
      ])
      expect(invalidRange.errors.length).toBe(1)
    })
  })

  describe('Status interpretation', () => {
    it('returns explicit unknown interpretation for unrecognised status IDs', () => {
      const st = interpretPccStatus('mystery_portal_code')
      expect(st.id).toBe('status_unknown')
      expect(st.uncertaintyNote).toContain('unknown')
    })
  })

  describe('Save/resume, retention TTL & sanitized exports', () => {
    it('saves, loads, expires, and clears drafts safely', () => {
      const storage = createMemoryStorage()
      const draft = {
        ...createDefaultDraft(),
        destinationCode: 'CA',
        retentionId: '7_days',
        checkedItems: { chk_passport_valid: true },
        addressEntries: [
          { id: '1', label: 'Jaipur home', country: 'India', startDate: '2022-01-01', endDate: '2024-01-01' },
        ],
      }

      const saved = saveWorkflowDraft(draft, { storageOverride: storage, now: REF_DATE })
      expect(saved.ok).toBe(true)

      const loaded = loadWorkflowDraft({ storageOverride: storage, now: REF_DATE })
      expect(loaded.found).toBe(true)
      expect(loaded.draft.destinationCode).toBe('CA')

      const expiredDate = new Date(REF_DATE.getTime() + 10 * 24 * 60 * 60 * 1000)
      const afterExpiry = loadWorkflowDraft({ storageOverride: storage, now: expiredDate })
      expect(afterExpiry.found).toBe(false)
      expect(afterExpiry.expired).toBe(true)

      saveWorkflowDraft(draft, { storageOverride: storage, now: REF_DATE })
      clearWorkflowDraft({ storageOverride: storage })
      expect(loadWorkflowDraft({ storageOverride: storage, now: REF_DATE }).found).toBe(false)
    })

    it('blocks saving drafts that contain sensitive data', () => {
      const storage = createMemoryStorage()
      const draft = {
        ...createDefaultDraft(),
        addressEntries: [
          { id: '1', label: 'passport A1234567', country: 'India', startDate: '2022-01-01', endDate: '2023-01-01' },
        ],
      }
      const res = saveWorkflowDraft(draft, { storageOverride: storage, now: REF_DATE })
      expect(res.ok).toBe(false)
      expect(res.error).toContain('sensitive')
    })

    it('builds sanitized exports without private labels and gates sharing behind consent', () => {
      const draft = {
        ...createDefaultDraft(),
        destinationCode: 'AE',
        checkedItems: { chk_passport_valid: true },
        addressEntries: [
          { id: '1', label: 'Private Landlord Name', country: 'India', stateOrRegion: 'Karnataka', startDate: '2021-01-01', endDate: '2023-01-01' },
        ],
        consentToShare: false,
      }
      const resolution = resolvePccGuidance({ destinationCode: 'AE', referenceDate: REF_DATE })
      const payload = buildExportPayload({ draft, resolution, referenceDate: REF_DATE })
      const serialized = JSON.stringify(payload)
      expect(serialized).not.toContain('Private Landlord Name')
      expect(payload.timelineSummary[0].stateOrRegion).toBe('Karnataka')
      expect(payload.disclaimers.length).toBeGreaterThanOrEqual(3)

      const md = buildTimelineMarkdown({ draft, resolution, referenceDate: REF_DATE })
      expect(md).toContain('IN -> United Arab Emirates')
      expect(md).toContain('Important Disclaimers')

      const blockedShare = buildShareableSummary({ draft, resolution })
      expect(blockedShare.ok).toBe(false)

      const allowedShare = buildShareableSummary({
        draft: { ...draft, consentToShare: true },
        resolution,
      })
      expect(allowedShare.ok).toBe(true)
      expect(allowedShare.summary).not.toContain('Private Landlord Name')
      expect(allowedShare.summary).toContain('IN-AE')
    })
  })
})
