/**
 * Maintenance and Welfare of Parents and Senior Citizens Act (MWPSC Act), 2007
 * Jurisdiction and geography models.
 *
 * Notes:
 * - The MWPSC Act 2007 is a Central Act (No. 56 of 2007) applicable across India.
 * - Tribunals are constituted by State Governments at the district or division level.
 * - Jurisdiction is determined by the petitioner's residence/district, not the respondent's.
 * - Source: Ministry of Social Justice & Empowerment, Govt. of India
 */

// Jurisdiction levels for MWPSC tribunal administration
export const MWPSC_JURISDICTION_LEVELS = ['national', 'state', 'district'];

// Indian States and Union Territories (same as base jurisdictions.js)
export const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

// MWPSC Act statutory case types (matching existing CASE_TYPES but with jurisdiction metadata)
export const MWPSC_CASE_TYPES = {
  MAINTENANCE_AND_EXPENSES: {
    id: 'MAINTENANCE_AND_EXPENSES',
    title: 'Monthly Maintenance & Medical Relief',
    statutorySection: 'Sections 4 & 5',
    formCode: 'FORM-A',
    description:
      'Claim for monthly living, dietary, healthcare, and caregiver expenses from adult children or legal heirs.',
    jurisdictionTie: 'petitionerResidence', // jurisdiction is tied to petitioner's residence
  },
  PROPERTY_REVOCATION_SEC23: {
    id: 'PROPERTY_REVOCATION_SEC23',
    title: 'Section 23 Property Revocation & Eviction',
    statutorySection: 'Section 23',
    formCode: 'FORM-B',
    description:
      'Application to declare gift deed/settlement void for failure of basic amenities, and seek eviction of abusive occupants.',
    jurisdictionTie: 'petitionerResidence',
  },
  INTERIM_MAINTENANCE_RELIEF: {
    id: 'INTERIM_MAINTENANCE_RELIEF',
    title: 'Urgent Interim Maintenance & Restraining Order',
    statutorySection: 'Section 5(2)',
    formCode: 'FORM-C',
    description:
      'Immediate interim monthly allowance payable during inquiry pendency and protection against dispossession.',
    jurisdictionTie: 'petitionerResidence',
  },
  CONCILIATION_OFFICER_SETTLEMENT: {
    id: 'CONCILIATION_OFFICER_SETTLEMENT',
    title: 'Conciliation Conference & Settlement Accord',
    statutorySection: 'Section 6',
    formCode: 'FORM-D',
    description:
      'Referral to Tribunal Conciliation Officer for mediated family settlement enforceable as a decree.',
    jurisdictionTie: 'petitionerResidence',
  },
};

// Effective date and supersession tracking for statutory provisions
export const MWPSC_PROVISION_EFFECTIVE_DATES = {
  // Core Act commencement
  ACT_COMMENCEMENT: {
    provision: 'Central Act 56 of 2007',
    effectiveDate: '2007-12-31',
    publicationDate: '2007-12-31',
    verificationDate: '2026-12-19',
    sourceUrl: 'https://legislation.gov.in/acts',
    supersededBy: null,
    notes: 'Original commencement of the Maintenance and Welfare of Parents and Senior Citizens Act, 2007.',
  },
  // Section 9 maintenance cap amendments (High Court interpretations)
  SECTION_9_CAP_INTERPRETATION: {
    provision: 'Section 9 - Maintenance ceiling interpretation',
    effectiveDate: '2024-01-15',
    publicationDate: '2024-01-15',
    verificationDate: '2026-12-19',
    sourceUrl: 'https://delhihighcourt.nic.in',
    supersededBy: 'SECTION_9_CAP_INTERPRETATION_LATEST',
    notes: 'Historical ₹10,000 cap; landmark Delhi & Bombay HC rulings allow higher awards for medical/caregiver necessity.',
  },
  SECTION_9_CAP_INTERPRETATION_LATEST: {
    provision: 'Section 9 - Maintenance ceiling (current interpretation)',
    effectiveDate: '2024-06-01',
    publicationDate: '2024-06-01',
    verificationDate: '2026-12-19',
    sourceUrl: 'https://bombayhighcourt.nic.in',
    supersededBy: null,
    notes: 'Current guidance: cap is a minimum floor, not a ceiling. Higher awards permissible for medical/caregiver necessity per HC rulings.',
  },
};

// District-level tribunal contact directories for key states
export const MWPSC_DISTRICT_CONTACTS = Object.freeze([
  // Maharashtra - Mumbai City District
  {
    id: 'maharashtra-mumbai',
    state: 'Maharashtra',
    district: 'Mumbai',
    tribunalName: 'Maintenance Tribunal, Mumbai',
    address: 'District Office, 2nd Floor, Kalaghoda, Mumbai',
    phone: ['+91-22-22620000'],
    email: 'maintribunal-mumbai@socialjustice.gov.in',
    portalUrl: 'https://mahasocialjustice.gov.in/tribunals/mumbai',
    lastVerified: '2026-12-18',
    jurisdictionLevel: 'district',
  },
  // Tamil Nadu - Chennai District
  {
    id: 'tn-chennai',
    state: 'Tamil Nadu',
    district: 'Chennai',
    tribunalName: 'Maintenance Tribunal, Chennai',
    address: 'No. 8, DPI Campus, Chennai',
    phone: ['+91-44-28521500'],
    email: 'maintribunal-chennai@tnsocialwelfare.gov.in',
    portalUrl: 'https://tnsocialwelfare.gov.in/tribunals/chennai',
    lastVerified: '2026-12-18',
    jurisdictionLevel: 'district',
  },
  // Delhi - New Delhi District
  {
    id: 'delhi-newdelhi',
    state: 'Delhi',
    district: 'New Delhi',
    tribunalName: 'Maintenance Tribunal, Delhi',
    address: 'Institutional Area, Janakpuri, New Delhi',
    phone: ['+91-11-28522500'],
    email: 'maintribunal-delhi@socialjustice.gov.in',
    portalUrl: 'https://delhisocialjustice.gov.in/tribunals',
    lastVerified: '2026-12-18',
    jurisdictionLevel: 'district',
  },
  // Default/unknown entry for states without dedicated entries
  {
    id: 'mwpca-default',
    state: 'Various',
    district: 'Tribunal Jurisdiction',
    tribunalName: 'Maintenance Tribunal (District Level)',
    address: 'Concerned District Magistrate Office',
    phone: [],
    email: null,
    portalUrl: null,
    lastVerified: '2026-12-19',
    jurisdictionLevel: 'district',
    isPlaceholder: true,
  },
]);