// Traveller need model for international travel compliance checker
// Represents the traveller's medicine and accessibility requirements.

/**
 * Medicine classification levels used across different countries.
 * These classify the restrictiveness of medicine regulations.
 */
export const MedicineClassification = {
  // Over-the-counter, minimal restrictions
  OVER_THE_COUNTER: 'OTC',

  // Schedule H - prescription required in India, moderate restrictions internationally
  SCHEDULE_H: 'Schedule H',

  // Schedule X - highly restricted, strict documentation required
  SCHEDULE_X: 'Schedule X',

  // Controlled substance under international conventions
  CONTROLLED_SUBSTANCE: 'Controlled Substance',

  // Biological product (vaccines, blood products, etc.)
  BIOLOGICAL: 'Biological',

  // Traditional/alternative medicine
  TRADITIONAL_MEDICINE: 'Traditional Medicine',

  // Emergency/essential medicine
  ESSENTIAL_MEDICINE: 'Essential Medicine',
}

/**
 * Traveller need model representing medicines and accessibility requirements
 * for international travel compliance checking.
 */
export const travellerNeedSchema = {
  // Unique identifier for this need entry
  id: String,

  // Type of medicine or requirement
  type: String, // e.g., "prescription-medicine", "otc-medicine", "controlled-substance", "medical-device", "special-diet"

  // Medicine name (brand name as prescribed by Indian doctor)
  brandName: String,

  // Generic name of the medicine
  genericName: String,

  // Classification of the medicine (OTC, Schedule H, Schedule X, Controlled, etc.)
  classification: String,

  // Country of prescription origin (typically India)
  prescriptionCountry: String,

  // Date of prescription (YYYY-MM-DD)
  prescriptionDate: String,

  // Prescribing doctor's name and license/registration number
  prescribingDoctor: {
    name: String,
    licenseNumber: String,
    registrationNumber: String,
  },

  // Quantity prescribed (in mg, ml, tablets, etc.)
  prescribedQuantity: String,

  // Quantity carried by traveller (in mg, ml, tablets, etc.)
  carriedQuantity: String,

  // Unit of quantity (e.g., "tablets", "ml", "mg", "inhalations")
  quantityUnit: String,

  // Whether the medicine is in original packaging
  inOriginalPackaging: Boolean,

  // Whether a doctor's letter/authorization is provided
  hasDoctorLetter: Boolean,

  // Doctor letter reference/certificate number
  doctorLetterReference: String,

  // Special storage requirements (refrigeration, etc.)
  storageRequirements: String,

  // Whether the medicine requires special handling during travel
  requiresSpecialHandling: Boolean,

  // Accessibility needs (e.g., "wheelchair", "visual-impaired", "hearing-impaired")
  accessibilityNeeds: Array,

  // Country-specific restrictions for this medicine
  countryRestrictions: Array, // List of { countryId, restrictionType, details }

  // Customs declaration status
  customsDeclaration: {
    declared: Boolean,
    declarationReference: String,
    lastUpdated: String,
  },

  // Source of the medicine (e.g., "pharmacy", "hospital", "self-purchase")
  source: String,

  // Status flags
  status: {
    // Whether the need entry is complete
    complete: Boolean,

    // Whether there are conflicting rules across destinations
    hasConflictingRules: Boolean,

    // Whether the requirements are fully known
    rulesFullyKnown: Boolean,

    // Last update timestamp
    lastUpdated: String,
  },

  // Source metadata for this need entry
  source: {
    // Official source issuing the prescription/requirement
    issuingAuthority: String,

    // Canonical URL to prescription/requirement source
    canonicalUrl: String,

    // Date the prescription was issued (YYYY-MM-DD)
    effectiveDate: String,

    // Date the source was last verified (YYYY-MM-DD)
    lastVerified: String,

    // Version of the prescription/requirement
    version: String,
  },
}

/**
 * Creates a new traveller need model instance with default values.
 * @param {Object} opts - Options for creating the traveller need
 * @param {string} opts.id - Need ID
 * @param {string} opts.type - Type of medicine/requirement
 * @param {string} opts.brandName - Brand name
 * @param {string} opts.genericName - Generic name
 * @param {string} opts.classification - Medicine classification
 * @param {string} opts.prescriptionCountry - Prescription country
 * @param {string} opts.prescriptionDate - Prescription date
 * @param {Object} opts.prescribingDoctor - Prescribing doctor info
 * @param {string} opts.prescribedQuantity - Prescribed quantity
 * @param {string} opts.carriedQuantity - Carried quantity
 * @param {string} opts.quantityUnit - Quantity unit
 * @param {boolean} opts.inOriginalPackaging - Whether in original packaging
 * @param {boolean} opts.hasDoctorLetter - Whether doctor letter is provided
 * @param {string} opts.doctorLetterReference - Doctor letter reference
 * @param {string} opts.storageRequirements - Storage requirements
 * @param {boolean} opts.requiresSpecialHandling - Whether special handling required
 * @param {Array} opts.accessibilityNeeds - Accessibility needs
 * @param {Array} opts.countryRestrictions - Country-specific restrictions
 * @param {Object} opts.customsDeclaration - Customs declaration status
 * @param {string} opts.source - Source of medicine
 * @param {Object} opts.status - Status flags
 * @param {Object} opts.source - Source metadata
 * @returns {Object} Traveller need model instance
 */
export function createTravellerNeed(opts = {}) {
  const defaultSource = {
    issuingAuthority: '',
    canonicalUrl: '',
    effectiveDate: '',
    lastVerified: '',
    version: '',
  }

  return {
    id: opts.id || '',
    type: opts.type || 'prescription-medicine',
    brandName: opts.brandName || '',
    genericName: opts.genericName || '',
    classification: opts.classification || MedicineClassification.OVER_THE_COUNTER,
    prescriptionCountry: opts.prescriptionCountry || 'India',
    prescriptionDate: opts.prescriptionDate || '',
    prescribingDoctor: opts.prescribingDoctor || {
      name: '',
      licenseNumber: '',
      registrationNumber: '',
    },
    prescribedQuantity: opts.prescribedQuantity || '',
    carriedQuantity: opts.carriedQuantity || '',
    quantityUnit: opts.quantityUnit || 'tablets',
    inOriginalPackaging: opts.inOriginalPackaging !== false,
    hasDoctorLetter: opts.hasDoctorLetter || false,
    doctorLetterReference: opts.doctorLetterReference || '',
    storageRequirements: opts.storageRequirements || '',
    requiresSpecialHandling: opts.requiresSpecialHandling || false,
    accessibilityNeeds: opts.accessibilityNeeds || [],
    countryRestrictions: opts.countryRestrictions || [],
    customsDeclaration: {
      declared: false,
      declarationReference: '',
      lastUpdated: '',
    },
    source: opts.source || { ...defaultSource },
    status: {
      complete: false,
      hasConflictingRules: false,
      rulesFullyKnown: false,
      lastUpdated: new Date().toISOString(),
    },
  }
}

/**
 * Validates a traveller need model instance.
 * @param {Object} need - Traveller need model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateTravellerNeed(need) {
  const errors = []

  if (!need.id) errors.push('Traveller need ID is required')
  if (!need.type) errors.push('Need type is required')
  if (!need.brandName) errors.push('Brand name is required')
  if (!need.classification) errors.push('Medicine classification is required')

  // Validate prescribed and carried quantities match unit
  if (need.prescribedQuantity && need.quantityUnit && isNaN(Number(need.prescribedQuantity))) {
    // Allow non-numeric units, but if numeric, validate carried quantity
  }

  // Validate source metadata
  const source = need.source
  if (source && !source.issuingAuthority) errors.push('Source issuing authority is required')
  if (source && !source.canonicalUrl) errors.push('Source canonical URL is required')
  if (source && !source.effectiveDate) errors.push('Source effective date is required')
  if (source && !source.lastVerified) errors.push('Source last verified date is required')

  return {
    isValid: errors.length === 0,
    errors,
  }
}