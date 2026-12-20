/**
 * issue3331CitizenCharterDirectoryService.js
 *
 * Issue #3331: Citizen Charter Service-Standard and Responsible-Officer Directory.
 *
 * Source-backed directory of published Indian Citizen Charters showing service
 * standards, responsible offices, issuing authorities, publication dates, review
 * dates, and official document links — without duplicating individual service
 * guides.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Index charters by department, jurisdiction, and service category.
 * 2. Display issuing authority, publication date, service standard(s),
 *    responsible office / grievance officer, review date, and official document link.
 * 3. Flag expired, missing, or conflicting charters (and unsupported statutory
 *    claims or stale verifications) for human review — never auto-adjudicate.
 * 4. Never treat a charter target as a statutory guarantee unless an explicit
 *    statute or notified statutory rule backs that specific target.
 * 5. Never duplicate individual service guides (step-by-step application flows,
 *    document checklists, fee wizards, or eligibility walkthroughs).
 */

import { escapeHtml } from '../utils/printHtml.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const ISSUE_3331_METADATA = Object.freeze({
  issueNumber: 3331,
  title: 'Citizen Charter Service-Standard and Responsible-Officer Directory',
  domain: 'citizen-charter-service-standards-and-accountability',
  statutoryAndPolicyFramework:
    'DARPG Sevottam Citizens Charter Framework (goicharters.nic.in); State Right to Public Services / Public Service Guarantee Acts (only where specifically notified); RTI Act, 2005 Section 4 Proactive Disclosure',
  lastVerified: '2026-12-19',
  indexesByDepartmentJurisdictionAndCategory: true,
  displaysIssuingAuthorityPublicationDateStandardAndOfficialLink: true,
  flagsExpiredMissingAndConflictingChartersForHumanReview: true,
  treatsCharterTargetAsStatutoryGuaranteeWithoutLaw: false,
  duplicatesIndividualServiceGuides: false,
  autoAdjudicatesConflicts: false,
  localOnlyReviewPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_VERIFICATION_MAX_AGE_DAYS = 180;
export const MAX_REVIEW_NOTE_LENGTH = 500;

export const DIRECTORY_SCOPE_BOUNDARY_NOTICE =
  'Directory Scope Notice: This directory indexes published Citizen Charters (issuing authority, publication date, service-standard commitments, responsible offices/grievance officers, review dates, and official document links). It does NOT duplicate individual step-by-step service guides, document checklists, or application walkthroughs.';

export const STATUTORY_GUARANTEE_DISTINCTION_NOTICE =
  'Legal Force Notice: A Citizen Charter service-standard target is an administrative commitment and is NEVER treated as a legally enforceable statutory guarantee unless an explicit statute or notified statutory rule (such as a notified State Right to Public Services / Public Service Guarantee Act schedule) explicitly provides that legal guarantee.';

export const HUMAN_REVIEW_FLAGGING_NOTICE =
  'Human Review Notice: Charters that are expired, missing official documents/dates/standards, stale in verification, claiming statutory force without legal citation, or conflicting across official sources are automatically flagged for human review and are never auto-adjudicated.';

export const JURISDICTION_LEVELS = Object.freeze({
  CENTRAL: 'central',
  STATE: 'state',
  UT: 'ut',
  MUNICIPAL: 'municipal',
});

export const SERVICE_CATEGORIES = Object.freeze({
  CERTIFICATES_AND_REVENUE: 'certificates_and_revenue',
  FOOD_SECURITY_AND_PDS: 'food_security_and_pds',
  TRANSPORT_AND_LICENSING: 'transport_and_licensing',
  PASSPORT_AND_CONSULAR: 'passport_and_consular',
  MUNICIPAL_CIVIC_SERVICES: 'municipal_civic_services',
  PUBLIC_HEALTH_SERVICES: 'public_health_services',
  SOCIAL_WELFARE_AND_PENSIONS: 'social_welfare_and_pensions',
  PUBLIC_GRIEVANCE_AND_ADMIN: 'public_grievance_and_admin',
});

export const SERVICE_CATEGORY_LABELS = Object.freeze({
  [SERVICE_CATEGORIES.CERTIFICATES_AND_REVENUE]: 'Certificates & Revenue Administration',
  [SERVICE_CATEGORIES.FOOD_SECURITY_AND_PDS]: 'Food Security & Public Distribution (PDS)',
  [SERVICE_CATEGORIES.TRANSPORT_AND_LICENSING]: 'Transport & Licensing Services',
  [SERVICE_CATEGORIES.PASSPORT_AND_CONSULAR]: 'Passport & Consular Services',
  [SERVICE_CATEGORIES.MUNICIPAL_CIVIC_SERVICES]: 'Municipal & Urban Civic Services',
  [SERVICE_CATEGORIES.PUBLIC_HEALTH_SERVICES]: 'Public Health & Hospital Services',
  [SERVICE_CATEGORIES.SOCIAL_WELFARE_AND_PENSIONS]: 'Social Welfare & Pensions',
  [SERVICE_CATEGORIES.PUBLIC_GRIEVANCE_AND_ADMIN]: 'Public Grievance & Administrative Reforms',
});

export const LEGAL_FORCE_CLASSIFICATIONS = Object.freeze({
  NON_STATUTORY_ADMINISTRATIVE_TARGET: 'non_statutory_administrative_target',
  STATUTORY_GUARANTEE: 'statutory_guarantee',
  MIXED_PARTIAL_STATUTORY_COVERAGE: 'mixed_partial_statutory_coverage',
  UNVERIFIED_LEGAL_STATUS: 'unverified_legal_status',
});

export const LEGAL_FORCE_LABELS = Object.freeze({
  [LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET]:
    'Administrative Charter Target (Not a Statutory Guarantee)',
  [LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE]:
    'Statutory Guarantee (Backed by Explicit Law / Notified Schedule)',
  [LEGAL_FORCE_CLASSIFICATIONS.MIXED_PARTIAL_STATUTORY_COVERAGE]:
    'Mixed Charter (Statutory Only for Explicitly Notified Services)',
  [LEGAL_FORCE_CLASSIFICATIONS.UNVERIFIED_LEGAL_STATUS]:
    'Unverified Legal Force (Missing/Incomplete Charter — Not Treated as Statutory)',
});

export const CHARTER_AVAILABILITY_STATES = Object.freeze({
  PUBLISHED: 'published',
  MISSING_CHARTER: 'missing_charter',
  EXPIRED_NO_REPLACEMENT: 'expired_no_replacement',
});

export const REVIEW_BUCKETS = Object.freeze({
  EXPIRED: 'expired',
  MISSING: 'missing',
  CONFLICTING: 'conflicting',
});

export const REVIEW_FLAG_TYPES = Object.freeze({
  EXPIRED_CHARTER: 'expired_charter',
  STALE_SOURCE_VERIFICATION: 'stale_source_verification',
  MISSING_CHARTER: 'missing_charter',
  MISSING_OFFICIAL_DOCUMENT_LINK: 'missing_official_document_link',
  MISSING_PUBLICATION_DATE: 'missing_publication_date',
  MISSING_REVIEW_DATE: 'missing_review_date',
  MISSING_SERVICE_STANDARDS: 'missing_service_standards',
  MISSING_RESPONSIBLE_OFFICE: 'missing_responsible_office',
  CONFLICTING_SERVICE_STANDARD: 'conflicting_service_standard',
  CONFLICTING_RESPONSIBLE_OFFICE: 'conflicting_responsible_office',
  CONFLICTING_STATUTORY_CLAIM: 'conflicting_statutory_claim',
  CONFLICTING_DOCUMENT_METADATA: 'conflicting_document_metadata',
  UNSUPPORTED_STATUTORY_GUARANTEE_CLAIM: 'unsupported_statutory_guarantee_claim',
  FUTURE_DATED_PUBLICATION: 'future_dated_publication',
});

export const HUMAN_REVIEW_STATUSES = Object.freeze({
  NO_ACTION_REQUIRED: 'no_action_required',
  PENDING_HUMAN_REVIEW: 'pending_human_review',
  UNDER_VERIFICATION: 'under_verification',
  RESOLVED_VERIFIED: 'resolved_verified',
  SUPERSEDED_ARCHIVED: 'superseded_archived',
});

export const FRESHNESS_STATUSES = Object.freeze({
  FRESH: 'fresh',
  AGING: 'aging',
  STALE: 'stale',
  FUTURE_DATED: 'future_dated',
});

const PROHIBITED_GUIDE_DUPLICATION_KEYS = Object.freeze([
  'stepByStepGuide',
  'steps',
  'applicationSteps',
  'requiredDocuments',
  'requiredDocumentsChecklist',
  'documentChecklist',
  'feeScheduleDetails',
  'feeCalculator',
  'eligibilityRules',
  'eligibilityChecklist',
  'applicationFormWalkthrough',
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { id: 'aadhaar', label: 'Aadhaar-like 12-digit number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { id: 'pan', label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { id: 'phone', label: 'Personal mobile number', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { id: 'email', label: 'Personal email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { id: 'ifsc', label: 'Bank IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi },
]);

export const AUTHORITATIVE_CHARTER_FRAMEWORKS = Object.freeze([
  Object.freeze({
    id: 'darpg-goicharters',
    title: "DARPG — Central Ministries/Departments Citizens' Charter Portal",
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
    officialUrl: 'https://goicharters.nic.in',
    alternateOfficialUrl: 'https://darpg.gov.in',
    lastVerified: '2026-12-19',
    isStatutoryGuaranteeByDefault: false,
    scope:
      'Central repository of Sevottam Citizens Charters for Ministries/Departments. Administrative commitments unless backed by an Act or statutory rules.',
  }),
  Object.freeze({
    id: 'indiacode-statutes',
    title: 'India Code — Digital Repository of All Central and State Acts',
    authority: 'Legislative Department, Ministry of Law & Justice, Govt. of India',
    officialUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-19',
    isStatutoryGuaranteeByDefault: true,
    scope:
      'Authoritative verification source to confirm whether a statute or notified rule explicitly grants a legally enforceable service delivery guarantee.',
  }),
  Object.freeze({
    id: 'cpgrams-pgportal',
    title: 'CPGRAMS — Centralized Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Ministry of Personnel, Public Grievances & Pensions, Govt. of India',
    officialUrl: 'https://pgportal.gov.in',
    lastVerified: '2026-12-19',
    isStatutoryGuaranteeByDefault: false,
    scope: 'Grievance escalation portal for Central and State charter non-adherence complaints.',
  }),
  Object.freeze({
    id: 'serviceonline-rtps',
    title: 'ServicePlus / State Right to Public Services (RTPS) Portals',
    authority: 'NIC / State Administrative Reforms & IT Departments',
    officialUrl: 'https://serviceonline.gov.in',
    lastVerified: '2026-12-19',
    isStatutoryGuaranteeByDefault: false,
    scope:
      'Unified framework hosting notified State RTPS services; statutory force applies only to services explicitly notified in the State RTPS schedule.',
  }),
]);

/**
 * Curated source-backed Citizen Charter directory seed covering Central, State,
 * and Municipal records across active, expired, missing, and conflicting states.
 * Notice: No individual service guide checklists, steps, or form walkthroughs.
 */
export const OFFICIAL_CITIZEN_CHARTER_SEED = Object.freeze([
  Object.freeze({
    charterId: 'CC-IN-MEA-PASSPORT-001',
    charterTitle: "Ministry of External Affairs — Passport Seva Division Citizens' Charter",
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'MEA-PSP',
      departmentName: 'Consular, Passport & Visa (CPV) / PSP Division',
      parentMinistryOrDept: 'Ministry of External Affairs, Govt. of India',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.CENTRAL,
      jurisdictionCode: 'IN',
      jurisdictionName: 'India (National)',
      localBodyOrRegion: 'All Regional Passport Offices (RPOs) & PSKs',
    }),
    serviceCategory: SERVICE_CATEGORIES.PASSPORT_AND_CONSULAR,
    issuingAuthority: Object.freeze({
      authorityName: 'Ministry of External Affairs (PSP Division), Govt. of India',
      authorityType: 'Central Ministry',
      signatoryDesignation: 'Joint Secretary (PSP) & Chief Passport Officer',
    }),
    publicationDate: '2025-07-01',
    effectiveFrom: '2025-07-01',
    reviewDate: '2027-06-30',
    validUntilDate: '2027-06-30',
    lastVerifiedAt: '2026-12-15',
    officialDocumentLink: 'https://www.passportindia.gov.in',
    alternateSourceUrl: 'https://goicharters.nic.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    legalForceExplanation:
      'Service turnaround targets in the MEA Passport Seva Citizens Charter are administrative service-quality commitments; the Passports Act, 1967 governs statutory eligibility and refusal appeals, not a fixed RTPS compensation timeline.',
    responsibleOffice: Object.freeze({
      officeName: 'Regional Passport Office (RPO) / PSP Division Public Grievance Cell',
      officeLocation: 'Jurisdictional Regional Passport Office (RPO) & Patiala House Annex, New Delhi',
      publicContactRoute: 'CPV / Passport Seva Grievance Portal & National Call Centre (1800-258-1800)',
      grievanceOfficerTitle: 'Public Grievance Officer (RPO) / Deputy Passport Officer',
      appellateOfficerTitle: 'Joint Secretary (PSP) & Chief Passport Officer',
      nodalOfficerDesignation: 'Nodal Officer for Citizens Charter (PSP Division)',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-MEA-01',
        serviceName: 'Fresh / Re-issue Ordinary Passport Dispatch (Post-Clearance)',
        promisedTimelineText: '30 working days (normal) / 1-3 working days post-verification (Tatkaal target)',
        promisedWorkingDays: 30,
        qualityOrDeliveryMetric: 'Dispatch target subject to clear police verification and complete application.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
      Object.freeze({
        standardId: 'STD-MEA-02',
        serviceName: 'Written Grievance Acknowledgement & Disposal',
        promisedTimelineText: 'Acknowledgement within 3 working days; disposal target 30 days',
        promisedWorkingDays: 30,
        qualityOrDeliveryMetric: 'Tracked via Passport Seva Grievance Cell / CPGRAMS.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
    ]),
    serviceGuideReference: 'passport-seva',
  }),
  Object.freeze({
    charterId: 'CC-IN-DARPG-GRIEVANCE-002',
    charterTitle: "DARPG — Citizens' Charter for Public Grievance Redressal (CPGRAMS)",
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'DARPG',
      departmentName: 'Department of Administrative Reforms & Public Grievances',
      parentMinistryOrDept: 'Ministry of Personnel, Public Grievances & Pensions, Govt. of India',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.CENTRAL,
      jurisdictionCode: 'IN',
      jurisdictionName: 'India (National)',
      localBodyOrRegion: 'Central Ministries & Participating States on CPGRAMS',
    }),
    serviceCategory: SERVICE_CATEGORIES.PUBLIC_GRIEVANCE_AND_ADMIN,
    issuingAuthority: Object.freeze({
      authorityName: 'Department of Administrative Reforms & Public Grievances (DARPG)',
      authorityType: 'Central Department',
      signatoryDesignation: 'Director (Public Grievances) / Nodal Sevottam Officer',
    }),
    publicationDate: '2025-08-23',
    effectiveFrom: '2025-08-23',
    reviewDate: '2027-08-22',
    validUntilDate: '2027-08-22',
    lastVerifiedAt: '2026-12-18',
    officialDocumentLink: 'https://darpg.gov.in',
    alternateSourceUrl: 'https://pgportal.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    legalForceExplanation:
      'DARPG CPGRAMS redressal timelines (21-day / 30-day administrative disposal norms) are executive instructions and Sevottam charter benchmarks, NOT a statutory guarantee.',
    responsibleOffice: Object.freeze({
      officeName: 'Directorate of Public Grievances (DARPG) & Departmental Grievance Officers',
      officeLocation: 'Sardar Patel Bhawan, Sansad Marg, New Delhi',
      publicContactRoute: 'CPGRAMS Portal (https://pgportal.gov.in) & Departmental Nodal PG Officers',
      grievanceOfficerTitle: 'Director of Public Grievances (Concerned Ministry/Department)',
      appellateOfficerTitle: 'Appellate Authority (CPGRAMS Feedback & Appeal Module)',
      nodalOfficerDesignation: 'Joint Secretary (Public Grievances), DARPG',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-DARPG-01',
        serviceName: 'Central Ministry Public Grievance Disposal Target',
        promisedTimelineText: '21 days administrative target (revised DARPG guideline)',
        promisedWorkingDays: 21,
        qualityOrDeliveryMetric: 'Reasoned disposal upload with appeal option on CPGRAMS.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
    ]),
    serviceGuideReference: null,
  }),
  Object.freeze({
    charterId: 'CC-IN-MORTH-PARIVAHAN-003',
    charterTitle: "MoRTH — Citizen's Charter for Road Transport & Parivahan Services",
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'MORTH',
      departmentName: 'Road Transport & Highways (Transport Wing)',
      parentMinistryOrDept: 'Ministry of Road Transport & Highways, Govt. of India',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.CENTRAL,
      jurisdictionCode: 'IN',
      jurisdictionName: 'India (National Policy Charter)',
      localBodyOrRegion: 'National Framework (State RTOs enforce state notifications)',
    }),
    serviceCategory: SERVICE_CATEGORIES.TRANSPORT_AND_LICENSING,
    issuingAuthority: Object.freeze({
      authorityName: 'Ministry of Road Transport & Highways, Govt. of India',
      authorityType: 'Central Ministry',
      signatoryDesignation: 'Joint Secretary (Transport) & Nodal Charter Officer',
    }),
    publicationDate: '2025-04-01',
    effectiveFrom: '2025-04-01',
    reviewDate: '2027-03-31',
    validUntilDate: '2027-03-31',
    lastVerifiedAt: '2026-12-10',
    officialDocumentLink: 'https://parivahan.gov.in',
    alternateSourceUrl: 'https://goicharters.nic.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    legalForceExplanation:
      'Central MoRTH Citizens Charter standards serve as national administrative benchmarks; statutory enforceability arises only where a State RTPS Act or Central Motor Vehicles Rules explicitly prescribe a binding timeline.',
    responsibleOffice: Object.freeze({
      officeName: 'Transport Wing / Parivahan National Facilitation Desk & State RTOs',
      officeLocation: 'Transport Bhawan, New Delhi (policy) / Jurisdictional State RTO',
      publicContactRoute: 'Parivahan Portal (https://parivahan.gov.in) & State Transport Commissioners',
      grievanceOfficerTitle: 'Regional Transport Officer (RTO) / Public Grievance Officer',
      appellateOfficerTitle: 'State Transport Commissioner',
      nodalOfficerDesignation: 'Nodal Officer (Citizen Charter), MoRTH',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-MORTH-01',
        serviceName: 'Learner / Driving Licence Issuance Target (Post-Test)',
        promisedTimelineText: '7 to 14 working days administrative benchmark across Sarathi-enabled RTOs',
        promisedWorkingDays: 14,
        qualityOrDeliveryMetric: 'Digital issuance via Sarathi Parivahan where biometric/test verification is complete.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
    ]),
    serviceGuideReference: 'driving-license',
  }),
  Object.freeze({
    charterId: 'CC-DL-REV-RTPS-004',
    charterTitle: 'Govt. of NCT of Delhi — Revenue Department e-SLA Citizen Charter (Certificates)',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'REVENUE',
      departmentName: 'Revenue Department (Divisional Commissionerate)',
      parentMinistryOrDept: 'Government of NCT of Delhi',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'DL',
      jurisdictionName: 'Delhi (NCT)',
      localBodyOrRegion: 'All Revenue Districts & Sub-Divisions (e-District Delhi)',
    }),
    serviceCategory: SERVICE_CATEGORIES.CERTIFICATES_AND_REVENUE,
    issuingAuthority: Object.freeze({
      authorityName: 'Department of Administrative Reforms / Revenue Dept., Govt. of NCT of Delhi',
      authorityType: 'State / UT Department',
      signatoryDesignation: 'Divisional Commissioner & Principal Secretary (Revenue)',
    }),
    publicationDate: '2025-10-15',
    effectiveFrom: '2025-10-15',
    reviewDate: '2027-10-14',
    validUntilDate: '2027-10-14',
    lastVerifiedAt: '2026-12-16',
    officialDocumentLink: 'https://edistrict.delhigovt.nic.in',
    alternateSourceUrl: 'https://www.indiacode.nic.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE,
    isStatutoryGuarantee: true,
    statutoryBasis: Object.freeze({
      statuteName: 'Delhi (Right of Citizen to Time Bound Delivery of Services) Act, 2011',
      sectionOrNotification: 'Notified e-SLA Schedule (Sections 3, 5 & 7 compensatory cost provisions)',
      statutorySourceUrl: 'https://www.indiacode.nic.in',
      appellateMechanism:
        'First Appellate Authority (ADM / District Magistrate); Second Appellate Authority (Divisional Commissioner) with statutory compensation up to ₹200 per application.',
    }),
    legalForceExplanation:
      'Statutory guarantee applies specifically to Revenue certificate services notified in the Delhi e-SLA Schedule under the Delhi (Right of Citizen to Time Bound Delivery of Services) Act, 2011.',
    responsibleOffice: Object.freeze({
      officeName: 'Office of the Sub-Divisional Magistrate (SDM) / Tehsildar — District e-District Counter',
      officeLocation: 'Concerned District Magistrate / SDM Complex, NCT of Delhi',
      publicContactRoute: 'Delhi e-District & e-SLA Portal (https://edistrict.delhigovt.nic.in) / Helpline 1076',
      grievanceOfficerTitle: 'Designated Competent Officer (SDM / Tehsildar)',
      appellateOfficerTitle: 'First Appellate Authority (Additional District Magistrate) / 2nd Appellate (DM)',
      nodalOfficerDesignation: 'State e-SLA Nodal Officer, Revenue HQ (5 Sham Nath Marg)',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-DL-REV-01',
        serviceName: 'Income / Domicile / Caste Certificate Issuance',
        promisedTimelineText: '14 days (notified e-SLA statutory timeline)',
        promisedWorkingDays: 14,
        qualityOrDeliveryMetric: 'Tracked on e-SLA dashboard with statutory default-delay compensation.',
        isStatutoryGuarantee: true,
        statutoryCitation: 'Delhi (Right of Citizen to Time Bound Delivery of Services) Act, 2011 — Revenue Schedule',
      }),
    ]),
    serviceGuideReference: 'income-certificate',
  }),
  Object.freeze({
    charterId: 'CC-MH-FCS-AAPLE-005',
    charterTitle: 'Govt. of Maharashtra — Food, Civil Supplies & Consumer Protection RTS Charter',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'FOOD_CIVIL_SUPPLIES',
      departmentName: 'Food, Civil Supplies & Consumer Protection Department',
      parentMinistryOrDept: 'Government of Maharashtra',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'MH',
      jurisdictionName: 'Maharashtra',
      localBodyOrRegion: 'All District Supply Offices & Rationing Offices (Aaple Sarkar RTS)',
    }),
    serviceCategory: SERVICE_CATEGORIES.FOOD_SECURITY_AND_PDS,
    issuingAuthority: Object.freeze({
      authorityName: 'Food, Civil Supplies & Consumer Protection Dept. / Maharashtra State RTS Commission',
      authorityType: 'State Department',
      signatoryDesignation: 'Principal Secretary (Food & Civil Supplies)',
    }),
    publicationDate: '2025-11-01',
    effectiveFrom: '2025-11-01',
    reviewDate: '2027-10-31',
    validUntilDate: '2027-10-31',
    lastVerifiedAt: '2026-12-14',
    officialDocumentLink: 'https://aaplesarkar.mahaonline.gov.in',
    alternateSourceUrl: 'https://mahafood.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE,
    isStatutoryGuarantee: true,
    statutoryBasis: Object.freeze({
      statuteName: 'Maharashtra Right to Public Services Act, 2015',
      sectionOrNotification: 'Notified RTS Service List — Food & Civil Supplies Department (Sections 4-10)',
      statutorySourceUrl: 'https://aaplesarkar.mahaonline.gov.in',
      appellateMechanism:
        'First Appeal to District Supply Officer / Controller of Rationing; Second Appeal to District Collector / State RTS Commission.',
    }),
    legalForceExplanation:
      'Services explicitly notified in the Maharashtra RTS Schedule carry statutory time-bound delivery and appeal rights under the Maharashtra Right to Public Services Act, 2015.',
    responsibleOffice: Object.freeze({
      officeName: 'District Supply Office (DSO) / Controller of Rationing (Mumbai-Thane)',
      officeLocation: 'Jurisdictional District Collectorate Supply Branch / Rationing Office',
      publicContactRoute: 'Aaple Sarkar RTS Portal (https://aaplesarkar.mahaonline.gov.in) / Helpline 1967',
      grievanceOfficerTitle: 'Designated Officer (Tehsildar / Assistant Rationing Officer)',
      appellateOfficerTitle: 'First Appellate Authority (District Supply Officer)',
      nodalOfficerDesignation: 'State RTS Nodal Officer, Food & Civil Supplies Dept.',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-MH-FCS-01',
        serviceName: 'New Ration Card / Member Addition or Deletion',
        promisedTimelineText: '15 to 30 working days (as notified per RTS service sub-type)',
        promisedWorkingDays: 30,
        qualityOrDeliveryMetric: 'Aaple Sarkar RTS acknowledgement token with statutory appeal SLA.',
        isStatutoryGuarantee: true,
        statutoryCitation: 'Maharashtra Right to Public Services Act, 2015 — FCS Notification',
      }),
    ]),
    serviceGuideReference: 'ration-card',
  }),
  Object.freeze({
    charterId: 'CC-KA-SAKALA-TRANS-006',
    charterTitle: 'Govt. of Karnataka — Transport Department Sakala Citizen Charter',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'TRANSPORT',
      departmentName: 'Transport Department (RTO & ARTO Offices)',
      parentMinistryOrDept: 'Government of Karnataka',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'KA',
      jurisdictionName: 'Karnataka',
      localBodyOrRegion: 'All Karnataka RTO / ARTO Offices (Sakala Mission)',
    }),
    serviceCategory: SERVICE_CATEGORIES.TRANSPORT_AND_LICENSING,
    issuingAuthority: Object.freeze({
      authorityName: 'Transport Department & Sakala Mission, Government of Karnataka',
      authorityType: 'State Department',
      signatoryDesignation: 'Commissioner for Transport and Road Safety',
    }),
    publicationDate: '2025-09-01',
    effectiveFrom: '2025-09-01',
    reviewDate: '2027-08-31',
    validUntilDate: '2027-08-31',
    lastVerifiedAt: '2026-12-12',
    officialDocumentLink: 'https://sakala.kar.nic.in',
    alternateSourceUrl: 'https://transport.karnataka.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE,
    isStatutoryGuarantee: true,
    statutoryBasis: Object.freeze({
      statuteName: 'Karnataka Guarantee of Services to Citizens Act, 2011 (Sakala)',
      sectionOrNotification: 'Notified Schedule — Transport Department Services (Sections 3 & 9)',
      statutorySourceUrl: 'https://sakala.kar.nic.in',
      appellateMechanism:
        'Designated Officer -> Competent Officer (1st Appeal) -> Appellate Authority with ₹20/day compensatory cost up to ₹500.',
    }),
    legalForceExplanation:
      'Sakala-notified Transport services carry statutory time limits and citizen compensatory cost entitlements under the Karnataka Guarantee of Services to Citizens Act, 2011.',
    responsibleOffice: Object.freeze({
      officeName: 'Jurisdictional Regional Transport Office (RTO) / Sakala Facilitation Counter',
      officeLocation: 'Concerned RTO / ARTO Office, Karnataka',
      publicContactRoute: 'Sakala Portal (https://sakala.kar.nic.in) & Transport Dept. Portal',
      grievanceOfficerTitle: 'Designated Officer (Assistant Regional Transport Officer)',
      appellateOfficerTitle: 'Competent Officer (Regional Transport Officer)',
      nodalOfficerDesignation: 'Sakala Nodal Officer, Office of Transport Commissioner',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-KA-TR-01',
        serviceName: 'Vehicle Registration Certificate (RC) Address Change / Hypothecation Termination',
        promisedTimelineText: '7 working days (notified Sakala statutory guarantee)',
        promisedWorkingDays: 7,
        qualityOrDeliveryMetric: '15-digit GSC number issued at application intake.',
        isStatutoryGuarantee: true,
        statutoryCitation: 'Karnataka Guarantee of Services to Citizens Act, 2011 — Transport Schedule',
      }),
    ]),
    serviceGuideReference: 'vehicle-rc',
  }),
  Object.freeze({
    charterId: 'CC-MH-BMC-MUNICIPAL-007',
    charterTitle: 'Brihanmumbai Municipal Corporation (BMC) — Civic Services Citizen Charter (2022-2025 Cycle)',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'MUNICIPAL_CIVIC',
      departmentName: 'Municipal Civic & Utility Services Department',
      parentMinistryOrDept: 'Brihanmumbai Municipal Corporation (BMC)',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.MUNICIPAL,
      jurisdictionCode: 'MH',
      jurisdictionName: 'Maharashtra (Mumbai Municipal Ward Jurisdiction)',
      localBodyOrRegion: 'BMC Administrative Wards A to T',
    }),
    serviceCategory: SERVICE_CATEGORIES.MUNICIPAL_CIVIC_SERVICES,
    issuingAuthority: Object.freeze({
      authorityName: 'Brihanmumbai Municipal Corporation (Municipal Commissionerate)',
      authorityType: 'Municipal Corporation',
      signatoryDesignation: 'Deputy Municipal Commissioner (General Administration)',
    }),
    publicationDate: '2022-04-01',
    effectiveFrom: '2022-04-01',
    reviewDate: '2025-03-31',
    validUntilDate: '2025-03-31',
    lastVerifiedAt: '2026-04-10',
    officialDocumentLink: 'https://portal.mcgm.gov.in',
    alternateSourceUrl: 'https://aaplesarkar.mahaonline.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.MIXED_PARTIAL_STATUTORY_COVERAGE,
    isStatutoryGuarantee: false,
    statutoryBasis: Object.freeze({
      statuteName: 'Maharashtra Right to Public Services Act, 2015 (for select notified municipal services only)',
      sectionOrNotification: 'Select municipal certificates notified under MahaRTS; general civic maintenance targets remain non-statutory.',
      statutorySourceUrl: 'https://aaplesarkar.mahaonline.gov.in',
      appellateMechanism: 'Ward Assistant Commissioner (for RTS-notified items); Municipal Grievance Portal otherwise.',
    }),
    legalForceExplanation:
      'Mixed coverage: only specific municipal certificates notified under the Maharashtra RTS Act have statutory force; general ward-maintenance targets are non-statutory administrative targets. Furthermore, this 2022-2025 charter cycle is past its review/validity date and requires human verification of the updated edition.',
    responsibleOffice: Object.freeze({
      officeName: 'BMC Ward Citizen Facilitation Centre (CFC) & Ward Grievance Cell',
      officeLocation: 'Jurisdictional Ward Office (A-T), Mumbai',
      publicContactRoute: 'BMC Portal (https://portal.mcgm.gov.in) / Helpline 1916',
      grievanceOfficerTitle: 'Assistant Municipal Commissioner (Concerned Ward)',
      appellateOfficerTitle: 'Deputy Municipal Commissioner (Zone)',
      nodalOfficerDesignation: 'Chief Officer (Citizen Charter & Public Grievance Cell)',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-BMC-01',
        serviceName: 'Property Tax Assessment / No-Dues Extract',
        promisedTimelineText: '15 working days (notified RTS municipal service)',
        promisedWorkingDays: 15,
        qualityOrDeliveryMetric: 'Ward CFC receipt tracking.',
        isStatutoryGuarantee: true,
        statutoryCitation: 'Maharashtra RTS Act, 2015 — Urban Local Body Schedule',
      }),
      Object.freeze({
        standardId: 'STD-BMC-02',
        serviceName: 'Streetlight / Storm-Water Drain Routine Maintenance Target',
        promisedTimelineText: '48 to 72 hours administrative charter commitment',
        promisedWorkingDays: 3,
        qualityOrDeliveryMetric: 'Ward engineering ticket closure; non-statutory administrative norm.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
    ]),
    serviceGuideReference: 'property-tax-no-dues',
  }),
  Object.freeze({
    charterId: 'CC-UP-HEALTH-MISSING-008',
    charterTitle: 'Uttar Pradesh District Hospital & CHC — Public Health Citizen Charter (Unpublished Current Edition)',
    charterAvailability: CHARTER_AVAILABILITY_STATES.MISSING_CHARTER,
    department: Object.freeze({
      departmentId: 'PUBLIC_HEALTH',
      departmentName: 'Directorate of Medical & Health Services',
      parentMinistryOrDept: 'Department of Medical Health & Family Welfare, Govt. of Uttar Pradesh',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'UP',
      jurisdictionName: 'Uttar Pradesh',
      localBodyOrRegion: 'District Hospitals & Community Health Centres (Statewide)',
    }),
    serviceCategory: SERVICE_CATEGORIES.PUBLIC_HEALTH_SERVICES,
    issuingAuthority: Object.freeze({
      authorityName: 'Department of Medical Health & Family Welfare, Govt. of Uttar Pradesh',
      authorityType: 'State Department',
      signatoryDesignation: 'Director General (Medical & Health Services) — Expected Authority',
    }),
    publicationDate: null,
    effectiveFrom: null,
    reviewDate: null,
    validUntilDate: null,
    lastVerifiedAt: '2026-12-10',
    officialDocumentLink: null,
    alternateSourceUrl: 'https://uphealth.up.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.UNVERIFIED_LEGAL_STATUS,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    legalForceExplanation:
      'No verified current consolidated Citizen Charter document link or publication date was found on the state health portal; cannot infer service guarantees without published official documentation.',
    responsibleOffice: Object.freeze({
      officeName: 'Office of Chief Medical Superintendent (District Hospital) / CMO District Office',
      officeLocation: 'District Hospital Administrative Block / CMO Office, UP',
      publicContactRoute: 'UP Health Portal (https://uphealth.up.gov.in) / Jansunwai (https://jansunwai.up.nic.in)',
      grievanceOfficerTitle: 'Chief Medical Superintendent (CMS) / Nodal Grievance Officer',
      appellateOfficerTitle: 'Chief Medical Officer (CMO) / Divisional Additional Director',
      nodalOfficerDesignation: 'State Nodal Officer (Quality Assurance & Citizen Charter)',
    }),
    serviceStandards: Object.freeze([]),
    serviceGuideReference: null,
  }),
  Object.freeze({
    charterId: 'CC-UP-FCS-CHARTER-PDF-009',
    charterTitle: 'UP Food & Civil Supplies — Departmental Website Citizen Charter (Legacy PDF)',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'FOOD_CIVIL_SUPPLIES',
      departmentName: 'Food & Civil Supplies Department',
      parentMinistryOrDept: 'Government of Uttar Pradesh',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'UP',
      jurisdictionName: 'Uttar Pradesh',
      localBodyOrRegion: 'All Districts (Departmental Portal Citation)',
    }),
    serviceCategory: SERVICE_CATEGORIES.FOOD_SECURITY_AND_PDS,
    issuingAuthority: Object.freeze({
      authorityName: 'Commissioner, Food & Civil Supplies, Govt. of Uttar Pradesh',
      authorityType: 'State Department',
      signatoryDesignation: 'Commissioner (Food & Civil Supplies)',
    }),
    publicationDate: '2023-06-15',
    effectiveFrom: '2023-06-15',
    reviewDate: '2026-06-14',
    validUntilDate: '2026-06-14',
    lastVerifiedAt: '2026-12-01',
    officialDocumentLink: 'https://fcs.up.gov.in',
    alternateSourceUrl: null,
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    legalForceExplanation:
      'Departmental webpage charter lists 30-day administrative processing without citing the Janhit Guarantee notification; conflicts with the notified Janhit Guarantee schedule in CC-UP-FCS-JANHIT-010.',
    responsibleOffice: Object.freeze({
      officeName: 'District Supply Officer (DSO) Office',
      officeLocation: 'District Collectorate Supply Wing, Uttar Pradesh',
      publicContactRoute: 'UP FCS Portal (https://fcs.up.gov.in) / Toll-Free 1967',
      grievanceOfficerTitle: 'District Supply Officer (DSO)',
      appellateOfficerTitle: 'District Magistrate / Joint Commissioner (Food)',
      nodalOfficerDesignation: 'Additional Commissioner (Food & Civil Supplies)',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-UP-FCS-PDF-01',
        serviceName: 'New Ration Card / Modification Disposal',
        promisedTimelineText: '30 working days (departmental portal charter PDF)',
        promisedWorkingDays: 30,
        qualityOrDeliveryMetric: 'Manual/online supply-inspector verification.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      }),
    ]),
    serviceGuideReference: 'ration-card',
  }),
  Object.freeze({
    charterId: 'CC-UP-FCS-JANHIT-010',
    charterTitle: 'UP Janhit Guarantee Adhiniyam Schedule — Food & Civil Supplies Services',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: Object.freeze({
      departmentId: 'FOOD_CIVIL_SUPPLIES',
      departmentName: 'Food & Civil Supplies Department',
      parentMinistryOrDept: 'Government of Uttar Pradesh',
    }),
    jurisdiction: Object.freeze({
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'UP',
      jurisdictionName: 'Uttar Pradesh',
      localBodyOrRegion: 'All Districts (e-District / Janhit Guarantee Schedule)',
    }),
    serviceCategory: SERVICE_CATEGORIES.FOOD_SECURITY_AND_PDS,
    issuingAuthority: Object.freeze({
      authorityName: 'Department of Administrative Reforms & Food & Civil Supplies, Govt. of UP',
      authorityType: 'State Statutory Schedule',
      signatoryDesignation: 'Principal Secretary (Administrative Reforms)',
    }),
    publicationDate: '2025-02-10',
    effectiveFrom: '2025-02-10',
    reviewDate: '2027-02-09',
    validUntilDate: '2027-02-09',
    lastVerifiedAt: '2026-12-15',
    officialDocumentLink: 'https://edistrict.up.gov.in',
    alternateSourceUrl: 'https://jansunwai.up.nic.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE,
    isStatutoryGuarantee: true,
    statutoryBasis: Object.freeze({
      statuteName: 'Uttar Pradesh Janhit Guarantee Adhiniyam, 2011',
      sectionOrNotification: 'Notified Service Schedule (Sections 3, 5 & 7)',
      statutorySourceUrl: 'https://edistrict.up.gov.in',
      appellateMechanism: 'First Appeal to Sub-Divisional Magistrate (SDM); Second Appeal to District Magistrate.',
    }),
    legalForceExplanation:
      'Janhit Guarantee schedule notifies a 15-working-day statutory timeline and SDM appellate authority — directly conflicting with the 30-day non-statutory departmental charter (CC-UP-FCS-CHARTER-PDF-009), requiring human reconciliation.',
    responsibleOffice: Object.freeze({
      officeName: 'Tehsil Supply Desk / Sub-Divisional Magistrate (SDM) e-District Nodal Desk',
      officeLocation: 'Tehsil & SDM Complex, Uttar Pradesh',
      publicContactRoute: 'UP e-District (https://edistrict.up.gov.in) & Jansunwai (https://jansunwai.up.nic.in)',
      grievanceOfficerTitle: 'Area Rationing Officer / Supply Inspector (Designated Officer)',
      appellateOfficerTitle: 'Sub-Divisional Magistrate (First Appellate Authority)',
      nodalOfficerDesignation: 'District e-District / Janhit Nodal Officer',
    }),
    serviceStandards: Object.freeze([
      Object.freeze({
        standardId: 'STD-UP-FCS-JH-01',
        serviceName: 'New Ration Card / Modification Disposal',
        promisedTimelineText: '15 working days (notified Janhit Guarantee schedule)',
        promisedWorkingDays: 15,
        qualityOrDeliveryMetric: 'e-District application tracking with statutory first/second appeal.',
        isStatutoryGuarantee: true,
        statutoryCitation: 'UP Janhit Guarantee Adhiniyam, 2011 — Notified FCS Schedule',
      }),
    ]),
    serviceGuideReference: 'ration-card',
  }),
]);

function normalizeReferenceDate(referenceDate) {
  if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
    return referenceDate;
  }
  if (typeof referenceDate === 'string' && isValidIsoDate(referenceDate)) {
    return new Date(`${referenceDate}T00:00:00Z`);
  }
  return new Date();
}

function toIsoDateString(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Validates strict YYYY-MM-DD calendar date format.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates that a URL uses HTTPS and belongs to an official .gov.in or .nic.in domain.
 */
export function isValidOfficialGovUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe || !safe.startsWith('https://')) {
    return false;
  }
  try {
    const parsed = new URL(safe);
    return /(^|\.)(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Evaluates verification freshness relative to referenceDate.
 */
export function evaluateSourceFreshness(lastVerifiedAt, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerifiedAt)) {
    return {
      status: FRESHNESS_STATUSES.STALE,
      isFresh: false,
      ageDays: null,
      reason: 'Verification date is missing or not a valid YYYY-MM-DD date.',
    };
  }
  const ref = normalizeReferenceDate(referenceDate);
  const verifiedMs = Date.parse(`${lastVerifiedAt}T00:00:00Z`);
  const refMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const diffDays = Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: FRESHNESS_STATUSES.FUTURE_DATED,
      isFresh: false,
      ageDays: diffDays,
      reason: `Verification date (${lastVerifiedAt}) is in the future relative to ${toIsoDateString(ref)}.`,
    };
  }
  if (diffDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return {
      status: FRESHNESS_STATUSES.FRESH,
      isFresh: true,
      ageDays: diffDays,
      reason: `Verified within ${FRESH_SOURCE_MAX_AGE_DAYS} days (${diffDays}d ago).`,
    };
  }
  if (diffDays <= STALE_VERIFICATION_MAX_AGE_DAYS) {
    return {
      status: FRESHNESS_STATUSES.AGING,
      isFresh: false,
      ageDays: diffDays,
      reason: `Verification is aging (${diffDays}d ago; review recommended).`,
    };
  }
  return {
    status: FRESHNESS_STATUSES.STALE,
    isFresh: false,
    ageDays: diffDays,
    reason: `Verification is stale (${diffDays}d ago; exceeds ${STALE_VERIFICATION_MAX_AGE_DAYS}d threshold).`,
  };
}

/**
 * Detects personal PII patterns in review notes or text inputs.
 */
export function detectSensitivePII(text = '') {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasPII: false, detectedTypes: [] };
  }
  const detectedTypes = [];
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(text)) {
      detectedTypes.push(pattern.id);
    }
  }
  return {
    hasPII: detectedTypes.length > 0,
    detectedTypes,
  };
}

/**
 * Sanitizes human reviewer notes by stripping HTML/control chars and redacting PII.
 */
export function sanitizeReviewNote(text = '') {
  let clean = sanitizePlainText(text, { max: MAX_REVIEW_NOTE_LENGTH, multiline: false });
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    clean = clean.replace(pattern.regex, '[REDACTED]');
  }
  return clean;
}

/**
 * Ensures charter directory entries do not duplicate individual service guide content.
 */
export function inspectForGuideDuplication(record = {}) {
  if (!record || typeof record !== 'object') {
    return { hasGuideDuplication: false, duplicatedKeys: [] };
  }
  const duplicatedKeys = PROHIBITED_GUIDE_DUPLICATION_KEYS.filter(
    (key) => Object.prototype.hasOwnProperty.call(record, key) && record[key] !== undefined && record[key] !== null,
  );
  return {
    hasGuideDuplication: duplicatedKeys.length > 0,
    duplicatedKeys,
  };
}

/**
 * Validates statutory guarantee claims: a charter target can NEVER be treated
 * as a statutory guarantee unless an explicit statute/notification and official
 * statutory source link are supplied.
 */
export function validateStatutoryGuaranteeBasis(record = {}) {
  const errors = [];
  const charterClaimsStatutory =
    record.isStatutoryGuarantee === true ||
    record.legalForceClassification === LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE;
  const standardClaimsStatutory = Array.isArray(record.serviceStandards)
    ? record.serviceStandards.some((std) => std && std.isStatutoryGuarantee === true)
    : false;

  if (!charterClaimsStatutory && !standardClaimsStatutory) {
    return {
      hasSupportedStatutoryClaim: false,
      hasUnsupportedClaim: false,
      errors: [],
    };
  }

  const basis = record.statutoryBasis;
  if (!basis || typeof basis !== 'object') {
    errors.push('Statutory guarantee claimed without a statutoryBasis object citing the Act/Rule.');
  } else {
    if (!basis.statuteName || String(basis.statuteName).trim().length < 5) {
      errors.push('statutoryBasis.statuteName is required to treat a target as a statutory guarantee.');
    }
    if (!basis.sectionOrNotification || String(basis.sectionOrNotification).trim().length < 3) {
      errors.push('statutoryBasis.sectionOrNotification is required to substantiate statutory guarantee.');
    }
    if (!isValidOfficialGovUrl(basis.statutorySourceUrl)) {
      errors.push('statutoryBasis.statutorySourceUrl must be a valid HTTPS .gov.in or .nic.in URL.');
    }
  }

  if (Array.isArray(record.serviceStandards)) {
    for (const std of record.serviceStandards) {
      if (std && std.isStatutoryGuarantee === true && (!std.statutoryCitation || !String(std.statutoryCitation).trim())) {
        errors.push(`Service standard "${std.serviceName || std.standardId || 'unknown'}" claims statutory guarantee without statutoryCitation.`);
      }
    }
  }

  return {
    hasSupportedStatutoryClaim: errors.length === 0,
    hasUnsupportedClaim: errors.length > 0,
    errors,
  };
}

/**
 * Resolves the effective legal force of a charter without ever allowing an
 * unsubstantiated target to masquerade as a statutory guarantee.
 */
export function resolveLegalForceStatus(record = {}) {
  const statutoryCheck = validateStatutoryGuaranteeBasis(record);

  if (record.charterAvailability === CHARTER_AVAILABILITY_STATES.MISSING_CHARTER) {
    return {
      effectiveIsStatutoryGuarantee: false,
      effectiveClassification: LEGAL_FORCE_CLASSIFICATIONS.UNVERIFIED_LEGAL_STATUS,
      effectiveLabel: LEGAL_FORCE_LABELS[LEGAL_FORCE_CLASSIFICATIONS.UNVERIFIED_LEGAL_STATUS],
      downgradedFromUnsupportedClaim: record.isStatutoryGuarantee === true,
      statutoryBasis: null,
      warning: 'Charter is missing; cannot treat any target as a statutory guarantee.',
    };
  }

  if (statutoryCheck.hasUnsupportedClaim) {
    return {
      effectiveIsStatutoryGuarantee: false,
      effectiveClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
      effectiveLabel: LEGAL_FORCE_LABELS[LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET],
      downgradedFromUnsupportedClaim: true,
      statutoryBasis: null,
      warning: `Unsupported statutory guarantee claim downgraded to administrative target: ${statutoryCheck.errors.join(' ')}`,
    };
  }

  const classification =
    record.legalForceClassification && LEGAL_FORCE_LABELS[record.legalForceClassification]
      ? record.legalForceClassification
      : record.isStatutoryGuarantee
        ? LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE
        : LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET;

  const effectiveIsStatutory =
    classification === LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE &&
    statutoryCheck.hasSupportedStatutoryClaim;

  return {
    effectiveIsStatutoryGuarantee: effectiveIsStatutory,
    effectiveClassification: classification,
    effectiveLabel: LEGAL_FORCE_LABELS[classification],
    downgradedFromUnsupportedClaim: false,
    statutoryBasis: statutoryCheck.hasSupportedStatutoryClaim ? record.statutoryBasis : null,
    warning: null,
  };
}

/**
 * Validates structural and governance fields of a Citizen Charter directory entry.
 */
export function validateCharterRecord(record = {}) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { isValid: false, errors: ['Charter record must be a non-null object.'] };
  }

  if (!record.charterId || !String(record.charterId).trim()) {
    errors.push('charterId is required.');
  }
  if (!record.charterTitle || !String(record.charterTitle).trim()) {
    errors.push('charterTitle is required.');
  }

  const duplication = inspectForGuideDuplication(record);
  if (duplication.hasGuideDuplication) {
    errors.push(
      `Directory must not duplicate individual service guides; prohibited keys found: ${duplication.duplicatedKeys.join(', ')}.`,
    );
  }

  if (!record.department || !record.department.departmentId || !record.department.departmentName) {
    errors.push('department.departmentId and department.departmentName are required.');
  }
  if (
    !record.jurisdiction ||
    !record.jurisdiction.jurisdictionCode ||
    !Object.values(JURISDICTION_LEVELS).includes(record.jurisdiction.jurisdictionLevel)
  ) {
    errors.push('jurisdiction.jurisdictionLevel and jurisdiction.jurisdictionCode are required.');
  }
  if (!Object.values(SERVICE_CATEGORIES).includes(record.serviceCategory)) {
    errors.push('serviceCategory must be a valid SERVICE_CATEGORIES value.');
  }
  if (!record.issuingAuthority || !record.issuingAuthority.authorityName) {
    errors.push('issuingAuthority.authorityName is required.');
  }

  if (
    record.charterAvailability !== CHARTER_AVAILABILITY_STATES.MISSING_CHARTER &&
    record.officialDocumentLink !== null &&
    record.officialDocumentLink !== undefined &&
    !isValidOfficialGovUrl(record.officialDocumentLink)
  ) {
    errors.push('officialDocumentLink must be a valid HTTPS .gov.in or .nic.in URL when present.');
  }
  if (
    record.alternateSourceUrl !== null &&
    record.alternateSourceUrl !== undefined &&
    !isValidOfficialGovUrl(record.alternateSourceUrl)
  ) {
    errors.push('alternateSourceUrl must be a valid HTTPS .gov.in or .nic.in URL when present.');
  }

  for (const dateField of ['publicationDate', 'effectiveFrom', 'reviewDate', 'validUntilDate', 'lastVerifiedAt']) {
    const val = record[dateField];
    if (val !== null && val !== undefined && !isValidIsoDate(val)) {
      errors.push(`${dateField} must be null or a valid YYYY-MM-DD date.`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

function normalizeConflictKey(record) {
  const dept = String(record.department?.departmentId || '').trim().toUpperCase();
  const jur = String(record.jurisdiction?.jurisdictionCode || '').trim().toUpperCase();
  const cat = String(record.serviceCategory || '').trim().toLowerCase();
  return `${dept}::${jur}::${cat}`;
}

function normalizeServiceName(name = '') {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Detects cross-record conflicts across published charters sharing the same
 * (departmentId, jurisdictionCode, serviceCategory) bucket.
 */
export function detectCharterConflicts(records = []) {
  const conflictMap = new Map();
  const groups = new Map();

  for (const rec of records) {
    if (!rec || !rec.charterId) continue;
    conflictMap.set(rec.charterId, []);
    if (rec.charterAvailability === CHARTER_AVAILABILITY_STATES.MISSING_CHARTER) continue;
    const key = normalizeConflictKey(rec);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(rec);
  }

  const groupConflicts = [];

  for (const [groupKey, groupRecords] of groups.entries()) {
    if (groupRecords.length < 2) continue;

    const reasons = [];
    const workingDaysSet = new Set();
    const standardNamesByDay = new Map();
    const grievanceOfficers = new Set();
    const statutoryClaims = new Set();
    const docLinks = new Set();
    const pubDates = new Set();

    for (const rec of groupRecords) {
      if (rec.responsibleOffice?.grievanceOfficerTitle) {
        grievanceOfficers.add(rec.responsibleOffice.grievanceOfficerTitle.trim());
      }
      const legal = resolveLegalForceStatus(rec);
      statutoryClaims.add(Boolean(legal.effectiveIsStatutoryGuarantee));
      if (rec.officialDocumentLink) docLinks.add(rec.officialDocumentLink);
      if (rec.publicationDate) pubDates.add(rec.publicationDate);

      for (const std of rec.serviceStandards || []) {
        if (typeof std.promisedWorkingDays === 'number') {
          workingDaysSet.add(std.promisedWorkingDays);
          const sKey = normalizeServiceName(std.serviceName);
          if (!standardNamesByDay.has(sKey)) standardNamesByDay.set(sKey, new Set());
          standardNamesByDay.get(sKey).add(std.promisedWorkingDays);
        }
      }
    }

    if (workingDaysSet.size > 1) {
      reasons.push({
        flagType: REVIEW_FLAG_TYPES.CONFLICTING_SERVICE_STANDARD,
        bucket: REVIEW_BUCKETS.CONFLICTING,
        detail: `Published charters for ${groupKey} report differing turnaround targets (${Array.from(workingDaysSet).sort((a, b) => a - b).join(' vs ')} working days).`,
      });
    }
    if (grievanceOfficers.size > 1) {
      reasons.push({
        flagType: REVIEW_FLAG_TYPES.CONFLICTING_RESPONSIBLE_OFFICE,
        bucket: REVIEW_BUCKETS.CONFLICTING,
        detail: `Published charters for ${groupKey} designate different grievance officers (${Array.from(grievanceOfficers).join(' vs ')}).`,
      });
    }
    if (statutoryClaims.size > 1) {
      reasons.push({
        flagType: REVIEW_FLAG_TYPES.CONFLICTING_STATUTORY_CLAIM,
        bucket: REVIEW_BUCKETS.CONFLICTING,
        detail: `Published charters for ${groupKey} disagree on whether the service standard is a statutory guarantee or non-statutory administrative target.`,
      });
    }
    if (docLinks.size > 1 && pubDates.size > 1) {
      reasons.push({
        flagType: REVIEW_FLAG_TYPES.CONFLICTING_DOCUMENT_METADATA,
        bucket: REVIEW_BUCKETS.CONFLICTING,
        detail: `Multiple active official documents with different publication dates (${Array.from(pubDates).sort().join(', ')}) exist for ${groupKey}.`,
      });
    }

    if (reasons.length > 0) {
      const peerIds = groupRecords.map((r) => r.charterId);
      groupConflicts.push({
        groupKey,
        charterIds: peerIds,
        reasons,
      });
      for (const rec of groupRecords) {
        const list = conflictMap.get(rec.charterId) || [];
        for (const reason of reasons) {
          list.push({
            ...reason,
            conflictingCharterIds: peerIds.filter((id) => id !== rec.charterId),
          });
        }
        conflictMap.set(rec.charterId, list);
      }
    }
  }

  return {
    conflictMap,
    groupConflicts,
  };
}

/**
 * Evaluates all human-review flags (expired, missing, conflicting, unsupported
 * statutory claims, stale verification) for a single charter record.
 */
export function evaluateCharterReviewFlags(record, allRecords = [], options = {}) {
  const ref = normalizeReferenceDate(options.referenceDate);
  const refIso = toIsoDateString(ref);
  const flags = [];

  const availability = record.charterAvailability || CHARTER_AVAILABILITY_STATES.PUBLISHED;
  const isMissingCharter = availability === CHARTER_AVAILABILITY_STATES.MISSING_CHARTER;

  if (isMissingCharter) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_CHARTER,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'high',
      detail: 'No published Citizen Charter found for this department/jurisdiction/service-category slot.',
    });
  }

  if (!record.officialDocumentLink || !isValidOfficialGovUrl(record.officialDocumentLink)) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_OFFICIAL_DOCUMENT_LINK,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'high',
      detail: 'Official HTTPS (.gov.in / .nic.in) charter document link is missing or unverified.',
    });
  }

  if (!record.publicationDate || !isValidIsoDate(record.publicationDate)) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_PUBLICATION_DATE,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'medium',
      detail: 'Official charter publication date is missing.',
    });
  } else if (record.publicationDate > refIso) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.FUTURE_DATED_PUBLICATION,
      bucket: REVIEW_BUCKETS.CONFLICTING,
      severity: 'high',
      detail: `Publication date (${record.publicationDate}) is in the future relative to ${refIso}.`,
    });
  }

  const effectiveReviewDate = record.validUntilDate || record.reviewDate;
  if (!effectiveReviewDate || !isValidIsoDate(effectiveReviewDate)) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_REVIEW_DATE,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'medium',
      detail: 'Charter review / validity date is missing.',
    });
  } else {
    if (record.publicationDate && isValidIsoDate(record.publicationDate) && record.publicationDate > effectiveReviewDate) {
      flags.push({
        flagType: REVIEW_FLAG_TYPES.CONFLICTING_DOCUMENT_METADATA,
        bucket: REVIEW_BUCKETS.CONFLICTING,
        severity: 'high',
        detail: `Publication date (${record.publicationDate}) is later than review/valid-until date (${effectiveReviewDate}).`,
      });
    }
    if (effectiveReviewDate < refIso || availability === CHARTER_AVAILABILITY_STATES.EXPIRED_NO_REPLACEMENT) {
      flags.push({
        flagType: REVIEW_FLAG_TYPES.EXPIRED_CHARTER,
        bucket: REVIEW_BUCKETS.EXPIRED,
        severity: 'high',
        detail: `Charter review/validity date (${effectiveReviewDate}) has expired as of ${refIso}.`,
      });
    }
  }

  const freshness = evaluateSourceFreshness(record.lastVerifiedAt, ref);
  if (freshness.status === FRESHNESS_STATUSES.STALE || freshness.status === FRESHNESS_STATUSES.FUTURE_DATED) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.STALE_SOURCE_VERIFICATION,
      bucket: REVIEW_BUCKETS.EXPIRED,
      severity: 'medium',
      detail: freshness.reason,
    });
  }

  if (!Array.isArray(record.serviceStandards) || record.serviceStandards.length === 0) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_SERVICE_STANDARDS,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'high',
      detail: 'No published service standards are recorded for this charter.',
    });
  }

  if (
    !record.responsibleOffice ||
    !record.responsibleOffice.officeName ||
    !record.responsibleOffice.grievanceOfficerTitle
  ) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.MISSING_RESPONSIBLE_OFFICE,
      bucket: REVIEW_BUCKETS.MISSING,
      severity: 'high',
      detail: 'Responsible office or designated grievance officer title is missing.',
    });
  }

  const statutoryCheck = validateStatutoryGuaranteeBasis(record);
  if (statutoryCheck.hasUnsupportedClaim) {
    flags.push({
      flagType: REVIEW_FLAG_TYPES.UNSUPPORTED_STATUTORY_GUARANTEE_CLAIM,
      bucket: REVIEW_BUCKETS.CONFLICTING,
      severity: 'high',
      detail: `Statutory guarantee claimed without valid legal citation/source: ${statutoryCheck.errors.join(' ')}`,
    });
  }

  const conflictSource = options._conflictMap || detectCharterConflicts(allRecords).conflictMap;
  const crossConflicts = conflictSource.get(record.charterId) || [];
  for (const conflict of crossConflicts) {
    flags.push({
      flagType: conflict.flagType,
      bucket: conflict.bucket,
      severity: 'high',
      conflictingCharterIds: conflict.conflictingCharterIds,
      detail: conflict.detail,
    });
  }

  const buckets = Array.from(new Set(flags.map((f) => f.bucket)));
  const needsHumanReview = flags.length > 0;

  return {
    needsHumanReview,
    buckets,
    isExpired: buckets.includes(REVIEW_BUCKETS.EXPIRED),
    isMissing: buckets.includes(REVIEW_BUCKETS.MISSING),
    isConflicting: buckets.includes(REVIEW_BUCKETS.CONFLICTING),
    flags,
    freshness,
  };
}

/**
 * Builds multi-dimensional indexes across department, jurisdiction, and service category.
 */
export function buildCharterDirectoryIndexes(records = []) {
  const byDepartment = {};
  const byJurisdiction = {};
  const byServiceCategory = {};

  for (const rec of records) {
    if (!rec || !rec.charterId) continue;

    const deptId = rec.department?.departmentId || 'UNKNOWN';
    if (!byDepartment[deptId]) {
      byDepartment[deptId] = {
        departmentId: deptId,
        departmentName: rec.department?.departmentName || deptId,
        parentMinistryOrDept: rec.department?.parentMinistryOrDept || null,
        count: 0,
        charterIds: [],
      };
    }
    byDepartment[deptId].count += 1;
    byDepartment[deptId].charterIds.push(rec.charterId);

    const jurCode = rec.jurisdiction?.jurisdictionCode || 'UNKNOWN';
    if (!byJurisdiction[jurCode]) {
      byJurisdiction[jurCode] = {
        jurisdictionCode: jurCode,
        jurisdictionName: rec.jurisdiction?.jurisdictionName || jurCode,
        jurisdictionLevels: new Set(),
        count: 0,
        charterIds: [],
      };
    }
    byJurisdiction[jurCode].count += 1;
    if (rec.jurisdiction?.jurisdictionLevel) {
      byJurisdiction[jurCode].jurisdictionLevels.add(rec.jurisdiction.jurisdictionLevel);
    }
    byJurisdiction[jurCode].charterIds.push(rec.charterId);

    const cat = rec.serviceCategory || 'uncategorized';
    if (!byServiceCategory[cat]) {
      byServiceCategory[cat] = {
        serviceCategory: cat,
        serviceCategoryLabel: SERVICE_CATEGORY_LABELS[cat] || cat,
        count: 0,
        charterIds: [],
      };
    }
    byServiceCategory[cat].count += 1;
    byServiceCategory[cat].charterIds.push(rec.charterId);
  }

  for (const entry of Object.values(byJurisdiction)) {
    entry.jurisdictionLevels = Array.from(entry.jurisdictionLevels);
  }

  return {
    byDepartment,
    byJurisdiction,
    byServiceCategory,
    facets: {
      departments: Object.values(byDepartment).map((d) => ({ id: d.departmentId, name: d.departmentName, count: d.count })),
      jurisdictions: Object.values(byJurisdiction).map((j) => ({
        code: j.jurisdictionCode,
        name: j.jurisdictionName,
        levels: j.jurisdictionLevels,
        count: j.count,
      })),
      serviceCategories: Object.values(byServiceCategory).map((c) => ({
        id: c.serviceCategory,
        label: c.serviceCategoryLabel,
        count: c.count,
      })),
    },
  };
}

/**
 * Formats a charter record for display with all required attributes, effective
 * statutory vs administrative target resolution, and human-review flags.
 */
export function formatCharterDisplayRecord(record, allRecords = [], options = {}) {
  const legalForce = resolveLegalForceStatus(record);
  const reviewEval = evaluateCharterReviewFlags(record, allRecords, options);
  const reviewOverride = options.reviewOverrides?.[record.charterId] || null;

  const formattedStandards = (record.serviceStandards || []).map((std) => {
    const stdClaimsStatutory = std.isStatutoryGuarantee === true;
    const hasCitation = Boolean(std.statutoryCitation && String(std.statutoryCitation).trim());
    const effectiveStdStatutory =
      stdClaimsStatutory &&
      hasCitation &&
      (legalForce.effectiveClassification === LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE ||
        legalForce.effectiveClassification === LEGAL_FORCE_CLASSIFICATIONS.MIXED_PARTIAL_STATUTORY_COVERAGE);

    return {
      standardId: std.standardId,
      serviceName: std.serviceName,
      promisedTimelineText: std.promisedTimelineText,
      promisedWorkingDays: typeof std.promisedWorkingDays === 'number' ? std.promisedWorkingDays : null,
      qualityOrDeliveryMetric: std.qualityOrDeliveryMetric || null,
      isStatutoryGuarantee: effectiveStdStatutory,
      statutoryCitation: effectiveStdStatutory ? std.statutoryCitation : null,
      legalTargetLabel: effectiveStdStatutory
        ? `Statutory Guarantee (${std.statutoryCitation})`
        : 'Administrative Charter Target (Not a Statutory Guarantee)',
    };
  });

  let humanReviewStatus = reviewEval.needsHumanReview
    ? HUMAN_REVIEW_STATUSES.PENDING_HUMAN_REVIEW
    : HUMAN_REVIEW_STATUSES.NO_ACTION_REQUIRED;
  if (reviewOverride && reviewOverride.status) {
    humanReviewStatus = reviewOverride.status;
  }

  return {
    charterId: record.charterId,
    charterTitle: record.charterTitle,
    charterAvailability: record.charterAvailability || CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: record.department,
    jurisdiction: record.jurisdiction,
    serviceCategory: record.serviceCategory,
    serviceCategoryLabel: SERVICE_CATEGORY_LABELS[record.serviceCategory] || record.serviceCategory,
    issuingAuthority: record.issuingAuthority,
    publicationDate: record.publicationDate || null,
    publicationDateDisplay: record.publicationDate || 'Not published in official document',
    effectiveFrom: record.effectiveFrom || null,
    reviewDate: record.reviewDate || null,
    validUntilDate: record.validUntilDate || null,
    lastVerifiedAt: record.lastVerifiedAt || null,
    officialDocumentLink: record.officialDocumentLink || null,
    officialDocumentLinkDisplay: record.officialDocumentLink || 'Missing — no official charter link published',
    alternateSourceUrl: record.alternateSourceUrl || null,
    responsibleOffice: record.responsibleOffice || null,
    serviceStandards: formattedStandards,
    serviceStandardsCount: formattedStandards.length,
    legalForce: {
      isStatutoryGuarantee: legalForce.effectiveIsStatutoryGuarantee,
      classification: legalForce.effectiveClassification,
      label: legalForce.effectiveLabel,
      statutoryBasis: legalForce.statutoryBasis,
      explanation: record.legalForceExplanation || legalForce.warning || STATUTORY_GUARANTEE_DISTINCTION_NOTICE,
      downgradedFromUnsupportedClaim: legalForce.downgradedFromUnsupportedClaim,
    },
    reviewStatus: {
      humanReviewStatus,
      needsHumanReview: reviewEval.needsHumanReview,
      buckets: reviewEval.buckets,
      isExpired: reviewEval.isExpired,
      isMissing: reviewEval.isMissing,
      isConflicting: reviewEval.isConflicting,
      flags: reviewEval.flags,
      freshness: reviewEval.freshness,
      reviewerNote: reviewOverride?.reviewerNote || null,
      reviewedAt: reviewOverride?.reviewedAt || null,
      reviewedByRole: reviewOverride?.reviewedByRole || null,
    },
    serviceGuideReference: record.serviceGuideReference || null,
    duplicatesIndividualServiceGuides: false,
  };
}

/**
 * Creates an initialized Citizen Charter directory state.
 */
export function createCitizenCharterDirectoryState(initialRecords = OFFICIAL_CITIZEN_CHARTER_SEED, options = {}) {
  const validRecords = [];
  const rejectedRecords = [];

  for (const rec of initialRecords) {
    const validation = validateCharterRecord(rec);
    if (validation.isValid) {
      validRecords.push(rec);
    } else {
      rejectedRecords.push({ charterId: rec?.charterId || null, errors: validation.errors });
    }
  }

  return {
    records: validRecords,
    rejectedRecords,
    reviewOverrides: {},
    auditLog: [
      {
        action: 'DIRECTORY_INITIALIZED',
        timestamp: normalizeReferenceDate(options.referenceDate).toISOString(),
        recordCount: validRecords.length,
        rejectedCount: rejectedRecords.length,
      },
    ],
  };
}

/**
 * Validates and adds a new Citizen Charter record to the directory state.
 */
export function registerCitizenCharterRecord(directoryState, rawRecord, options = {}) {
  const validation = validateCharterRecord(rawRecord);
  if (!validation.isValid) {
    return {
      accepted: false,
      errors: validation.errors,
      state: directoryState,
    };
  }

  const duplicate = directoryState.records.some((r) => r.charterId === rawRecord.charterId);
  if (duplicate) {
    return {
      accepted: false,
      errors: [`Charter with charterId "${rawRecord.charterId}" already exists in directory.`],
      state: directoryState,
    };
  }

  const nextRecords = [...directoryState.records, rawRecord];
  const nextState = {
    ...directoryState,
    records: nextRecords,
    auditLog: [
      ...directoryState.auditLog,
      {
        action: 'CHARTER_REGISTERED',
        charterId: rawRecord.charterId,
        timestamp: normalizeReferenceDate(options.referenceDate).toISOString(),
      },
    ],
  };

  return {
    accepted: true,
    errors: [],
    record: formatCharterDisplayRecord(rawRecord, nextRecords, {
      ...options,
      reviewOverrides: nextState.reviewOverrides,
    }),
    state: nextState,
  };
}

/**
 * Queries and filters the Citizen Charter directory by department, jurisdiction,
 * service category, legal force, review flags, and search text.
 */
export function queryCitizenCharterDirectory(directoryState, filters = {}, options = {}) {
  const records = directoryState?.records || [];
  const conflictAnalysis = detectCharterConflicts(records);
  const evalOptions = {
    ...options,
    _conflictMap: conflictAnalysis.conflictMap,
    reviewOverrides: directoryState?.reviewOverrides || {},
  };

  const formattedAll = records.map((rec) => formatCharterDisplayRecord(rec, records, evalOptions));
  const indexes = buildCharterDirectoryIndexes(records);

  const searchLower = filters.searchText ? String(filters.searchText).trim().toLowerCase() : '';

  const matched = formattedAll.filter((item) => {
    if (
      filters.departmentId &&
      item.department.departmentId.toLowerCase() !== String(filters.departmentId).trim().toLowerCase()
    ) {
      return false;
    }
    if (
      filters.jurisdictionCode &&
      item.jurisdiction.jurisdictionCode.toLowerCase() !== String(filters.jurisdictionCode).trim().toLowerCase()
    ) {
      return false;
    }
    if (
      filters.jurisdictionLevel &&
      item.jurisdiction.jurisdictionLevel !== String(filters.jurisdictionLevel).trim().toLowerCase()
    ) {
      return false;
    }
    if (filters.serviceCategory && item.serviceCategory !== filters.serviceCategory) {
      return false;
    }
    if (typeof filters.isStatutoryGuarantee === 'boolean' && item.legalForce.isStatutoryGuarantee !== filters.isStatutoryGuarantee) {
      return false;
    }
    if (filters.legalForceClassification && item.legalForce.classification !== filters.legalForceClassification) {
      return false;
    }
    if (filters.reviewBucket && !item.reviewStatus.buckets.includes(filters.reviewBucket)) {
      return false;
    }
    if (typeof filters.needsHumanReview === 'boolean' && item.reviewStatus.needsHumanReview !== filters.needsHumanReview) {
      return false;
    }
    if (searchLower) {
      const haystack = [
        item.charterId,
        item.charterTitle,
        item.department.departmentName,
        item.department.parentMinistryOrDept,
        item.jurisdiction.jurisdictionName,
        item.jurisdiction.jurisdictionCode,
        item.serviceCategoryLabel,
        item.issuingAuthority.authorityName,
        item.responsibleOffice?.officeName,
        item.responsibleOffice?.grievanceOfficerTitle,
        item.responsibleOffice?.nodalOfficerDesignation,
        ...item.serviceStandards.map((s) => `${s.serviceName} ${s.promisedTimelineText}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchLower)) {
        return false;
      }
    }
    return true;
  });

  return {
    metadata: ISSUE_3331_METADATA,
    notices: {
      scopeBoundary: DIRECTORY_SCOPE_BOUNDARY_NOTICE,
      statutoryDistinction: STATUTORY_GUARANTEE_DISTINCTION_NOTICE,
      humanReview: HUMAN_REVIEW_FLAGGING_NOTICE,
    },
    totalIndexedCount: formattedAll.length,
    matchedCount: matched.length,
    records: matched,
    indexes,
    conflicts: conflictAnalysis.groupConflicts,
    summaryStats: {
      totalCharters: formattedAll.length,
      statutoryGuaranteeCount: formattedAll.filter((r) => r.legalForce.isStatutoryGuarantee).length,
      nonStatutoryOrMixedCount: formattedAll.filter((r) => !r.legalForce.isStatutoryGuarantee).length,
      needsHumanReviewCount: formattedAll.filter((r) => r.reviewStatus.needsHumanReview).length,
      expiredCount: formattedAll.filter((r) => r.reviewStatus.isExpired).length,
      missingCount: formattedAll.filter((r) => r.reviewStatus.isMissing).length,
      conflictingCount: formattedAll.filter((r) => r.reviewStatus.isConflicting).length,
    },
  };
}

/**
 * Scans the directory and produces a dedicated human-review triage queue
 * grouped by expired, missing, and conflicting buckets.
 */
export function scanDirectoryForHumanReview(directoryState, options = {}) {
  const result = queryCitizenCharterDirectory(directoryState, {}, options);
  const flagged = result.records.filter((r) => r.reviewStatus.needsHumanReview);

  return {
    autoAdjudicated: false,
    totalScanned: result.totalIndexedCount,
    totalFlagged: flagged.length,
    expired: flagged.filter((r) => r.reviewStatus.isExpired),
    missing: flagged.filter((r) => r.reviewStatus.isMissing),
    conflicting: flagged.filter((r) => r.reviewStatus.isConflicting),
    conflictGroups: result.conflicts,
    allFlagged: flagged,
  };
}

/**
 * Records a human reviewer's triage status and sanitized note for a flagged charter.
 * Never collects personal citizen PII and never auto-resolves without human input.
 */
export function submitHumanReviewDecision(directoryState, charterId, decisionPayload = {}, options = {}) {
  const target = (directoryState?.records || []).find((r) => r.charterId === charterId);
  if (!target) {
    return {
      updated: false,
      errors: [`Charter "${charterId}" not found in directory.`],
      state: directoryState,
    };
  }

  const allowedStatuses = Object.values(HUMAN_REVIEW_STATUSES);
  if (!allowedStatuses.includes(decisionPayload.status)) {
    return {
      updated: false,
      errors: ['Invalid human review status supplied.'],
      state: directoryState,
    };
  }

  const piiCheck = detectSensitivePII(decisionPayload.reviewerNote || '');
  const sanitizedNote = sanitizeReviewNote(decisionPayload.reviewerNote || '');
  const reviewerRole = sanitizePlainText(decisionPayload.reviewerRole || 'Civic Directory Reviewer', {
    max: 120,
    multiline: false,
  });
  const reviewedAt = normalizeReferenceDate(options.referenceDate).toISOString();

  const nextOverrides = {
    ...(directoryState.reviewOverrides || {}),
    [charterId]: {
      status: decisionPayload.status,
      reviewerNote: sanitizedNote,
      reviewerRole,
      reviewedAt,
      piiRedacted: piiCheck.hasPII,
    },
  };

  const nextState = {
    ...directoryState,
    reviewOverrides: nextOverrides,
    auditLog: [
      ...(directoryState.auditLog || []),
      {
        action: 'HUMAN_REVIEW_DECISION_RECORDED',
        charterId,
        status: decisionPayload.status,
        reviewerRole,
        piiRedacted: piiCheck.hasPII,
        timestamp: reviewedAt,
      },
    ],
  };

  return {
    updated: true,
    piiRedacted: piiCheck.hasPII,
    errors: [],
    record: formatCharterDisplayRecord(target, nextState.records, {
      ...options,
      reviewOverrides: nextOverrides,
    }),
    state: nextState,
  };
}

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

/**
 * Exports filtered directory records as structured JSON.
 */
export function exportDirectoryJson(directoryState, filters = {}, options = {}) {
  const directory = queryCitizenCharterDirectory(directoryState, filters, options);
  return JSON.stringify(
    {
      issueNumber: ISSUE_3331_METADATA.issueNumber,
      title: ISSUE_3331_METADATA.title,
      notices: directory.notices,
      summaryStats: directory.summaryStats,
      records: directory.records,
    },
    null,
    2,
  );
}

/**
 * Exports filtered directory records as formula-injection-safe CSV.
 */
export function exportDirectoryCsv(directoryState, filters = {}, options = {}) {
  const directory = queryCitizenCharterDirectory(directoryState, filters, options);
  const headers = [
    'Charter ID',
    'Charter Title',
    'Department',
    'Jurisdiction',
    'Service Category',
    'Issuing Authority',
    'Publication Date',
    'Review / Valid Until Date',
    'Responsible Office',
    'Grievance Officer Title',
    'Service Standards Summary',
    'Legal Force Classification',
    'Is Statutory Guarantee',
    'Official Document Link',
    'Human Review Flags',
  ];

  const rows = directory.records.map((rec) => {
    const standardsSummary =
      rec.serviceStandards.length > 0
        ? rec.serviceStandards.map((s) => `${s.serviceName}: ${s.promisedTimelineText}`).join(' | ')
        : 'None published';
    const flagSummary =
      rec.reviewStatus.flags.length > 0
        ? rec.reviewStatus.flags.map((f) => `${f.bucket}:${f.flagType}`).join(' | ')
        : 'none';

    return [
      rec.charterId,
      rec.charterTitle,
      rec.department.departmentName,
      `${rec.jurisdiction.jurisdictionName} (${rec.jurisdiction.jurisdictionCode})`,
      rec.serviceCategoryLabel,
      rec.issuingAuthority.authorityName,
      rec.publicationDateDisplay,
      rec.validUntilDate || rec.reviewDate || 'Not published',
      rec.responsibleOffice?.officeName || 'Missing',
      rec.responsibleOffice?.grievanceOfficerTitle || 'Missing',
      standardsSummary,
      rec.legalForce.label,
      rec.legalForce.isStatutoryGuarantee ? 'YES (Statutory Law Cited)' : 'NO (Administrative Target)',
      rec.officialDocumentLinkDisplay,
      flagSummary,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Builds an XSS-safe printable HTML directory view displaying issuing authority,
 * publication date, standards, responsible offices, official document links,
 * statutory vs non-statutory warnings, and human-review flags.
 */
export function buildPrintableCharterDirectoryHtml(directoryState, filters = {}, options = {}) {
  const directory = queryCitizenCharterDirectory(directoryState, filters, options);

  const cards =
    directory.records.length > 0
      ? directory.records
          .map((rec) => {
            const standardsHtml =
              rec.serviceStandards.length > 0
                ? `<ul>${rec.serviceStandards
                    .map(
                      (s) =>
                        `<li><strong>${escapeHtml(s.serviceName)}</strong>: ${escapeHtml(
                          s.promisedTimelineText,
                        )} — <em>${escapeHtml(s.legalTargetLabel)}</em></li>`,
                    )
                    .join('')}</ul>`
                : '<p><em>No service standards published in official record.</em></p>';

            const flagsHtml = rec.reviewStatus.needsHumanReview
              ? `<p><strong>Human Review Flags (${escapeHtml(rec.reviewStatus.buckets.join(', '))}):</strong> ${escapeHtml(
                  rec.reviewStatus.flags.map((f) => f.detail).join(' | '),
                )}</p>`
              : '<p><strong>Review Status:</strong> Verified / No review flags</p>';

            return `<section class="card">
  <h2>${escapeHtml(rec.charterTitle)} (${escapeHtml(rec.charterId)})</h2>
  <p><strong>Department:</strong> ${escapeHtml(rec.department.departmentName)} | <strong>Jurisdiction:</strong> ${escapeHtml(
              rec.jurisdiction.jurisdictionName,
            )} (${escapeHtml(rec.jurisdiction.jurisdictionCode)}) | <strong>Category:</strong> ${escapeHtml(
              rec.serviceCategoryLabel,
            )}</p>
  <p><strong>Issuing Authority:</strong> ${escapeHtml(rec.issuingAuthority.authorityName)}<br />
  <strong>Publication Date:</strong> ${escapeHtml(rec.publicationDateDisplay)} | <strong>Review / Valid Until Date:</strong> ${escapeHtml(
              rec.validUntilDate || rec.reviewDate || 'Not published',
            )}<br />
  <strong>Official Document Link:</strong> ${escapeHtml(rec.officialDocumentLinkDisplay)}</p>
  <p><strong>Responsible Office:</strong> ${escapeHtml(rec.responsibleOffice?.officeName || 'Missing')} | <strong>Grievance Officer:</strong> ${escapeHtml(
              rec.responsibleOffice?.grievanceOfficerTitle || 'Missing',
            )}</p>
  <p><strong>Legal Force:</strong> ${escapeHtml(rec.legalForce.label)} — ${escapeHtml(rec.legalForce.explanation)}</p>
  ${standardsHtml}
  ${flagsHtml}
</section>`;
          })
          .join('')
      : '<p>No Citizen Charter records matched the selected filters.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3331_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 12px; border-radius: 6px; }
  .card { border-top: 2px solid #cbd5e1; padding-top: 12px; margin-top: 16px; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3331_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(DIRECTORY_SCOPE_BOUNDARY_NOTICE)}</div>
  <div class="notice">${escapeHtml(STATUTORY_GUARANTEE_DISTINCTION_NOTICE)}</div>
  <div class="notice">${escapeHtml(HUMAN_REVIEW_FLAGGING_NOTICE)}</div>
  ${cards}
</body>
</html>`;
}
