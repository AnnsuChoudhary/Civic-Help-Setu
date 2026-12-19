/**
 * Senior Citizen Maintenance Tribunal Case Preparation and Order Follow-Up Service
 *
 * Provides jurisdiction-aware civic workflow for MWPSC Tribunal jurisdiction and hearing preparation,
 * state/district contact directory, evidence chronology and order-copy follow-up.
 *
 * Privacy-by-design: Never collects or stores Aadhaar numbers, OTPs,
 * passwords, bank account numbers, or raw personal identity documents.
 * All platform statuses are explicitly labelled and disclaimed.
 *
 * Issue #3821 | NSOC26 | Level 3
 * Domain: senior-citizen-maintenance
 */

import { sha256Hex, canonicalStringify } from './privacyIntegrityService.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import {
  INDIAN_STATES_AND_UTS,
  JURISDICTION_LEVEL_LABELS,
} from '../data/jurisdictions.js';
import {
  MWPSC_JURISDICTION_LEVELS,
  MWPSC_CASE_TYPES,
  MWPSC_PROVISION_EFFECTIVE_DATES,
  MWPSC_DISTRICT_CONTACTS,
} from '../data/mwpcaJurisdiction.js';
import {
  MWPSC_WORKFLOW_STAGES,
  MWPSC_CASE_STATUSES,
  MWPSC_FRESHNESS_THRESHOLDS,
  MWPSC_DISCLAIMER,
} from '../data/mwpcaStatusDefinitions.js';
import {
  MWPSC_GLOSSARY_CATEGORIES,
  MWPSC_GLOSSARY,
} from '../data/mwpcaGlossary.js';

// ============================================================
// Authority & Geography Models
// ============================================================

/**
 * Builds a jurisdiction label from state/district metadata.
 * @param {Object} jurisdiction - { state, district, jurisdictionLevel }
 * @returns {string} Human-readable jurisdiction label
 */
export function buildMWPCAJurisdictionLabel(jurisdiction = {}) {
  const parts = [];
  if (jurisdiction.state) {
    parts.push(jurisdiction.state);
  }
  if (jurisdiction.district) {
    parts.push(jurisdiction.district);
  }
  const base = parts.join(', ');
  const level = jurisdiction.jurisdictionLevel
    ? ` (${JURISDICTION_LEVEL_LABELS[jurisdiction.jurisdictionLevel] || jurisdiction.jurisdictionLevel} jurisdiction)`
    : '';
  return base ? `${base}${level}` : 'Jurisdiction not specified';
}

/**
 * Gets the tribunal district contact information for a given state/district.
 * @param {string} state - State/UT name
 * @param {string} district - District name
 * @returns {Object|null} Contact directory entry or null if not found
 */
export function getMWPCDistrictContact(state, district) {
  if (!state || !district) return null;

  const stateNormalized = state.trim();
  const districtNormalized = district.trim();

  // Exact match first
  const exactEntry = MWPSC_DISTRICT_CONTACTS.find(
    (contact) =>
      contact.state === stateNormalized && contact.district === districtNormalized
  );

  if (exactEntry) return exactEntry;

  // Try case-insensitive match
  const caseInsensitiveEntry = MWPSC_DISTRICT_CONTACTS.find(
    (contact) =>
      contact.state.toLowerCase() === stateNormalized.toLowerCase() &&
      contact.district.toLowerCase() === districtNormalized.toLowerCase()
  );

  if (caseInsensitiveEntry) return caseInsensitiveEntry;

  // Return placeholder for unknown jurisdictions
  return MWPSC_DISTRICT_CONTACTS.find(
    (c) => c.id === 'mwpca-default'
  ) || null;
}

// ============================================================
// Case Preparation Workflow
// ============================================================

/**
 * Generates a plain-language, step-by-step user journey for MWPSC tribunal case preparation.
 * The journey is jurisdiction-aware and uses the contact directory.
 * @param {Object} userContext - { state, district, age, hasPropertyDispute }
 * @returns {Array<Object>} Step-by-step journey with glossary references
 */
export function generateMWPCAJourney(userContext = {}) {
  const { state, district } = userContext;
  const contact = getMWPCDistrictContact(state, district);

  const journey = [
    {
      step: 1,
      title: 'Verify Eligibility',
      description:
        'Confirm you are 60 years or older and unable to maintain yourself from your own income or property.',
      action:
        'Check your age proof (Aadhaar, Voter ID, Passport) and ensure it shows 60+.',
      platformStatus: true,
      disclaimer:
        'Age 60+ is necessary but not sufficient. You must also demonstrate inability to maintain yourself.',
      glossaryIds: ['seniorcitizen', 'ageproof'],
    },
    {
      step: 2,
      title: 'Establish Tribunal Jurisdiction',
      description:
        'The tribunal is competent where you normally reside. Your district determines which SDM Tribunal hears your case.',
      action:
        `Use the jurisdiction tool to confirm your district's Maintenance Tribunal contact.`,
      platformStatus: true,
      disclaimer:
        'Jurisdiction is based on petitioner\'s residence, not respondent\'s. Tribunal contact details are platform-verifiable but legally verified by the State Government.',
      glossaryIds: ['maintribunal', 'addressproof'],
      contactHint: contact && !contact.isPlaceholder
        ? `Contact: ${contact.tribunalName} - ${contact.phone.join(', ') || 'No listed phone'}`
        : 'No dedicated contact found for this district. Use the general helpline 14567.',
    },
    {
      step: 3,
      title: 'Gather Required Documents',
      description:
        'Collect proof of age, proof of residence, children\'s details, and expense records.',
      action:
        'Use the evidence checklist to ensure you have all mandatory documents.',
      platformStatus: true,
      disclaimer:
        'Checklist items are based on typical MWPSC requirements. The tribunal may request additional documents.',
      glossaryIds: ['ageproof', 'addressproof', 'affidavit', 'revenueextract'],
    },
    {
      step: 4,
      title: 'Prepare Evidence & Affidavits',
      description:
        'Prepare self-attested affidavits detailing neglect or non-provision of basic amenities (for Section 23 cases).',
      action:
        'Use the plain-language affidavit template. Avoid including sensitive PII (Aadhaar, phone, bank accounts).',
      platformStatus: true,
      disclaimer:
        'Affidavits must be self-attested or notarized. Including PII may trigger redaction. Platform does not verify affidavit content.',
      glossaryIds: ['affidavit'],
    },
    {
      step: 5,
      title: 'Submit Application',
      description:
        'File the maintenance application (FORM-A for maintenance, FORM-B for Section 23 property revocation) with the SDM Maintenance Tribunal.',
      action:
        'Generate the filing reference number (MWPSC-{district code}-{digits}). Save the masked reference number.',
      platformStatus: true,
      disclaimer:
        'Filing through this platform generates a reference for tracking. The tribunal is not obligated to accept e-filings.',
      glossaryIds: ['filingreference'],
      contactHint: contact
        ? `Submit to: ${contact.tribunalName}, ${contact.address}`
        : 'Submit to the concerned SDM Maintenance Tribunal in your district.',
    },
    {
      step: 6,
      title: 'Await Conciliation (Section 6)',
      description:
        'The Tribunal appoints a Conciliation Officer. You have 30 days to attempt mediation. Settlement becomes an enforceable decree.',
      action:
        'If conciliation fails, the inquiry proceeds. Key SLA: 90 days from filing to final order.',
      platformStatus: true,
      disclaimer:
        'Conciliation is mandatory. Platform SLA tracking starts from filing date. Actual timelines vary by district.',
      glossaryIds: ['conciliation', '90daySLA'],
    },
    {
      step: 7,
      title: 'Track Order Progress & SLA',
      description:
        'Monitor days elapsed since filing. If > 90 days, escalation readiness activates for Section 16 appeal.',
      action:
        'Use the SLA tracker. If overdue, prepare Section 16 appeal petition to Appellate Tribunal (District Magistrate).',
      platformStatus: true,
      disclaimer:
        'SLA tracking is platform-based. The 90-day deadline is statutory but may be extended. Escalation is a platform recommendation, not legal advice.',
      glossaryIds: ['90daySLA', 'section-16-appeal'],
      contactHint: contact
        ? `Escalation path: District Magistrate Office, ${contact.state}`
        : 'Escalate to the concerned District Magistrate.',
    },
    {
      step: 8,
      title: 'Receive & Verify Order Copy',
      description:
        'Once the Tribunal disposes of the case, obtain the official order copy. Verify it matches the filing reference.',
      action:
        'Download the printable case summary. Cross-check the SHA-256 digital seal if available.',
      platformStatus: true,
      disclaimer:
        'Order copy is an official government document. Platform summaries are for tracking only. Always verify with the tribunal court copy.',
      glossaryIds: ['filingreference'],
    },
  ];

  return journey;
}

/**
 * Generates an evidence checklist tailored to the case type.
 * @param {string} caseType - 'MAINTENANCE_AND_EXPENSES', 'PROPERTY_REVOCATION_SEC23', 'INTERIM_MAINTENANCE_RELIEF'
 * @returns {Array<Object>} Categorized checklist of evidence requirements
 */
export function generateMWPCEvidenceChecklist(caseType = 'MAINTENANCE_AND_EXPENSES') {
  const caseDef = MWPSC_CASE_TYPES[caseType] || MWPSC_CASE_TYPES.MAINTENANCE_AND_EXPENSES;

  const baseChecklist = [
    {
      id: 'AGE_PROOF',
      name: 'Proof of Age (Senior Citizen Status)',
      mandatory: true,
      category: 'identity',
      description:
        'Aadhaar card, Voter ID, Passport, or Government Pension Card showing age 60+.',
      platformStatus: true,
      disclaimer:
        'Proof of age is mandatory for filing. The tribunal verifies age eligibility. Including expired documents may delay processing.',
    },
    {
      id: 'ADDRESS_PROOF',
      name: 'Proof of Residence',
      mandatory: true,
      category: 'identity',
      description:
        'Ration card, Electricity bill, or Voter ID establishing SDM Tribunal jurisdiction.',
      platformStatus: true,
      disclaimer:
        'Address proof determines tribunal jurisdiction. Must match the district where the case is filed.',
    },
    {
      id: 'CHILDREN_DETAILS',
      name: 'Children / Legal Heirs Details',
      mandatory: true,
      category: 'identity',
      description:
        'Full residential addresses and employer/business details of respondent children for summons.',
      platformStatus: true,
      disclaimer:
        'Children\'s details are required for issuing notices. Incomplete details may delay summons service.',
    },
  ];

  if (caseType === 'PROPERTY_REVOCATION_SEC23') {
    return [
      ...baseChecklist,
      {
        id: 'DEED_COPY',
        name: 'Registered Transfer Deed Copy',
        mandatory: true,
        category: 'property',
        description:
          'Certified copy of Gift Deed, Settlement Deed, or Relinquishment Deed executed with child.',
        platformStatus: true,
        disclaimer:
          'Deed must be registered. Unregistered deeds may not be admissible. The deed date must be after 2007-12-31.',
      },
      {
        id: 'REVENUE_EXTRACT',
        name: 'Revenue / Municipal Record Extract (Khata / Patta)',
        mandatory: true,
        category: 'property',
        description:
          'Property tax receipt or municipal mutation copy verifying property description.',
        platformStatus: true,
        disclaimer:
          'Must be current (within last 6 months). Revenue records vary by state; some states call it Khata, Patta, or Chitta.',
      },
      {
        id: 'NEGLECT_EVIDENCE',
        name: 'Proof of Neglect / Non-Provision of Amenities',
        mandatory: true,
        category: 'procedures',
        description:
          'Self-declaration affidavit detailing failure to provide food, shelter, medicines, or physical threats.',
        platformStatus: true,
        disclaimer:
          'Affidavit must be self-attested or notarized. Do not include sensitive PII. Platform redacts detected IDs.',
      },
      {
        id: 'POLICE_RECORD',
        name: 'Police / Elder Helpline Diary Entry (Optional)',
        mandatory: false,
        category: 'procedures',
        description:
          'Copy of National Elder Helpline complaint (14567) or local police station non-cognizable report.',
        platformStatus: true,
        disclaimer:
          'Optional supporting evidence. Do not include complaint numbers that reveal sensitive personal details.',
      },
    ];
  }

  if (caseType === 'INTERIM_MAINTENANCE_RELIEF') {
    return [
      ...baseChecklist,
      {
        id: 'MEDICAL_PRESCRIPTIONS',
        name: 'Current Medical Prescriptions & Pharmacy Bills',
        mandatory: true,
        category: 'medical',
        description:
          'Doctor prescriptions, hospital invoices, and chronic disease treatment records.',
        platformStatus: true,
        disclaimer:
          'Medical records support urgency claims. Platform redacts diagnosed conditions and PII from bills.',
      },
      {
        id: 'BANK_STATEMENT',
        name: 'Bank Account Passbook / Statement',
        mandatory: true,
        category: 'finance',
        description:
          'Passbook extract demonstrating absence of regular independent income or depleted savings.',
        platformStatus: true,
        disclaimer:
          'Bank statements are redacted for PII (account numbers, IFSC). Only income status is retained as "has income / no income".',
      },
      {
        id: 'URGENCY_AFFIDAVIT',
        name: 'Affidavit of Immediate Need',
        mandatory: true,
        category: 'procedures',
        description:
          'Statement showing acute financial distress necessitating immediate Section 5(2) interim relief.',
        platformStatus: true,
        disclaimer:
          'Must not contain Aadhaar, PAN, or bank account numbers. Platform auto-redacts detected sensitive data.',
      },
    ];
  }

  // Default: Maintenance & Medical Expenses
  return [
    ...baseChecklist,
    {
      id: 'EXPENSE_BILLS',
      name: 'Living & Healthcare Expense Records',
      mandatory: true,
      category: 'finance',
      description:
        'Recent grocery receipts, house rent slips, diagnostic lab receipts, and medicine bills.',
      platformStatus: true,
      disclaimer:
        'Expense records support the claimed monthly need. Platform does not verify amounts. Stale receipts (> 1 year) are marked Unknown.',
    },
    {
      id: 'INCOME_EVIDENCE',
      name: 'Petitioner & Respondent Income Estimates',
      mandatory: false,
      category: 'finance',
      description:
        'Salary slips, IT returns, or known business assets of respondent children to justify award.',
      platformStatus: true,
      disclaimer:
        'Income evidence is optional. Platform does not assess actual income. Reported figures are taken at face value.',
    },
  ];
}

/**
 * Builds a plain-language, step-by-step case summary for print/export.
 * Separates official data from user-submitted observations.
 * Clearly labels uncertainty and stale information.
 * @param {Object} caseData - Collected case data
 * @param {Object} [options] - { includeGlossary, includeDisclaimer }
 * @returns {Object} Structured case summary ready for print/PDF export
 */
export function buildMWPCCaseSummary(caseData = {}, options = {}) {
  const {
    includeGlossary = true,
    includeDisclaimer = true,
  } = options;

  const caseType = caseData.caseType || 'MAINTENANCE_AND_EXPENSES';
  const caseDef = MWPSC_CASE_TYPES[caseType] || MWPSC_CASE_TYPES.MAINTENANCE_AND_EXPENSES;
  const workflowStages = MWPSC_WORKFLOW_STAGES;
  const glossaryEntries = MWPSC_GLOSSARY;

  // Build jurisdiction label from case data
  const jurisdiction = caseData.jurisdiction || {};
  const jurisdictionLabel = buildMWPCAJurisdictionLabel(jurisdiction);

  // Identify user-submitted observations vs official data
  const officialData = {
    caseType: caseDef.id,
    formCode: caseDef.formCode,
    statutoryAct: 'The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Central Act 56 of 2007)',
    statutorySection: caseDef.statutorySection,
    jurisdictionLabel,
    filingReference: caseData.filingReference || null,
    generatedDate: caseData.generatedDate || new Date().toISOString().slice(0, 10),
  };

  const userObservations = {
    petitionerName: caseData.petitionerName || null,
    petitionerAge: caseData.petitionerAge || null,
    monthlyClaim: caseData.monthlyClaim || null,
    propertyDescription: caseData.propertyDescription || null,
    narrative: caseData.narrative || null,
    evidenceProvided: caseData.evidenceProvided || [],
    notes: caseData.notes || [],
  };

  // Separate official from user-submitted and label uncertainty
  const separated = {
    official: officialData,
    userSubmitted: userObservations,
    uncertainty: [], // filled below
  };

  // Check for stale or missing data
  if (!jurisdiction.state) {
    separated.uncertainty.push({
      type: 'missingJurisdiction',
      label: 'Jurisdiction State',
      description: 'State/UT not specified. Tribunal jurisdiction cannot be determined without this.',
      severity: 'high',
    });
  }
  if (!jurisdiction.district) {
    separated.uncertainty.push({
      type: 'missingJurisdiction',
      label: 'Jurisdiction District',
      description: 'District not specified. Contact directory may be incomplete.',
      severity: 'high',
    });
  }
  if (caseData.petitionerAge && Number(caseData.petitionerAge) < 60) {
    separated.uncertainty.push({
      type: 'ageEligibility',
      label: 'Age Below 60',
      description: 'Petitioner age is below 60. MWPSC Act defines senior citizen as 60+. Verify age.',
      severity: 'medium',
    });
  }
  if (!caseData.filingReference) {
    separated.uncertainty.push({
      type: 'missingFilingRef',
      label: 'No Filing Reference',
      description: 'Case has not been submitted; no filing reference generated.',
      severity: 'info',
    });
  }

  // Build plain-text summary suitable for printing
  const summaryLines = [];

  if (includeDisclaimer) {
    summaryLines.push(MWPSC_DISCLAIMER);
  }

  summaryLines.push('=== SENIOR CITIZEN MAINTENANCE TRIBUNAL CASE SUMMARY ===');
  summaryLines.push(`Filing Reference: ${officialData.filingReference || 'NOT YET SUBMITTED'}`);
  summaryLines.push(`Case Type: ${caseDef.title}`);
  summaryLines.push(`Statutory Provision: ${officialData.statutorySection}`);
  summaryLines.push(`Jurisdiction: ${jurisdictionLabel}`);
  summaryLines.push(`Generated: ${officialData.generatedDate}`);
  summaryLines.push('');

  // Official petitioner info (no sensitive data)
  summaryLines.push('PETITIONER:');
  summaryLines.push(`  Age: ${officialData.petitionerAge || 'Not provided'} years`);
  summaryLines.push(`  Address: ${officialData.petitionerAddress || 'Not provided'}`);
  summaryLines.push('');

  // Case status
  summaryLines.push('CASE STATUS:');
  const caseStatus = caseData.caseStatus || 'DRAFT';
  const statusDef = MWPSC_CASE_STATUSES[caseStatus];
  if (statusDef) {
    summaryLines.push(`  Platform Status: ${statusDef.label}`);
    summaryLines.push(`  Description: ${statusDef.description}`);
  } else {
    summaryLines.push(`  Platform Status: ${caseStatus}`);
  }
  summaryLines.push('');

  // Workflow stage
  summaryLines.push('WORKFLOW STAGE:');
  const currentStage = caseData.currentStage || 'intake';
  const stageDef = workflowStages[currentStage];
  if (stageDef) {
    summaryLines.push(`  Current Stage: ${stageDef.label}`);
    summaryLines.push(`  Description: ${stageDef.description}`);
  }
  summaryLines.push('');

  // Evidence checklist status
  if (caseData.evidenceChecklist) {
    summaryLines.push('EVIDENCE CHECKLIST:');
    caseData.evidenceChecklist.forEach((item) => {
      const status = item.verified ? '✓' : item.mandatory ? '✗' : '○';
      summaryLines.push(`  [${status}] ${item.name}: ${item.description}`);
    });
    summaryLines.push('');
  }

  // Uncertainty labels
  if (separated.uncertainty.length > 0) {
    summaryLines.push('NOTES & UNCERTAINTY:');
    separated.uncertainty.forEach((u) => {
      const severityLabel = {
        high: 'HIGH - ',
        medium: 'MEDIUM - ',
        info: 'INFO - ',
      }[u.severity] || '';
      summaryLines.push(`  ${severityLabel}${u.label}: ${u.description}`);
    });
    summaryLines.push('');
  }

  // Glossary references (if requested)
  if (includeGlossary) {
    summaryLines.push('GLOSSARY REFERENCES:');
    // Include key terms relevant to this case
    const keyTerms = ['maintribunal', 'seniorcitizen', 'ageproof', 'addressproof'];
    keyTerms.forEach((termId) => {
      const entry = glossaryEntries.find((g) => g.id === termId);
      if (entry) {
        summaryLines.push(`  - ${entry.term}: ${entry.simpleMeaning}`);
      }
    });
    summaryLines.push('');
  }

  summaryLines.push('=== END OF CASE SUMMARY ===');
  summaryLines.push('');
  summaryLines.push('DISCLAIMER: This is a platform-generated summary for tracking purposes. ' +
    'It does not constitute legal advice, entitlement, or a tribunal order. ' +
    'Verify all information with the official SDM Maintenance Tribunal and the latest gazette notifications.');

  return {
    summaryText: summaryLines.join('\n'),
    officialData,
    userObservations,
    uncertainty: separated.uncertainty,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================
// Order Follow-Up & SLA Tracking
// ============================================================

/**
 * Calculates Tribunal 90-day statutory SLA progress and escalation status.
 * @param {Object} timelineData - { filingDate, noticeServedDate, currentStage }
 * @returns {Object} SLA status and timeline tracking with disclaimers
 */
export const calculateMWPCSla = (timelineData = {}) => {
  const filingStr = timelineData.filingDate || new Date().toISOString().slice(0, 10);
  const filingDate = new Date(filingStr);
  const now = new Date();

  const daysSinceFiling = Math.max(
    0,
    Math.floor((now.getTime() - filingDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  const statutoryLimitDays = 90;
  const daysRemaining = Math.max(0, statutoryLimitDays - daysSinceFiling);
  const isOverdue = daysSinceFiling > statutoryLimitDays;
  const percentElapsed = Math.min(100, Math.round((daysSinceFiling / statutoryLimitDays) * 100));

  let currentPhase = 'Stage 1: Filing & Notice';
  if (daysSinceFiling > 70) {
    currentPhase = 'Stage 4: Final Order & Enforcement';
  } else if (daysSinceFiling > 30) {
    currentPhase = 'Stage 3: Summary Tribunal Inquiry';
  } else if (daysSinceFiling > 15) {
    currentPhase = 'Stage 2: Conciliation Conference';
  }

  const escalationReady = isOverdue && timelineData.currentStage !== 'DISPOSED';

  return {
    filingDate: filingStr,
    daysSinceFiling,
    daysRemaining,
    statutoryLimitDays,
    percentElapsed,
    isOverdue,
    currentPhase,
    escalationReady,
    escalationRemedy: escalationReady
      ? 'Section 16 Appeal to Appellate Tribunal (District Magistrate) due to breach of statutory 90-day inquiry window. '
        + 'This is a platform recommendation; consult legal counsel for formal appeal filing.'
      : 'Inquiry is within the statutory 90-day resolution window. '
        + 'Platform tracking; actual tribunal timelines may vary.',
    // Platform-specific metadata
    platformStatus: true,
    disclaimer: 'SLA tracking is based on the filing date recorded in platform records. ' +
    'The 90-day statutory deadline is mandatory per MWPSC Act, but extensions may be granted by the Tribunal. ' +
    'This does not constitute legal advice or guarantee a specific outcome.',
  };
};

/**
 * Gets the current workflow stage label and description for a given case stage.
 * @param {string} stageId - e.g. 'intake', 'documents', 'submission'
 * @returns {Object} Stage label, description, and platform status
 */
export function getMWPCCurrentStage(stageId = 'intake') {
  const stage = MWPSC_WORKFLOW_STAGES[stageId];
  if (stage) {
    return {
      label: stage.label,
      description: stage.description,
      platformStatus: stage.platformStatus || false,
      requiresAuth: stage.requiresAuth || false,
      disclaimer: stage.disclaimer || '',
    };
  }
  return {
    label: 'Unknown Stage',
    description: 'The specified workflow stage is not recognized.',
    platformStatus: false,
    requiresAuth: false,
    disclaimer: 'Unknown stage does not indicate any official tribunal status.',
  };
}

// ============================================================
// Supersession & Version History (for statutory provisions)
// ============================================================

/**
 * Gets the effective date and supersession history for a statutory provision.
 * @param {string} provisionId - e.g. 'SECTION_9_CAP_INTERPRETATION'
 * @returns {Object|null} Effective date metadata or null
 */
export function getMWPCEffectiveDate(provisionId) {
  const provision = MWPSC_PROVISION_EFFECTIVE_DATES[provisionId];
  if (provision) {
    return {
      provision: provision.provision,
      effectiveDate: provision.effectiveDate,
      publicationDate: provision.publicationDate,
      verificationDate: provision.verificationDate,
      sourceUrl: provision.sourceUrl,
      supersededBy: provision.supersededBy,
      notes: provision.notes,
      platformStatus: true,
      disclaimer: 'Effective dates are sourced from official gazette publications. ' +
      'Platform verification date is ' + provision.verificationDate + '. ' +
      'Stale or conflicting information is visibly identified.',
    };
  }
  return null;
}

/**
 * Checks if a provision entry is stale based on freshness thresholds.
 * @param {string} lastVerifiedDate - ISO date string
 * @returns {Object} Freshness state and age in days
 */
export function evaluateMWPCFreshness(lastVerifiedDate) {
  if (!lastVerifiedDate) {
    return {
      state: 'unknown',
      ageDays: null,
      needsReview: true,
      platformStatus: true,
      disclaimer: 'No last-verified date available. All information should be treated as unverified.',
    };
  }

  const referenceDate = new Date();
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return {
      state: 'unknown',
      ageDays: null,
      needsReview: true,
      platformStatus: true,
      disclaimer: 'Invalid last-verified date format.',
    };
  }

  const diffMs = referenceDate.getTime() - parsed.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true, platformStatus: true };
  }

  if (ageDays <= MWPSC_FRESHNESS_THRESHOLDS.FRESH_DAYS) {
    return { state: 'fresh', ageDays, needsReview: false, platformStatus: true };
  }
  if (ageDays <= MWPSC_FRESHNESS_THRESHOLDS.AGING_DAYS) {
    return { state: 'aging', ageDays, needsReview: false, platformStatus: true };
  }
  if (ageDays <= MWPSC_FRESHNESS_THRESHOLDS.STALE_DAYS) {
    return { state: 'stale', ageDays, needsReview: true, platformStatus: true };
  }

  return { state: 'very-stale', ageDays, needsReview: true, platformStatus: true };
}

// ============================================================
// Glossary Lookup
// ============================================================

/**
 * Searches the MWPSC glossary by term, abbreviation, or context.
 * @param {string} query - Search term
 * @returns {Array} Matching glossary entries
 */
export function searchMWPCGlossary(query) {
  if (!query || typeof query !== 'string' || !query.trim()) return [];

  const q = query.toLowerCase().trim();
  const results = [];

  MWPSC_GLOSSARY.forEach((entry) => {
    // Term match
    if (entry.term.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
    // ID match
    if (entry.id.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
    // Abbreviation match
    if (Array.isArray(entry.abbreviations)) {
      if (entry.abbreviations.some((abbr) => abbr.toLowerCase().includes(q))) {
        results.push(entry);
        return;
      }
    }
    // Multilingual match
    if (entry.hiTerm && entry.hiTerm.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
    if (entry.bnTerm && entry.bnTerm.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
    if (entry.taTerm && entry.taTerm.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
    // Context match
    if (entry.context && entry.context.toLowerCase().includes(q)) {
      results.push(entry);
      return;
    }
  });

  return results;
}

/**
 * Gets a glossary entry by ID.
 * @param {string} entryId - Glossary entry ID
 * @returns {Object|null} Glossary entry or null
 */
export function getMWPCGlossaryEntryById(entryId) {
  const entry = MWPSC_GLOSSARY.find((g) => g.id.toLowerCase() === entryId.toLowerCase());
  return entry || null;
}

// Re-export constants from modules for convenience in testing and imports.
// These are re-exports; the original definitions live in ./data/mwpcaJurisdiction.js
// and ./data/mwpcaGlossary.js respectively.
export {
  MWPSC_JURISDICTION_LEVELS,
  MWPSC_CASE_TYPES,
  MWPSC_PROVISION_EFFECTIVE_DATES,
  MWPSC_DISTRICT_CONTACTS,
  MWPSC_WORKFLOW_STAGES,
  MWPSC_CASE_STATUSES,
  MWPSC_FRESHNESS_THRESHOLDS,
  MWPSC_DISCLAIMER,
  MWPSC_GLOSSARY_CATEGORIES,
  MWPSC_GLOSSARY,
  INDIAN_STATES_AND_UTS,
  JURISDICTION_LEVEL_LABELS,
};