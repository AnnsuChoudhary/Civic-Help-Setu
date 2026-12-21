/**
 * Foreign Remittance Purpose fixtures (#3951)
 *
 * Fixtures for multiple countries, account types, and agreement statuses.
 * Used for unit testing, integration testing, and end-to-end test data.
 *
 * Strict Non-Inference Rule:
 * Missing fields (fees, deadlines, eligibility criteria, regulatory thresholds)
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented.
 */

// ============================================================
// India-focused remittance scenarios
// ============================================================

export const INDIAN_RESIDENT_SCENARIOS = {
  education: {
    id: 'india-resident-education',
    residency: 'indian_resident',
    country: 'India',
    purpose: 'education',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12345',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-01-15',
    description: 'Remittance for education purposes by Indian residents',
    requiredEvidence: ['bank_transfer_record', 'education_admission_letter'],
    rbiCategory: 'education_remittance',
  },
  medical: {
    id: 'india-resident-medical',
    residency: 'indian_resident',
    country: 'India',
    purpose: 'medical_expenses',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12346',
    effectiveDate: '2023-06-15',
    lastVerified: '2025-03-20',
    description: 'Remittance for medical expenses by Indian residents',
    requiredEvidence: ['bank_transfer_record', 'medical_bill'],
    rbiCategory: 'medical_remittance',
  },
  family: {
    id: 'india-resident-family',
    residency: 'indian_resident',
    country: 'India',
    purpose: 'family_maintenance',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12347',
    effectiveDate: '2024-03-01',
    lastVerified: '2025-02-10',
    description: 'Remittance for family maintenance by Indian residents',
    requiredEvidence: ['bank_transfer_record'],
    rbiCategory: 'family_maintenance_remittance',
  },
};

// ============================================================
// NRI-focused remittance scenarios
// ============================================================

export const NRI_SCENARIOS = {
  pension: {
    id: 'nri-pension',
    residency: 'non_resident_indian',
    country: 'India',
    purpose: 'pension',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12348',
    effectiveDate: '2023-10-01',
    lastVerified: '2025-04-05',
    description: 'Pension remittance for NRIs',
    requiredEvidence: ['bank_transfer_record', 'pension_slip'],
    rbiCategory: 'nri_pension',
  },
  family_maintenance: {
    id: 'nri-family-support',
    residency: 'non_resident_indian',
    country: 'India',
    purpose: 'family_maintenance',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12349',
    effectiveDate: '2024-01-15',
    lastVerified: '2025-01-25',
    description: 'Family maintenance remittance by NRIs',
    requiredEvidence: ['bank_transfer_record'],
    rbiCategory: 'nri_family_maintenance',
  },
  gift: {
    id: 'nri-gift',
    residency: 'non_resident_indian',
    country: 'India',
    purpose: 'gift',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12350',
    effectiveDate: '2023-12-01',
    lastVerified: '2025-02-15',
    description: 'Gift remittance by NRIs',
    requiredEvidence: ['bank_transfer_record'],
    rbiCategory: 'nri_gift',
  },
};

// ============================================================
// Destination country specific scenarios
// ============================================================

export const DESTINATION_COUNTRY_SCENARIOS = {
  usa: {
    id: 'usa-education',
    residency: 'indian_resident',
    country: 'United States',
    purpose: 'education',
    authority: 'us_ofac',
    sourceUrl: 'https://ofac.treasury.gov/edu',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-01-15',
    description: 'Education remittance to United States',
    requiredEvidence: ['bank_transfer_record', 'i20_or_ds2019'],
    usaRegulation: '31 CFR § 501.603',
  },
  uk: {
    id: 'uk-medical',
    residency: 'indian_resident',
    country: 'United Kingdom',
    purpose: 'medical_expenses',
    authority: 'uk_hmrc',
    sourceUrl: 'https://www.gov.uk/hmrc/foreign-transfers',
    effectiveDate: '2023-07-01',
    lastVerified: '2025-03-10',
    description: 'Medical expenses remittance to United Kingdom',
    requiredEvidence: ['bank_transfer_record', 'medical_bill'],
    ukRegulation: 'HMRC International Guidance',
  },
  uae: {
    id: 'uae-family',
    residency: 'indian_resident',
    country: 'United Arab Emirates',
    purpose: 'family_maintenance',
    authority: 'authorized_dealer',
    sourceUrl: 'https://www.centralbank.ae',
    effectiveDate: '2024-02-01',
    lastVerified: '2025-02-20',
    description: 'Family maintenance remittance to UAE',
    requiredEvidence: ['bank_transfer_record'],
    bankPolicy: 'rbi_mandated',
  },
  australia: {
    id: 'australia-business',
    residency: 'indian_resident',
    country: 'Australia',
    purpose: 'business_investment',
    authority: 'ca_osfi',
    sourceUrl: 'https://www.apra.gov.au',
    effectiveDate: '2023-11-01',
    lastVerified: '2025-04-01',
    description: 'Business investment remittance to Australia',
    requiredEvidence: ['bank_transfer_record', 'business_registration'],
    australiaRegulation: 'APRA APS 110',
  },
};

// ============================================================
// Conflict/source-conflict fixtures
// ============================================================

export const CONFLICT_SCENARIOS = {
  conflicting_rbi_bank: {
    id: 'conflict-rbi-bank',
    residency: 'indian_resident',
    country: 'India',
    purpose: 'education',
    authority: 'conflicting',
    sourceUrl: null,
    effectiveDate: null,
    lastVerified: null,
    description: 'Scenario with conflicting RBI and bank-specific rules',
    note: 'RBI rules and bank-specific policies may differ; user should verify with both',
    status: 'conflicting',
  },
  stale_rule: {
    id: 'stale-rbi-rule',
    residency: 'indian_resident',
    country: 'India',
    purpose: 'medical_expenses',
    authority: 'rbi',
    sourceUrl: 'https://rbi.org.in/old-circular/2018',
    effectiveDate: '2018-01-01',
    lastVerified: '2023-01-01', // over 180 days stale
    description: 'Old RBI rule potentially stale beyond verification threshold',
    stalenessWarning: 'Rule last verified over 180 days ago; re-verification recommended',
    status: 'stale',
  },
};

// ============================================================
// Unsupported / error state fixtures
// ============================================================

export const ERROR_SCENARIOS = {
  unsupported_country: {
    id: 'unsupported-country',
    residency: 'indian_resident',
    country: 'Unknown Country',
    purpose: 'other',
    authority: 'unknown',
    sourceUrl: null,
    effectiveDate: null,
    lastVerified: null,
    description: 'Country not currently supported in the system',
    handling: 'Shows guidance with explicit unknown-rule flagging',
    status: 'unsupported',
  },
  empty_purpose: {
    id: 'empty-purpose',
    residency: 'indian_resident',
    country: 'India',
    purpose: null,
    authority: 'unknown',
    sourceUrl: null,
    effectiveDate: null,
    lastVerified: null,
    description: 'No purpose selected; prompts user to select a transfer purpose',
    status: 'empty',
  },
};

// ============================================================
// Export all fixtures
// ============================================================

export {
  INDIAN_RESIDENT_SCENARIOS,
  NRI_SCENARIOS,
  DESTINATION_COUNTRY_SCENARIOS,
  CONFLICT_SCENARIOS,
  ERROR_SCENARIOS,
};
