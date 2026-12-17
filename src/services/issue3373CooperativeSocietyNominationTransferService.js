/**
 * issue3373CooperativeSocietyNominationTransferService.js
 *
 * Issue #3373: Cooperative Society Nomination and Membership Transfer After Death Guide.
 *
 * Helps families understand nomination, transmission, and membership-transfer
 * procedures for a deceased member's cooperative society interest across Indian
 * state cooperative laws and the Multi-State Co-operative Societies Act, 2002.
 *
 * Mandatory guardrails:
 * - Clearly states that society membership transfer or share transmission to a
 *   nominee or provisional member does NOT automatically settle legal title or
 *   inheritance disputes among lawful heirs.
 * - Explains nominee versus legal-heir distinctions using state-specific law
 *   (Maharashtra, Delhi, West Bengal, Karnataka, Multi-State, and general state
 *   frameworks, while distinguishing non-cooperative AOAs/RWAs).
 * - Provides both Society-level and Registrar-level document checklists, links
 *   to official `.gov.in` / `.nic.in` forms and portals, and structured
 *   dispute-resolution routes.
 * - Never collects, stores, or transmits sensitive PII (Aadhaar, PAN, bank
 *   account numbers, IFSC, phone numbers, emails, passwords, or OTPs); all
 *   tracker notes stay strictly in local browser storage with [FILL OFFLINE]
 *   placeholders for printable summaries.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3373_METADATA = Object.freeze({
  issueNumber: 3373,
  title: 'Cooperative Society Nomination and Membership Transfer After Death Guide',
  domain: 'cooperative-society-nomination-transfer',
  regulators:
    'State Registrars of Cooperative Societies (RCS) / Central Registrar of Cooperative Societies (CRCS) / Cooperative & Civil Courts',
  lastVerified: '2026-12-17',
  membershipTransferSettlesTitleOrInheritance: false,
  nomineeBecomesAbsoluteOwnerByNominationAlone: false,
  collectsSensitivePII: false,
  localOnlyStorage: true,
  remoteUploadEnabled: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_NOTES_LENGTH = 1500;
export const MAX_STATUS_NOTES = 50;
export const LOCAL_TRACKER_STORAGE_KEY = 'civic_coop_nomination_transfer_tracker_v1';

export const TITLE_AND_INHERITANCE_DISCLAIMER =
  'Important legal notice: Transferring cooperative society membership or transmitting shares to a nominee (or provisional member) does NOT automatically settle underlying property title or inheritance disputes. Across Indian law, a nominee generally receives and holds the society interest as a trustee/representative for lawful heirs, and society admission gives the society an administrative discharge only—without extinguishing the succession rights of legal heirs, legatees under a valid Will, or claimants in a competent Civil/Probate Court.';

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter Aadhaar, PAN, bank account numbers, IFSC codes, phone numbers, email addresses, passwords, or OTPs. Keep deceased member and family identifiers offline in [FILL OFFLINE] paper fields only.';

export const SCOPE_BOUNDARY_NOTICE =
  'Scope boundary: Applies to registered Cooperative Societies (housing, credit, thrift, producer, or multi-state cooperatives). Apartment Ownership Associations (AOAs) / Resident Welfare Associations (RWAs) registered under Apartment Ownership Acts or the Societies Registration Act, 1860 follow property-registration and association bye-law rules—not Cooperative Registrar share-transmission rules.';

export const JURISDICTIONS = Object.freeze({
  MAHARASHTRA: 'maharashtra',
  DELHI: 'delhi',
  WEST_BENGAL: 'west_bengal',
  KARNATAKA: 'karnataka',
  MULTI_STATE: 'multi_state',
  OTHER_STATE: 'other_state',
  APARTMENT_OWNERSHIP_AOA: 'apartment_ownership_aoa',
});

export const TRANSMISSION_SCENARIOS = Object.freeze({
  VALID_NOMINATION: 'valid_nomination',
  NO_NOMINATION_INTESTATE: 'no_nomination_intestate',
  WILL_OR_PROBATE: 'will_or_probate',
  CONTESTED_HEIR_DISPUTE: 'contested_heir_dispute',
});

export const TRACKER_STATUSES = Object.freeze({
  GATHERING_RECORDS: 'GATHERING_RECORDS',
  SUBMITTED_TO_SOCIETY: 'SUBMITTED_TO_SOCIETY',
  SOCIETY_QUERY_OR_DEFICIENCY: 'SOCIETY_QUERY_OR_DEFICIENCY',
  PROVISIONAL_OR_FULL_MEMBERSHIP_GRANTED: 'PROVISIONAL_OR_FULL_MEMBERSHIP_GRANTED',
  ESCALATED_TO_REGISTRAR: 'ESCALATED_TO_REGISTRAR',
  COOPERATIVE_OR_CIVIL_DISPUTE_PENDING: 'COOPERATIVE_OR_CIVIL_DISPUTE_PENDING',
  COMPLETED_AND_ARCHIVED: 'COMPLETED_AND_ARCHIVED',
});

export const CHECKLIST_SCOPES = Object.freeze({
  SOCIETY: 'society',
  REGISTRAR: 'registrar',
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'mh-sahakarayukta',
    name: 'Commissioner for Cooperation & Registrar of Cooperative Societies, Maharashtra',
    authority: 'Government of Maharashtra',
    officialUrl: 'https://sahakarayukta.maharashtra.gov.in',
    purpose:
      'Official portal for Maharashtra Co-operative Societies Act, 1960 (including Sec. 30 & Sec. 154B-13), Model Bye-Laws, and Registrar grievance redressal.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-mahasahakar',
    name: 'MahaSahakar — Maharashtra Housing Society Model Bye-Laws & Forms',
    authority: 'Cooperation, Marketing & Textiles Department, Maharashtra',
    officialUrl: 'https://mahasahakar.maharashtra.gov.in',
    purpose:
      'Downloadable Model Bye-Laws and Appendices (Nomination Form Appendix-14, Application for Membership by Nominee/Heir Appendices 15–17, Indemnity Bonds Appendices 18–19).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'delhi-rcs',
    name: 'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi',
    authority: 'Government of NCT of Delhi',
    officialUrl: 'https://rcs.delhi.gov.in',
    purpose:
      'Delhi Co-operative Societies Act, 2003 (Sec. 28) & Rules, 2007 forms, society transfer circulars, and RCS dispute/arbitration procedures.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'wb-cooperation',
    name: 'Department of Cooperation, Government of West Bengal',
    authority: 'Government of West Bengal',
    officialUrl: 'https://cooperation.wb.gov.in',
    purpose:
      'West Bengal Co-operative Societies Act, 2006 (Sec. 76, 79, 80) & Rules, 2011 nomination/transfer procedures and RCS office directory.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ka-sahakara',
    name: 'Department of Cooperation & Registrar of Cooperative Societies, Karnataka',
    authority: 'Government of Karnataka',
    officialUrl: 'https://sahakara.karnataka.gov.in',
    purpose:
      'Karnataka Co-operative Societies Act, 1959 (Sec. 23) & Rules, 1960 guidance, forms, and statutory appeal procedures.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'crcs-portal',
    name: 'Office of Central Registrar of Cooperative Societies (CRCS)',
    authority: 'Ministry of Cooperation, Government of India',
    officialUrl: 'https://crcs.gov.in',
    purpose:
      'Multi-State Co-operative Societies Act, 2002 (Sec. 36 & Sec. 84) & 2023 Amendment circulars, forms, Cooperative Ombudsman, and CRCS filings.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cooperation-ministry',
    name: 'Ministry of Cooperation, Government of India',
    authority: 'Government of India',
    officialUrl: 'https://cooperation.gov.in',
    purpose:
      'National cooperative policy, model bye-laws initiatives, and multi-state cooperative governance updates.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code',
    name: 'India Code — Enacted Central & State Cooperative Statutes',
    authority: 'Legislative Department, Ministry of Law and Justice',
    officialUrl: 'https://www.indiacode.nic.in',
    purpose:
      'Verify enacted statutory text of State Cooperative Societies Acts, Multi-State Co-operative Societies Act, 2002, and Indian Succession Act, 1925.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-gov-services',
    name: 'National Portal of India — State Cooperative Departments & Services',
    authority: 'Government of India',
    officialUrl: 'https://services.india.gov.in',
    purpose:
      'Directory of State Cooperative Departments, Registrar offices, and state legal-heir / death certificate services.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ecourts-portal',
    name: 'e-Courts Services — District & Civil Courts Portal',
    authority: 'e-Committee, Supreme Court of India',
    officialUrl: 'https://services.ecourts.gov.in',
    purpose:
      'Track Succession Certificate, Probate, Letters of Administration, and civil title/partition cases where inheritance is contested.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'nalsa-portal',
    name: 'National Legal Services Authority (NALSA)',
    authority: 'Government of India',
    officialUrl: 'https://nalsa.gov.in',
    purpose:
      'Locate State/District Legal Services Authorities for free or subsidized legal aid in family succession and society disputes.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    name: 'CPGRAMS — Centralized Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Government of India',
    officialUrl: 'https://pgportal.gov.in',
    purpose:
      'Escalate administrative inaction by Central offices such as CRCS when statutory filings remain unattended.',
    lastVerified: '2026-12-17',
  }),
]);

export const STATE_LEGAL_PROFILES = Object.freeze({
  [JURISDICTIONS.MAHARASHTRA]: Object.freeze({
    jurisdiction: JURISDICTIONS.MAHARASHTRA,
    stateLabel: 'Maharashtra',
    statute: 'Maharashtra Co-operative Societies Act, 1960 (Sec. 30 & Sec. 154B-13) & MCS Rules, 1961 (Rule 25)',
    modelByeLawsNote: 'Model Bye-Laws of Co-operative Housing Societies (Bye-Laws 32–36)',
    nomineeVsHeirRule:
      'Under Sec. 30 (general societies), the society transfers the deceased member’s share/interest to the valid nominee, which gives the society valid discharge. Under Sec. 154B-13 (specifically inserted for Housing Societies in 2019), on death of a member, the society admits the nominee as a provisional member until legal heirs/persons entitled under a Will, Probate, Letters of Administration, Succession Certificate, or family settlement establish entitlement for final transfer.',
    provisionalMembershipApplicable: true,
    statutoryDecisionTimeline: 'Decision by Managing Committee within the period prescribed by Bye-laws / Act (commonly 90 days of complete application; appeal under Sec. 23/154B if refused or delayed).',
    competentRegistrar: 'Deputy / Assistant Registrar of Co-operative Societies (Ward/Taluka) & Commissioner for Cooperation, Pune',
    officialPortalUrl: 'https://sahakarayukta.maharashtra.gov.in',
    formsPortalUrl: 'https://mahasahakar.maharashtra.gov.in',
    disputeForum: 'Registrar (Sec. 23/154B membership appeal) or Co-operative Court (Sec. 91) for society disputes; Civil/Testamentary Court for title/inheritance.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.DELHI]: Object.freeze({
    jurisdiction: JURISDICTIONS.DELHI,
    stateLabel: 'Delhi (NCT)',
    statute: 'Delhi Co-operative Societies Act, 2003 (Sec. 28) & DCS Rules, 2007 (Rule 24)',
    modelByeLawsNote: 'Registered Society Bye-Laws & RCS Delhi Transfer Guidelines',
    nomineeVsHeirRule:
      'Under Sec. 28 of the DCS Act, 2003, the society transfers the share or interest of the deceased member to the person nominated in accordance with the Rules, or if no nomination exists, to the person appearing to the Committee to be the heir or legal representative (subject to indemnity/public notice). Transfer to a nominee grants discharge to the society but does not defeat lawful succession claims of other heirs.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Committee must process complete transmission application promptly; refusal or non-decision is appealable/referable before the Registrar of Cooperative Societies (Delhi).',
    competentRegistrar: 'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi',
    officialPortalUrl: 'https://rcs.delhi.gov.in',
    formsPortalUrl: 'https://rcs.delhi.gov.in',
    disputeForum: 'RCS Delhi (membership/nomination directions & Sec. 70 arbitration) for society disputes; District Civil Court for succession certificate/probate/title.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.WEST_BENGAL]: Object.freeze({
    jurisdiction: JURISDICTIONS.WEST_BENGAL,
    stateLabel: 'West Bengal',
    statute: 'West Bengal Co-operative Societies Act, 2006 (Sec. 76, 79, 80) & WBCS Rules, 2011 (Rules 127–131)',
    modelByeLawsNote: 'Indrani Wahi v. Registrar of Cooperative Societies (2016) 6 SCC 440',
    nomineeVsHeirRule:
      'Under Sec. 79–80 as interpreted by the Supreme Court in Indrani Wahi (2016), where a valid nomination exists, the cooperative society is bound to transfer the share/interest in the name of the nominee and cannot refuse merely because other heirs object. However, the Supreme Court explicitly clarified that such transfer does not confer absolute ownership on the nominee—other legal heirs retain full liberty to establish their succession/title rights in a competent Civil Court.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Society must act on valid nomination or heirship documents as prescribed under WBCS Rules, 2011; non-compliance may be brought before the Registrar.',
    competentRegistrar: 'Registrar of Co-operative Societies (RCS), West Bengal',
    officialPortalUrl: 'https://cooperation.wb.gov.in',
    formsPortalUrl: 'https://cooperation.wb.gov.in',
    disputeForum: 'RCS / Dispute under Sec. 102 WBCS Act for society refusal; Civil Court for succession, partition, or title declaration.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.KARNATAKA]: Object.freeze({
    jurisdiction: JURISDICTIONS.KARNATAKA,
    stateLabel: 'Karnataka',
    statute: 'Karnataka Co-operative Societies Act, 1959 (Sec. 23) & KCS Rules, 1960',
    modelByeLawsNote: 'Registered Society Bye-Laws & Departmental Circulars',
    nomineeVsHeirRule:
      'Under Sec. 23 of the KCS Act, 1959, on the death of a member, the society transfers the share or interest to the nominated person, or if no nomination exists, to the heir or legal representative proved to the satisfaction of the Committee (or pays value where ineligible/unwilling). Such transfer protects the society against further liability to the society, while leaving substantive inheritance rights governed by personal succession law.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Committee must record resolution and update Member Register within statutory/bye-law timelines; aggrieved claimants may raise a dispute or appeal to the Registrar.',
    competentRegistrar: 'Registrar of Co-operative Societies (RCS), Government of Karnataka',
    officialPortalUrl: 'https://sahakara.karnataka.gov.in',
    formsPortalUrl: 'https://sahakara.karnataka.gov.in',
    disputeForum: 'Jurisdictional Assistant/Deputy Registrar under Sec. 70 KCS Act for cooperative disputes; Civil Court for succession/title.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.MULTI_STATE]: Object.freeze({
    jurisdiction: JURISDICTIONS.MULTI_STATE,
    stateLabel: 'Multi-State Cooperative Society (National)',
    statute: 'Multi-State Co-operative Societies Act, 2002 (Sec. 36) & MSCS Rules, 2002 (as amended in 2023)',
    modelByeLawsNote: 'MSCS Act Sec. 36 (Transfer of interest on death of members) & Sec. 84 (Arbitration)',
    nomineeVsHeirRule:
      'Under Sec. 36 of the MSCS Act, 2002, a multi-state society transfers the share or interest of the deceased member to the valid nominee, or in absence of a nomination, to the heir or legal representative (subject to registered bye-laws and eligibility). Transmission gives valid discharge to the society and does not override substantive succession or property title determinations by civil courts.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Board/Committee processes complete claim per society bye-laws; unresolved administrative complaints can be escalated to CRCS / Co-operative Ombudsman.',
    competentRegistrar: 'Central Registrar of Cooperative Societies (CRCS), Ministry of Cooperation',
    officialPortalUrl: 'https://crcs.gov.in',
    formsPortalUrl: 'https://crcs.gov.in',
    disputeForum: 'Statutory Arbitrator under Sec. 84 MSCS Act / Co-operative Ombudsman (2023 Amendment); Civil Court for succession/title.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.OTHER_STATE]: Object.freeze({
    jurisdiction: JURISDICTIONS.OTHER_STATE,
    stateLabel: 'Other Indian State Cooperative Society',
    statute: 'Applicable State Co-operative Societies Act & Rules + Registered Society Bye-Laws',
    modelByeLawsNote: 'Verify exact section and form appendix from State RCS portal and society’s registered bye-laws.',
    nomineeVsHeirRule:
      'Most State Cooperative Societies Acts provide for transmission of a deceased member’s share/interest to the registered nominee (or, where no nomination exists, to legal heirs upon succession proof and indemnity). Consistently across India, nomination facilitates continuity of society administration and does not turn a nominee into the exclusive owner against lawful heirs.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Typically 30 to 90 days under state rules/bye-laws after complete documentation.',
    competentRegistrar: 'State Registrar of Cooperative Societies (RCS) / District Deputy or Assistant Registrar',
    officialPortalUrl: 'https://services.india.gov.in',
    formsPortalUrl: 'https://www.indiacode.nic.in',
    disputeForum: 'Jurisdictional State RCS / Cooperative Tribunal for society inaction or refusal; Civil Court for inheritance/title.',
    lastVerified: '2026-12-17',
  }),
  [JURISDICTIONS.APARTMENT_OWNERSHIP_AOA]: Object.freeze({
    jurisdiction: JURISDICTIONS.APARTMENT_OWNERSHIP_AOA,
    stateLabel: 'Apartment Ownership Association (AOA / Condominium — Non-Cooperative Boundary)',
    statute: 'State Apartment Ownership Act / Societies Registration Act, 1860 (NOT Cooperative Societies Act)',
    modelByeLawsNote: 'Distinct regime: flat ownership vests via registered Deed/Will/Succession, not Cooperative Share Certificates.',
    nomineeVsHeirRule:
      'AOAs and RWAs do not issue cooperative share certificates under a Cooperative Societies Act. After an owner’s death, legal heirs obtain mutation/succession recognition (Succession Certificate / Probate / Legal Heir Certificate / Release Deed registered with Sub-Registrar) and submit certified copies to the AOA merely to update maintenance billing and voting records.',
    provisionalMembershipApplicable: false,
    statutoryDecisionTimeline: 'Governed by registered AOA bye-laws; Cooperative Registrar has no jurisdiction.',
    competentRegistrar: 'Competent Authority under State Apartment Ownership Act / Registrar of Societies (NOT Cooperative RCS)',
    officialPortalUrl: 'https://services.india.gov.in',
    formsPortalUrl: 'https://www.indiacode.nic.in',
    disputeForum: 'Competent Authority under Apartment Ownership Act or Civil Court (NOT Cooperative Registrar).',
    lastVerified: '2026-12-17',
  }),
});

export const NOMINEE_VS_LEGAL_HEIR_MATRIX = Object.freeze([
  Object.freeze({
    dimension: 'Legal Role After Member’s Death',
    nominee:
      'Statutory recipient / custodian (or provisional member in Maharashtra CHS under Sec. 154B-13) authorized to deal with the society immediately.',
    legalHeir:
      'Substantive beneficiary entitled to inherit the deceased member’s estate under personal succession law (Hindu Succession Act, Indian Succession Act, Muslim Personal Law) or a valid Will.',
  }),
  Object.freeze({
    dimension: 'Does It Confer Absolute Ownership / Title?',
    nominee:
      'No. Supreme Court and High Court rulings consistently hold that nomination alone does NOT make the nominee the absolute owner of the flat, deposit, or shares.',
    legalHeir:
      'Yes—subject to probate/succession verification, registered family settlement, or Civil Court decree establishing final inheritance shares.',
  }),
  Object.freeze({
    dimension: 'Society’s Duty When Valid Nomination Exists',
    nominee:
      'Society must process transmission/provisional membership per state law (e.g., Sec. 30/154B-13 MH, Sec. 79 WB) and obtain valid administrative discharge.',
    legalHeir:
      'Non-nominee heirs cannot force the society to violate mandatory nomination transmission rules where state law requires transfer to nominee first, but can demand accounting or file a civil succession claim.',
  }),
  Object.freeze({
    dimension: 'When No Nomination Exists (or Nominee Predeceased)',
    nominee: 'Not applicable; society cannot treat an unrecorded person as a nominee.',
    legalHeir:
      'Society verifies legal heirs via public notice (where required by bye-laws), Legal Heir / Succession Certificate / Probate / Letters of Administration, co-heir NOCs, and Indemnity Bond.',
  }),
  Object.freeze({
    dimension: 'Effect on Title & Inheritance Disputes',
    nominee:
      'Society transfer does NOT extinguish claims of spouse, children, parents, or legatees.',
    legalHeir:
      'Title or inheritance disputes are adjudicated only by a Civil/Testamentary Court—not by the Society Managing Committee or Cooperative Registrar.',
  }),
]);

export const OFFICIAL_FORM_LINKS = Object.freeze([
  Object.freeze({
    id: 'mh-model-bye-law-forms',
    jurisdiction: JURISDICTIONS.MAHARASHTRA,
    formName: 'Maharashtra CHS Model Bye-Laws Appendices (14, 15, 16, 17, 18, 19)',
    purpose:
      'Appendix-14 (Form of Nomination), Appendix-15 (Application for Membership by Nominee), Appendix-16 (Application by Heir where no nomination), Appendix-17 (Application by Legal Representative), Appendix-18/19 (Indemnity Bonds).',
    officialUrl: 'https://mahasahakar.maharashtra.gov.in',
    portalLabel: 'MahaSahakar Official Portal',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-sahakar-grievance',
    jurisdiction: JURISDICTIONS.MAHARASHTRA,
    formName: 'Maharashtra Registrar Membership Appeal / Grievance Filing',
    purpose:
      'Statutory appeal/complaint format to Deputy/Assistant Registrar if society refuses or delays transmission beyond statutory timeline.',
    officialUrl: 'https://sahakarayukta.maharashtra.gov.in',
    portalLabel: 'Sahakar Ayukta Portal',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'delhi-rcs-forms',
    jurisdiction: JURISDICTIONS.DELHI,
    formName: 'Delhi Co-operative Societies Rules, 2007 — Nomination & Transfer Forms',
    purpose:
      'Prescribed nomination, membership application, and transfer-of-interest forms under Rule 24 & Sec. 28 of DCS Act, 2003.',
    officialUrl: 'https://rcs.delhi.gov.in',
    portalLabel: 'RCS Delhi Portal',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'wb-cooperation-forms',
    jurisdiction: JURISDICTIONS.WEST_BENGAL,
    formName: 'West Bengal Co-operative Societies Rules, 2011 — Nomination & Heir Transfer Forms',
    purpose:
      'Nomination and transmission forms under Rules 127–131 and Sec. 79–80 of WBCS Act, 2006.',
    officialUrl: 'https://cooperation.wb.gov.in',
    portalLabel: 'WB Cooperation Department',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ka-sahakara-forms',
    jurisdiction: JURISDICTIONS.KARNATAKA,
    formName: 'Karnataka Co-operative Societies Rules, 1960 — Sec. 23 Transmission Forms',
    purpose:
      'Official rules, nomination/heir transmission guidelines, and Registrar dispute filing information.',
    officialUrl: 'https://sahakara.karnataka.gov.in',
    portalLabel: 'Karnataka Sahakara Portal',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'crcs-mscs-forms',
    jurisdiction: JURISDICTIONS.MULTI_STATE,
    formName: 'CRCS Multi-State Cooperative Forms & Co-operative Ombudsman',
    purpose:
      'Statutory forms, arbitration applications (Sec. 84), and Ombudsman grievance routes for Multi-State Cooperative Societies.',
    officialUrl: 'https://crcs.gov.in',
    portalLabel: 'CRCS Portal',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-statutes',
    jurisdiction: JURISDICTIONS.OTHER_STATE,
    formName: 'India Code — State & Central Acts & Rules Repository',
    purpose:
      'Verify exact statutory rules, forms, and Indian Succession Act, 1925 provisions for any state.',
    officialUrl: 'https://www.indiacode.nic.in',
    portalLabel: 'India Code',
    lastVerified: '2026-12-17',
  }),
]);

export const DISPUTE_RESOLUTION_ROUTES = Object.freeze([
  Object.freeze({
    id: 'route-society-delay-or-refusal',
    issueType: 'Society Delays, Ignores, or Refuses Valid Nomination / Heir Application (or Demands Illegal Transfer Fee)',
    competentForum: 'Deputy / Assistant Registrar of Cooperative Societies (State RCS) or Central Registrar (CRCS)',
    statutoryBasis:
      'Appeal / direction powers under State Cooperative Societies Acts (e.g., Sec. 23/154B MCS Act, Sec. 28 DCS Act, Sec. 79 WBCS Act) or CRCS / Co-operative Ombudsman under MSCS Act.',
    prerequisiteSteps: Object.freeze([
      'Submit complete written application to Society Secretary with stamped inward receipt or speed-post proof.',
      'Wait for statutory/bye-law decision period (commonly 30–90 days) or obtain written refusal resolution.',
      'Do not pay arbitrary transfer premiums barred on death-transmission under state rules/bye-laws; demand itemized statutory fee receipt.',
    ]),
    officialUrl: 'https://services.india.gov.in',
    settlesTitleOrInheritance: false,
  }),
  Object.freeze({
    id: 'route-cooperative-dispute-arbitration',
    issueType: 'Dispute Over Nomination Validity, Bye-Law Compliance, or Managing Committee Resolution',
    competentForum: 'Cooperative Court / Registrar’s Nominee / Statutory Arbitrator',
    statutoryBasis:
      'Cooperative dispute resolution mechanisms (e.g., Sec. 91 MCS Act, Sec. 70 DCS Act, Sec. 70 KCS Act, Sec. 102 WBCS Act, Sec. 84 MSCS Act).',
    prerequisiteSteps: Object.freeze([
      'Obtain certified copy of the Managing Committee resolution and society Nomination Register extract.',
      'Verify limitation period and jurisdictional Registrar/Cooperative Court filing format.',
      'Note that Cooperative Courts adjudicate society membership/business disputes—not complex civil succession/title declarations.',
    ]),
    officialUrl: 'https://www.indiacode.nic.in',
    settlesTitleOrInheritance: false,
  }),
  Object.freeze({
    id: 'route-civil-succession-title',
    issueType: 'Competing Inheritance Claims, Contested Will, Partition, or Property Title Dispute',
    competentForum: 'Competent Civil Court / District / Testamentary (Probate) Court',
    statutoryBasis:
      'Indian Succession Act, 1925 (Succession Certificate / Probate / Letters of Administration), Hindu Succession Act, 1956, or Civil Suit for Declaration & Partition.',
    prerequisiteSteps: Object.freeze([
      'Recognize that society membership transfer does NOT decide inheritance or title.',
      'Obtain Succession Certificate (for shares/securities/debts), Probate/Letters of Administration (for Will), or file a civil partition/title suit.',
      'Seek interim status-quo/injunction orders if third-party sale or alienation is feared during pendency.',
    ]),
    officialUrl: 'https://services.ecourts.gov.in',
    settlesTitleOrInheritance: true,
  }),
  Object.freeze({
    id: 'route-revenue-subregistrar-mutation',
    issueType: 'Post-Transmission Property / Municipal / Sub-Registrar Record Updates',
    competentForum: 'State Sub-Registrar (IGRS) / Municipal Property Tax / Revenue Mutation Authority',
    statutoryBasis:
      'Registration Act, 1908, State Stamp Acts, and Municipal/Revenue mutation rules.',
    prerequisiteSteps: Object.freeze([
      'Remember that endorsement on a Cooperative Share Certificate does not automatically update Municipal property tax or Revenue/Land records.',
      'Submit certified society transfer letter, Death Certificate, and registered Release Deed / Probate / Succession Certificate to municipal and revenue offices as required by state law.',
    ]),
    officialUrl: 'https://services.india.gov.in',
    settlesTitleOrInheritance: false,
  }),
]);

export const SOCIETY_DOCUMENT_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'soc-confirm-governance',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'verify_entity',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Confirm society registration type (State Cooperative Society vs. Multi-State Cooperative vs. AOA/RWA) and obtain a copy of registered Bye-Laws.',
  }),
  Object.freeze({
    id: 'soc-death-certificate',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'core_identity_and_death',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Attach certified/self-attested copy of Death Certificate issued by Municipal/Panchayat Registrar of Births & Deaths (keep original for verification).',
  }),
  Object.freeze({
    id: 'soc-share-certificate',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'core_identity_and_death',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Locate original Share Certificate (or prepare Police missing-report/FIR, newspaper notice, and Indemnity Bond if lost) for endorsement/transmission.',
  }),
  Object.freeze({
    id: 'soc-nomination-register-verify',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'nomination_or_heir_basis',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Request inspection/certified extract of the Society Nomination Register to confirm valid, dated nomination recorded prior to member’s death.',
  }),
  Object.freeze({
    id: 'soc-prescribed-application-form',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'application_and_indemnity',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
    ]),
    label: 'Fill prescribed Membership/Transmission Application Form (e.g., MH Appendix-15/16/17 or State RCS equivalent) with [FILL OFFLINE] personal details.',
  }),
  Object.freeze({
    id: 'soc-succession-or-coheir-noc',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'nomination_or_heir_basis',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Assemble succession proof: Legal Heir Certificate / Succession Certificate / Probate / Letters of Administration, and co-heir NOCs or registered Release Deed (if uncontested).',
  }),
  Object.freeze({
    id: 'soc-indemnity-affidavit',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'application_and_indemnity',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
    ]),
    label: 'Execute prescribed Indemnity Bond & Undertaking on applicable non-judicial stamp paper indemnifying the society against future rival claims.',
  }),
  Object.freeze({
    id: 'soc-dues-and-receipt',
    scope: CHECKLIST_SCOPES.SOCIETY,
    stage: 'submission_and_acknowledgement',
    requiredInScenarios: Object.freeze([
      TRANSMISSION_SCENARIOS.VALID_NOMINATION,
      TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
      TRANSMISSION_SCENARIOS.WILL_OR_PROBATE,
      TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE,
    ]),
    label: 'Clear verified society maintenance dues (while verifying no unlawful transfer premium is demanded) and obtain dated inward acknowledgement receipt from the Secretary.',
  }),
]);

export const REGISTRAR_ESCALATION_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'reg-written-society-proof',
    scope: CHECKLIST_SCOPES.REGISTRAR,
    stage: 'escalation_prerequisites',
    label: 'Copy of complete society submission packet along with stamped inward acknowledgement or India Post speed-post tracking delivery proof.',
  }),
  Object.freeze({
    id: 'reg-timeline-or-refusal-record',
    scope: CHECKLIST_SCOPES.REGISTRAR,
    stage: 'escalation_prerequisites',
    label: 'Copy of Society Managing Committee refusal letter, illegal fee demand notice, or proof that statutory decision period (30–90 days) expired without decision.',
  }),
  Object.freeze({
    id: 'reg-nomination-and-share-extracts',
    scope: CHECKLIST_SCOPES.REGISTRAR,
    stage: 'statutory_evidence',
    label: 'Copies of Share Certificate, Death Certificate, Society Bye-Laws copy, and Nomination Register extract (or written request showing society withheld inspection).',
  }),
  Object.freeze({
    id: 'reg-succession-court-docs',
    scope: CHECKLIST_SCOPES.REGISTRAR,
    stage: 'statutory_evidence',
    label: 'Copies of Legal Heir Certificate, Probate, Succession Certificate, or pending Civil/Testamentary Court case status (if inheritance is contested).',
  }),
  Object.freeze({
    id: 'reg-appeal-or-dispute-petition',
    scope: CHECKLIST_SCOPES.REGISTRAR,
    stage: 'filing_with_authority',
    label: 'Draft formal Statutory Appeal / Complaint / Dispute Petition to Deputy/Assistant Registrar (RCS) or CRCS with index of dates and prescribed fee challan.',
  }),
]);

const PROHIBITED_KEY_FRAGMENTS = Object.freeze([
  'aadhaar',
  'aadhar',
  'pan',
  'ifsc',
  'bankaccount',
  'accountnumber',
  'password',
  'otp',
  'biometric',
  'phone',
  'mobile',
  'email',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-AADHAAR]' },
  { regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g, replacement: '[REDACTED-PAN]' },
  { regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g, replacement: '[REDACTED-IFSC]' },
  { regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, replacement: '[REDACTED-EMAIL]' },
]);

/**
 * Checks whether arbitrary text contains sensitive PII patterns.
 */
export function containsSensitivePII(text = '') {
  if (typeof text !== 'string' || !text.trim()) return false;
  return SENSITIVE_TEXT_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

/**
 * Redacts Aadhaar, PAN, IFSC, phone numbers, and email addresses from text.
 */
export function redactSensitiveText(text = '') {
  if (typeof text !== 'string') return '';
  let result = text;
  for (const { regex, replacement } of SENSITIVE_TEXT_PATTERNS) {
    regex.lastIndex = 0;
    result = result.replace(regex, replacement);
  }
  return result.trim();
}

/**
 * Recursively rejects payloads containing prohibited PII keys.
 */
export function assertNoProhibitedPiiKeys(value) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) assertNoProhibitedPiiKeys(item);
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    const normalized = key.toLowerCase();
    if (PROHIBITED_KEY_FRAGMENTS.some((frag) => normalized.includes(frag))) {
      throw new Error(`Prohibited PII field "${key}" is not allowed in local tracker payloads.`);
    }
    assertNoProhibitedPiiKeys(nested);
  }
}

/**
 * Evaluates whether an official source verification date is fresh or stale.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const parsed = Date.parse(String(lastVerifiedDate || ''));
  if (Number.isNaN(parsed)) {
    return {
      valid: false,
      stale: true,
      ageDays: null,
      maxAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }
  const ageDays = Math.max(0, Math.floor((referenceDate.getTime() - parsed) / (1000 * 60 * 60 * 24)));
  return {
    valid: true,
    stale: ageDays > MAX_SOURCE_AGE_DAYS,
    ageDays,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
  };
}

/**
 * Resolves a state or governance input into one of the supported jurisdiction keys.
 */
export function resolveJurisdiction(jurisdictionInput = '') {
  const raw = typeof jurisdictionInput === 'string' ? jurisdictionInput.trim().toLowerCase() : '';
  if (!raw) return JURISDICTIONS.MAHARASHTRA;
  if (raw === 'mh' || raw.includes('maharashtra')) return JURISDICTIONS.MAHARASHTRA;
  if (raw === 'dl' || raw.includes('delhi')) return JURISDICTIONS.DELHI;
  if (raw === 'wb' || raw.includes('west bengal') || raw.includes('west_bengal')) {
    return JURISDICTIONS.WEST_BENGAL;
  }
  if (raw === 'ka' || raw.includes('karnataka')) return JURISDICTIONS.KARNATAKA;
  if (raw.includes('multi') || raw.includes('crcs') || raw === 'national') {
    return JURISDICTIONS.MULTI_STATE;
  }
  if (raw.includes('aoa') || raw.includes('apartment') || raw.includes('rwa')) {
    return JURISDICTIONS.APARTMENT_OWNERSHIP_AOA;
  }
  return JURISDICTIONS.OTHER_STATE;
}

/**
 * Explains the nominee vs. legal-heir distinction under state-specific cooperative law.
 */
export function getNomineeVsLegalHeirExplainer(jurisdictionInput = '') {
  const jurisdiction = resolveJurisdiction(jurisdictionInput);
  const profile = STATE_LEGAL_PROFILES[jurisdiction] || STATE_LEGAL_PROFILES[JURISDICTIONS.OTHER_STATE];
  const forms = OFFICIAL_FORM_LINKS.filter(
    (f) => f.jurisdiction === jurisdiction || f.jurisdiction === JURISDICTIONS.OTHER_STATE
  );

  return {
    issueNumber: ISSUE_3373_METADATA.issueNumber,
    jurisdiction,
    profile,
    comparisonMatrix: NOMINEE_VS_LEGAL_HEIR_MATRIX,
    officialForms: forms,
    titleAndInheritanceDisclaimer: TITLE_AND_INHERITANCE_DISCLAIMER,
    scopeBoundaryNotice: SCOPE_BOUNDARY_NOTICE,
    membershipTransferSettlesTitleOrInheritance: false,
  };
}

/**
 * Returns Society-level and Registrar-level document checklists tailored to scenario and state.
 */
export function getDocumentChecklists({
  jurisdiction = JURISDICTIONS.MAHARASHTRA,
  scenario = TRANSMISSION_SCENARIOS.VALID_NOMINATION,
} = {}) {
  const resolvedJurisdiction = resolveJurisdiction(jurisdiction);
  const validScenario = Object.values(TRANSMISSION_SCENARIOS).includes(scenario)
    ? scenario
    : TRANSMISSION_SCENARIOS.VALID_NOMINATION;
  const profile =
    STATE_LEGAL_PROFILES[resolvedJurisdiction] || STATE_LEGAL_PROFILES[JURISDICTIONS.OTHER_STATE];

  const societyChecklist = SOCIETY_DOCUMENT_CHECKLIST.filter((item) =>
    item.requiredInScenarios.includes(validScenario)
  );

  return {
    jurisdiction: resolvedJurisdiction,
    stateLabel: profile.stateLabel,
    scenario: validScenario,
    societyChecklist,
    registrarChecklist: REGISTRAR_ESCALATION_CHECKLIST,
    applicableForms: OFFICIAL_FORM_LINKS.filter(
      (f) => f.jurisdiction === resolvedJurisdiction || f.jurisdiction === JURISDICTIONS.OTHER_STATE
    ),
    privacyNotice: PRIVACY_NOTICE,
    titleAndInheritanceDisclaimer: TITLE_AND_INHERITANCE_DISCLAIMER,
  };
}

/**
 * Evaluates a family's nomination/transmission situation and recommends procedural & dispute routes.
 */
export function evaluateNominationTransferScenario(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Scenario input must be a non-null object.');
  }
  assertNoProhibitedPiiKeys(input);

  const jurisdiction = resolveJurisdiction(input.jurisdiction || input.state || '');
  const profile = STATE_LEGAL_PROFILES[jurisdiction] || STATE_LEGAL_PROFILES[JURISDICTIONS.OTHER_STATE];

  const hasValidNomination = Boolean(input.hasValidNomination);
  const hasRegisteredWillOrProbate = Boolean(input.hasRegisteredWillOrProbate);
  const coHeirsDisputeInheritance = Boolean(input.coHeirsDisputeInheritance);
  const societyRefusingOrDelaying = Boolean(input.societyRefusingOrDelaying);
  const societyDemandingIllegalPremium = Boolean(input.societyDemandingIllegalPremium);

  let scenario = TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE;
  if (coHeirsDisputeInheritance) {
    scenario = TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE;
  } else if (hasValidNomination) {
    scenario = TRANSMISSION_SCENARIOS.VALID_NOMINATION;
  } else if (hasRegisteredWillOrProbate) {
    scenario = TRANSMISSION_SCENARIOS.WILL_OR_PROBATE;
  }

  const recommendedRoutes = [];
  if (jurisdiction === JURISDICTIONS.APARTMENT_OWNERSHIP_AOA) {
    recommendedRoutes.push({
      priority: 1,
      routeId: 'aoa-non-cooperative-boundary',
      title: 'Follow Apartment Ownership Act / Sub-Registrar Succession Process (Not Cooperative RCS)',
      detail: profile.nomineeVsHeirRule,
      officialUrl: profile.officialPortalUrl,
    });
  } else {
    if (societyRefusingOrDelaying || societyDemandingIllegalPremium) {
      recommendedRoutes.push(DISPUTE_RESOLUTION_ROUTES[0]);
      recommendedRoutes.push(DISPUTE_RESOLUTION_ROUTES[1]);
    }
    if (coHeirsDisputeInheritance) {
      recommendedRoutes.push(DISPUTE_RESOLUTION_ROUTES[2]);
    }
    recommendedRoutes.push(DISPUTE_RESOLUTION_ROUTES[3]);
  }

  const guidanceNotes = [];
  if (hasValidNomination && profile.provisionalMembershipApplicable) {
    guidanceNotes.push(
      'In Maharashtra Cooperative Housing Societies (Sec. 154B-13), a valid nominee is admitted as a provisional member pending final succession/heirship transfer.'
    );
  } else if (hasValidNomination) {
    guidanceNotes.push(
      `Under ${profile.stateLabel} cooperative law, the society transmits share/interest to the valid nominee for administrative continuity, subject to lawful heirs’ underlying succession rights.`
    );
  } else {
    guidanceNotes.push(
      'Because no valid nomination is on record, the family should submit Legal Heir / Succession Certificate / Probate / Letters of Administration or uncontested co-heir release documents per bye-laws.'
    );
  }

  if (societyDemandingIllegalPremium) {
    guidanceNotes.push(
      'Transmission of membership upon death among family/nominee/legal heirs is distinct from commercial sale transfer; demand written bye-law/circular authority for any fee exceeding notified nominal charges and escalate to RCS if overcharged.'
    );
  }

  if (coHeirsDisputeInheritance) {
    guidanceNotes.push(
      'Even if the society transfers membership or provisional membership to one nominee, inheritance and title disputes must be resolved before a Civil/Probate Court.'
    );
  }

  return {
    issueNumber: ISSUE_3373_METADATA.issueNumber,
    jurisdiction,
    stateLabel: profile.stateLabel,
    scenario,
    provisionalMembershipApplicable: profile.provisionalMembershipApplicable,
    membershipTransferSettlesTitleOrInheritance: false,
    nomineeIsAbsoluteOwner: false,
    profile,
    guidanceNotes,
    recommendedRoutes,
    checklists: getDocumentChecklists({ jurisdiction, scenario }),
    titleAndInheritanceDisclaimer: TITLE_AND_INHERITANCE_DISCLAIMER,
    privacyNotice: PRIVACY_NOTICE,
  };
}

/**
 * Resolves browser storage or injected storage adapter safely.
 */
function resolveStorage(storage) {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Creates and optionally persists a privacy-safe local-only checklist tracker.
 */
export function createLocalTransferTracker(
  {
    jurisdiction = JURISDICTIONS.MAHARASHTRA,
    scenario = TRANSMISSION_SCENARIOS.VALID_NOMINATION,
    societyLabel = '[FILL OFFLINE: Cooperative Society Name]',
  } = {},
  storage = null
) {
  if (containsSensitivePII(societyLabel)) {
    throw new Error('Sensitive PII is not allowed in societyLabel. Use [FILL OFFLINE] placeholders.');
  }

  const checklists = getDocumentChecklists({ jurisdiction, scenario });
  const allItems = [...checklists.societyChecklist, ...checklists.registrarChecklist];
  const itemStates = {};
  for (const item of allItems) {
    itemStates[item.id] = false;
  }

  const now = new Date().toISOString();
  const tracker = {
    issueNumber: ISSUE_3373_METADATA.issueNumber,
    jurisdiction: checklists.jurisdiction,
    scenario: checklists.scenario,
    societyLabel: redactSensitiveText(societyLabel) || '[FILL OFFLINE: Cooperative Society Name]',
    status: TRACKER_STATUSES.GATHERING_RECORDS,
    itemStates,
    notes: [],
    createdAt: now,
    updatedAt: now,
    localOnly: true,
    remoteUploadEnabled: false,
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(tracker));
  }
  return tracker;
}

/**
 * Reads saved local tracker state safely.
 */
export function readSavedTransferTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return null;
  const raw = targetStorage.getItem(LOCAL_TRACKER_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    assertNoProhibitedPiiKeys(parsed);
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Toggles a society or registrar checklist item inside the local tracker.
 */
export function toggleTransferChecklistItem(tracker, itemId, completed, storage = null) {
  if (!tracker || typeof tracker !== 'object') {
    throw new Error('A valid local tracker object is required.');
  }
  if (!itemId || !Object.prototype.hasOwnProperty.call(tracker.itemStates || {}, itemId)) {
    throw new Error(`Unknown checklist item "${itemId}".`);
  }

  const updated = {
    ...tracker,
    itemStates: {
      ...tracker.itemStates,
      [itemId]: Boolean(completed),
    },
    updatedAt: new Date().toISOString(),
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Adds a timestamped, PII-screened status note to the local tracker.
 */
export function addTransferStatusNote(
  tracker,
  { noteText = '', status = tracker?.status || TRACKER_STATUSES.GATHERING_RECORDS } = {},
  storage = null
) {
  if (!tracker || typeof tracker !== 'object') {
    throw new Error('A valid local tracker object is required.');
  }
  if (typeof noteText !== 'string' || !noteText.trim()) {
    throw new Error('noteText is required.');
  }
  if (containsSensitivePII(noteText)) {
    throw new Error('Note rejected because it contains sensitive PII (Aadhaar/PAN/IFSC/phone/email).');
  }
  if (!Object.values(TRACKER_STATUSES).includes(status)) {
    throw new Error(`Invalid tracker status "${status}".`);
  }

  const cleanText = redactSensitiveText(noteText).slice(0, MAX_NOTES_LENGTH);
  const existingNotes = Array.isArray(tracker.notes) ? tracker.notes : [];
  if (existingNotes.length >= MAX_STATUS_NOTES) {
    throw new Error(`Maximum limit of ${MAX_STATUS_NOTES} status notes reached.`);
  }

  const now = new Date().toISOString();
  const updated = {
    ...tracker,
    status,
    notes: [
      ...existingNotes,
      {
        id: `note-${existingNotes.length + 1}`,
        status,
        text: cleanText,
        createdAt: now,
      },
    ],
    updatedAt: now,
  };

  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Clears the locally stored tracker.
 */
export function clearSavedTransferTracker(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.removeItem(LOCAL_TRACKER_STORAGE_KEY);
  }
}

/**
 * Generates an XSS-safe printable HTML family packet with [FILL OFFLINE] placeholders.
 */
export function buildPrintableTransferSummaryHtml(tracker = {}) {
  const jurisdiction = resolveJurisdiction(tracker.jurisdiction || JURISDICTIONS.MAHARASHTRA);
  const scenario = tracker.scenario || TRANSMISSION_SCENARIOS.VALID_NOMINATION;
  const checklists = getDocumentChecklists({ jurisdiction, scenario });
  const profile = STATE_LEGAL_PROFILES[jurisdiction] || STATE_LEGAL_PROFILES[JURISDICTIONS.OTHER_STATE];
  const itemStates = tracker.itemStates && typeof tracker.itemStates === 'object' ? tracker.itemStates : {};
  const societyLabel = redactSensitiveText(tracker.societyLabel || '[FILL OFFLINE: Cooperative Society Name]');

  const renderRows = (items) =>
    items
      .map((item) => {
        const checked = itemStates[item.id] ? '[DONE]' : '[PENDING]';
        return `<li><strong>${escapeHtml(checked)}</strong> ${escapeHtml(item.label)}</li>`;
      })
      .join('');

  const notesHtml = Array.isArray(tracker.notes) && tracker.notes.length
    ? `<ul>${tracker.notes
        .map(
          (n) =>
            `<li><strong>${escapeHtml(n.status)}</strong> (${escapeHtml(n.createdAt)}): ${escapeHtml(
              redactSensitiveText(n.text)
            )}</li>`
        )
        .join('')}</ul>`
    : '<p>No status notes recorded yet.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3373_METADATA.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.5; max-width: 820px; margin: 24px auto; padding: 0 16px; color: #111827; }
    .notice { border: 1px solid #d97706; background: #fffbeb; padding: 12px; margin: 12px 0; border-radius: 6px; }
    .offline-box { border: 1px dashed #6b7280; padding: 12px; margin: 12px 0; }
    h1, h2 { color: #0f172a; }
  </style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3373_METADATA.title)}</h1>
  <p><strong>Jurisdiction:</strong> ${escapeHtml(profile.stateLabel)} | <strong>Statute:</strong> ${escapeHtml(profile.statute)}</p>
  <p><strong>Society Label:</strong> ${escapeHtml(societyLabel)} | <strong>Current Status:</strong> ${escapeHtml(
    tracker.status || TRACKER_STATUSES.GATHERING_RECORDS
  )}</p>

  <div class="notice">
    <strong>Title &amp; Inheritance Disclaimer:</strong> ${escapeHtml(TITLE_AND_INHERITANCE_DISCLAIMER)}
  </div>
  <div class="notice">
    <strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_NOTICE)}
  </div>

  <div class="offline-box">
    <h2>Offline Family &amp; Membership Details (Complete on Paper Only)</h2>
    <p>Deceased Member Name: [FILL OFFLINE]</p>
    <p>Share Certificate / Folio No.: [FILL OFFLINE]</p>
    <p>Flat / Unit / Membership No.: [FILL OFFLINE]</p>
    <p>Applicant / Nominee / Legal Heir Name &amp; Relationship: [FILL OFFLINE]</p>
    <p>Date of Death &amp; Death Certificate Reg. No.: [FILL OFFLINE]</p>
  </div>

  <h2>State-Specific Nominee vs. Legal Heir Rule</h2>
  <p>${escapeHtml(profile.nomineeVsHeirRule)}</p>

  <h2>Society-Level Document Checklist</h2>
  <ul>${renderRows(checklists.societyChecklist)}</ul>

  <h2>Registrar-Level Escalation Document Checklist</h2>
  <ul>${renderRows(checklists.registrarChecklist)}</ul>

  <h2>Official Forms &amp; Portals</h2>
  <ul>
    ${checklists.applicableForms
      .map(
        (f) =>
          `<li><strong>${escapeHtml(f.formName)}</strong> — ${escapeHtml(f.portalLabel)} (${escapeHtml(
            f.officialUrl
          )}): ${escapeHtml(f.purpose)}</li>`
      )
      .join('')}
  </ul>

  <h2>Local Status Notes</h2>
  ${notesHtml}
</body>
</html>`;
}

/**
 * Returns the complete overview object for Issue #3373.
 */
export function getNominationTransferGuideOverview(jurisdictionInput = JURISDICTIONS.MAHARASHTRA) {
  const explainer = getNomineeVsLegalHeirExplainer(jurisdictionInput);
  return {
    metadata: ISSUE_3373_METADATA,
    titleAndInheritanceDisclaimer: TITLE_AND_INHERITANCE_DISCLAIMER,
    privacyNotice: PRIVACY_NOTICE,
    scopeBoundaryNotice: SCOPE_BOUNDARY_NOTICE,
    explainer,
    stateProfiles: STATE_LEGAL_PROFILES,
    officialSources: OFFICIAL_SOURCES,
    officialFormLinks: OFFICIAL_FORM_LINKS,
    disputeResolutionRoutes: DISPUTE_RESOLUTION_ROUTES,
    societyChecklist: SOCIETY_DOCUMENT_CHECKLIST,
    registrarChecklist: REGISTRAR_ESCALATION_CHECKLIST,
  };
}
