// UK medicine import rules for Indian travellers
// Based on MHRA and UK customs regulations.

/**
 * United Kingdom destination regulations for Indian travellers carrying medicines.
 * Based on MHRA (Medicines and Healthcare products Regulatory Agency)
 * and UK customs guidelines.
 */

/**
 * UK regulatory authority for medicine imports
 */
export const UK_REGULATORY_AUTHORITY = 'MHRA (Medicines and Healthcare products Regulatory Agency)'

/**
 * UK customs guidelines for travellers carrying medicines.
 * Reference: https://www.gov.uk/guide-to-custommes/what-you-can-bring
 */
export const UK_CUSTOMS_GUIDELINES = {
  // Whether a doctor's letter is required
  doctorLetterRequired: true,

  // Whether medicines must be in original packaging
  originalPackagingRequired: true,

  // Maximum quantity allowed for personal use
  maximumPersonalQuantity: {
    tablets: '3-month supply (maximum)',
    ml: '100ml per container for carry-on (liquid rules)',
  },

  // Controlled substance restrictions
  controlledSubstances: {
    // Controlled drugs require specific authorization
    requireControlledDrugAuthorization: true,

    // Common controlled substances
    monitoredSubstances: [
      ' opioid preparations',
      ' benzodiazepines',
      ' pregabalin and gabapentin',
      ' anabolic steroids',
    ],
  },

  // Declaration requirements
  declaration: {
    mustDeclare: true,
    declarationProcess: 'Declare at UK border control, present medicine and documentation',
    penalties: 'Confiscation possible; may face civil penalties for controlled drugs',
  },

  // Exemptions
  exemptions: {
    overCounterMedicinesAllowed: true,
    emergencySupplies: 'May be allowed with doctor\'s letter and within quantity limits',
  },
}

/**
 * Official UK sources for medicine import regulations.
 */
export const UK_OFFICIAL_SOURCES = {
  // MHRA website
  MHRA: {
    issuingAuthority: 'Medicines and Healthcare products Regulatory Agency',
    canonicalUrl: 'https://www.gov.uk/medicines-and-healthcare-products-regulatory-agency',
    effectiveDate: '2021-01-01', // Post-Brexit MHRA operations
    lastVerified: '2024-05-01',
    version: 'current',
    description: 'UK regulator for medicines and healthcare products',
  },

  // GOV.UK customs guidelines
  GOV_UK: {
    issuingAuthority: 'UK Government',
    canonicalUrl: 'https://www.gov.uk/guide-to-custommes/what-you-can-bring',
    effectiveDate: '2020-01-01',
    lastVerified: '2024-06-15',
    version: 'v2024.2',
    description: 'UK customs guidelines on what you can bring into the country',
  },
}

/**
 * UK medicine classification system.
 * Maps Indian medicine classifications to UK equivalents.
 */
export const UK_MEDICINE_CLASSIFICATION = {
  // Indian Schedule H medicines map to POM (Prescription Only Medicine) in UK
  SCHEDULE_H: 'Prescription Only Medicine (POM) - Requires valid UK prescription or doctor letter',

  // Indian Schedule X medicines map to POM with additional restrictions
  SCHEDULE_X: 'Prescription Only Medicine with special restrictions',

  // OTC medicines in India may be POM or GSL in UK
  OVER_THE_COUNTER: 'May be Pharmacy (P) or General Sales List (GSL) in UK - varies by medicine',

  // Controlled substances have additional Home Office regulations
  CONTROLLED_SUBSTANCE: 'Controlled Drug - Requires Home Office authorization',
}

/**
 * Validates UK compliance for an Indian traveller's medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @returns {Object} Validation result with compliance status and notes
 */
export function validateUKCompliance(travellerNeed) {
  const violations = []
  const notes = []

  // Check if doctor's letter is present
  if (!travellerNeed.hasDoctorLetter) {
    notes.push(
      'Recommendation: Carry a doctor\'s letter for UK entry, '
        + 'especially for prescription medicines (POM).',
    )
  }

  // Check quantity limits (3-month supply rule)
  if (travellerNeed.carriedQuantity) {
    const qty = travellerNeed.carriedQuantity
    const unit = travellerNeed.quantityUnit || 'tablets'

    // UK allows 3-month supply maximum for personal use
    const maxAllowed = 90 // in tablet units, conservative estimate

    if (unit === 'tablets' || unit === 'capsules') {
      const qtyNum = parseInt(qty, 10)
      if (qtyNum > maxAllowed && !travellerNeed.doctorLetterReference) {
        violations.push(
          `Quantity of ${qty} ${unit} may exceed 3-month supply without doctor's letter`,
        )
      }
    }
  }

  // Check if medicine is in original packaging
  if (!travellerNeed.inOriginalPackaging) {
    notes.push(
      'Recommendation: Keep medicines in original packaging with '
        'pharmacy labels when travelling to the UK.',
    )
  }

  // Check for controlled substances
  if (travellerNeed.classification === 'Schedule X' || travellerNeed.classification === 'Controlled Substance') {
    violations.push(
      'Controlled drugs require specific UK authorization. '
        'Consult embassy/consulate before travel.',
    )
  }

  return {
    isCompliant: violations.length === 0,
    violations,
    notes,
    recommendation:
      violations.length > 0
        ? 'Review documentation and consider carrying doctor\'s letter'
        : 'Compliance looks good - ensure doctor\'s letter and original packaging',
  }
}

/**
 * Gets the UK declaration requirement for a specific medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @returns {Object} Declaration requirement details
 */
export function getUKDeclarationRequirement(travellerNeed) {
  const needsDeclaration = travellerNeed.classification !== 'OTC'

  return {
    mustDeclare: needsDeclaration,
    declarationType: needsDeclaration ? 'Medicine with doctor\'s letter' : 'None required',
    declarationNotes: needsDeclaration
      ? 'Declare at UK border control and present prescription/doctor letter'
      : 'No declaration needed for OTC medicines',
  }
}