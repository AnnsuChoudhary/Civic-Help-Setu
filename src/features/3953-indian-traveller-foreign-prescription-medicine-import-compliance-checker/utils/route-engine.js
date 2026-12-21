// Core route engine for the Indian Traveller Foreign Prescription and Medicine
// Import Compliance Checker.
// Handles route selection, rule matching, and checklist generation.

import {
  createDestination,
  validateDestination,
  checkSourceFreshness,
} from '../models/destination.js'

import {
  createJourneySegment,
  validateJourneySegment,
} from '../models/journey-segment.js'

import {
  createTravellerNeed,
  validateTravellerNeed,
} from '../models/traveller-need.js'

import {
  createAuthority,
  validateAuthority,
} from '../models/authority.js'

import {
  createServiceProvider,
  validateServiceProvider,
} from '../models/service-provider.js'

import {
  createSource,
  validateSource,
  compareSources,
  checkSourceFreshness: checkSourceFreshnessFn,
} from '../models/source.js'

import {
  createWorkflow,
  validateWorkflow,
  advanceStage,
  completeWorkflow,
} from '../models/workflow.js'

import {
  INDIAN_REGULATORY_AUTHORITY,
  REQUIRED_DOCUMENTATION,
  INDIAN_CONTROLLED_SUBSTANCES,
  ESSENTIAL_MEDICINE_PROVISIONS,
  QUANTITY_LIMITS_BY_CATEGORY,
  INDIAN_TRAVELLER_CHECKLIST,
  getMaxQuantity,
  requiresDoctorLetter as indianRequiresDoctorLetter,
  getCategoryLimits,
} from '../../data/indian-rules/indian-medicine-export-rules.js'

import {
  US_OFFICIAL_SOURCES,
  US_MEDICINE_CLASSIFICATION,
  validateUSCompliance,
  getUSDeclarationRequirement,
} from '../data/destination-regulations/usa.js'

import {
  UK_OFFICIAL_SOURCES,
  UK_MEDICINE_CLASSIFICATION,
  validateUKCompliance,
  getUKDeclarationRequirement,
} from '../data/destination-regulations/uk.js'

import {
  GENERAL_TRANSIT_RULES,
  MIDDLE_EAST_CARRIER_TRANSIT,
  EUROPEAN_CARRIER_TRANSIT,
  US_BOUND_TRANSIT,
  getTransitRules,
  validateTransitCompliance,
} from '../data/transit-rules/transit-generic.js'

import {
  EMIRATES_POLICY,
  ETIHAD_POLICY,
  QATAR_AIRWAYS_POLICY,
  AIR_INDIA_POLICY,
  LUFTHANSA_POLICY,
  getAirlinePolicyByIata,
  validateAirlineAcceptance,
  checkAdvanceNotification,
} from '../data/airline-policies/airline-policies.js'

import {
  compareSources,
} from '../models/source.js'

/**
 * Route engine for the Indian Traveller Foreign Prescription and Medicine
 * Import Compliance Checker.
 * 
 * This engine:
 * 1. Validates and processes route selection
 * 2. Matches traveller medicine needs to destination/transit/airline rules
 * 3. Generates compliance checklists with official source citations
 * 4. Handles unknown/conflicting rule states explicitly
 * 5. Provides plain-language explanations
 */

/**
 * Selects a route and validates the destination.
 * @param {Object} opts - Route selection options
 * @param {Object} opts.origin - Origin country info
 * @param {Object} opts.destination - Destination country info
 * @param {Array} opts.transitCountries - List of transit country info
 * @param {Object} opts.carrier - Carrier info with IATA code
 * @returns {Object} Route selection result
 */
export function selectRoute(opts = {}) {
  const { origin, destination, transitCountries = [], carrier } = opts

  // Create or validate journey segment
  const journeySegment = createJourneySegment({
    id: opts.id || '',
    origin: origin || {
      countryId: '',
      countryCode: '',
      name: '',
    },
    destination: destination || {
      countryId: '',
      countryCode: '',
      name: '',
    },
    transitCountries,
    travelMode: opts.travelMode || 'international-flight',
    departureDate: opts.departureDate || '',
    arrivalDate: opts.arrivalDate || '',
    duration: opts.duration || '',
    routePath: opts.routePath || [],
    carrier: carrier || {
      name: '',
      iataCode: '',
      specificPolicies: [],
    },
    entryRequirements: {
      visaRequired: false,
      visaStatus: 'notRequired',
      eTARequired: false,
    },
    status: {
      dataComplete: false,
      routeFinalized: false,
      lastUpdated: new Date().toISOString(),
    },
  })

  // Validate the destination
  const destValidation = validateDestination(journeySegment.destination)
  if (!destValidation.isValid) {
    journeySegment.status.dataComplete = false
    journeySegment.status.routeFinalized = false
  } else {
    // Check source freshness for the destination
    const sourceCheck = checkSourceFreshness(journeySegment.destination.source)
    journeySegment.destination.source = sourceCheck.source

    // Set route finalized based on data completeness
    journeySegment.status.routeFinalized = sourceCheck.needsReVerification ? false : true
    journeySegment.status.dataComplete = true
  }

  return {
    journeySegment,
    destValidation,
    sourceFreshnessCheck: journeySegment.destination.source,
  }
}

/**
 * Profiles the traveller's medicine needs.
 * Validates and processes the medicine information.
 * @param {Object} opts - Need profiling options
 * @param {Object} opts.travellerNeed - Traveller need data
 * @param {Object} opts.originCountry - Origin country (typically India)
 * @returns {Object} Need profiling result
 */
export function profileTravellerNeed(opts = {}) {
  const { travellerNeed, originCountry = 'India' } = opts

  // Create traveller need model
  const need = createTravellerNeed({
    id: travellerNeed.id,
    type: travellerNeed.type,
    brandName: travellerNeed.brandName,
    genericName: travellerNeed.genericName,
    classification: travellerNeed.classification,
    prescriptionCountry: originCountry,
    prescriptionDate: travellerNeed.prescriptionDate,
    prescribingDoctor: travellerNeed.prescribingDoctor,
    prescribedQuantity: travellerNeed.prescribedQuantity,
    carriedQuantity: travellerNeed.carriedQuantity,
    quantityUnit: travellerNeed.quantityUnit,
    inOriginalPackaging: travellerNeed.inOriginalPackaging,
    hasDoctorLetter: travellerNeed.hasDoctorLetter,
    doctorLetterReference: travellerNeed.doctorLetterReference,
    storageRequirements: travellerNeed.storageRequirements,
    requiresSpecialHandling: travellerNeed.requiresSpecialHandling,
    accessibilityNeeds: travellerNeed.accessibilityNeeds,
    countryRestrictions: travellerNeed.countryRestrictions,
    customsDeclaration: travellerNeed.customsDeclaration,
    source: travellerNeed.source,
    status: {
      complete: false,
      hasConflictingRules: false,
      rulesFullyKnown: false,
      lastUpdated: new Date().toISOString(),
    },
  })

  // Validate the need
  const needValidation = validateTravellerNeed(need)

  // Determine if rules are fully known based on available data
  const rulesFullyKnown =
    !!need.brandName
    && !!need.classification
    && !!need.prescriptionDate
    && !!need.prescribedQuantity

  need.status.rulesFullyKnown = rulesFullyKnown
  need.status.complete = rulesFullyKnown && !!need.id

  // Check for potentially conflicting rules (e.g., controlled substances
  // across multiple jurisdictions)
  need.status.hasConflictingRules =
    need.classification === 'Schedule X'
    || need.classification === 'Controlled Substance'
    || need.accessibilityNeeds.length > 0

  return {
    need,
    needValidation,
    rulesFullyKnown,
    hasPotentialConflicts: need.status.hasConflictingRules,
  }
}

/**
 * Matches traveller medicine needs to destination, transit, and airline rules.
 * Generates applicable rules with source citations.
 * @param {Object} opts - Rule matching options
 * @param {Object} opts.need - Validated traveller need
 * @param {Object} opts.journeySegment - Validated journey segment
 * @param {Object} [opts.airlineIataCode] - Airline IATA code (optional)
 * @returns {Object} Rule matching result with applicable rules
 */
export function matchRules(opts = {}) {
  const { need, journeySegment } = opts
  const { airlineIataCode } = opts

  const applicableRules = []
  const satisfiedRules = []
  const flaggedRules = []
  const conflictingRules = []

  const destinationCountryCode =
    journeySegment.destination?.countryCode || ''

  // 1. Apply Indian export rules (always applicable for Indian travellers)
  // These are the baseline requirements Indian travellers must meet

  // Check Indian documentation requirements
  if (!need.hasDoctorLetter && need.classification !== 'OTC') {
    applicableRules.push({
      id: 'indian-doctor-letter',
      category: 'documentation',
      rule: 'Indian recommendation: Carry a doctor\'s letter for prescription medicines',
      status: 'applicable',
      source: {
        issuingAuthority: INDIAN_REGULATORY_AUTHORITY,
        title: 'CDSCO Guidelines for Medicine Carriage',
        canonicalUrl: 'https://cdsco.gov.in/',
        effectiveDate: '',
        lastVerified: new Date().toISOString().split('T')[0],
        version: '',
      },
      explanation:
        'While India does not legally mandate a doctor\'s letter for all personal medicines, '
        + 'it is strongly recommended for international travel, especially for '
        + 'prescription and controlled substances.',
    })
  }

  // Check Indian quantity limits
  const maxQty = getMaxQuantity(need.classification)
  if (need.carriedQuantity && need.quantityUnit) {
    const carriedNum = parseInt(need.carriedQuantity, 10)
    const unit = need.quantityUnit

    if (unit === 'tablets' || unit === 'capsules') {
      if (carriedNum > (typeof maxQty === 'number' ? maxQty : 30)) {
        applicableRules.push({
          id: 'indian-quantity-limit',
          category: 'quantity',
          rule: `Indian recommendation: Quantity of ${need.carriedQuantity} ${need.quantityUnit} exceeds typical 30-day supply. `
            + `Maximum recommended: ${typeof maxQty === 'number' ? maxQty : '30'} ${need.quantityUnit}.`,
          status: 'applicable',
          source: {
            issuingAuthority: INDIAN_REGULATORY_AUTHORITY,
            title: 'CDSCO Medicine Export Guidelines',
            canonicalUrl: 'https://cdsco.gov.in/',
            effectiveDate: '',
            lastVerified: new Date().toISOString().split('T')[0],
            version: '',
          },
          explanation:
            'India recommends a 30-day supply limit for personal use medicines '
            + 'carried internationally. Quantities beyond this may require special permission.',
        })
      }
    }
  }

  // 2. Apply destination country regulations
  // Only if destination is known and has rules defined
  if (destinationCountryCode) {
    // USA regulations
    if (destinationCountryCode === 'US') {
      const usCompliance = validateUSCompliance(need)

      if (usCompliance.violations.length > 0) {
        conflictingRules.push(...usCompliance.violations.map(v => ({
          id: `us-violation-${v.replace(/\s+/g, '-').toLowerCase()}`,
          category: 'destination-regulation',
          rule: v,
          status: 'conflicting',
          source: US_OFFICIAL_SOURCES,
          explanation: 'US regulations may conflict with the medicine carriage setup. '
            + 'Review documentation and consider alternatives.',
        })))
      }

      usCompliance.notes.forEach(n => {
        applicableRules.push({
          id: `us-note-${n.replace(/\s+/g, '-').toLowerCase()}`,
          category: 'destination-guidance',
          rule: n,
          status: 'applicable',
          source: US_OFFICIAL_SOURCES,
          explanation: 'US guidance for medicine carriage.',
        })
      })

      satisfiedRules.push(...usCompliance.notes.map(n => ({
        id: `us-satisfied-${n.replace(/\s+/g, '-').toLowerCase()}`,
        category: 'destination-compliance',
        rule: n,
        status: 'satisfied',
        source: US_OFFICIAL_SOURCES,
        explanation: 'US compliance note satisfied.',
      })))
    }

    // UK regulations
    else if (destinationCountryCode === 'GB' || destinationCountryCode === 'UK') {
      const ukCompliance = validateUKCompliance(need)

      if (ukCompliance.violations.length > 0) {
        conflictingRules.push(...ukCompliance.violations.map(v => ({
          id: `uk-violation-${v.replace(/\s+/g, '-').toLowerCase()}`,
          category: 'destination-regulation',
          rule: v,
          status: 'conflicting',
          source: UK_OFFICIAL_SOURCES,
          explanation: 'UK regulations may conflict with the medicine carriage setup. '
            + 'Review documentation and consider alternatives.',
        })))
      }

      ukCompliance.notes.forEach(n => {
        applicableRules.push({
          id: `uk-note-${n.replace(/\s+/g, '-').toLowerCase()}`,
          category: 'destination-guidance',
          rule: n,
          status: 'applicable',
          source: UK_OFFICIAL_SOURCES,
          explanation: 'UK guidance for medicine carriage.',
        })
      })

      satisfiedRules.push(...ukCompliance.notes.map(n => ({
        id: `uk-satisfied-${n.replace(/\s+/g, '-').toLowerCase()}`,
        category: 'destination-compliance',
        rule: n,
        status: 'satisfied',
        source: UK_OFFICIAL_SOURCES,
        explanation: 'UK compliance note satisfied.',
      })))
    }

    // Add more destination regulations as needed...
    // Additional countries can be added here following the same pattern
  }

  // 3. Apply transit rules
  const transitRules = getTransitRules(journeySegment)
  const transitCompliance = validateTransitCompliance(need, journeySegment)

  if (transitCompliance.notes.length > 0) {
    transitCompliance.notes.forEach(n => {
      applicableRules.push({
        id: `transit-note-${n.replace(/\s+/g, '-').toLowerCase()}`,
        category: 'transit-guidance',
        rule: n,
        status: 'applicable',
        source: {
          issuingAuthority: 'Transit Rules Engine',
          title: 'General Transit Medicine Carriage Rules',
          canonicalUrl: '',
          effectiveDate: '',
          lastVerified: new Date().toISOString().split('T')[0],
          version: '',
        },
        explanation: n,
      })
    })
  }

  if (transitCompliance.violations.length > 0) {
    conflictingRules.push(...transitCompliance.violations.map(v => ({
      id: `transit-violation-${v.replace(/\s+/g, '-').toLowerCase()}`,
      category: 'transit-violation',
      rule: v,
      status: 'conflicting',
      source: {
        issuingAuthority: 'Transit Rules Engine',
        title: 'Transit Rules',
        canonicalUrl: '',
        effectiveDate: '',
        lastVerified: new Date().toISOString().split('T')[0],
        version: '',
      },
      explanation: v,
    })))
  }

  // 4. Apply airline policies (carrier-specific assistance, NOT legal requirements)
  if (airlineIataCode) {
    const airlineValidation = validateAirlineAcceptance(need, airlineIataCode)

    if (airlineValidation.warnings.length > 0) {
      airlineValidation.warnings.forEach(w => {
        applicableRules.push({
          id: `airline-warning-${w.replace(/\s+/g, '-').toLowerCase()}`,
          category: 'carrier-policy',
          rule: w,
          status: 'applicable',
          source: {
            issuingAuthority: airlineValidation.airline,
            title: `${airlineValidation.airline} Medicine Policy`,
            canonicalUrl: `https://${airlineValidation.airline.toLowerCase().replace(/\s+/g, '')}.com`,
            effectiveDate: '',
            lastVerified: new Date().toISOString().split('T')[0],
            version: '',
          },
          explanation: w,
        })
      })
    }

    airlineValidation.notes.forEach(n => {
      applicableRules.push({
        id: `airline-note-${n.replace(/\s+/g, '-').toLowerCase()}`,
        category: 'carrier-guidance',
        rule: n,
        status: 'applicable',
        source: {
          issuingAuthority: airlineValidation.airline,
          title: `${airlineValidation.airline} Medicine Policy`,
          canonicalUrl: `https://${airlineValidation.airline.toLowerCase().replace(/\s+/g, '')}.com`,
          effectiveDate: '',
          lastVerified: new Date().toISOString().split('T')[0],
          version: '',
        },
        explanation: n,
      })
    })
  }

  // 5. Flag uncertain/unknown requirements
  // If we don't have rules for a destination, flag it explicitly
  if (destinationCountryCode && !['US', 'GB', 'UK'].includes(destinationCountryCode)) {
    flaggedRules.push({
      id: 'unknown-destination-rules',
      category: 'unknown-rules',
      rule: `No specific destination regulations available for country code: ${destinationCountryCode}. `
        + 'Consult the destination country\'s embassy or official regulatory authority.',
      status: 'flagged',
      source: {
        issuingAuthority: 'Rules Engine',
        title: 'Unknown Destination Regulations',
        canonicalUrl: '',
        effectiveDate: '',
        lastVerified: new Date().toISOString().split('T')[0],
        version: 'dynamic',
      },
      explanation:
        'Regulations for this destination could not be automatically determined. '
        + 'Users should verify with the destination country\'s embassy or '
        + 'official regulatory body before travel.',
    })
  }

  // 6. Flag conflicting rules from different sources
  if (conflictingRules.length > 0) {
    // Add a summary conflicting rule
    conflictingRules.push({
      id: 'conflicting-rules-summary',
      category: 'conflicting-rules',
      rule: `Found ${conflictingRules.length} conflicting rule(s) across sources. `
        + 'Review each conflict carefully before travel. '
        + 'When rules conflict, prioritize the more restrictive requirement.',
      status: 'conflicting',
      source: {
        issuingAuthority: 'Rules Engine',
        title: 'Conflict Detection',
        canonicalUrl: '',
        effectiveDate: '',
        lastVerified: new Date().toISOString().split('T')[0],
        version: 'dynamic',
      },
      explanation:
        'The system has detected conflicting regulations from different '
        + 'official sources. Users should follow the most restrictive '
        + 'requirement and consult legal/regulatory experts if unsure.',
    })
  }

  // Compile summary
  const totalApplicable = applicableRules.length
  const totalSatisfied = satisfiedRules.length
  const totalFlagged = flaggedRules.length
  const totalConflicting = conflictingRules.length

  // Determine overall compliance status
  let overallStatus = 'unknown'
  if (totalConflicting > 0) {
    overallStatus = 'conflicting'
  } else if (totalFlagged > 0) {
    overallStatus = 'uncertain'
  } else if (totalSatisfied > 0 && totalApplicable > 0) {
    overallStatus = 'potentially-compliant'
  }

  return {
    need,
    journeySegment,
    airlineIataCode,
    applicableRules,
    satisfiedRules,
    flaggedRules,
    conflictingRules,
    summary: {
      totalApplicable,
      totalSatisfied,
      totalFlagged,
      totalConflicting,
      overallStatus,
    },
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Generates a printable checklist based on the rule matching results.
 * @param {Object} opts - Checklist generation options
 * @param {Object} opts.ruleMatchingResult - Result from matchRules()
 * @param {Object} [opts.preferences] - User preferences for checklist format
 * @returns {Object} Generated checklist
 */
export function generateChecklist(opts = {}) {
  const { ruleMatchingResult } = opts
  const { preferences = {} } = opts

  const {
    applicableRules,
    satisfiedRules,
    flaggedRules,
    conflictingRules,
    summary,
  } = ruleMatchingResult

  const need = ruleMatchingResult.need
  const journeySegment = ruleMatchingResult.journeySegment

  // Build checklist items
  const checklistItems = []

  // Add Indian rules section
  checklistItems.push({
    section: 'Indian Export Requirements',
    items: applicableRules
      .filter(r => r.category === 'documentation' || r.category === 'quantity')
      .map(r => ({
        rule: r.rule,
        status: r.status,
        explanation: r.explanation,
        source: r.source,
      })),
  })

  // Add destination country rules section
  if (summary.totalApplicable > 0) {
    checklistItems.push({
      section: 'Destination Country Regulations',
      items: applicableRules
        .filter(r => r.category === 'destination-guidance' || r.category === 'destination-regulation')
        .map(r => ({
          rule: r.rule,
          status: r.status,
          explanation: r.explanation,
          source: r.source,
        })),
    })
  }

  // Add transit rules section
  if (summary.totalApplicable > 0) {
    checklistItems.push({
      section: 'Transit Requirements',
      items: applicableRules
        .filter(r => r.category === 'transit-guidance')
        .map(r => ({
          rule: r.rule,
          status: r.status,
          explanation: r.explanation,
          source: r.source,
        })),
    })
  }

  // Add airline policies section (if available)
  if (journeySegment.carrier && journeySegment.carrier.iataCode) {
    const airlinePolicy = getAirlinePolicyByIata(journeySegment.carrier.iataCode)
    if (airlinePolicy) {
      checklistItems.push({
        section: `${airlinePolicy.airname} Carrier Policy`,
        items: applicableRules
          .filter(r => r.category === 'carrier-policy' || r.category === 'carrier-guidance')
          .map(r => ({
            rule: r.rule,
            status: r.status,
            explanation: r.explanation,
            source: r.source,
          })),
      })
    }
  }

  // Add flagged rules section (uncertain requirements)
  if (summary.totalFlagged > 0) {
    checklistItems.push({
      section: '⚠️ Flagged / Unknown Requirements',
      items: flaggedRules.map(r => ({
        rule: r.rule,
        status: r.status,
        explanation: r.explanation,
        source: r.source,
        note: 'Verify with destination country embassy before travel.',
      })),
    })
  }

  // Add conflicting rules section
  if (summary.totalConflicting > 0) {
    checklistItems.push({
      section: '⚠️ Conflicting Rules',
      items: conflictingRules.map(r => ({
        rule: r.rule,
        status: r.status,
        explanation: r.explanation,
        source: r.source,
        note: 'Follow the most restrictive requirement. Consult legal expert if unsure.',
      })),
    })
  }

  // Add satisfied rules section
  if (summary.totalSatisfied > 0) {
    checklistItems.push({
      section: '✅ Satisfied Requirements',
      items: satisfiedRules.map(r => ({
        rule: r.rule,
        status: r.status,
        explanation: r.explanation,
        source: r.source,
      })),
    })
  }

  // Generate summary
  const checklist = {
    title: 'Indian Traveller Medicine Compliance Checklist',
    journeyDetails: {
      origin: journeySegment?.origin?.name,
      destination: journeySegment?.destination?.name,
      carrier: journeySegment.carrier?.name,
    },
    generatedAt: ruleMatchingResult.generatedAt,
    summary: {
      totalApplicable: summary.totalApplicable,
      totalSatisfied: summary.totalSatisfied,
      totalFlagged: summary.totalFlagged,
      totalConflicting: summary.totalConflicting,
      overallStatus: summary.overallStatus,
    },
    checklistItems,
    importantNotes: [
      'This checklist is for guidance only and does not constitute',
      'a legal customs declaration. Always verify with official',
      'sources before travel.',
      'When rules conflict, follow the most restrictive requirement.',
      'Uncertain requirements are flagged - verify before travel.',
    ],
    dataMinimisation: {
      excludedSensitiveData: [], // No sensitive data included in public-facing checklist
      consentGiven: false,
    },
  }

  return checklist
}

/**
 * Exports an itinerary with all compliance information.
 * @param {Object} opts - Itinerary export options
 * @param {Object} opts.ruleMatchingResult - Result from matchRules()
 * @param {Object} [opts.format] - Export format (text, pdf, csv)
 * @returns {Object} Exported itinerary data
 */
export function exportItinerary(opts = {}) {
  const { ruleMatchingResult } = opts
  const { format = 'text' } = opts

  const {
    applicableRules,
    satisfiedRules,
    flaggedRules,
    conflictingRules,
    summary,
  } = ruleMatchingResult

  const need = ruleMatchingResult.need
  const journeySegment = ruleMatchingResult.journeySegment

  // Build itinerary data
  const itinerary = {
    format,
    exportedAt: new Date().toISOString(),
    journey: {
      origin: {
        country: journeySegment.origin?.name,
        countryCode: journeySegment.origin?.countryCode,
      },
      destination: {
        country: journeySegment.destination?.name,
        countryCode: journeySegment.destination?.countryCode,
      },
      transitCountries: journeySegment.transitCountries?.map(t => t.name).filter(Boolean),
      travelMode: journeySegment.travelMode,
      carrier: journeySegment.carrier?.name,
    },
    travellerNeed: {
      brandName: need.brandName,
      genericName: need.genericName,
      classification: need.classification,
      prescribedQuantity: need.prescribedQuantity,
      carriedQuantity: need.carriedQuantity,
      quantityUnit: need.quantityUnit,
      inOriginalPackaging: need.inOriginalPackaging,
      hasDoctorLetter: need.hasDoctorLetter,
    },
    complianceSummary: {
      totalApplicable: summary.totalApplicable,
      totalSatisfied: summary.totalSatisfied,
      totalFlagged: summary.totalFlagged,
      totalConflicting: summary.totalConflicting,
      overallStatus: summary.overallStatus,
    },
    rules: {
      applicable: applicableRules.map(r => ({
        category: r.category,
        rule: r.rule,
        status: r.status,
        source: r.source,
      })),
      satisfied: satisfiedRules.map(r => ({
        category: r.category,
        rule: r.rule,
        status: r.status,
        source: r.source,
      })),
      flagged: flaggedRules.map(r => ({
        category: r.category,
        rule: r.rule,
        status: r.status,
        source: r.source,
      })),
      conflicting: conflictingRules.map(r => ({
        category: r.category,
        rule: r.rule,
        status: r.status,
        source: r.source,
      })),
    },
    disclaimer:
      'This itinerary is for personal planning guidance only. ',
      'It does not constitute a legal customs declaration or',
      'official permission. travellers must comply with all',
      'destination country regulations and airline policies.',
  }

  return itinerary
}

/**
 * Full workflow: route selection -> need profiling -> rule matching -> checklist generation.
 * @param {Object} opts - Full workflow options
 * @param {Object} opts.origin - Origin country info
 * @param {Object} opts.destination - Destination country info
 * @param {Array} opts.transitCountries - Transit countries
 * @param {Object} opts.carrier - Carrier info
 * @param {Object} opts.travellerNeed - Traveller need data
 * @param {string} [opts.airlineIataCode] - Airline IATA code
 * @returns {Object} Full workflow result
 */
export async function runFullWorkflow(opts = {}) {
  const {
    origin,
    destination,
    transitCountries = [],
    carrier,
    travellerNeed,
    airlineIataCode,
  } = opts

  // Step 1: Route selection
  const routeResult = selectRoute({
    origin,
    destination,
    transitCountries,
    carrier,
  })

  // Step 2: Need profiling
  const needResult = profileTravellerNeed({
    travellerNeed,
    originCountry: origin?.countryCode || 'India',
  })

  // Step 3: Rule matching
  const matchResult = matchRules({
    need: needResult.need,
    journeySegment: routeResult.journeySegment,
    airlineIataCode,
  })

  // Step 4: Checklist generation
  const checklist = generateChecklist({
    ruleMatchingResult: matchResult,
  })

  // Step 5: Itinerary export
  const itinerary = exportItinerary({
    ruleMatchingResult: matchResult,
  })

  // Advance workflow stages (would be integrated with actual workflow state)
  const workflow = createWorkflow({
    sourceReferences: [
      INDIAN_REGULATORY_AUTHORITY,
      ...(destinationCountryCode === 'US' ? [US_OFFICIAL_SOURCES] : []),
      ...(destinationCountryCode === 'GB' || destinationCountryCode === 'UK' ? [UK_OFFICIAL_SOURCES] : []),
    ],
  })

  workflow = advanceStage(workflow, 'needProfiling')
  workflow = advanceStage(workflow, 'ruleMatching')
  workflow = advanceStage(workflow, 'checklistGeneration')

  return {
    routeResult,
    needResult,
    matchResult,
    checklist,
    itinerary,
    workflow,
  }
}

export default {
  selectRoute,
  profileTravellerNeed,
  matchRules,
  generateChecklist,
  exportItinerary,
  runFullWorkflow,
}