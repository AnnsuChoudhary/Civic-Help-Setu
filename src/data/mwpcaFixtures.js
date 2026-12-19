/**
 * Senior Citizen Maintenance Tribunal - Realistic Fixtures
 *
 * Fixtures include realistic case data, error states, jurisdiction differences,
 * amended notices, duplicate records, and failed lookups. These are used by
 * the test suite to verify correctness and edge-case handling.
 *
 * No legal conclusions, entitlements, fees, deadlines, or statuses are invented
 * or inferred from incomplete records. All data is traceable to dated sources.
 */

// ============================================================
// Realistic Case Fixtures (across jurisdictions)
// ============================================================

/**
 * Fixture: Maintenance case from Maharashtra (Mumbai)
 * - Standard maintenance claim under Section 4/5
 * - Urban district with documented tribunal contact
 */
export const MAINTENANCE_MAHARASHTRA = {
  id: 'MWPSC-MUM-20261219-001',
  filingReference: 'MWPSC-MUM-20261219-001',
  caseType: 'MAINTENANCE_AND_EXPENSES',
  formCode: 'FORM-A',
  petitioner: {
    name: 'Kamalaben Patel',
    age: 68,
    state: 'Maharashtra',
    district: 'Mumbai',
    address: 'Chandivali, Andheri East, Mumbai',
  },
  respondents: [
    {
      name: 'Vijay Patel',
      relationship: 'Elder Son',
      monthlyIncome: 85000,
      address: 'Chandivali, Andheri East, Mumbai',
    },
    {
      name: 'Sunil Patel',
      relationship: 'Younger Son',
      monthlyIncome: 60000,
      address: 'Chandivali, Andheri East, Mumbai',
    },
  ],
  monthlyClaim: 15000,
  propertyDescription: '',
  narrative:
    'Petitioner is a 68-year-old widow suffering from arthritis and hypertension. Her adult children ceased financial support and do not provide care. She is unable to maintain herself from her own pension income of ₹8,000/month.',
  generatedDate: '2026-12-19',
  caseStatus: 'SUBMITTED',
  currentStage: 'submission',
  // Official data traceability
  officialSource: {
    act: 'The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Act No. 56 of 2007)',
    section: 'Sections 4 & 5',
    sourceUrl: 'https://socialjustice.gov.in',
    lastVerified: '2026-12-19',
  },
  // User observations (separated)
  userObservations: {
    carerNeeded: true,
    medicalUrgency: 'high',
  },
};

// ============================================================
// Property Revocation Fixture (Section 23)
// ============================================================

/**
 * Fixture: Section 23 property revocation case from Tamil Nadu (Chennai)
 * - Gift deed executed post-2007
 * - Documented neglect
 */
export const PROPERTY_REVOCATION_TN = {
  id: 'MWPSC-CHEN-20261115-042',
  filingReference: 'MWPSC-CHEN-20261115-042',
  caseType: 'PROPERTY_REVOCATION_SEC23',
  formCode: 'FORM-B',
  petitioner: {
    name: 'Rajeswari Ammal',
    age: 72,
    state: 'Tamil Nadu',
    district: 'Chennai',
    address: 'No. 45, Anna Nagar, Chennai',
  },
  respondents: [
    {
      name: 'Karthik',
      relationship: 'Eldest Son',
      monthlyIncome: 120000,
      hasInheritedProperty: true,
      address: 'No. 45, Anna Nagar, Chennai',
    },
  ],
  monthlyClaim: 0,
  propertyDescription: 'Two storey residential house situated at No. 45, Anna Nagar, Chennai. Area: 1200 sq ft. Registered in Gift Deed 2018.',
  narrative:
    'The respondent fraudulently obtained a gift deed promising to provide food and shelter, but thereafter threw the petitioner out of the property. The petitioner is staying with a relative since 2024. Medical expenses for chronic kidney disease are unpaid by the respondent.',
  giftedDeedYear: 2018,
  giftedDeedHasAmenityCondition: true,
  neglectDocumented: true,
  parentInPossession: false,
  generatedDate: '2026-11-15',
  caseStatus: 'UNDER_REVIEW',
  currentStage: 'verification',
  officialSource: {
    act: 'The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Act No. 56 of 2007)',
    section: 'Section 23',
    sourceUrl: 'https://socialjustice.gov.in',
    lastVerified: '2026-12-19',
  },
};

// ============================================================
// Interim Relief Fixture
// ============================================================

/**
 * Fixture: Interim maintenance relief case from Delhi
 */
export const INTERIM_RELIEF_DELHI = {
  id: 'MWPSC-DEL-20261001-012',
  filingReference: 'MWPSC-DEL-20261001-012',
  caseType: 'INTERIM_MAINTENANCE_RELIEF',
  formCode: 'FORM-C',
  petitioner: {
    name: 'Mahender Singh',
    age: 75,
    state: 'Delhi',
    district: 'New Delhi',
    address: 'Institutional Area, Janakpuri, New Delhi',
  },
  respondents: [
    {
      name: 'Mohan Singh',
      relationship: 'Eldest Son',
      monthlyIncome: 0,
      address: 'New Delhi',
    },
  ],
  monthlyClaim: 20000,
  propertyDescription: '',
  narrative:
    'Petitioner is a 75-year-old former government employee with no independent income. Son has not provided any financial support or access to medical care for the past 6 months. Petitioner requires daily assistance for mobility and chronic heart condition.',
  generatedDate: '2026-10-01',
  caseStatus: 'INTERIM_RELIEF_ORDERED',
  currentStage: 'verification',
  interimOrderDate: '2026-10-15',
  interimAllowance: 20000,
  officialSource: {
    act: 'The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Act No. 56 of 2007)',
    section: 'Section 5(2)',
    sourceUrl: 'https://socialjustice.gov.in',
    lastVerified: '2026-12-19',
  },
};

// ============================================================
// Jurisdiction Difference Fixtures
// ============================================================

/**
 * Fixture: Same case, different state jurisdiction
 * - Demonstrates that tribunal jurisdiction is petitioner-residence based
 */
export const JURISDICTION_DELHI_VS_MUMBAI = {
  description: 'Same petitioner scenario, different tribunal jurisdictions',
  delhiCase: {
    ...INTERIM_RELIEF_DELHI,
    filingReference: 'MWPSC-DEL-20261001-012',
    tribunalJurisdiction: 'Delhi',
    contact: MWPSC_DISTRICT_CONTACTS.find(
      (c) => c.state === 'Delhi' && c.district === 'New Delhi'
    ),
  },
  mumbaiCase: {
    ...MAINTENANCE_MAHARASHTRA,
    filingReference: 'MWPSC-MUM-20261219-001',
    tribunalJurisdiction: 'Maharashtra, Mumbai',
    contact: MWPSC_DISTRICT_CONTACTS.find(
      (c) => c.state === 'Maharashtra' && c.district === 'Mumbai'
    ),
  },
  jurisdictionalNote:
    'Tribunal jurisdiction is determined by the petitioner\'s residence. The same factual scenario would be filed in different tribunals depending on where the senior citizen resides. Forms, evidence requirements, and contact directories are jurisdiction-specific.',
};

// ============================================================
// Amended Notice Fixture
// ============================================================

/**
 * Fixture: Amended statutory notice / updated SLA tracking
 * - Demonstrates stale data detection and freshness evaluation
 */
export const AMENDED_NOTICE_FIXTURE = {
  id: 'MWPSC-MUM-20260615-088',
  filingReference: 'MWPSC-MUM-20260615-088',
  caseType: 'MAINTENANCE_AND_EXPENSES',
  filingDate: '2026-06-15', // 6 months ago
  currentStage: 'underReview',
  lastVerified: '2026-06-15', // stale - not updated
  caseStatus: 'UNDER_REVIEW',
  description: 'Case filed 6 months ago; inquiry not yet completed. SLA status should be "stale".',
  // Freshness evaluation should flag this as stale
  expectedFreshness: 'stale',
  ageDays: 188, // approximately 6 months
};

// ============================================================
// Duplicate Records Fixture
// ============================================================

/**
 * Fixture: Demonstrates duplicate filing detection
 * - Two petitions with same petitioner and similar facts
 */
export const DUPLICATE_RECORDS_FIXTURE = {
  id1: 'MWPSC-MUM-20261219-001',
  id2: 'MWPSC-MUM-20261219-001-DUP', // hypothetical duplicate reference
  description: 'Duplicate record detection: same petitioner, same district, filed within short interval.',
  note: 'The system should identify potential duplicates based on petitioner name, age, district, and filing date. ' +
    'This is a platform awareness flag, not a legal determination of duplicate filing.',
  detectionCriteria: [
    'Same petitioner name and age',
    'Same district jurisdiction',
    'Filing date within 30 days',
  ],
};

// ============================================================
// Failed Lookup Fixture
// ============================================================

/**
 * Fixture: Failed tribunal contact lookup
 * - District without dedicated contact entry
 */
export const FAILED_LOOKUP_FIXTURE = {
  id: 'MWPSC-UNKNOWN-20261220-001',
  filingReference: 'MWPSC-UNKNOWN-20261220-001',
  caseType: 'MAINTENANCE_AND_EXPENSES',
  petitioner: {
    name: 'Om Prakash',
    age: 70,
    state: 'Sikkim', // no dedicated contact entry
    district: 'Gangtok',
  },
  lookupResult: {
    success: false,
    reason: 'No dedicated district contact found for Sikkim, Gangtok in the MWPSC directory.',
    fallback: 'Use national helpline 14567 or contact concerned District Magistrate Office directly.',
    platformStatus: true,
    disclaimer: 'Contact directory coverage is incomplete for all Indian districts. ' +
    'Users should verify tribunal contacts with the State Government\'s Social Justice Department.',
  },
  expectedUserAction: 'Consult the general elder helpline 14567 or visit the District Magistrate\'s office in person.',
};

// ============================================================
// Test Data: Expected Service Outputs
// ============================================================

/**
 * Expected output from generateMWPCAJourney for MAINTENANCE_MAHARASHTRA
 */
export const EXPECTED_JOURney_MAHARASHTRA = {
  totalSteps: 8,
  step1: {
    title: 'Verify Eligibility',
    platformStatus: true,
    hasGlossaryRef: true,
  },
  step2: {
    title: 'Establish Tribunal Jurisdiction',
    platformStatus: true,
    contactHint: 'Contact: Maintenance Tribunal, Mumbai - +91-22-22620000',
    hasGlossaryRef: true,
  },
  step5: {
    title: 'Submit Application',
    platformStatus: true,
    contactHint: 'Submit to: Maintenance Tribunal, Mumbai, District Office, 2nd Floor, Kalaghoda, Mumbai',
  },
  step6: {
    title: 'Await Conciliation (Section 6)',
    platformStatus: true,
    hasGlossaryRef: true,
  },
  step7: {
    title: 'Track Order Progress & SLA',
    platformStatus: true,
    hasGlossaryRef: true,
  },
};

/**
 * Expected freshness evaluation for amended notice fixture
 */
export const EXPECTED_FRESHNESS_STALE = {
  state: 'stale',
  ageDays: 188,
  needsReview: true,
  platformStatus: true,
};

/**
 * Expected SLA calculation for a case filed 10 days ago
 */
export const EXPECTED_SLA_FRESH = {
  daysSinceFiling: 10,
  daysRemaining: 80,
  isOverdue: false,
  currentPhase: 'Stage 1: Filing & Notice',
  escalationReady: false,
  platformStatus: true,
};

/**
 * Expected SLA calculation for a case filed 100 days ago
 */
export const EXPECTED_SLA_OVERDUE = {
  daysSinceFiling: 100,
  daysRemaining: 0,
  isOverdue: true,
  currentPhase: 'Stage 4: Final Order & Enforcement',
  escalationReady: true,
  platformStatus: true,
};