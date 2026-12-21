// USA medicine import rules for Indian travellers
// Based on FDA, CBP, and US customs regulations.
// This is sample data for demonstration purposes.

/**
 * United States destination regulations for Indian travellers carrying medicines.
 * Reference: FDA, CBP (Customs and Border Protection), DEA (for controlled substances)
 */

/**
 * US regulatory authority for medicine imports
 */
export const US_REGULATORY_AUTHORITY = 'FDA (Food and Drug Administration)'

/**
 * CBP (Customs and Border Protection) guidelines for travellers carrying medicines.
 * Reference: https://www.cbp.gov/travel/immigration/what-can-i-bring
 */
export const US_CBP_GUIDELINES = {
  // Whether a doctor's letter is required
  doctorLetterRequired: true,

  // Whether medicines must be in original prescription bottles
  originalPrescriptionBottlesRequired: true,

  // Maximum quantity allowed for personal use (typically 30-90 day supply)
  maximumPersonalQuantity: {
    // In tablets/capsules - typically 30-90 day supply
    tablets: '30-90 day supply',

    // In millilitres for liquids (3-1-1 rule for carry-on, but different for checked luggage)
    ml: {
      carryOn: '3.4 oz (100ml) limit per container (TSA 3-1-1 rule)',
      checkedLuggage: 'No specific quantity limit but must be declared',
    },
  },

  // Controlled substance restrictions
  controlledSubstances: {
    // Schedule II-V controlled substances require DEA registration
    requireDEAPrescription: true,

    // Common controlled substances monitored by DEA
    monitoredSubstances: [
      ' opioid pain medications',
      ' benzodiazepines (e.g., diazepam/Valium)',
      ' stimulants (e.g., methylphenidate/ Ritalin)',
      ' anabolic steroids',
    ],
  },

  // Declaration requirements
  declaration: {
    // Whether medicines must be declared at customs
    mustDeclare: true,

    // Declaration process
    declarationProcess: 'Declare at CBP checkpoint, present medicine and documentation',

    // Penalties for non-declaration
    penalties: 'Confiscation, fines, or seizure of medicine',
  },

  // Exemptions
  exemptions: {
    // OTC medicines are generally allowed
    overCounterMedicinesAllowed: true,

    // Emergency supplies may be allowed with documentation
    emergencySupplies: 'May be allowed with doctor\'s letter',
  },
}

/**
 * Official US sources for medicine import regulations.
 */
export const US_OFFICIAL_SOURCES = {
  // FDA website for medicine information
  FDA: {
    issuingAuthority: 'U.S. Food and Drug Administration',
    canonicalUrl: 'https://www.fda.gov',
    effectiveDate: '1962-05-01', // FDA establishment
    lastVerified: '2024-01-15',
    version: 'current',
    description: 'Primary regulator for pharmaceuticals in the United States',
  },

  // CBP travel guidelines
  CBP: {
    issuingAuthority: 'U.S. Customs and Border Protection',
    canonicalUrl: 'https://www.cbp.gov',
    effectiveDate: '2018-01-01', // Updated guidelines
    lastVerified: '2024-06-01',
    version: 'v2024.1',
    description: 'Guidelines for what can be brought into the United States',
  },

  // DEA for controlled substances
  DEA: {
    issuingAuthority: 'Drug Enforcement Administration',
    canonicalUrl: 'https://www.dea.gov',
    effectiveDate: '1973-07-01',
    lastVerified: '2024-03-01',
    version: 'current',
    description: 'Regulation of controlled substances in the United States',
  },
}

/**
 * US-specific medicine classification system.
 * Maps Indian medicine classifications to US equivalents where possible.
 */
export const US_MEDICINE_CLASSIFICATION = {
  // Indian Schedule H medicines map to prescription-only in US
  SCHEDULE_H: 'Prescription-only (Rx) - Requires valid prescription',

  // Indian Schedule X medicines map to strict prescription in US
  SCHEDULE_X: 'Strictly prescription-only - Additional restrictions apply',

  // OTC medicines in India may be Rx in US
  OVER_THE_COUNTER: 'May require prescription in US (varies by medicine)',

  // Controlled substances have additional DEA regulations
  CONTROLLED_SUBSTANCE: 'DEA-regulated - Additional paperwork and limits apply',
}

/**
 * Validates US compliance for an Indian traveller's medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @returns {Object} Validation result with compliance status and notes
 */
export function validateUSCompliance(travellerNeed) {
  const violations = []
  const notes = []

  // Check if doctor's letter is present
  if (!travellerNeed.hasDoctorLetter) {
    notes.push(
      'Recommendation: Carry a doctor\'s letter for US entry, '
        + 'especially for prescription medicines.',
    )
  }

  // Check quantity limits
  if (travellerNeed.carriedQuantity) {
    const qty = travellerNeed.carriedQuantity
    const unit = travellerNeed.quantityUnit || 'tablets'

    // US typically allows 30-90 day supply for personal use
    // 30 days is a safe minimum assumption
    const maxAllowed = 30 // conservative estimate in tablet units

    if (unit === 'tablets' || unit === 'capsules') {
      // Rough check: if quantity exceeds 30 tablets, flag it
      const qtyNum = parseInt(qty, 10)
      if (qtyNum > maxAllowed && !travellerNeed.doctorLetterReference) {
        violations.push(
          `Quantity of ${qty} ${unit} may exceed 30-day supply without doctor's letter`,
        )
      }
    }
  }

  // Check if medicine is in original packaging
  if (!travellerNeed.inOriginalPackaging) {
    notes.push(
      'Recommendation: Keep medicines in original packaging with '
        'pharmacy labels when travelling to the US.',
    )
  }

  // Check for controlled substances
  if (travellerNeed.classification === 'Schedule X' || travellerNeed.classification === 'Controlled Substance') {
    violations.push(
      'Controlled substances require DEA-compliant documentation. '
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
 * Gets the US declaration requirement for a specific medicine.
 * @param {Object} travellerNeed - The traveller's medicine need entry
 * @returns {Object} Declaration requirement details
 */
export function getUSDeclarationRequirement(travellerNeed) {
  const needsDeclaration = travellerNeed.classification !== 'OTC'

  return {
    mustDeclare: needsDeclaration,
    declarationType: needsDeclaration ? 'Medicine with doctor\'s letter' : 'None required',
    declarationNotes: needsDeclaration
      ? 'Declare at CBP checkpoint and present prescription/doctor letter'
      : 'No declaration needed for OTC medicines',
  }
}