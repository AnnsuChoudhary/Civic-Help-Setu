/**
 * Public RTI Deadline, Transfer and First-Appeal Preparation Engine (#3809)
 *
 * Explicit domain models, multilingual content (en/hi/bn/ta), plain-language steps,
 * RTI glossary, role-specific checklists, focused draft question templates,
 * First Appeal checklist, and realistic + edge-case fixtures.
 *
 * Guardrails:
 * - Authority, geography, service category, and effective period are modeled explicitly.
 * - Official records are strictly separated from community-submitted observations.
 * - Never infer eligibility, deadlines, amounts, or legal outcomes without a
 *   current verified authoritative source.
 * - Unknown, unavailable, stale, and conflicting records are flagged explicitly.
 * - Zero credentials or unnecessary sensitive personal data.
 */

import { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS } from './jurisdictions.js';

export { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS };

export const SCHEMA_VERSION = 1;
export const STALE_VERIFICATION_DAYS = 90;

export const SOURCE_RECORD_KIND = Object.freeze({
  OFFICIAL_RECORD: 'OFFICIAL_RECORD',
  COMMUNITY_OBSERVATION: 'COMMUNITY_OBSERVATION',
});

export const AUTHORITY_TYPES = Object.freeze({
  CENTRAL_PUBLIC_AUTHORITY: {
    id: 'CENTRAL_PUBLIC_AUTHORITY',
    label: 'Central Public Authority / Ministry (CPIO)',
    shortLabel: 'Central CPIO',
    level: 'national',
  },
  STATE_PUBLIC_AUTHORITY: {
    id: 'STATE_PUBLIC_AUTHORITY',
    label: 'State Government Department (SPIO)',
    shortLabel: 'State SPIO',
    level: 'state',
  },
  MUNICIPAL_LOCAL_BODY: {
    id: 'MUNICIPAL_LOCAL_BODY',
    label: 'Municipal / District / Local Public Authority (PIO)',
    shortLabel: 'Local PIO',
    level: 'district',
  },
  FIRST_APPELLATE_AUTHORITY: {
    id: 'FIRST_APPELLATE_AUTHORITY',
    label: 'First Appellate Authority (FAA - Section 19(1))',
    shortLabel: 'FAA',
    level: 'state',
  },
  CENTRAL_INFORMATION_COMMISSION: {
    id: 'CENTRAL_INFORMATION_COMMISSION',
    label: 'Central Information Commission (CIC)',
    shortLabel: 'CIC',
    level: 'national',
  },
  STATE_INFORMATION_COMMISSION: {
    id: 'STATE_INFORMATION_COMMISSION',
    label: 'State Information Commission (SIC)',
    shortLabel: 'SIC',
    level: 'state',
  },
});

export const SERVICE_CATEGORIES = Object.freeze({
  FILING_AND_FEE: {
    id: 'FILING_AND_FEE',
    label: 'RTI Application Filing & Prescribed Fee',
    plainLabel: 'Where to file & basic fee rules',
  },
  SECTION_6_3_TRANSFER: {
    id: 'SECTION_6_3_TRANSFER',
    label: 'Section 6(3) Transfer Between Public Authorities',
    plainLabel: 'When your RTI is sent to another office',
  },
  PIO_RESPONSE_TIMELINE: {
    id: 'PIO_RESPONSE_TIMELINE',
    label: 'PIO Response Clock & Life/Liberty Proviso',
    plainLabel: 'How many days the office gets to reply',
  },
  ADDITIONAL_FEE_INTIMATION: {
    id: 'ADDITIONAL_FEE_INTIMATION',
    label: 'Section 7(3) Additional Fee & Clock Exclusion',
    plainLabel: 'Copy charges & paused days',
  },
  FIRST_APPEAL_STAGE: {
    id: 'FIRST_APPEAL_STAGE',
    label: 'Section 19(1) First Appeal & FAA Disposal',
    plainLabel: 'Appealing no reply or incomplete reply',
  },
  BPL_FEE_EXEMPTION: {
    id: 'BPL_FEE_EXEMPTION',
    label: 'Section 7(5) Proviso BPL Fee Exemption',
    plainLabel: 'Fee waiver rules for BPL applicants',
  },
});

export const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  STALE: 'STALE',
  UNVERIFIED: 'UNVERIFIED',
  CONFLICTING: 'CONFLICTING',
  INCOMPLETE: 'INCOMPLETE',
});

export const EFFECTIVE_LIFECYCLE_STATUS = Object.freeze({
  CURRENT: 'CURRENT',
  HISTORICAL: 'HISTORICAL',
  FUTURE_EFFECTIVE: 'FUTURE_EFFECTIVE',
  SUPERSEDED: 'SUPERSEDED',
  UNKNOWN: 'UNKNOWN',
});

export const WORKFLOW_ASSESSMENT_STATUS = Object.freeze({
  AUTHORITATIVE_STAGE_COMPUTED: 'AUTHORITATIVE_STAGE_COMPUTED',
  CANNOT_INFER_STALE_SOURCE: 'CANNOT_INFER_STALE_SOURCE',
  CANNOT_INFER_CONFLICTING_SOURCES: 'CANNOT_INFER_CONFLICTING_SOURCES',
  CANNOT_INFER_INCOMPLETE_RECORD: 'CANNOT_INFER_INCOMPLETE_RECORD',
  CANNOT_INFER_UNVERIFIED_SOURCE: 'CANNOT_INFER_UNVERIFIED_SOURCE',
  CANNOT_INFER_HISTORICAL_OR_SUPERSEDED: 'CANNOT_INFER_HISTORICAL_OR_SUPERSEDED',
  CANNOT_INFER_FUTURE_EFFECTIVE: 'CANNOT_INFER_FUTURE_EFFECTIVE',
  UNKNOWN_NO_AUTHORITATIVE_SOURCE: 'UNKNOWN_NO_AUTHORITATIVE_SOURCE',
  UNAVAILABLE_INPUT_OR_JURISDICTION: 'UNAVAILABLE_INPUT_OR_JURISDICTION',
});

export const RTI_REPLY_OUTCOMES = Object.freeze([
  { id: 'pending', label: 'Awaiting PIO Reply (Pending)' },
  { id: 'no_reply', label: 'No Reply Within Statutory Window (Deemed Refusal)' },
  { id: 'partial_reply', label: 'Incomplete / Partial / Evasive Reply' },
  { id: 'exemption_cited', label: 'Rejection Citing Section 8 / 9 Exemption' },
  { id: 'transferred_no_update', label: 'Transferred Under Sec 6(3) Without Final Reply' },
  { id: 'complete_reply', label: 'Complete Information Received' },
]);

export const MILESTONE_TYPES = Object.freeze([
  { id: 'application_filed', label: 'RTI Application Filed' },
  { id: 'acknowledgement_received', label: 'Diary / Registration Number Received' },
  { id: 'sec_6_3_transferred', label: 'Section 6(3) Transfer Intimation Received' },
  { id: 'sec_7_3_fee_intimation', label: 'Section 7(3) Additional Fee Notice Received' },
  { id: 'additional_fee_paid', label: 'Additional Copy Fee Paid' },
  { id: 'pio_reply_received', label: 'PIO Decision / Information Received' },
  { id: 'deemed_refusal_noted', label: 'Deemed Refusal Window Noted (Sec 7(2))' },
  { id: 'first_appeal_filed', label: 'First Appeal Filed Before FAA (Sec 19(1))' },
  { id: 'faa_hearing_notice', label: 'FAA Hearing Notice Received' },
  { id: 'faa_order_received', label: 'FAA Order Received' },
]);

export const OBSERVATION_VISIBILITY = Object.freeze({
  PRIVATE: 'PRIVATE',
  SHARED_PENDING_MODERATION: 'SHARED_PENDING_MODERATION',
  MODERATED_PUBLIC: 'MODERATED_PUBLIC',
  REJECTED: 'REJECTED',
});

export const REVIEW_QUEUE_TYPE = Object.freeze({
  CORRECTION: 'CORRECTION',
  CONFLICT: 'CONFLICT',
  OUTDATED_ENTRY: 'OUTDATED_ENTRY',
  DUPLICATE_REPORT: 'DUPLICATE_REPORT',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
  MERGED_DUPLICATE: 'MERGED_DUPLICATE',
});

export const APPLICANT_ROLES = Object.freeze([
  { id: 'CITIZEN_APPLICANT', label: 'Citizen Applicant (Standard RTI)' },
  { id: 'BPL_EXEMPT_APPLICANT', label: 'BPL / Fee-Exempt Applicant' },
  { id: 'PARALEGAL_VOLUNTEER', label: 'Community Paralegal / Civic Volunteer' },
  { id: 'FIRST_APPELLANT', label: 'First Appellant (Section 19(1) Preparation)' },
]);

export const AUTHORITATIVE_GUARDRAIL_NOTICE =
  'Non-Inference Guardrail: Deadlines, fee amounts, BPL exemptions, and appeal windows are computed strictly from current, verified authoritative rules. Stale, conflicting, incomplete, unverified, or missing state rules are flagged as UNKNOWN / UNAVAILABLE / CONFLICTING and are never inferred. Calendar days shown do not auto-adjust for local gazetted holidays or postal transit.';

export const PRIVACY_GUARDRAIL_NOTICE =
  'Zero-Credential & Privacy Guard: Never enter Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, bank IFSC, portal passwords, OTPs, or bearer tokens. Private case timelines stay local on your device unless you explicitly export them; community reports stay PRIVATE until you opt in and a moderator approves them.';

/**
 * Official RTI rules modeling authority, geography, service category, effective period,
 * and source provenance explicitly. Includes edge cases (stale, conflicting, incomplete,
 * unverified, superseded, future-effective) for strict non-inference testing.
 */
export const OFFICIAL_RTI_RULES = Object.freeze([
  {
    id: 'rule-central-rti-2012-current',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Central RTI Act 2005 & RTI Rules 2012 Baseline',
    authority: {
      authorityType: 'CENTRAL_PUBLIC_AUTHORITY',
      name: 'Department of Personnel and Training (DoPT), Government of India',
      code: 'DOPT-RTI-CENTRAL',
      statutoryMandate: 'Right to Information Act, 2005 & RTI Rules, 2012 (G.S.R. 603(E))',
      filingChannel: 'RTI Online Portal (rtionline.gov.in) or Post / In-Person to CPIO',
      helpline: '011-24622461',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National',
      district: null,
      localBody: null,
    },
    serviceCategory: 'PIO_RESPONSE_TIMELINE',
    statuteSection: 'Sections 6(3), 7(1), 7(2), 7(3), 19(1), 19(6) — RTI Act, 2005',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2012-07-31',
      effectiveFrom: '2012-07-31',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-18',
      supersededBy: null,
      supersedes: 'rule-central-rti-2005-superseded',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.gov.in/',
      secondaryUrl: 'https://cic.gov.in/',
      citation: 'RTI Act, 2005 & RTI Rules, 2012 (G.S.R. 603(E))',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-central-bpl-exemption-current',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Central Section 7(5) Proviso — BPL Fee Exemption',
    authority: {
      authorityType: 'CENTRAL_PUBLIC_AUTHORITY',
      name: 'Department of Personnel and Training (DoPT), Government of India',
      code: 'DOPT-BPL-EXEMPT',
      statutoryMandate: 'Proviso to Section 7(5), RTI Act, 2005 & Rule 5, RTI Rules, 2012',
      filingChannel: 'Attach valid BPL certificate issued by appropriate Government',
      helpline: '011-24622461',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National',
      district: null,
      localBody: null,
    },
    serviceCategory: 'BPL_FEE_EXEMPTION',
    statuteSection: 'Section 7(5) Proviso — RTI Act, 2005',
    applicationFeeInr: 0,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2012-07-31',
      effectiveFrom: '2012-07-31',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-18',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.gov.in/guidelines.php',
      citation: 'Rule 5, Right to Information Rules, 2012',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-mh-rti-current',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Maharashtra State RTI Rules & Online Portal Schedule',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'General Administration Department (GAD), Government of Maharashtra',
      code: 'MH-GAD-RTI',
      statutoryMandate: 'Maharashtra Right to Information Rules, 2005 & RTI Act, 2005',
      filingChannel: 'RTI Online Maharashtra (rtionline.maharashtra.gov.in) or SPIO Desk',
      helpline: '022-22025210',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FILING_AND_FEE',
    statuteSection: 'Maharashtra RTI Rules, 2005 & RTI Act Sec 6(3), 7(1), 19(1)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2005-10-12',
      effectiveFrom: '2005-10-12',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-10',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.maharashtra.gov.in/',
      citation: 'Maharashtra Right to Information Rules, 2005',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-up-rti-current',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Uttar Pradesh RTI Rules, 2015 — Timeline & Appeal Schedule',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Administrative Reforms Department, Government of Uttar Pradesh',
      code: 'UP-ARD-RTI',
      statutoryMandate: 'Uttar Pradesh Right to Information Rules, 2015',
      filingChannel: 'UP RTI Online Portal (rtionline.up.gov.in) or SPIO Office',
      helpline: '0522-2238923',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FIRST_APPEAL_STAGE',
    statuteSection: 'UP RTI Rules, 2015 & RTI Act Sec 6(3), 7(1), 19(1)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2015-12-03',
      effectiveFrom: '2015-12-03',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-05',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.up.gov.in/',
      citation: 'Uttar Pradesh Right to Information Rules, 2015',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-dl-rti-current',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Delhi (GNCTD) RTI Filing, Transfer & Appeal Schedule',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Administrative Reforms Department, GNCTD',
      code: 'DL-GNCTD-RTI',
      statutoryMandate: 'Delhi Right to Information Rules & RTI Act, 2005',
      filingChannel: 'Delhi RTI Online (rtionline.delhi.gov.in) or Department PIO',
      helpline: '011-23392056',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      district: null,
      localBody: null,
    },
    serviceCategory: 'SECTION_6_3_TRANSFER',
    statuteSection: 'RTI Act, 2005 Sec 6(3), 7(1), 19(1) (GNCTD Rules)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2012-08-01',
      effectiveFrom: '2012-08-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-22',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.delhi.gov.in/',
      citation: 'GNCTD RTI Online Guidelines & RTI Act, 2005',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-ka-rti-stale',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Karnataka State RTI Rules & Fee Schedule (Verification Stale)',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Department of Personnel and Administrative Reforms (DPAR), Karnataka',
      code: 'KA-DPAR-RTI',
      statutoryMandate: 'Karnataka Right to Information Rules, 2005',
      filingChannel: 'RTI Online Karnataka or SPIO Counter',
      helpline: 'UNKNOWN',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-KA',
      state: 'Karnataka',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FILING_AND_FEE',
    statuteSection: 'Karnataka RTI Rules, 2005 (Rule 3 & 4)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2005-10-12',
      effectiveFrom: '2005-10-12',
      effectiveTo: null,
      lastVerifiedAt: '2026-04-10',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.karnataka.gov.in/',
      citation: 'Karnataka RTI Rules, 2005 (requires fresh verification > 90 days)',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-rj-rti-conflicting',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Rajasthan State RTI Additional Fee & Payment Mode Circular (Conflicting)',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Administrative Reforms Department, Government of Rajasthan',
      code: 'RJ-ARD-RTI',
      statutoryMandate: 'Rajasthan Right to Information Rules, 2005',
      filingChannel: 'e-Mitra / SPIO Counter / Online Portal',
      helpline: 'UNKNOWN',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-RJ',
      state: 'Rajasthan',
      district: null,
      localBody: null,
    },
    serviceCategory: 'ADDITIONAL_FEE_INTIMATION',
    statuteSection: 'Rajasthan RTI Rules, 2005 (Fee Notification Variance)',
    applicationFeeInr: null,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: null,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2024-03-14',
      effectiveFrom: '2024-03-14',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-01',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    source: {
      officialUrl: 'https://rti.rajasthan.gov.in/',
      citation: 'Rajasthan RTI Portal vs. District Collectorate e-Mitra Fee Circular',
      conflictNote:
        'Conflicting fee payment instructions between state portal FAQ (e-Mitra / IPO) and municipal treasury challan circulars; do not infer fee amount without official confirmation.',
      missingFields: [],
    },
  },
  {
    id: 'rule-tn-rti-incomplete',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Tamil Nadu State RTI Rules Profile (Incomplete Record)',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Personnel and Administrative Reforms Department, Tamil Nadu',
      code: 'TN-PAR-RTI',
      statutoryMandate: 'Tamil Nadu Right to Information (Fees) Rules, 2005',
      filingChannel: 'UNKNOWN',
      helpline: 'UNAVAILABLE',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FILING_AND_FEE',
    statuteSection: 'Tamil Nadu RTI (Fees) Rules, 2005',
    applicationFeeInr: null,
    transferDays: null,
    pioReplyDays: null,
    lifeAndLibertyHours: null,
    firstAppealWindowDays: null,
    faaDisposalDays: null,
    faaExtendedDisposalDays: null,
    bplFeeExempt: null,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2005-10-12',
      effectiveFrom: '2005-10-12',
      effectiveTo: null,
      lastVerifiedAt: '2026-10-12',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
    source: {
      officialUrl: '',
      citation: 'Tamil Nadu RTI Rules (official portal URL & fee metadata missing)',
      conflictNote: '',
      missingFields: ['officialUrl', 'applicationFeeInr', 'pioReplyDays'],
    },
  },
  {
    id: 'rule-gj-rti-unverified',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Gujarat State RTI Online Portal Rule Snapshot (Unverified)',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'General Administration Department, Government of Gujarat',
      code: 'GJ-GAD-RTI',
      statutoryMandate: 'Gujarat Right to Information Rules, 2010',
      filingChannel: 'onlinerti.gujarat.gov.in',
      helpline: 'UNKNOWN',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-GJ',
      state: 'Gujarat',
      district: null,
      localBody: null,
    },
    serviceCategory: 'PIO_RESPONSE_TIMELINE',
    statuteSection: 'Gujarat RTI Rules, 2010',
    applicationFeeInr: 20,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2010-03-22',
      effectiveFrom: '2010-03-22',
      effectiveTo: null,
      lastVerifiedAt: '2026-10-20',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.UNVERIFIED,
    source: {
      officialUrl: 'https://onlinerti.gujarat.gov.in/',
      citation: 'Gujarat RTI Rules, 2010 (pending reviewer sign-off)',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-central-rti-2005-superseded',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Central RTI (Regulation of Fee and Cost) Rules, 2005 (Superseded)',
    authority: {
      authorityType: 'CENTRAL_PUBLIC_AUTHORITY',
      name: 'Department of Personnel and Training (DoPT), Government of India',
      code: 'DOPT-RTI-2005',
      statutoryMandate: 'Right to Information (Regulation of Fee and Cost) Rules, 2005',
      filingChannel: 'Superseded by RTI Rules, 2012',
      helpline: '011-24622461',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FILING_AND_FEE',
    statuteSection: 'G.S.R. 336 (Superseded by G.S.R. 603(E) dated 31-07-2012)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2005-09-16',
      effectiveFrom: '2005-09-16',
      effectiveTo: '2012-07-30',
      lastVerifiedAt: '2026-10-01',
      supersededBy: 'rule-central-rti-2012-current',
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://dopt.gov.in/',
      citation: 'Right to Information (Regulation of Fee and Cost) Rules, 2005',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'rule-wb-rti-future',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'West Bengal Revised Electronic Fee Schedule (Future Effective)',
    authority: {
      authorityType: 'STATE_PUBLIC_AUTHORITY',
      name: 'Personnel and Administrative Reforms Department, West Bengal',
      code: 'WB-PAR-RTI',
      statutoryMandate: 'Draft / Upcoming West Bengal RTI Portal Revision',
      filingChannel: 'rtionline.wb.gov.in',
      helpline: 'UNKNOWN',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-WB',
      state: 'West Bengal',
      district: null,
      localBody: null,
    },
    serviceCategory: 'FILING_AND_FEE',
    statuteSection: 'Upcoming Notification (Effective 2027-04-01)',
    applicationFeeInr: 10,
    transferDays: 5,
    pioReplyDays: 30,
    lifeAndLibertyHours: 48,
    firstAppealWindowDays: 30,
    faaDisposalDays: 30,
    faaExtendedDisposalDays: 45,
    bplFeeExempt: true,
    holidayAdjustmentIncluded: false,
    effectivePeriod: {
      publicationDate: '2026-12-01',
      effectiveFrom: '2027-04-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-05',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://wbic.gov.in/',
      citation: 'West Bengal Information Commission Upcoming Portal Notification',
      conflictNote: '',
      missingFields: [],
    },
  },
]);

/**
 * Official Public Authority, PIO, FAA, and Information Commission Directory Entries.
 */
export const OFFICIAL_AUTHORITY_DIRECTORY = Object.freeze([
  {
    id: 'auth-central-dopt-rti',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Ministry of Personnel, Public Grievances & Pensions (DoPT RTI Cell)',
    authority: {
      authorityType: 'CENTRAL_PUBLIC_AUTHORITY',
      name: 'DoPT CPIO & First Appellate Authority',
      code: 'CPIO-DOPT-01',
      pioDesignation: 'Under Secretary & CPIO (RTI Division)',
      faaDesignation: 'Deputy Secretary & First Appellate Authority',
      statutoryMandate: 'Central Public Authority under Section 2(h) & Section 5(1), RTI Act 2005',
      filingChannel: 'https://rtionline.gov.in/ (Select Ministry of Personnel)',
      helpline: '011-24622461',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National',
      district: null,
      localBody: null,
    },
    serviceCategories: ['FILING_AND_FEE', 'PIO_RESPONSE_TIMELINE', 'FIRST_APPEAL_STAGE'],
    officeHours: 'Mon–Fri, 09:30 AM – 05:30 PM',
    onlinePortalAvailable: true,
    feeModes: ['RTI Online Payment Gateway', 'Indian Postal Order (IPO) Rs. 10', 'BPL Exemption'],
    effectivePeriod: {
      publicationDate: '2026-01-15',
      effectiveFrom: '2026-01-15',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-18',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.gov.in/',
      citation: 'DoPT Official CPIO / FAA Directory',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-national-cic',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Central Information Commission (Second Appeal & Complaint Registry)',
    authority: {
      authorityType: 'CENTRAL_INFORMATION_COMMISSION',
      name: 'Central Information Commission (CIC)',
      code: 'CIC-IN-01',
      pioDesignation: 'CPIO (CIC Secretariat)',
      faaDesignation: 'Registrar / First Appellate Authority (CIC)',
      statutoryMandate: 'Constituted under Section 12, RTI Act, 2005',
      filingChannel: 'https://dsscic.nic.in/online-appeal-application/onlineappealapplication',
      helpline: '011-26183053',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National',
      district: null,
      localBody: null,
    },
    serviceCategories: ['FIRST_APPEAL_STAGE'],
    officeHours: 'Mon–Fri, 09:30 AM – 06:00 PM',
    onlinePortalAvailable: true,
    feeModes: ['No Second Appeal Fee under Central RTI Rules'],
    effectivePeriod: {
      publicationDate: '2026-02-01',
      effectiveFrom: '2026-02-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-20',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://cic.gov.in/',
      citation: 'Central Information Commission Official Portal',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-dl-mcd-civic-works',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Municipal Corporation of Delhi (MCD) — Engineering & Civic Works RTI Cell',
    authority: {
      authorityType: 'MUNICIPAL_LOCAL_BODY',
      name: 'MCD Central & Zonal PIO Cell',
      code: 'DL-MCD-PIO',
      pioDesignation: 'Executive Engineer / Zonal PIO (Works & Sanitation)',
      faaDesignation: 'Superintending Engineer / First Appellate Authority',
      statutoryMandate: 'Local Public Authority under Section 2(h), RTI Act, 2005',
      filingChannel: 'Delhi RTI Online Portal or Zonal Citizen Service Bureau',
      helpline: '155305',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-DL-CENTRAL',
      state: 'Delhi',
      district: 'Central Delhi',
      localBody: 'Municipal Corporation of Delhi',
    },
    serviceCategories: ['FILING_AND_FEE', 'SECTION_6_3_TRANSFER', 'PIO_RESPONSE_TIMELINE', 'FIRST_APPEAL_STAGE'],
    officeHours: 'Mon–Fri, 10:00 AM – 05:00 PM',
    onlinePortalAvailable: true,
    feeModes: ['Delhi RTI Online Gateway', 'IPO / Court Fee Stamp Rs. 10'],
    effectivePeriod: {
      publicationDate: '2026-03-01',
      effectiveFrom: '2026-03-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-22',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.delhi.gov.in/',
      citation: 'GNCTD RTI Online Public Authority List',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-mh-pune-revenue',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'District Collectorate Pune — Revenue & Land Records RTI Cell',
    authority: {
      authorityType: 'MUNICIPAL_LOCAL_BODY',
      name: 'Office of District Collector, Pune (RTI Desk)',
      code: 'MH-PUNE-REV-PIO',
      pioDesignation: 'Tahsildar / Public Information Officer (Revenue)',
      faaDesignation: 'Sub-Divisional Officer (SDO) / First Appellate Authority',
      statutoryMandate: 'Maharashtra RTI Rules, 2005 & RTI Act, 2005',
      filingChannel: 'rtionline.maharashtra.gov.in or Setu Facilitation Counter',
      helpline: '020-26114949',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-MH-PUNE',
      state: 'Maharashtra',
      district: 'Pune',
      localBody: 'Pune District Collectorate',
    },
    serviceCategories: ['FILING_AND_FEE', 'SECTION_6_3_TRANSFER', 'FIRST_APPEAL_STAGE'],
    officeHours: 'Mon–Fri, 10:00 AM – 05:30 PM',
    onlinePortalAvailable: true,
    feeModes: ['Maharashtra RTI Online', 'Court Fee Stamp Rs. 10'],
    effectivePeriod: {
      publicationDate: '2026-04-01',
      effectiveFrom: '2026-04-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-10',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.maharashtra.gov.in/',
      citation: 'Maharashtra RTI Online Portal Authority Directory',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-up-lucknow-supply',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Lucknow District Food & Civil Supplies (PDS / Ration) RTI Cell',
    authority: {
      authorityType: 'MUNICIPAL_LOCAL_BODY',
      name: 'District Supply Office (DSO), Lucknow',
      code: 'UP-LKO-DSO-PIO',
      pioDesignation: 'District Supply Officer / Area Rationing Officer (SPIO)',
      faaDesignation: 'Additional District Magistrate (Civil Supplies) — FAA',
      statutoryMandate: 'Uttar Pradesh RTI Rules, 2015',
      filingChannel: 'rtionline.up.gov.in or DSO Counter',
      helpline: '1967',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-UP-LUCKNOW',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      localBody: 'Lucknow District Supply Office',
    },
    serviceCategories: ['FILING_AND_FEE', 'PIO_RESPONSE_TIMELINE', 'FIRST_APPEAL_STAGE'],
    officeHours: 'Mon–Sat (except 2nd Sat), 10:00 AM – 05:00 PM',
    onlinePortalAvailable: true,
    feeModes: ['UP RTI Online Portal', 'IPO / Treasury Challan Rs. 10'],
    effectivePeriod: {
      publicationDate: '2026-02-15',
      effectiveFrom: '2026-02-15',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-05',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.up.gov.in/',
      citation: 'UP RTI Online Public Authority List',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-ka-bbmp-stale',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Bengaluru Bruhat Bengaluru Mahanagara Palike (BBMP) RTI Cell',
    authority: {
      authorityType: 'MUNICIPAL_LOCAL_BODY',
      name: 'BBMP Head Office PIO Directory',
      code: 'KA-BLR-BBMP-PIO',
      pioDesignation: 'Zonal Joint Commissioner / Executive Engineer (PIO)',
      faaDesignation: 'Special Commissioner (Administration) — FAA',
      statutoryMandate: 'Karnataka RTI Rules, 2005',
      filingChannel: 'RTI Online Karnataka or Zonal Office',
      helpline: 'UNKNOWN',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-KA-BLR',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      localBody: 'BBMP',
    },
    serviceCategories: ['FILING_AND_FEE', 'SECTION_6_3_TRANSFER'],
    officeHours: null,
    onlinePortalAvailable: null,
    feeModes: ['UNKNOWN'],
    effectivePeriod: {
      publicationDate: '2025-11-01',
      effectiveFrom: '2025-11-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-04-10',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    source: {
      officialUrl: 'https://rtionline.karnataka.gov.in/',
      citation: 'Karnataka RTI Portal (Stale verification > 90 days)',
      conflictNote: '',
      missingFields: [],
    },
  },
  {
    id: 'auth-tn-chennai-incomplete',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    name: 'Greater Chennai Corporation — Ward Works RTI Cell (Incomplete Record)',
    authority: {
      authorityType: 'MUNICIPAL_LOCAL_BODY',
      name: 'Greater Chennai Corporation PIO Desk',
      code: 'TN-CHN-GCC-PIO',
      pioDesignation: 'UNKNOWN',
      faaDesignation: 'UNKNOWN',
      statutoryMandate: 'Tamil Nadu RTI Rules, 2005',
      filingChannel: 'UNAVAILABLE',
      helpline: 'UNAVAILABLE',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-TN-CHN',
      state: 'Tamil Nadu',
      district: 'Chennai',
      localBody: 'Greater Chennai Corporation',
    },
    serviceCategories: ['FILING_AND_FEE'],
    officeHours: null,
    onlinePortalAvailable: null,
    feeModes: [],
    effectivePeriod: {
      publicationDate: '2026-05-01',
      effectiveFrom: '2026-05-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-09-30',
      supersededBy: null,
      supersedes: null,
    },
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
    source: {
      officialUrl: '',
      citation: 'Missing verified official PIO URL & designation',
      conflictNote: '',
      missingFields: ['officialUrl', 'authority.pioDesignation'],
    },
  },
]);

export const PLAIN_LANGUAGE_STEPS = Object.freeze([
  {
    stepNumber: 1,
    stage: 'Identify the Competent Public Authority & Jurisdiction',
    technicalSummary:
      'Confirm whether the subject matter falls under a Central Ministry (CPIO), State Department (SPIO), or Municipal/District body under Section 2(h) and Section 6(1).',
    plainSummary:
      'Pick the exact government office that holds your record (central ministry, state department, or city/district office) and check its current verified portal.',
    statutoryAnchor: 'Sections 2(h) & 6(1), RTI Act, 2005',
  },
  {
    stepNumber: 2,
    stage: 'Draft Focused, Specific Record Questions (No "Why" Queries)',
    technicalSummary:
      'Frame objective requests under Section 2(f) specifying record type, date range, work/application ID, and inspection/certified copy mode rather than seeking opinions or explanations.',
    plainSummary:
      'Ask short, numbered questions for existing papers, dates, registers, or inspection slots—avoid asking "why" a delay happened, which offices often reject.',
    statutoryAnchor: 'Section 2(f) & Section 6(1), RTI Act, 2005',
  },
  {
    stepNumber: 3,
    stage: 'File With Prescribed Fee (or Valid BPL Proof) & Save Diary Number',
    technicalSummary:
      'Pay the jurisdiction-prescribed application fee (e.g., Rs. 10 where verified) or attach valid BPL proof under the Section 7(5) proviso, and record the filing date.',
    plainSummary:
      'Submit online or by Speed Post/hand delivery with the verified fee (or BPL certificate where eligible) and save your receipt and filing date immediately.',
    statutoryAnchor: 'Sections 6(1) & 7(5) Proviso, RTI Act, 2005',
  },
  {
    stepNumber: 4,
    stage: 'Track Section 6(3) Transfer (5-Day Statutory Window)',
    technicalSummary:
      'If the receiving authority does not hold the record, Section 6(3) requires transfer to the holding authority within 5 days of receipt with immediate intimation to the applicant.',
    plainSummary:
      'If you applied to the wrong office, it must forward your RTI to the right office within 5 days and tell you. Wait for the receiving PIO clock to run.',
    statutoryAnchor: 'Section 6(3), RTI Act, 2005',
  },
  {
    stepNumber: 5,
    stage: 'Monitor 30-Day Reply Window (48h Life & Liberty) & Sec 7(3) Fee Pause',
    technicalSummary:
      'Standard disposal is 30 days (48 hours for life/liberty under Sec 7(1) proviso). The interval between dispatch of a Sec 7(3) additional-fee notice and payment is excluded from the 30-day clock.',
    plainSummary:
      'The office has 30 days to reply (or 48 hours for urgent life/liberty cases). If they ask for extra photocopy fees, the days while you pay are paused.',
    statutoryAnchor: 'Sections 7(1), 7(2) & 7(3), RTI Act, 2005',
  },
  {
    stepNumber: 6,
    stage: 'Prepare Section 19(1) First Appeal Checklist & Grounds',
    technicalSummary:
      'If no reply arrives within the statutory period (Sec 7(2) deemed refusal) or an incomplete/unjustified exemption reply is received, file a First Appeal to the FAA within 30 days.',
    plainSummary:
      'If 30 days pass with no reply, or the reply hides records without clear legal reasons, prepare your First Appeal packet for the senior officer (FAA) within 30 days.',
    statutoryAnchor: 'Sections 19(1) & 19(6), RTI Act, 2005',
  },
]);

export const RTI_GLOSSARY = Object.freeze([
  {
    term: 'PIO / CPIO / SPIO',
    plainMeaning:
      'Public Information Officer designated in a Central (CPIO) or State (SPIO) office to receive and reply to RTI requests.',
    statutoryNote: 'Section 5(1), RTI Act, 2005',
  },
  {
    term: 'Section 6(3) Transfer',
    plainMeaning:
      'When an office that does not hold your records forwards your RTI to the correct public authority within 5 days and informs you.',
    statutoryNote: 'Section 6(3), RTI Act, 2005',
  },
  {
    term: 'Deemed Refusal (Section 7(2))',
    plainMeaning:
      'If the PIO does not respond within the 30-day limit (or 48 hours for life & liberty), the law treats it as a refusal so you can file a First Appeal.',
    statutoryNote: 'Section 7(2), RTI Act, 2005',
  },
  {
    term: 'Section 7(3) Additional Fee Intimation',
    plainMeaning:
      'A written notice asking for photocopy or inspection charges with calculation details. Days between notice dispatch and fee payment do not count toward the 30-day PIO limit.',
    statutoryNote: 'Section 7(3)(a), RTI Act, 2005',
  },
  {
    term: 'First Appellate Authority (FAA)',
    plainMeaning:
      'A senior officer in the same department who hears First Appeals under Section 19(1) when a PIO gives no reply, incomplete information, or an improper rejection.',
    statutoryNote: 'Sections 19(1) & 19(6), RTI Act, 2005',
  },
  {
    term: 'Life and Liberty Proviso (48 Hours)',
    plainMeaning:
      'Special urgency rule requiring a reply within 48 hours only when the requested information directly concerns a person’s life or physical liberty.',
    statutoryNote: 'Proviso to Section 7(1), RTI Act, 2005',
  },
  {
    term: 'Severability (Section 10)',
    plainMeaning:
      'Even if part of a document is exempt under Section 8, the PIO must provide the remaining non-exempt portions after severing restricted parts.',
    statutoryNote: 'Section 10(1), RTI Act, 2005',
  },
  {
    term: 'Section 7(5) BPL Fee Waiver',
    plainMeaning:
      'Applicants belonging to Below Poverty Line (BPL) families are exempt from application and copying fees upon enclosing valid BPL proof.',
    statutoryNote: 'Proviso to Section 7(5), RTI Act, 2005',
  },
]);

export const ROLE_CHECKLISTS = Object.freeze({
  CITIZEN_APPLICANT: [
    { id: 'cit-1', text: 'Confirm target Public Authority & verify its jurisdiction portal is current (not STALE/INCOMPLETE).' },
    { id: 'cit-2', text: 'Draft 3–5 specific, numbered questions asking for existing records, dates, or file notings (avoid open-ended "why" queries).' },
    { id: 'cit-3', text: 'Exclude sensitive personal identifiers (Aadhaar, PAN, passwords, bank numbers) from public query text.' },
    { id: 'cit-4', text: 'Retain filing acknowledgement, fee receipt, and Speed Post/online diary number.' },
  ],
  BPL_EXEMPT_APPLICANT: [
    { id: 'bpl-1', text: 'Confirm BPL fee exemption rule is verified for your jurisdiction before filing.' },
    { id: 'bpl-2', text: 'Attach self-attested copy of valid BPL card / certificate issued by the competent authority.' },
    { id: 'bpl-3', text: 'Explicitly state "Fee Exempt under Section 7(5) Proviso (BPL)" in the application header.' },
    { id: 'bpl-4', text: 'Save acknowledgement noting zero-fee submission and verify no improper fee demand is raised.' },
  ],
  PARALEGAL_VOLUNTEER: [
    { id: 'par-1', text: 'Verify official source URL and lastVerifiedAt date (< 90 days) before advising an applicant on state fees.' },
    { id: 'par-2', text: 'Check whether a Section 6(3) transfer occurred and log the transferee authority diary date privately.' },
    { id: 'par-3', text: 'Never store citizen Aadhaar, phone numbers, or portal logins in shared devices or community notes.' },
    { id: 'par-4', text: 'Flag conflicting or outdated state fee circulars in the Human Review Queue with an official source link.' },
  ],
  FIRST_APPELLANT: [
    { id: 'faa-1', text: 'Confirm PIO statutory window (30d + Sec 7(3) fee pause, or 48h Life & Liberty) has expired or reply is unsatisfactory.' },
    { id: 'faa-2', text: 'Attach copy of original RTI application, fee receipt, Sec 6(3) transfer memo (if any), and PIO reply.' },
    { id: 'faa-3', text: 'Cite exact ground: Sec 7(2) deemed refusal, incomplete/evasive points, or unreasoned Sec 8 exemption / missing Sec 10 severability.' },
    { id: 'faa-4', text: 'Submit within 30 days of PIO deadline expiry/reply receipt (or add brief condonation reason if delayed).' },
  ],
});

export const FOCUSED_QUESTION_TEMPLATES = Object.freeze([
  {
    id: 'tpl-civic-works',
    topicLabel: 'Civic Works / Road & Drain Repair',
    avoidPhrase: 'Avoid: "Why is the road in my ward still broken?"',
    prompts: [
      'Provide certified copy of the work order, sanctioned estimate, and contractor completion dates for [Work / Ward Name] between [Start Date] and [End Date].',
      'Provide copies of quality inspection reports and measurement book (MB) abstract pages recorded for the above work.',
      'Specify the name and designation of the inspecting engineer responsible for certifying the work.',
    ],
  },
  {
    id: 'tpl-pds-ration',
    topicLabel: 'Public Distribution System (PDS) / Ration',
    avoidPhrase: 'Avoid: "Why did the dealer refuse my ration?"',
    prompts: [
      'Provide month-wise stock allocation and lifting register summary for Fair Price Shop [FPS ID / Locality] for [Month-Year Range].',
      'Provide the official action-taken report and movement register entries on Grievance/Application Ref [Opaque Ref ID].',
      'Provide the inspection schedule and citizen charter notice displayed for the Fair Price Shop.',
    ],
  },
  {
    id: 'tpl-certificate-mutation',
    topicLabel: 'Pending Certificate / Land Mutation / Welfare File',
    avoidPhrase: 'Avoid: "When will you approve my pending application?"',
    prompts: [
      'Provide the daily progress report (file movement sheet) showing dates and designations of officers who handled Application Ref [Opaque Ref ID] from [Filing Date] to date.',
      'Provide copies of any deficiency memos or objection notes recorded on the file.',
      'Provide the published Citizen Charter timeline applicable to this service category.',
    ],
  },
  {
    id: 'tpl-sec-6-3-transfer',
    topicLabel: 'Follow-Up After Section 6(3) Transfer',
    avoidPhrase: 'Avoid: "Who lost my transferred RTI?"',
    prompts: [
      'Provide the diary number, date of receipt, and current custodial section for the RTI application transferred under Section 6(3) via Transfer Memo [Ref ID] dated [Transfer Date].',
      'Provide copies of internal forwarding notes or reminders issued after receipt of the transferred application.',
    ],
  },
]);

export const FIRST_APPEAL_CHECKLIST = Object.freeze([
  { id: 'fa-chk-1', label: 'Original RTI application copy with clear date and point numbers attached' },
  { id: 'fa-chk-2', label: 'Fee payment receipt / IPO / online transaction acknowledgement or BPL proof attached' },
  { id: 'fa-chk-3', label: 'Section 6(3) transfer letter(s) attached (if application was transferred)' },
  { id: 'fa-chk-4', label: 'Section 7(3) additional fee notice and payment proof attached (if applicable)' },
  { id: 'fa-chk-5', label: 'PIO reply copy attached (or explicit note of Section 7(2) deemed refusal with no reply)' },
  { id: 'fa-chk-6', label: 'Point-by-point objection stating which specific RTI points remain unanswered or improperly refused' },
  { id: 'fa-chk-7', label: 'Verification that no sensitive personal identifiers or credentials were pasted into appeal grounds' },
  { id: 'fa-chk-8', label: 'Filed within 30 days under Section 19(1) (or written condonation request for genuine delay included)' },
]);

export const SUPPORTED_RTI_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
]);

export const RTI_TRANSLATIONS = Object.freeze({
  en: {
    pageTitle: 'Public RTI Deadline, Transfer & First-Appeal Preparation Engine',
    pageSubtitle:
      'Jurisdiction-aware RTI authority identification, statutory transfer & response stage evaluation, focused draft questions, First Appeal checklist, private timelines, and moderated review.',
    tabAuthorityStage: 'Authority & Stage Check',
    tabDraftAppeal: 'Draft Questions & Appeal',
    tabGuidance: 'Guidance, Glossary & Checklists',
    tabTimeline: 'Private Timeline & Export',
    tabObservations: 'Community Observations',
    tabReview: 'Human Review Queue',
    plainLanguageLabel: 'Plain Language',
    lowBandwidthLabel: 'Low-Bandwidth Mode',
    offlineBanner:
      'Offline Snapshot Active: Using cached authoritative RTI fixtures and private local milestones. External source links require connectivity.',
    evaluateButton: 'Evaluate RTI Stage & Deadlines',
  },
  hi: {
    pageTitle: 'सार्वजनिक आरटीआई समय-सीमा, हस्तांतरण एवं प्रथम अपील तैयारी इंजन',
    pageSubtitle:
      'अधिकार-क्षेत्र आधारित लोक प्राधिकारी पहचान, धारा 6(3) हस्तांतरण व उत्तर चरण जांच, केंद्रित प्रश्न मसौदा, प्रथम अपील चेकलिस्ट और निजी समय-रेखा।',
    tabAuthorityStage: 'प्राधिकारी और चरण जांच',
    tabDraftAppeal: 'प्रश्न मसौदा और अपील',
    tabGuidance: 'मार्गदर्शन, शब्दावली और चेकलिस्ट',
    tabTimeline: 'निजी समय-रेखा और निर्यात',
    tabObservations: 'सामुदायिक टिप्पणियाँ',
    tabReview: 'मानव समीक्षा कतार',
    plainLanguageLabel: 'सरल भाषा',
    lowBandwidthLabel: 'कम-बैंडविड्थ मोड',
    offlineBanner:
      'ऑफ़लाइन स्नैपशॉट सक्रिय: कैश्ड आधिकारिक आरटीआई नियम और निजी समय-रेखा उपयोग में हैं।',
    evaluateButton: 'आरटीआई चरण और समय-सीमा जांचें',
  },
  bn: {
    pageTitle: 'পাবলিক আরটিআই সময়সীমা, ট্রান্সফার ও প্রথম আপিল প্রস্তুতি ইঞ্জিন',
    pageSubtitle:
      'এখতিয়ার-ভিত্তিক কর্তৃপক্ষ শনাক্তকরণ, ধারা ৬(৩) ট্রান্সফার ও জবাবের ধাপ যাচাই, সুনির্দিষ্ট খসড়া প্রশ্ন, প্রথম আপিল চেকলিস্ট এবং ব্যক্তিগত টাইমলাইন।',
    tabAuthorityStage: 'কর্তৃপক্ষ ও ধাপ যাচাই',
    tabDraftAppeal: 'খসড়া প্রশ্ন ও আপিল',
    tabGuidance: 'সহজ নির্দেশিকা ও শব্দকোষ',
    tabTimeline: 'ব্যক্তিগত টাইমলাইন ও ডাউনলোড',
    tabObservations: 'কমিউনিটি পর্যবেক্ষণ',
    tabReview: 'মানব পর্যালোচনা কিউ',
    plainLanguageLabel: 'সহজ ভাষা',
    lowBandwidthLabel: 'লো-ব্যান্ডউইথ মোড',
    offlineBanner:
      'অফলাইন স্ন্যাপশট সক্রিয়: সংরক্ষিত সরকারি আরটিআই নিয়ম ও ব্যক্তিগত টাইমলাইন ব্যবহৃত হচ্ছে।',
    evaluateButton: 'আরটিআই ধাপ ও সময়সীমা যাচাই করুন',
  },
  ta: {
    pageTitle: 'பொது தகவல் அறியும் உரிமை காலக்கெடு, மாற்றம் & முதல் மேல்முறையீடு தயாரிப்பு',
    pageSubtitle:
      'அதிகார வரம்பு அடிப்படையிலான தகவல் அதிகாரி அடையாளம், பிரிவு 6(3) மாற்றம் & பதில் நிலை மதிப்பீடு, வரைவு கேள்விகள் மற்றும் மேல்முறையீட்டு சரிபார்ப்பு.',
    tabAuthorityStage: 'அதிகாரி & நிலை சோதனை',
    tabDraftAppeal: 'வரைவு கேள்விகள் & மேல்முறையீடு',
    tabGuidance: 'எளிய வழிகாட்டி & சொற்களஞ்சியம்',
    tabTimeline: 'தனிப்பட்ட காலவரிசை & ஏற்றுமதி',
    tabObservations: 'சமூக குறிப்புகள்',
    tabReview: 'மனித மறுஆய்வு வரிசை',
    plainLanguageLabel: 'எளிய மொழி',
    lowBandwidthLabel: 'குறைந்த அலைவரிசை பயன்முறை',
    offlineBanner:
      'ஆஃப்லைன் நிலை: சேமிக்கப்பட்ட அதிகாரப்பூர்வ RTI விதிகள் மற்றும் தனிப்பட்ட பதிவுகள் பயன்படுத்தப்படுகின்றன.',
    evaluateButton: 'RTI நிலை & காலக்கெடுவை மதிப்பிடுக',
  },
});

export const COMMUNITY_OBSERVATION_FIXTURES = Object.freeze([
  {
    id: 'obs-rti-1',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    targetAuthorityId: 'auth-dl-mcd-civic-works',
    category: 'TRANSFER_DELAY_OBSERVATION',
    title: 'Zonal PIO counter accepted IPO without extra attestation',
    notes: 'Civil Lines zonal RTI counter issued stamped receipt on the spot during morning hours.',
    submittedBy: 'citizen-demo-1',
    visibility: OBSERVATION_VISIBILITY.MODERATED_PUBLIC,
    moderationRationale: 'Verified non-PII procedural observation; does not alter statutory deadlines.',
    createdAt: '2026-11-28T11:15:00+05:30',
  },
  {
    id: 'obs-rti-2',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    targetAuthorityId: 'auth-mh-pune-revenue',
    category: 'POSTAL_RETURN_NOTE',
    title: 'Private note on Speed Post envelope labeling',
    notes: 'Addressed envelope specifically to "Public Information Officer (Revenue Branch)" for faster diarying.',
    submittedBy: 'citizen-demo-2',
    visibility: OBSERVATION_VISIBILITY.PRIVATE,
    moderationRationale: '',
    createdAt: '2026-12-02T15:30:00+05:30',
  },
]);

export const REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rq-rti-1',
    targetId: 'rule-ka-rti-stale',
    targetKind: 'RTI_RULE',
    reviewType: REVIEW_QUEUE_TYPE.OUTDATED_ENTRY,
    status: REVIEW_QUEUE_STATUS.PENDING,
    summary: 'Karnataka RTI rule record was last verified more than 90 days ago (2026-04-10); requires re-verification against rtionline.karnataka.gov.in.',
    evidenceUrl: 'https://rtionline.karnataka.gov.in/',
    submittedBy: 'volunteer-ka-1',
    submittedAt: '2026-12-04T10:00:00+05:30',
    duplicateCount: 1,
    duplicateReportIds: [],
    resolutionRationale: '',
    resolvedBy: null,
    resolvedAt: null,
  },
  {
    id: 'rq-rti-2',
    targetId: 'rule-rj-rti-conflicting',
    targetKind: 'RTI_RULE',
    reviewType: REVIEW_QUEUE_TYPE.CONFLICT,
    status: REVIEW_QUEUE_STATUS.PENDING,
    summary: 'Conflicting fee payment instructions observed between Rajasthan RTI portal FAQ and municipal treasury challan circular.',
    evidenceUrl: 'https://rti.rajasthan.gov.in/',
    submittedBy: 'reviewer-rj-1',
    submittedAt: '2026-12-06T14:20:00+05:30',
    duplicateCount: 1,
    duplicateReportIds: [],
    resolutionRationale: '',
    resolvedBy: null,
    resolvedAt: null,
  },
  {
    id: 'rq-rti-3',
    targetId: 'auth-dl-mcd-civic-works',
    targetKind: 'OFFICIAL_AUTHORITY',
    reviewType: REVIEW_QUEUE_TYPE.CORRECTION,
    status: REVIEW_QUEUE_STATUS.RESOLVED,
    summary: 'Confirmed updated GNCTD RTI online portal link and helpline 155305.',
    evidenceUrl: 'https://rtionline.delhi.gov.in/',
    submittedBy: 'archivist-dl-1',
    submittedAt: '2026-11-22T09:10:00+05:30',
    duplicateCount: 1,
    duplicateReportIds: [],
    resolutionRationale: 'Cross-checked against rtionline.delhi.gov.in official public authority listing on 2026-11-22.',
    resolvedBy: 'moderator-1',
    resolvedAt: '2026-11-22T12:00:00+05:30',
  },
]);
