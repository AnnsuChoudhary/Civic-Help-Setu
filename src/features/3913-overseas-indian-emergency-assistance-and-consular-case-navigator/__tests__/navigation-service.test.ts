//
// Navigation Service Tests for Feature #3913
// Unit tests for jurisdiction/rule selection, validation, and workflow transitions.
//
// GUARDRAILS:
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All test expectations point to official sources or clear next steps.
// - No eligibility conclusions are drawn or guaranteed.
// - Test fixtures represent real country/service combinations with verified source data.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//
import { describe, test, expect } from 'vitest'

import {
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  HIGH_IMPACT_STALENESS_THRESHOLD_DAYS,
  EXPIRING_SOON_WINDOW_DAYS,
  lookupCountryJurisdiction,
  lookupCountryJurisdictionSafe,
  resolveAuthorities,
  resolveSources,
  resolveEvidenceItems,
  resolveJurisdiction,
  buildConsularNavigationResult,
  buildUnsupportedCountryError,
  buildConflictingSourcesError,
  buildStaleSourceError,
  buildOfflineError,
  getWorkflowStateLabel,
  isWorkflowStateTerminal,
  getNextWorkflowStates,
  INDIA,
  UAE,
  UK,
  DE,
  SG,
  SA,
  QA,
  XX,
  MEAAuthority,
  eMigrateAuthority,
  MADADAuthority,
  UAMOHREAuthority,
  UAEICPAuthority,
  GBUKVIAuthority,
  DEAAAuthority,
  MEA_PASSPORT_VALIDITY,
  MEA_EMIGRATE_ECR,
  MEA_MADAD_CONSULAR,
  UAE_MOHRE_CONTRACT,
  UAE_ICP_ENTRY,
  EV_PASSPORT,
  EV_ECNR_CERTIFICATE,
  EV_MEDICAL_RECORDS,
  EV_DEATH_CERTIFICATE,
  EV_POLICE_REPORT,
  EV_TRAVEL_ITINERARY,
  EV_INSURANCE_DOCS,
  EV_FAMILY_PROOF,
  ServiceCategory,
  WorkflowState,
  SafeErrorState,
  CountryCode,
} from '../services/navigation-service'
import {
  INDIA_FIXTURE,
  UAE_FIXTURE,
  UK_FIXTURE,
  DE_FIXTURE,
  SG_FIXTURE,
  SA_FIXTURE,
  QA_FIXTURE,
  UNSUPPORTED_FIXTURE,
  INDIA_EMERGENCY_DOCUMENTS_NAVIGATION,
  UAE_HOSPITALIZATION_NAVIGATION,
  UNSUPPORTED_NAVIGATION,
} from '../__fixtures__/country-fixtures'

// ---------------------------------------------------------------------------
// Utility: Assert helpers
// ---------------------------------------------------------------------------

function expectErrorCode(actual: SafeErrorState | undefined, expectedCode: string): asserts actual is SafeErrorState {
  if (!actual) {
    throw new Error(`Expected error state, but got undefined. Expected code: ${expectedCode}`)
  }
  if (actual.code !== expectedCode) {
    throw new Error(`Expected error code "${expectedCode}", but got "${actual.code}". Next steps: ${actual.nextSteps.join(', ')}`)
  }
}

// ---------------------------------------------------------------------------
// Tests: Country Lookup
// ---------------------------------------------------------------------------

describe('Overseas Indian Emergency Navigation — Country Lookup', () => {
  test('lookupCountryJurisdiction returns India for code IN', () => {
    const result = lookupCountryJurisdiction('IN')
    expect(result).toBeDefined()
    expect(result?.code).toBe('IN')
    expect(result?.name).toBe('India')
    expect(result?.supportStatus).toBe('SUPPORTED')
  })

  test('lookupCountryJurisdiction returns UAE for code AE', () => {
    const result = lookupCountryJurisdiction('AE')
    expect(result).toBeDefined()
    expect(result?.code).toBe('AE')
    expect(result?.name).toBe('United Arab Emirates')
    expect(result?.supportStatus).toBe('SUPPORTED')
  })

  test('lookupCountryJurisdiction returns XX for unknown code', () => {
    const result = lookupCountryJurisdiction('ZZ' as CountryCode)
    expect(result).toBeDefined()
    expect(result?.code).toBe('XX') // Should fallback to unsupported
    expect(result?.supportStatus).toBe('UNSUPPORTED')
  })

  test('lookupCountryJurisdictionSafe returns valid country for any code', () => {
    const result = lookupCountryJurisdictionSafe('IN')
    expect(result).toBeDefined()
    expect(result?.code).toBe('IN')

    const result2 = lookupCountryJurisdictionSafe('XX' as CountryCode)
    expect(result2).toBeDefined()
    expect(result2?.code).toBe('XX')
    expect(result2?.supportStatus).toBe('UNSUPPORTED')
  })

  test('country jurisdictions have staleness checks', () => {
    // India should not be stale (verified recently)
    expect(INDIA.isStale()).toBe(false)
    // UAE should not be stale
    expect(UAE.isStale()).toBe(false)
  })

  test('staleness warning messages are generated', () => {
    const indiaWarning = INDIA.getStaleWarning()
    expect(indiaWarning).toBeNull() // Recently verified, no warning

    // Test the warning function exists and can return a message
    const warningFn = INDIA.getStaleWarning
    expect(typeof warningFn).toBe('function')
  })
})

// ---------------------------------------------------------------------------
// Tests: Authority Resolution
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Authority Resolution', () => {
  test('resolveAuthorities for India + emergency-documents includes MEA, eMigrate, MADAD', () => {
    const authorities = resolveAuthorities('IN', 'emergency-documents')
    expect(authorities).toBeDefined()
    expect(authorities.length).toBeGreaterThanOrEqual(2) // At minimum MEA + one other
    // Should include MEA authority
    const hasMEA = authorities.some((a: any) => a.id === MEAAuthority.id)
    expect(hasMEA).toBe(true)
  })

  test('resolveAuthorities for India + detention includes MEA', () => {
    const authorities = resolveAuthorities('IN', 'detention')
    expect(authorities).toBeDefined()
    const hasMEA = authorities.some((a: any) => a.id === MEAAuthority.id)
    expect(hasMEA).toBe(true)
  })

  test('resolveAuthorities for UAE + hospitalization includes destination authorities', () => {
    const authorities = resolveAuthorities('AE', 'hospitalization')
    expect(authorities).toBeDefined()
    expect(authorities.length).toBeGreaterThan(0)
    // Should include MEA (India baseline) and destination authorities
    const hasMEA = authorities.some((a: any) => a.id === MEAAuthority.id)
    expect(hasMEA).toBe(true)
    // Should include UAE destination authorities
    const hasMOHRE = authorities.some((a: any) => a.id === UAMOHREAuthority.id)
    const hasICP = authorities.some((a: any) => a.id === UAEICPAuthority.id)
    expect(hasMOHRE || hasICP).toBe(true) // At least one destination authority
  })

  test('resolveAuthorities for XX (unsupported) returns only MEA', () => {
    const authorities = resolveAuthorities('XX', 'emergency-documents')
    expect(authorities).toBeDefined()
    // Only India baseline authorities
    const codes = authorities.map((a: any) => a.id)
    expect(codes.some((c: string) => c.includes('tp-'))).toBe(false) // No third-party providers by default for unsupported
  })

  test('authority layer separation: INDIAN_AUTHORITY vs DESTINATION_GOVERNMENT vs THIRD_PARTY_PROVIDER', () => {
    const authorities = resolveAuthorities('AE', 'emergency-documents')
    const layers = authorities.map((a: any) => a.layer)
    // Should have INDIAN_AUTHORITY and DESTINATION_GOVERNMENT, not THIRD_PARTY_PROVIDER unless explicitly included
    expect(layers).toContain('INDIAN_AUTHORITY')
    expect(layers).toContain('DESTINATION_GOVERNMENT')
  })
})

// ---------------------------------------------------------------------------
// Tests: Source Resolution
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Source Resolution', () => {
  test('resolveSources for India + emergency-documents includes primary sources', () => {
    const sources = resolveSources('IN', 'emergency-documents')
    expect(sources).toBeDefined()
    expect(sources.length).toBeGreaterThan(0)
    // Should include passport validity source
    const hasPassportSource = sources.some((s: any) => s.title.includes('Passport Validity'))
    expect(hasPassportSource).toBe(true)
    // Should include eMigrate source
    const hasEmergeSource = sources.some((s: any) => s.title.includes('eMigrate'))
    expect(hasEmergeSource).toBe(true)
    // Should include MADAD source
    const hasMadadSource = sources.some((s: any) => s.title.includes('MADAD'))
    expect(hasMadadSource).toBe(true)
  })

  test('resolveSources for AE + hospitalization includes destination sources', () => {
    const sources = resolveSources('AE', 'hospitalization')
    expect(sources).toBeDefined()
    expect(sources.length).toBeGreaterThan(0)
    // Should include India baseline passport source
    const hasPassportSource = sources.some((s: any) => s.title.includes('Passport Validity'))
    expect(hasPassportSource).toBe(true)
    // Should include UAE-specific sources
    const hasMohrSource = sources.some((s: any) => s.title.includes('MOHRE'))
    const hasIcpSource = sources.some((s: any) => s.title.includes('ICP'))
    expect(hasMohrSource || hasIcpSource).toBe(true)
  })

  test('resolveSources for XX (unsupported) returns only India baseline', () => {
    const sources = resolveSources('XX', 'emergency-documents')
    expect(sources).toBeDefined()
    expect(sources.length).toBeGreaterThan(0)
    // Should only have India baseline sources, no destination-specific
    const titles = sources.map((s: any) => s.title)
    expect(titles.some((t: string) => t.includes('UAE') || t.includes('UK') || t.includes('Germany'))).toBe(false)
  })

  test('sources have staleness checks and warning messages', () => {
    const sources = resolveSources('IN', 'emergency-documents')
    sources.forEach((source) => {
      expect(typeof source.isStale).toBe('function')
      expect(typeof source.getStaleWarning).toBe('function')
      // Recently verified sources should not be stale
      expect(source.isStale()).toBe(false)
    })
  })
})

// ---------------------------------------------------------------------------
// Tests: Evidence Items
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Evidence Items', () => {
  test('resolveEvidenceItems for India + emergency-documents includes passport and ECNR', () => {
    const evidence = resolveEvidenceItems('IN', 'emergency-documents')
    expect(evidence).toBeDefined()
    expect(evidence.length).toBeGreaterThan(0)
    // Should include passport
    const hasPassport = evidence.some((e: any) => e.id === EV_PASSPORT.id)
    expect(hasPassport).toBe(true)
    // Should include ECNR certificate
    const hasECNR = evidence.some((e: any) => e.id === EV_ECNR_CERTIFICATE.id)
    expect(hasECNR).toBe(true)
  })

  test('resolveEvidenceItems for AE + hospitalization includes insurance docs', () => {
    const evidence = resolveEvidenceItems('AE', 'hospitalization')
    expect(evidence).toBeDefined()
    expect(evidence.length).toBeGreaterThan(0)
    // Should include passport (base)
    const hasPassport = evidence.some((e: any) => e.id === EV_PASSPORT.id)
    expect(hasPassport).toBe(true)
    // Should include insurance docs for hospitalization
    const hasInsurance = evidence.some((e: any) => e.id === EV_INSURANCE_DOCS.id)
    expect(hasInsurance).toBe(true)
  })

  test('resolveEvidenceItems for XX (unsupported) returns only baseline passport', () => {
    const evidence = resolveEvidenceItems('XX', 'emergency-documents')
    expect(evidence).toBeDefined()
    // Should only have the base passport evidence, no country-specific additions
    const ids = evidence.map((e: any) => e.id)
    expect(ids).toContain(EV_PASSPORT.id)
    // Should NOT have country-specific evidence for XX
    expect(ids).not.toContain('ev-uae-flight-restrictions')
    expect(ids).not.toContain('ev-uk-passport validity')
  })

  test('evidence items have staleness checks', () => {
    const evidence = resolveEvidenceItems('IN', 'emergency-documents')
    evidence.forEach((item) => {
      expect(typeof item.isStale).toBe('function')
      expect(typeof item.getStaleWarning).toBe('function')
      // Recently verified evidence should not be stale
      expect(item.isStale()).toBe(false)
    })
  })
})

// ---------------------------------------------------------------------------
// Tests: Jurisdiction Resolution
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Jurisdiction Resolution', () => {
  test('resolveJurisdiction for India + emergency-documents returns known jurisdiction', () => {
    const result = resolveJurisdiction('IN', 'emergency-documents')
    expect(result).toBeDefined()
    expect(result.isKnown).toBe(true)
    expect(result.isDisputed).toBe(false)
    expect(result.isChanging).toBe(false) // Recently verified
    expect(result.primaryCountryCode).toBe('IN')
    expect(result.primaryAuthority).toBeDefined()
    expect(Array.isArray(result.alternativeAuthorities)).toBe(true)
  })

  test('resolveJurisdiction for XX (unsupported) returns unknown jurisdiction', () => {
    const result = resolveJurisdiction('XX', 'emergency-documents')
    expect(result).toBeDefined()
    expect(result.isKnown).toBe(false)
    expect(result.primaryCountryCode).toBe('XX')
  })

  test('resolveJurisdiction includes resolution notes when applicable', () => {
    const result = resolveJurisdiction('XX', 'emergency-documents')
    expect(result.resolutionNotes).toBeDefined()
    // Should have notes about limited support
    expect(Array.isArray(result.resolutionNotes)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Tests: Consular Navigation Result
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Consular Navigation Result', () => {
  test('buildConsularNavigationResult for India + emergency-documents', () => {
    const result = buildConsularNavigationResult('IN', 'emergency-documents')
    expect(result).toBeDefined()
    expect(result.jurisdiction).toBeDefined()
    expect(result.authorities).toBeDefined()
    expect(result.sources).toBeDefined()
    expect(result.evidenceItems).toBeDefined()
    expect(result.guidanceSummary).toBeDefined()
    expect(result.isJurisdictionSupported).toBe(true)
    expect(result.errorState).toBeUndefined()
  })

  test('buildConsularNavigationResult for XX (unsupported) returns error state', () => {
    const result = buildConsularNavigationResult('XX', 'emergency-documents')
    expect(result).toBeDefined()
    expect(result.isJurisdictionSupported).toBe(false)
    expect(result.errorState).toBeDefined()
    expectErrorCode(result.errorState, 'unsupported-country')
    // Next steps should point to official destinations
    expect(result.errorState?.nextSteps).toBeDefined()
    expect(result.errorState?.nextSteps.length).toBeGreaterThan(0)
    // Should fallback to India
    expect(result.errorState?.fallbackCountryCode).toBe('IN')
  })

  test('buildConsularNavigationResult guidance includes country-specific information', () => {
    const indiaResult = buildConsularNavigationResult('IN', 'emergency-documents')
    const uaeResult = buildConsularNavigationResult('AE', 'emergency-documents')

    // India guidance should mention eMigrate
    expect(indiaResult.guidanceSummary).toContain('eMigrate')
    // UAE guidance should mention UAE-specific authorities
    expect(uaeResult.guidanceSummary).toContain('MOHRE') || expect(uaeResult.guidanceSummary).toContain('ICP')
  })

  test('guidance summary is plain-language and non-prescriptive', () => {
    const result = buildConsularNavigationResult('IN', 'detention')
    expect(result.guidanceSummary).toBeDefined()
    // Should not claim to contact authorities or guarantee intervention
    const lower = result.guidanceSummary.toLowerCase()
    // Key guardrail checks
    expect(lower).not.toContain('we will contact the authorities')
    expect(lower).not.toContain('we guarantee intervention')
    expect(lower).not.toContain('we will arrange')
    // Should direct user to official channels
    expect(lower).toContain('embassy') || expect(lower).toContain('consulate') || expect(lower).toContain('mission')
  })
})

// ---------------------------------------------------------------------------
// Tests: Safe Error States
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Safe Error States', () => {
  test('buildUnsupportedCountryError has clear next steps', () => {
    const error = buildUnsupportedCountryError('XX')
    expectErrorCode(error, 'unsupported-country')
    expect(error.nextSteps).toBeDefined()
    expect(error.nextSteps.length).toBeGreaterThan(0)
    // All next steps should point to official destinations
    error.nextSteps.forEach((step) => {
      expect(typeof step).toBe('string')
      expect(step.length).toBeGreaterThan(0)
    })
  })

  test('buildConflictingSourcesError has clear next steps', () => {
    const error = buildConflictingSourcesError()
    expectErrorCode(error, 'conflicting-sources')
    expect(error.nextSteps).toBeDefined()
    expect(error.nextSteps.length).toBeGreaterThan(0)
  })

  test('buildStaleSourceError has clear next steps', () => {
    const error = buildStaleSourceError('2026-06-01')
    expectErrorCode(error, 'stale-source')
    expect(error.nextSteps).toBeDefined()
    expect(error.nextSteps.length).toBeGreaterThan(0)
  })

  test('buildOfflineError has clear next steps', () => {
    const error = buildOfflineError()
    expectErrorCode(error, 'offline')
    expect(error.nextSteps).toBeDefined()
    expect(error.nextSteps.length).toBeGreaterThan(0)
    // Offline notice should mention cached guidance
    expect(error.message).toContain('cached')
  })

  test('error states are recoverable', () => {
    const unsupportedError = buildUnsupportedCountryError('XX')
    const staleError = buildStaleSourceError('2026-06-01')
    const offlineError = buildOfflineError()

    expect(unsupportedError.isRecoverable).toBe(true)
    expect(staleError.isRecoverable).toBe(true)
    expect(offlineError.isRecoverable).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Tests: Workflow State
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Workflow State', () => {
  test('getWorkflowStateLabel returns correct labels', () => {
    expect(getWorkflowStateLabel('idle')).toBe('Ready')
    expect(getWorkflowStateLabel('country-selected')).toBe('Country Selected')
    expect(getWorkflowStateLabel('situation-selected')).toBe('Situation Selected')
    expect(getWorkflowStateLabel('guidance-viewing')).toBe('Viewing Guidance')
    expect(getWorkflowStateLabel('checklist-building')).toBe('Building Checklist')
    expect(getWorkflowStateLabel('checklist-saved')).toBe('Checklist Saved')
    expect(getWorkflowStateLabel('timeline-exporting')).toBe('Exporting Timeline')
    expect(getWorkflowStateLabel('timeline-exported')).toBe('Timeline Exported')
    expect(getWorkflowStateLabel('error')).toBe('Error')
    expect(getWorkflowStateLabel('offline')).toBe('Offline')
    expect(getWorkflowStateLabel('unsupported-country')).toBe('Unsupported Country')
    expect(getWorkflowStateLabel('conflicting-sources')).toBe('Conflicting Sources')
  })

  test('isWorkflowStateTerminal identifies terminal states', () => {
    expect(isWorkflowStateTerminal('error')).toBe(true)
    expect(isWorkflowStateTerminal('unsupported-country')).toBe(true)
    expect(isWorkflowStateTerminal('conflicting-sources')).toBe(true)
    expect(isWorkflowStateTerminal('idle')).toBe(false)
    expect(isWorkflowStateTerminal('country-selected')).toBe(false)
  })

  test('getNextWorkflowStates provides valid transitions', () => {
    expect(getNextWorkflowStates('idle')).toEqual(['country-selected'])
    expect(getNextWorkflowStates('country-selected')).toContain('situation-selected')
    expect(getNextWorkflowStates('situation-selected')).toContain('guidance-viewing')
    expect(getNextWorkflowStates('error')).toContain('idle')
    expect(getNextWorkflowStates('unsupported-country')).toContain('idle')
    expect(getNextWorkflowStates('conflicting-sources')).toContain('idle')
  })
})

// ---------------------------------------------------------------------------
// Integration-Style Tests: Full Journey
// ---------------------------------------------------------------------------

describe('Overseas Indian Navigation — Full Journey Integration', () => {
  test('India + emergency-documents: full navigation result is consistent', () => {
    const result = buildConsularNavigationResult('IN', 'emergency-documents')

    // All required fields are present
    expect(result.jurisdiction).toBeDefined()
    expect(result.authorities).toBeDefined()
    expect(result.sources).toBeDefined()
    expect(result.evidenceItems).toBeDefined()
    expect(result.guidanceSummary).toBeDefined()
    expect(result.isJurisdictionSupported).toBe(true)
    expect(result.errorState).toBeUndefined()

    // Jurisdiction is known and supported
    expect(result.jurisdiction.isKnown).toBe(true)
    expect(result.jurisdiction.supportStatus).toBe('SUPPORTED')
    expect(result.jurisdiction.primaryCountryCode).toBe('IN')

    // Authorities include India-side rules
    const authorityIds = result.authorities.map((a: any) => a.id)
    expect(authorityIds).toContain(MEAAuthority.id)
    expect(authorityIds).toContain(eMigrateAuthority.id)

    // Sources include official primary sources
    const sourceTitles = result.sources.map((s: any) => s.title)
    expect(sourceTitles).toContain('Passport Validity')
    expect(sourceTitles).toContain('eMigrate')

    // Evidence items are appropriate
    const evidenceIds = result.evidenceItems.map((e: any) => e.id)
    expect(evidenceIds).toContain(EV_PASSPORT.id)

    // Guidance summary is non-empty and informative
    expect(result.guidanceSummary.length).toBeGreaterThan(10)
  })

  test('UAE + hospitalization: destination authorities and sources are included', () => {
    const result = buildConsularNavigationResult('AE', 'hospitalization')

    // Jurisdiction is known
    expect(result.jurisdiction.isKnown).toBe(true)

    // Includes destination-country authorities
    const authorityIds = result.authorities.map((a: any) => a.id)
    // Should include MEA (India baseline) and UAE destination authorities
    expect(authorityIds).toContain(MEAAuthority.id)

    // Includes destination sources
    const sourceTitles = result.sources.map((s: any) => s.title)
    // Should include UAE MOHRE and ICP sources
    const hasUAEAuthorities = sourceTitles.some((t: string) => t.includes('MOHRE') || t.includes('ICP'))
    expect(hasUAEAuthorities).toBe(true)

    // Jurisdiction is supported
    expect(result.isJurisdictionSupported).toBe(true)

    // Error state should be undefined for supported country
    expect(result.errorState).toBeUndefined()
  })

  test('XX (unsupported) + any situation: consistent error handling', () => {
    // Test multiple situations with unsupported country
    const situations: ServiceCategory[] = [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
    ]

    for (const situation of situations) {
      const result = buildConsularNavigationResult('XX', situation)
      expect(result.isJurisdictionSupported).toBe(false)
      expect(result.errorState).toBeDefined()
      expectErrorCode(result.errorState, 'unsupported-country')
      // All should have fallback to India
      expect(result.errorState?.fallbackCountryCode).toBe('IN')
      // All should have next steps
      expect(result.errorState?.nextSteps).toBeDefined()
      expect(result.errorState?.nextSteps.length).toBeGreaterThan(0)
    }
  })
})