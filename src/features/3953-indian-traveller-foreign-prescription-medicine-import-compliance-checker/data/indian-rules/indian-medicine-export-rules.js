// Indian medicine export rules for international travellers
// These represent the rules that apply when Indian citizens carry medicines abroad.
// Based on official Indian government regulations.

/**
 * @file Indian medicine export rules
 * @module src/features.3953-indian-traveller-foreign-prescription-medicine-import-compliance-checker.data.indian-rules.indian-medicine-export-rules
 */

/**
 * Regulatory authority for medicine exports from India
 */
export const INDIAN_REGULATORY_AUTHORITY = 'CDSCO (Central Drugs Standard Control Organisation)'

/**
 * Maximum quantity of prescription medicines an Indian traveller can carry
 * without prior permission, for personal use.
 */
export const MAX_PRESCRIPTION_QUANTITY_PERSONAL_USE = {
  // In tablets/capsules (30-day supply rule)
  tablets: 30,

  // In millilitres for liquids
  ml: 100,

  // Note: Quantities exceeding this may require special permission
  note: 'Quantities beyond 30-day supply or 100ml for liquids may require '
    + 'a doctor\'s prescription letter and prior permission from '
    + 'concerned foreign embassy/consulate.',
}

/**
 * Required documentation for carrying prescription medicines from India
 */
export const REQUIRED_DOCUMENTATION = {
  // Original prescription from a registered medical practitioner
  originalPrescription: {
    required: true,
    description: 'Prescription must be from a registered medical practitioner '
      + 'with doctor\'s signature, stamp, and date.',
  },

  // Medicine in original packaging
  originalPackaging: {
    required: true for non-OTC medicines,
    description: 'Medicines should be in their original packaging with '
      'pharmacy label intact wherever possible.',
  },

  // Doctor's letter/authorization
  doctorLetter: {
    required: false, // Recommended for long trips or controlled substances
    description: 'A letter from the prescribing doctor on letterhead '
      + 'containing: patient name, medicine name, dosage, frequency, '
      + 'treatment duration, and statement that medicine is for personal use.',
  },
}

/**
 * Controlled substances list under Indian law that have international
 * import restrictions.
 * Note: This is not exhaustive and travellers should verify with destination country.
 */
export const INDIAN_CONTROLLED_SUBSTANCES = [
  ' narcotic analgesics (e.g., morphine, pethidine)',
  ' psychotropic substances (e.g., diazepam, clonazepam)',
  ' stimulants (e.g., methylphenidate)',
  ' cough syrups with codeine',
]

/**
 * Special provisions for essential medicines (e.g., insulin, thyroid medication)
 */
export const ESSENTIAL_MEDICINE_PROVISIONS = {
  // Insulin and refrigerated medicines
  refrigeratedMedicines: {
    requiresCoolingPack: true,
    airlineNotification: true,
    doctorLetterStronglyRecommended: true,
  },

  // Thyroid medication and hormone therapies
  hormoneTherapies: {
    carryDoctorLetter: true,
    originalPackagingRecommended: true,
  },
}

/**
 * Quantity limits for common medicine categories (30-day supply rule)
 * Based on typical Indian prescription patterns.
 */
export const QUANTITY_LIMITS_BY_CATEGORY = {
  // Pain relievers and anti-inflammatories
  analgesics: 30, // 30 tablets/capsules

  // Antibiotics
  antibiotics: 30, // 30 capsules/tablets (complete course)

  // Chronic condition medicines (diabetes, hypertension)
  chronicConditionMeds: 90, // 90-day supply allowed with doctor letter

  // Allergy medicines
  allergyMeds: 30, // 30 tablets

  // Mental health medicines (psychotropics)
  psychotropicMeds: {
    quantity: 30,
    requiresDoctorLetter: true,
    additionalDocumentation: true,
  },

  // Respiratory medicines (inhalers, etc.)
  respiratoryMeds: 30, // 30 inhalations/units
}

/**
 * Indian traveller checklist - minimum requirements
 */
export const INDIAN_TRAVELLER_CHECKLIST = {
  // Mandatory items
  mandatory: [
    'Original prescription from registered medical practitioner',
    'Medicine in original packaging (where feasible)',
    'Doctor\'s letter for controlled substances or long trips',
  ],

  // Recommended items
  recommended: [
    'Copy of prescription (digital + printed)',
    'Medicine in original labeled packaging',
    'List of generic names (brand names may vary internationally)',
    'Contact information of prescribing doctor',
    'Airline-specific policy verification',
  ],

  // Optional items
  optional: [
    'Translation of prescription into destination country language',
    'Additional doctor letters for multiple medicines',
    'Cooling packs for temperature-sensitive medicines',
  ],
}

/**
 * Gets the maximum allowed quantity for a medicine category.
 * @param {string} category - Medicine category
 * @returns {number|Object} Maximum allowed quantity or category details
 */
export function getMaxQuantity(category) {
  const limits = QUANTITY_LIMITS_BY_CATEGORY
  if (limits[category] && typeof limits[category] === 'number') {
    return limits[category]
  }
  if (limits[category] && typeof limits[category] === 'object') {
    return limits[category]
  }
  return 30 // default 30-day supply
}

/**
 * Checks if a medicine category requires a doctor's letter under Indian rules.
 * @param {string} category - Medicine category
 * @returns {boolean} Whether a doctor's letter is required
 */
export function requiresDoctorLetter(category) {
  const categoryData = QUANTITY_LIMITS_BY_CATEGORY[category]
  if (!categoryData) return false
  if (typeof categoryData === 'object') {
    return categoryData.requiresDoctorLetter === true || categoryData.additionalDocumentation === true
  }
  return false
}

/**
 * Checks if a medicine category has special quantity limits.
 * @param {string} category - Medicine category
 * @returns {Object|undefined} Category data or undefined
 */
export function getCategoryLimits(category) {
  return QUANTITY_LIMITS_BY_CATEGORY[category]
}