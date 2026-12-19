/**
 * Community Disaster Volunteer Credential and Training Verification Directory
 * Issue #3815 | Level 3 Feature
 *
 * Models jurisdiction-aware volunteer training credentials, issuer verification,
 * renewal details and community preparedness checklist.
 *
 * Authority, geography, service category and effective period are explicit.
 * Official source URLs and publication/effective/verification dates are retained.
 * Official records are distinguished from community-submitted observations.
 * All user reports remain private until explicitly shared and moderated.
 *
 * Never infer eligibility, deadlines, amounts or legal outcomes without a
 * current authoritative source.
 * Clearly show unknown, unavailable and conflicting information.
 * Avoid collecting credentials or unnecessary sensitive personal data.
 */

// Service categories for volunteer training and credential programmes
export const VOLUNTEER_SERVICE_CATEGORIES = Object.freeze([
  'Search and Rescue',
  'Emergency Shelter Management',
  'First Aid and Medical',
  'Disaster Preparedness Education',
  'Damage Assessment',
  'Logistics and Supply Chain',
  'Community Early Warning',
  'Psychosocial Support',
  'Recovery and Reconstruction',
  'Volunteer Coordination',
]);

// Status labels for credential entries
export const CREDENTIAL_ENTRY_STATUS = Object.freeze({
  ACTIVE: 'active',
  STALE: 'stale',
  EXPIRED: 'expired',
  CONFLICTING: 'conflicting',
  UNKNOWN: 'unknown',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

// Confidence level for observations
export const CONFIDENCE_LEVEL = Object.freeze({
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  UNVERIFIED: 'unverified',
});

// ============================================================
// Volunteer Credential Data Model
// ============================================================

/**
 * A volunteer training credential entry with verification metadata.
 * Model authority, geography, service category and effective period explicitly.
 */
export const VOLUNTEER_CREDENTIALS = [
  // Example credential entries - in production these would be loaded from official sources
  {
    id: 'cred-delhi-sar',
    name: 'Delhi State Search and Rescue Credential',
    jurisdiction: 'Delhi',
    serviceCategory: 'Search and Rescue',
    // Effective period: publication / effective / verification dates
    effectivePeriod: {
      publishedAt: '2026-06-01T00:00:00.000Z',
      effectiveFrom: '2026-06-01T00:00:00.000Z',
      verifiedAt: '2026-06-15T00:00:00.000Z',
    },
    issuer: {
      name: 'Delhi Disaster Management Authority',
      url: 'https://delhi.gov.in/disaster-management',
      authorityType: 'Government',
    },
    trainingRequirements: {
      minimumAge: 18,
      physicalFitnessStandard: 'verified',
      preTrainingModules: ['basic_safety', 'disaster_awareness'],
      practicalAssessmentRequired: true,
    },
    renewalRequirements: {
      renewalIntervalMonths: 12,
      reEvaluationRequired: true,
      continuingEducationHours: 8,
    },
    content: {
      plainLanguageSteps: [
        'Complete the mandatory 40-hour training module',
        'Pass the practical assessment exam',
        'Submit verification of identity and address',
        'Receive credential card and digital certificate',
      ],
      glossary: {
        'credential': 'Official document verifying volunteer training and competence',
        'issuer': 'The authorised organisation issuing the credential',
        'jurisdiction': 'The geographical area the credential applies to',
        'effective period': 'The time window during which the credential is valid',
        'renewal': 'The process of re-verifying and extending credential validity',
      },
    },
    source: {
      title: 'Delhi Disaster Management Authority Volunteer Guidelines',
      url: 'https://delhi.gov.in/disaster-management/volunteer-credentials',
      publicationDate: '2026-06-01',
      verificationNote: 'Verified against official gazette notification dated 2026-05-20',
    },
    status: CREDENTIAL_ENTRY_STATUS.ACTIVE,
    confidence: CONFIDENCE_LEVEL.HIGH,
    // Distinguish official records from community-submitted observations
    isOfficial: true,
    // Community observations (private until shared)
    communityObservations: [],
    // Private user-entered case milestones
    userMilestones: [],
    // Audit tracking
    lastAudited: '2026-06-15T00:00:00.000Z',
    auditNote: 'Initial entry from official source',
  },
  {
    id: 'cred-mumbaiefl',
    name: 'Mumbai Emergency First Response Credential',
    jurisdiction: 'Mumbai',
    serviceCategory: 'First Aid and Medical',
    effectivePeriod: {
      publishedAt: '2026-05-15T00:00:00.000Z',
      effectiveFrom: '2026-05-15T00:00:00.000Z',
      verifiedAt: '2026-05-20T00:00:00.000Z',
    },
    issuer: {
      name: 'Municipal Corporation of Greater Mumbai',
      url: 'https://mcgm.gov.in/disaster',
      authorityType: 'Government',
    },
    trainingRequirements: {
      minimumAge: 16,
      physicalFitnessStandard: 'basic',
      preTrainingModules: ['cpr_basic', 'wound_care'],
      practicalAssessmentRequired: true,
    },
    renewalRequirements: {
      renewalIntervalMonths: 6,
      reEvaluationRequired: false,
      continuingEducationHours: 4,
    },
    content: {
      plainLanguageSteps: [
        'Enroll in the 20-hour certified first aid course',
        'Complete CPR and wound care modules',
        'Pass practical skills assessment',
        'Receive wallet-sized credential card',
      ],
      glossary: {
        'credential': 'Official document verifying volunteer training and competence',
        'issuer': 'The authorised organisation issuing the credential',
        'jurisdiction': 'The geographical area the credential applies to',
        'effective period': 'The time window during which the credential is valid',
        'renewal': 'The process of re-verifying and extending credential validity',
      },
    },
    source: {
      title: 'Mumbai Disaster Relief Volunteer Manual',
      url: 'https://mcgm.gov.in/disaster/volunteer-manual',
      publicationDate: '2026-05-15',
      verificationNote: 'Verified against MCGM circular 2026-05/12',
    },
    status: CREDENTIAL_ENTRY_STATUS.ACTIVE,
    confidence: CONFIDENCE_LEVEL.HIGH,
    isOfficial: true,
    communityObservations: [],
    userMilestones: [],
    lastAudited: '2026-05-20T00:00:00.000Z',
    auditNote: 'Initial entry from official source',
  },
  {
    id: 'cred-delhi-preparedness',
    name: 'Delhi Community Disaster Preparedness Credential',
    jurisdiction: 'Delhi',
    serviceCategory: 'Disaster Preparedness Education',
    effectivePeriod: {
      publishedAt: '2026-06-10T00:00:00.000Z',
      effectiveFrom: '2026-06-10T00:00:00.000Z',
      verifiedAt: '2026-06-12T00:00:00.000Z',
    },
    issuer: {
      name: 'Delhi Disaster Management Authority',
      url: 'https://delhi.gov.in/disaster-management',
      authorityType: 'Government',
    },
    trainingRequirements: {
      minimumAge: 14,
      physicalFitnessStandard: 'not_required',
      preTrainingModules: ['family_preparedness', 'local_hazards'],
      practicalAssessmentRequired: false,
    },
    renewalRequirements: {
      renewalIntervalMonths: 18,
      reEvaluationRequired: false,
      continuingEducationHours: 0,
    },
    content: {
      plainLanguageSteps: [
        'Review the family disaster preparedness checklist',
        'Identify local hazard risks in your area',
        'Create a family communication plan',
        'Assemble a basic emergency kit',
      ],
      glossary: {
        'credential': 'Official document verifying volunteer training and competence',
        'issuer': 'The authorised organisation issuing the credential',
        'jurisdiction': 'The geographical area the credential applies to',
        'effective period': 'The time window during which the credential is valid',
        'renewal': 'The process of re-verifying and extending credential validity',
      },
    },
    source: {
      title: 'Delhi Disaster Management Awareness Guide',
      url: 'https://delhi.gov.in/disaster-management/preparedness-guide',
      publicationDate: '2026-06-10',
      verificationNote: 'Verified against DDMA circular 2026-06/05',
    },
    status: CREDENTIAL_ENTRY_STATUS.ACTIVE,
    confidence: CONFIDENCE_LEVEL.HIGH,
    isOfficial: true,
    communityObservations: [],
    userMilestones: [],
    lastAudited: '2026-06-12T00:00:00.000Z',
    auditNote: 'Initial entry from official source',
  },
  {
    // Stale entry - verification older than 180 days
    id: 'cred-mumbai-stale',
    name: 'Mumbai Disaster Logistics Credential (Stale)',
    jurisdiction: 'Mumbai',
    serviceCategory: 'Logistics and Supply Chain',
    effectivePeriod: {
      publishedAt: '2025-10-01T00:00:00.000Z',
      effectiveFrom: '2025-10-01T00:00:00.000Z',
      verifiedAt: '2025-10-15T00:00:00.000Z',
    },
    issuer: {
      name: 'Municipal Corporation of Greater Mumbai',
      url: 'https://mcgm.gov.in/disaster',
      authorityType: 'Government',
    },
    trainingRequirements: {
      minimumAge: 21,
      physicalFitnessStandard: 'verified',
      preTrainingModules: ['supply_chain_basics', 'inventory_management'],
      practicalAssessmentRequired: true,
    },
    renewalRequirements: {
      renewalIntervalMonths: 12,
      reEvaluationRequired: true,
      continuingEducationHours: 10,
    },
    content: {
      plainLanguageSteps: [
        'Complete the 30-hour logistics training module',
        'Pass the practical inventory assessment',
        'Submit verification of prior experience',
        'Receive logistics credential',
      ],
      glossary: {
        'credential': 'Official document verifying volunteer training and competence',
        'issuer': 'The authorised organisation issuing the credential',
        'jurisdiction': 'The geographical area the credential applies to',
        'effective period': 'The time window during which the credential is valid',
        'renewal': 'The process of re-verifying and extending credential validity',
      },
    },
    source: {
      title: 'Mumbai Disaster Logistics Volunteer Guidelines',
      url: 'https://mcgm.gov.in/disaster/logistics-volunteer',
      publicationDate: '2025-10-01',
      verificationNote: 'Stale verification (>180 days old). Re-verification required.',
    },
    status: CREDENTIAL_ENTRY_STATUS.STALE,
    confidence: CONFIDENCE_LEVEL.LOW,
    isOfficial: true,
    communityObservations: [],
    userMilestones: [],
    lastAudited: '2025-10-15T00:00:00.000Z',
    auditNote: 'Verification stale, marked for re-verification',
  },
  {
    // Community observation example
    id: 'obs-delhi-comment',
    name: 'Community Observation: Volunteer Training Gap',
    jurisdiction: 'Delhi',
    serviceCategory: 'Community Observation',
    effectivePeriod: {
      publishedAt: null,
      effectiveFrom: null,
      verifiedAt: null,
    },
    issuer: {
      name: 'Community Submitted',
      url: null,
      authorityType: 'Community',
    },
    trainingRequirements: null,
    renewalRequirements: null,
    content: {
      plainLanguageSteps: null,
      glossary: null,
    },
    source: {
      title: 'Community Submission',
      url: null,
      publicationDate: null,
      verificationNote: 'Community-submitted observation, not officially verified',
    },
    status: CREDENTIAL_ENTRY_STATUS.UNKNOWN,
    confidence: CONFIDENCE_LEVEL.LOW,
    isOfficial: false,
    // This is a community observation
    communityObservations: [
      {
        id: 'obs-1',
        author: 'community-user-1',
        text: 'Noted that many volunteers in my area have expired training credentials without re-certification.',
        submittedAt: '2026-06-18T14:30:00.000Z',
        jurisdiction: 'Delhi',
      },
    ],
    userMilestones: [],
    lastAudited: null,
    auditNote: 'Community submission, awaiting moderation',
  },
];

/**
 * Glossary definitions for volunteer credential terminology.
 */
export const VOLUNTEER_CREDENTIAL_GLOSSARY = Object.freeze({
  credential: 'Official document verifying volunteer training and competence',
  issuer: 'The authorised organisation issuing the credential',
  jurisdiction: 'The geographical area the credential applies to',
  effectivePeriod: 'The time window during which the credential is valid',
  publicationDate: 'The date the official source document was published',
  effectiveFrom: 'The date from which the credential becomes valid',
  verifiedAt: 'The date the credential was last verified against the source',
  renewal: 'The process of re-verifying and extending credential validity',
  serviceCategory: 'The type of disaster volunteer training programme',
  authorityType: 'Whether the issuer is government, non-profit, or community',
  stale: 'A credential whose verification date is older than 180 days',
  conflicting: 'Information from multiple sources that contradict each other',
  unknown: 'Information that could not be verified or is unavailable',
  unavailable: 'Official source data is not currently accessible',
  awaitingVerification: 'A credential or source awaiting official verification',
  communityObservation: 'A user-submitted observation, not an official record',
  userMilestone: 'A private user-entered date or event in their volunteer journey',
  downloadableChronology: 'A private record of a user\'s volunteer credential history',
});

// ============================================================
// Utility Functions
// ============================================================

/**
 * Compute the freshness status of a volunteer credential record.
 * @param {Object} record - A volunteer credential record
 * @returns {Object} Freshness status and note
 */
export function computeRecordFreshness(record) {
  if (!record.effectivePeriod || !record.effectivePeriod.verifiedAt) {
    return {
      status: 'unavailable',
      note: 'Verification date not available',
    };
  }

  const verifiedAt = new Date(record.effectivePeriod.verifiedAt);
  const now = new Date();
  const diffDays = Math.floor((now - verifiedAt) / (1000 * 60 * 60 * 24));

  if (diffDays > 180) {
    return {
      status: 'stale',
      note: `Verification is ${diffDays} days old (>180 days). Re-verification required.`,
    };
  }

  if (diffDays > 90) {
    return {
      status: 'warning',
      note: `Verification is ${diffDays} days old. Consider re-verification soon.`,
    };
  }

  return {
    status: 'fresh',
    note: `Verification is ${diffDays} days old. Current.`,
  };
}

/**
 * Validate a volunteer credential record input.
 * @param {Object} input - The record input to validate
 * @param {boolean} isOfficial - Whether this is an official record (true) or community observation (false)
 * @returns {Object} Validation result with valid flag and errors array
 */
export function validateRecordInput(input, isOfficial) {
  const errors = [];

  // Official records require certain fields
  if (isOfficial) {
    if (!input.name || input.name.trim().length === 0) {
      errors.push('Name is required for official records');
    }
    if (!input.jurisdiction || input.jurisdiction.trim().length === 0) {
      errors.push('Jurisdiction is required for official records');
    }
    if (!input.serviceCategory) {
      errors.push('Service category is required for official records');
    }
    if (!input.effectivePeriod) {
      errors.push('Effective period is required for official records');
    } else {
      const { publishedAt, effectiveFrom, verifiedAt } = input.effectivePeriod;
      if (!publishedAt) {
        errors.push('Published date is required');
      }
      if (!verifiedAt) {
        errors.push('Verification date is required');
      }
    }
    if (!input.source || !input.source.url) {
      errors.push('Official source URL is required');
    }
    if (!input.issuer) {
      errors.push('Issuer information is required');
    }
  }

  // Community observations must distinguish from official
  if (!isOfficial) {
    if (input.isOfficial === true) {
      errors.push('Community observations must have isOfficial=false');
    }
    // Community observations should not require all official fields
    if (input.effectivePeriod) {
      errors.push('Community observations should not include full effectivePeriod');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get routes/credentials by jurisdiction.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @returns {Array} Matching records
 */
export function getRecordsByJurisdiction(jurisdiction) {
  return VOLUNTEER_CREDENTIALS.filter(
    (record) => record.jurisdiction === jurisdiction
  );
}

/**
 * Get credentials by service category.
 * @param {string} category - The service category to filter by
 * @returns {Array} Matching records
 */
export function getRecordsByServiceCategory(category) {
  return VOLUNTEER_CREDENTIALS.filter(
    (record) => record.serviceCategory === category
  );
}

/**
 * Get a credential by ID.
 * @param {string} id - The credential ID
 * @returns {Object|null} The credential or null
 */
export function getCredentialById(id) {
  return VOLUNTEER_CREDENTIALS.find((record) => record.id === id) || null;
}

/**
 * Add a community observation to a credential record.
 * Note: This modifies the record in place; in production, use immutable updates.
 * @param {Object} credentialId - The credential ID to add observation to
 * @param {Object} observation - The observation to add
 * @returns {boolean} Whether the observation was added successfully
 */
export function addCommunityObservation(credentialId, observation) {
  const credential = getCredentialById(credentialId);
  if (!credential) return false;

  // Only official records can have community observations added
  if (credential.isOfficial) {
    credential.communityObservations.push({
      id: `obs-${Date.now()}`,
      ...observation,
    });
    return true;
  }
  return false;
}

/**
 * Add a private user milestone to a credential record.
 * @param {Object} credentialId - The credential ID to add milestone to
 * @param {Object} milestone - The milestone to add
 * @returns {boolean} Whether the milestone was added successfully
 */
export function addUserMilestone(credentialId, milestone) {
  const credential = getCredentialById(credentialId);
  if (!credential) return false;

  credential.userMilestones.push({
    id: `milestone-${Date.now()}`,
    ...milestone,
  });
  return true;
}

/**
 * Mark a credential as having a conflict.
 * @param {string} credentialId - The credential ID
 * @param {string} conflictType - Type of conflict
 * @returns {boolean} Whether the conflict was recorded
 */
export function markConflict(credentialId, conflictType) {
  const credential = getCredentialById(credentialId);
  if (!credential) return false;

  credential.status = CREDENTIAL_ENTRY_STATUS.CONFLICTING;
  credential.confidence = CONFIDENCE_LEVEL.MEDIUM;
  credential.auditNote = `Conflict marked: ${conflictType}. Requires human review.`;
  return true;
}

/**
 * Get plain-language instructions for a credential.
 * @param {Object} credential - The credential record
 * @returns {Array} Plain language steps
 */
export function getPlainLanguageInstructions(credential) {
  if (!credential || !credential.content || !credential.content.plainLanguageSteps) {
    return ['No plain-language instructions available'];
  }
  return credential.content.plainLanguageSteps;
}

/**
 * Get glossary definitions for a credential.
 * @param {Object} credential - The credential record
 * @returns {Object} Glossary definitions
 */
export function getGlossaryDefinitions(credential) {
  if (!credential) return {};
  return VOLUNTEER_CREDENTIAL_GLOSSARY;
}

// Export all module metadata for service integration
export const MODULE_METADATA = Object.freeze({
  issueNumber: 3815,
  title: 'Community Disaster Volunteer Credential and Training Verification Directory',
  domain: 'volunteer-credential-directory',
  officialSource: 'https://www.india.gov.in/',
  lastVerified: '2026-12-19',
  status: 'active',
  collectsSensitivePII: false,
});


