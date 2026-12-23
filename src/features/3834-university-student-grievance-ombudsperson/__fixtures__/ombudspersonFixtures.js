/**
 * Official and boundary-case fixtures for Issue #3834:
 * Public University Student Grievance Ombudsperson Escalation Tracker.
 *
 * Includes:
 *  - Verified Central & State higher-education grievance authorities and pathways
 *    (UGC Regulations 2023 SGRC + Ombudsperson, UGC e-Samadhaan, Fee Refund & Original
 *    Certificate Retention, CPGRAMS Central Universities, Anti-Ragging Helpline,
 *    Maharashtra, Delhi, Uttar Pradesh, West Bengal, Tamil Nadu)
 *  - Explicit boundary records:
 *    - changed / superseded circular (`corrects`)
 *    - expired academic-year notice (`effectiveTo` in past)
 *    - stale verification (`verifiedAt` > 90 days old)
 *    - broken portal link (`linkStatus: 'broken'`)
 *    - missing institutional contact data (`dataStatus: 'missing'`)
 *    - unavailable state portal (`dataStatus: 'unavailable'`)
 *    - conflicting Central vs State / University rules (`dataStatus: 'conflicting'`)
 *    - duplicate record boundary fixtures (`BOUNDARY_TEST_FIXTURES.duplicateAuthorities`)
 *    - privacy-suppressed (<5) vs visible (>=5) report seed items
 *    - immutable auditable correction history seed entries
 */

export const FIXTURE_REFERENCE_NOW = Date.parse('2026-12-23T12:00:00Z');

const src = (sourceTitle, issuingAuthority, sourceUrl, publishedAt, verifiedAt, extra = {}) => ({
  sourceTitle,
  issuingAuthority,
  sourceUrl,
  publishedAt,
  verifiedAt,
  linkStatus: 'active',
  freshnessDays: 90,
  ...extra,
});

export const STUDENT_GRIEVANCE_AUTHORITIES = Object.freeze([
  {
    id: 'ugc-sgrc-ombudsperson-2023',
    authorityId: 'ugc-sgrc-ombudsperson-2023',
    authorityName: 'University Grants Commission (UGC) — SGRC & University Ombudsperson Framework',
    authorityLevel: 'central_regulator',
    serviceCategory: 'sgrc_institution_grievance',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    applicableStatute: 'UGC (Redressal of Grievances of Students) Regulations, 2023',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 2,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC (Redressal of Grievances of Students) Regulations, 2023',
      'University Grants Commission, Govt. of India',
      'https://www.ugc.gov.in/',
      '2023-04-11',
      '2026-12-20T10:00:00Z'
    ),
    rules: [
      {
        label: 'Every Higher Educational Institution must constitute a Student Grievance Redressal Committee (SGRC) including a Chairperson, faculty members, and a student representative (Regulation 5).',
        source: src(
          'UGC Redressal of Grievances Regulations 2023 — Reg. 5 (SGRC)',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2023-04-11',
          '2026-12-20T10:00:00Z'
        ),
      },
      {
        label: 'Every University must appoint one or more Ombudspersons (Lokpal) to hear appeals from aggrieved students dissatisfied with SGRC decisions or institutional non-redressal (Regulation 6 & 7).',
        source: src(
          'UGC Redressal of Grievances Regulations 2023 — Reg. 6 & 7 (Ombudsperson)',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2023-04-11',
          '2026-12-20T10:00:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 statutory filing fee for submitting a grievance to SGRC or preferring an appeal to the University Ombudsperson under UGC Regulations, 2023 (confirm university notification for copy charges if any).',
        source: src(
          'UGC Redressal of Grievances Regulations 2023 — Procedure & Fee Norms',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2023-04-11',
          '2026-12-20T10:00:00Z'
        ),
      },
    ],
    statuses: [
      {
        label: 'Statutory reference guidance: SGRC sends its report with recommendations within 15 working days; Ombudsperson endeavours to resolve appeals within 30 days. Actual turnaround is NOT guaranteed.',
        source: src(
          'UGC Redressal of Grievances Regulations 2023 — Timeline Guidance',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2023-04-11',
          '2026-12-20T10:00:00Z'
        ),
      },
    ],
    procedures: [
      {
        label: 'Submit grievance in writing or on the institution portal to the SGRC, collect a dated diary/acknowledgement number, and appeal to the Ombudsperson within 15 days of decision or expiry of SGRC window.',
        source: src(
          'UGC Redressal of Grievances Regulations 2023 — Reg. 7 Appeal Route',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2023-04-11',
          '2026-12-20T10:00:00Z'
        ),
      },
    ],
  },
  {
    id: 'ugc-esamadhaan-regulator',
    authorityId: 'ugc-esamadhaan-regulator',
    authorityName: 'UGC e-Samadhaan — National Higher Education Grievance Escalation Portal',
    authorityLevel: 'central_regulator',
    serviceCategory: 'regulator_escalation',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    applicableStatute: 'UGC e-Samadhaan Centralised Portal & Public Self-Disclosure Mandate',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 2,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC e-Samadhaan Online Student Grievance Redressal Portal',
      'University Grants Commission',
      'https://samadhaan.ugc.ac.in/',
      '2026-04-01',
      '2026-12-20T10:30:00Z'
    ),
    rules: [
      {
        label: 'Serves as UGC’s single-window regulatory portal when an institution fails to constitute an SGRC, lacks a functional Ombudsperson, or leaves grievances unaddressed.',
        source: src(
          'UGC e-Samadhaan Mandate & Coverage',
          'University Grants Commission',
          'https://samadhaan.ugc.ac.in/',
          '2026-04-01',
          '2026-12-20T10:30:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 online registration fee on UGC e-Samadhaan.',
        source: src(
          'UGC e-Samadhaan Portal Terms',
          'University Grants Commission',
          'https://samadhaan.ugc.ac.in/',
          '2026-04-01',
          '2026-12-20T10:30:00Z'
        ),
      },
    ],
    statuses: [
      {
        label: 'Active national regulator portal; check live portal availability and university AISHE/list mapping before escalating.',
        source: src(
          'UGC e-Samadhaan Portal Status',
          'University Grants Commission',
          'https://samadhaan.ugc.ac.in/',
          '2026-04-01',
          '2026-12-20T10:30:00Z'
        ),
      },
    ],
    procedures: [
      {
        label: 'Select stakeholder category (Student), attach your factual chronology and masked SGRC/Ombudsperson acknowledgement reference, and note the e-Samadhaan docket number.',
        source: src(
          'UGC e-Samadhaan Student Filing Steps',
          'University Grants Commission',
          'https://samadhaan.ugc.ac.in/',
          '2026-04-01',
          '2026-12-20T10:30:00Z'
        ),
      },
    ],
  },
  {
    id: 'ugc-fee-refund-2025-superseded',
    authorityId: 'ugc-fee-refund-policy',
    authorityName: 'UGC Fee Refund Policy Circular (2025-26 — Superseded)',
    authorityLevel: 'central_regulator',
    serviceCategory: 'fee_refund_document_return',
    institutionTypes: ['central_university', 'state_public_university', 'deemed_university', 'affiliated_public_college'],
    applicableStatute: 'UGC Fee Refund Circular (Academic Session 2025-26)',
    dataStatus: 'supported',
    schemeYear: '2025-26',
    effectiveFrom: '2025-06-01',
    effectiveTo: '2026-05-31',
    revision: 1,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Fee Refund Policy Notification (2025-26)',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2025-06-12',
      '2025-07-01T10:00:00Z'
    ),
    rules: [
      {
        label: 'Historical 2025-26 refund window circular — replaced by 2026-27 Fee Refund circular.',
        source: src('UGC Fee Refund Policy 2025-26', 'University Grants Commission', 'https://www.ugc.gov.in/', '2025-06-12', '2025-07-01T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: '2025-26 schedule superseded; verify 2026-27 circular for current cut-off dates.',
        source: src('UGC Fee Refund Policy 2025-26', 'University Grants Commission', 'https://www.ugc.gov.in/', '2025-06-12', '2025-07-01T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Superseded by 2026-27 UGC Fee Refund Circular.',
        source: src('UGC Fee Refund Policy 2025-26', 'University Grants Commission', 'https://www.ugc.gov.in/', '2025-06-12', '2025-07-01T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Do not rely on 2025-26 cut-off dates for 2026-27 withdrawals.',
        source: src('UGC Fee Refund Policy 2025-26', 'University Grants Commission', 'https://www.ugc.gov.in/', '2025-06-12', '2025-07-01T10:00:00Z'),
      },
    ],
  },
  {
    id: 'ugc-fee-refund-2026-current',
    authorityId: 'ugc-fee-refund-policy',
    authorityName: 'UGC Fee Refund & Original Certificate Protection Policy (2026-27)',
    authorityLevel: 'central_regulator',
    serviceCategory: 'fee_refund_document_return',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    applicableStatute: 'UGC Fee Refund Circular 2026-27 & UGC Notification on Retention of Original Certificates',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-06-01',
    effectiveTo: null,
    revision: 2,
    corrects: 'ugc-fee-refund-2025-superseded',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Fee Refund Policy 2026-27 & Original Certificate Return Circular',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2026-06-15',
      '2026-12-19T11:00:00Z'
    ),
    rules: [
      {
        label: 'Higher Educational Institutions cannot retain original school/degree certificates in custody at admission; verification must happen via self-attested copies with originals returned after verification.',
        source: src(
          'UGC Guidelines on Return of Original Certificates',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-06-15',
          '2026-12-19T11:00:00Z'
        ),
      },
      {
        label: 'Updated 2026-27 circular supersedes 2025-26 dates: fee refund slabs depend on formal withdrawal date relative to notified cut-off date; verify exact academic-year notice on ugc.gov.in.',
        source: src(
          'UGC Fee Refund Policy 2026-27 Circular',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-06-15',
          '2026-12-19T11:00:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Processing deduction caps (if any) are governed strictly by the active UGC/AICTE academic-year circular; grievance filing is Rs. 0.',
        source: src(
          'UGC Fee Refund Processing Caps 2026-27',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-06-15',
          '2026-12-19T11:00:00Z'
        ),
      },
    ],
    statuses: [
      {
        label: 'Active 2026-27 updated notice superseding the 2025-26 circular. Refund eligibility is NEVER automatically guaranteed; check institution withdrawal logs.',
        source: src(
          'UGC Fee Refund Circular 2026-27 Status',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-06-15',
          '2026-12-19T11:00:00Z'
        ),
      },
    ],
    procedures: [
      {
        label: 'Submit dated withdrawal/certificate-return application to Admissions/Registrar, keep stamped receipt + masked fee receipt, escalate via SGRC -> Ombudsperson -> UGC e-Samadhaan if withheld.',
        source: src(
          'UGC Fee Refund & Certificate Return Escalation Procedure',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-06-15',
          '2026-12-19T11:00:00Z'
        ),
      },
    ],
  },
  {
    id: 'ugc-fee-refund-2024-expired',
    authorityId: 'ugc-fee-refund-2024-expired',
    authorityName: 'UGC Fee Refund Circular (2024-25 — Expired Window)',
    authorityLevel: 'central_regulator',
    serviceCategory: 'fee_refund_document_return',
    institutionTypes: ['central_university', 'state_public_university'],
    applicableStatute: 'UGC Fee Refund Circular (Academic Session 2024-25)',
    dataStatus: 'supported',
    schemeYear: '2024-25',
    effectiveFrom: '2024-06-01',
    effectiveTo: '2025-05-31',
    revision: 1,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Fee Refund Notification 2024-25 (Archived)',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2024-06-12',
      '2024-07-01T10:00:00Z'
    ),
    rules: [
      {
        label: 'Expired 2024-25 fee refund window; archived for historical comparison only.',
        source: src('UGC Fee Refund 2024-25', 'University Grants Commission', 'https://www.ugc.gov.in/', '2024-06-12', '2024-07-01T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Expired academic-year fee schedule (2024-25).',
        source: src('UGC Fee Refund 2024-25', 'University Grants Commission', 'https://www.ugc.gov.in/', '2024-06-12', '2024-07-01T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Expired window (ended 2025-05-31).',
        source: src('UGC Fee Refund 2024-25', 'University Grants Commission', 'https://www.ugc.gov.in/', '2024-06-12', '2024-07-01T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Check the active 2026-27 academic-year notification instead of expired circulars.',
        source: src('UGC Fee Refund 2024-25', 'University Grants Commission', 'https://www.ugc.gov.in/', '2024-06-12', '2024-07-01T10:00:00Z'),
      },
    ],
  },
  {
    id: 'cpgrams-central-universities-conflicting',
    authorityId: 'cpgrams-central-universities-conflicting',
    authorityName: 'CPGRAMS — Ministry of Education (Central Universities vs. State Jurisdiction Rule Conflict)',
    authorityLevel: 'central_regulator',
    serviceCategory: 'regulator_escalation',
    institutionTypes: ['central_university', 'state_public_university', 'state_private_university'],
    applicableStatute: 'DARPG CPGRAMS Portal & Department of Higher Education Mandate',
    dataStatus: 'conflicting',
    conflictSummary:
      'Jurisdiction rule conflict: CPGRAMS accepts Central University / Central Higher Education complaints under Ministry of Education, whereas State Public/Private University disputes generally require University Ombudsperson, State Higher Education Department, and UGC e-Samadhaan.',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'CPGRAMS Central Public Grievance Portal — Higher Education Exclusions & Routing',
      'Department of Administrative Reforms & Public Grievances (DARPG)',
      'https://pgportal.gov.in/',
      '2026-04-01',
      '2026-12-18T09:15:00Z'
    ),
    rules: [
      {
        label: 'Central Universities & CFTIs (IITs/NITs/IIITs) fall under Department of Higher Education (MoE) on CPGRAMS; sub-judice or purely state-autonomous academic evaluation matters may be returned as non-maintainable.',
        source: src(
          'CPGRAMS FAQ & Department of Higher Education Scope',
          'DARPG / Ministry of Education',
          'https://pgportal.gov.in/',
          '2026-04-01',
          '2026-12-18T09:15:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 on CPGRAMS (pgportal.gov.in).',
        source: src('CPGRAMS Portal Guidelines', 'DARPG', 'https://pgportal.gov.in/', '2026-04-01', '2026-12-18T09:15:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Conflicting portal scope across Central vs State Universities — confirm whether your university is established by Central Act or State Act before choosing CPGRAMS vs State HED.',
        source: src('Ministry of Education University Classification', 'Ministry of Education', 'https://www.education.gov.in/', '2026-04-01', '2026-12-18T09:15:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Use SGRC & University Ombudsperson first; escalate via CPGRAMS (for Central Institutions) alongside or after checking UGC e-Samadhaan.',
        source: src('CPGRAMS Filing Guidance', 'DARPG', 'https://pgportal.gov.in/', '2026-04-01', '2026-12-18T09:15:00Z'),
      },
    ],
  },
  {
    id: 'ugc-antiragging-safety-route',
    authorityId: 'ugc-antiragging-safety-route',
    authorityName: 'National Anti-Ragging Helpline & Institutional ICC / Safety Route',
    authorityLevel: 'central_regulator',
    serviceCategory: 'campus_safety_harassment_discrimination',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    applicableStatute: 'UGC Anti-Ragging Regulations, 2009 & UGC POSH (HEI) Regulations, 2015',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'National Anti-Ragging Monitoring Portal (1800-180-5522)',
      'University Grants Commission (UGC)',
      'https://www.antiragging.in/',
      '2026-04-01',
      '2026-12-16T09:00:00Z'
    ),
    rules: [
      {
        label: 'Ragging, sexual harassment, and discrimination complaints follow specialized statutory committees (Anti-Ragging Committee, Internal Complaints Committee / ICC, SC-ST / Equal Opportunity Cell) rather than ordinary fee/exam SGRC queues.',
        source: src(
          'UGC Anti-Ragging & POSH Regulations Overview',
          'University Grants Commission',
          'https://www.ugc.gov.in/',
          '2026-04-01',
          '2026-12-16T09:00:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 helpline & statutory committee complaint filing; immediate emergency safety response is via 112.',
        source: src('ERSS 112 & UGC Anti-Ragging Helpline', 'MHA / UGC', 'https://112.gov.in/', '2026-04-01', '2026-12-16T09:00:00Z'),
      },
    ],
    statuses: [
      {
        label: '24x7 National Anti-Ragging Helpline (1800-180-5522) and Emergency 112 active.',
        source: src('National Anti-Ragging Portal', 'UGC', 'https://www.antiragging.in/', '2026-04-01', '2026-12-16T09:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'For immediate physical danger call 112 first. For formal campus safety filings, use Anti-Ragging Helpline / ICC while keeping confidential chronology strictly private.',
        source: src('UGC Safety Reporting Route', 'UGC', 'https://www.antiragging.in/', '2026-04-01', '2026-12-16T09:00:00Z'),
      },
    ],
  },
  {
    id: 'maharashtra-hed-ombudsperson',
    authorityId: 'maharashtra-hed-ombudsperson',
    authorityName: 'Maharashtra Higher & Technical Education / Aaple Sarkar Grievance & University Ombudsperson Route',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'ombudsperson_appeal',
    institutionTypes: ['state_public_university', 'affiliated_public_college', 'state_private_university'],
    applicableStatute: 'Maharashtra Public Universities Act, 2016 (Sec. 56) & UGC Regulations, 2023',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Maharashtra'], districts: [], localBody: '' },
    source: src(
      'Maharashtra Aaple Sarkar Grievance Portal & Higher Education Department',
      'Government of Maharashtra',
      'https://grievances.maharashtra.gov.in/',
      '2026-04-01',
      '2026-12-15T12:00:00Z'
    ),
    rules: [
      {
        label: 'State Public Universities in Maharashtra operate institutional Grievance Cells / SGRC and University-level Grievance Redressal / Ombudsperson under Maharashtra Public Universities Act + UGC 2023 Regulations.',
        source: src(
          'Maharashtra Higher Education Grievance Portal',
          'Government of Maharashtra',
          'https://grievances.maharashtra.gov.in/',
          '2026-04-01',
          '2026-12-15T12:00:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 on Aaple Sarkar Grievance Portal and statutory University Ombudsperson appeals.',
        source: src('Aaple Sarkar Grievance Guidelines', 'Government of Maharashtra', 'https://grievances.maharashtra.gov.in/', '2026-04-01', '2026-12-15T12:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Active state portal; verify university-specific Ombudsperson email/office notice on the affiliating university’s public disclosure page.',
        source: src('Maharashtra Higher & Technical Education Dept', 'Government of Maharashtra', 'https://grievances.maharashtra.gov.in/', '2026-04-01', '2026-12-15T12:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'File with college/department SGRC -> appeal to University Ombudsperson -> escalate unresolved institutional non-compliance to UGC e-Samadhaan and State Higher Education portal.',
        source: src('Maharashtra University Student Grievance Workflow', 'Government of Maharashtra', 'https://grievances.maharashtra.gov.in/', '2026-04-01', '2026-12-15T12:00:00Z'),
      },
    ],
  },
  {
    id: 'delhi-dhe-pgms-grievance',
    authorityId: 'delhi-dhe-pgms-grievance',
    authorityName: 'Delhi Directorate of Higher Education & PGMS Grievance Portal (NCT of Delhi)',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'exam_marksheet_revaluation',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    applicableStatute: 'NCT of Delhi Higher Education Grievance Guidelines & UGC Regulations, 2023',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Delhi'], districts: [], localBody: '' },
    source: src(
      'Delhi Public Grievance Monitoring System (PGMS) & Directorate of Higher Education',
      'Government of NCT of Delhi',
      'https://pgms.delhi.gov.in/',
      '2026-04-01',
      '2026-12-17T11:30:00Z'
    ),
    rules: [
      {
        label: 'For Delhi State Universities (e.g. GGSIPU, DTU, NSUT, AUD) and state-funded colleges, verify the Examination Branch revaluation calendar separately from SGRC/Ombudsperson escalation.',
        source: src(
          'Directorate of Higher Education Delhi',
          'Govt. of NCT of Delhi',
          'https://higheredn.delhi.gov.in/',
          '2026-04-01',
          '2026-12-17T11:30:00Z'
        ),
      },
    ],
    fees: [
      {
        label: 'Exam revaluation/photocopy answer-script fees follow university exam branch circulars; SGRC/Ombudsperson & PGMS grievances carry Rs. 0 fee.',
        source: src('PGMS Delhi Portal Rules', 'Govt. of NCT of Delhi', 'https://pgms.delhi.gov.in/', '2026-04-01', '2026-12-17T11:30:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Active state portal (PGMS Delhi); check Central vs State University status because DU/JNU/Jamia are Central Universities under UGC/CPGRAMS.',
        source: src('PGMS Delhi Status', 'Govt. of NCT of Delhi', 'https://pgms.delhi.gov.in/', '2026-04-01', '2026-12-17T11:30:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Apply within the exam branch revaluation window first (keep fee receipt), then use SGRC -> Ombudsperson -> PGMS / UGC e-Samadhaan for administrative delays.',
        source: src('Delhi DHE Escalation Guidance', 'Govt. of NCT of Delhi', 'https://higheredn.delhi.gov.in/', '2026-04-01', '2026-12-17T11:30:00Z'),
      },
    ],
  },
  {
    id: 'up-jansunwai-higher-education',
    authorityId: 'up-jansunwai-higher-education',
    authorityName: 'Uttar Pradesh IGRS Jansunwai & Higher Education Scholarship/University Grievance Route',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'scholarship_fellowship_delay',
    institutionTypes: ['state_public_university', 'affiliated_public_college', 'state_private_university'],
    applicableStatute: 'UP State Universities Act, 1973 & UP IGRS Jansunwai Grievance Portal',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Uttar Pradesh'], districts: [], localBody: '' },
    source: src(
      'Uttar Pradesh Jansunwai (IGRS) Grievance Portal',
      'Government of Uttar Pradesh',
      'https://jansunwai.up.nic.in/',
      '2026-04-01',
      '2026-12-14T14:00:00Z'
    ),
    rules: [
      {
        label: 'Institute-level scholarship forwarding delays or marksheet discrepancies in UP State Universities must first be documented with the Institute Nodal Officer / SGRC before escalating to the University Ombudsperson or IGRS Jansunwai.',
        source: src('UP Jansunwai Higher Education Routing', 'Government of Uttar Pradesh', 'https://jansunwai.up.nic.in/', '2026-04-01', '2026-12-14T14:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 on Jansunwai portal and University Ombudsperson appeals.',
        source: src('UP Jansunwai Portal Rules', 'Government of Uttar Pradesh', 'https://jansunwai.up.nic.in/', '2026-04-01', '2026-12-14T14:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Active UP State portal; scholarship payment release is never guaranteed and depends on state treasury & institute verification logs.',
        source: src('UP Jansunwai Status', 'Government of Uttar Pradesh', 'https://jansunwai.up.nic.in/', '2026-04-01', '2026-12-14T14:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Record institute verification status screenshot date, file SGRC complaint, track acknowledgement, and escalate to Ombudsperson / Jansunwai / UGC e-Samadhaan.',
        source: src('UP Higher Education Escalation Steps', 'Government of Uttar Pradesh', 'https://jansunwai.up.nic.in/', '2026-04-01', '2026-12-14T14:00:00Z'),
      },
    ],
  },
  {
    id: 'wb-banglar-uchchashiksha-grievance',
    authorityId: 'wb-banglar-uchchashiksha-grievance',
    authorityName: 'West Bengal Higher Education Department (Banglar Uchchashiksha) Student Grievance Route',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'sgrc_institution_grievance',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    applicableStatute: 'West Bengal Higher Education Grievance & Centralized Admission Circulars',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['West Bengal'], districts: [], localBody: '' },
    source: src(
      'Banglar Uchchashiksha — West Bengal Higher Education Portal',
      'Department of Higher Education, Govt. of West Bengal',
      'https://banglaruchchashiksha.wb.gov.in/',
      '2026-04-01',
      '2026-12-12T10:00:00Z'
    ),
    rules: [
      {
        label: 'State-aided colleges and universities in West Bengal route first-tier grievances through college/university SGRC and University Ombudsperson, with state department escalation via Banglar Uchchashiksha.',
        source: src('Banglar Uchchashiksha Portal Notice', 'Govt. of West Bengal', 'https://banglaruchchashiksha.wb.gov.in/', '2026-04-01', '2026-12-12T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 for SGRC, Ombudsperson, and Banglar Uchchashiksha grievance submissions.',
        source: src('Banglar Uchchashiksha Guidelines', 'Govt. of West Bengal', 'https://banglaruchchashiksha.wb.gov.in/', '2026-04-01', '2026-12-12T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Active state higher-education directory; verify college-specific SGRC noticeboard updates.',
        source: src('Banglar Uchchashiksha Status', 'Govt. of West Bengal', 'https://banglaruchchashiksha.wb.gov.in/', '2026-04-01', '2026-12-12T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Submit written representation to Principal/SGRC -> appeal to affiliating University Ombudsperson -> escalate via UGC e-Samadhaan / State HED.',
        source: src('West Bengal Higher Education Grievance Steps', 'Govt. of West Bengal', 'https://banglaruchchashiksha.wb.gov.in/', '2026-04-01', '2026-12-12T10:00:00Z'),
      },
    ],
  },
  {
    id: 'tamilnadu-hed-grievance-route',
    authorityId: 'tamilnadu-hed-grievance-route',
    authorityName: 'Tamil Nadu Higher Education & State University Student Grievance Route',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'ombudsperson_appeal',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    applicableStatute: 'Tamil Nadu Higher Education Guidelines & UGC Regulations, 2023',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Tamil Nadu'], districts: [], localBody: '' },
    source: src(
      'Government of Tamil Nadu — Higher Education Department Portal',
      'Government of Tamil Nadu',
      'https://www.tn.gov.in/',
      '2026-04-01',
      '2026-12-12T10:30:00Z'
    ),
    rules: [
      {
        label: 'Affiliated arts, science, and engineering colleges in Tamil Nadu must display SGRC and affiliating University Ombudsperson details on institutional websites.',
        source: src('Tamil Nadu Higher Education Portal', 'Government of Tamil Nadu', 'https://www.tn.gov.in/', '2026-04-01', '2026-12-12T10:30:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 for SGRC and University Ombudsperson grievance filings.',
        source: src('Tamil Nadu Higher Education Grievance Norms', 'Government of Tamil Nadu', 'https://www.tn.gov.in/', '2026-04-01', '2026-12-12T10:30:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Active state portal; check Anna University / State University specific circular for exam revaluation timelines.',
        source: src('Tamil Nadu Higher Education Portal', 'Government of Tamil Nadu', 'https://www.tn.gov.in/', '2026-04-01', '2026-12-12T10:30:00Z'),
      },
    ],
    procedures: [
      {
        label: 'File with college SGRC -> escalate to affiliating University Ombudsperson -> escalate non-compliance to UGC e-Samadhaan / TN Higher Education.',
        source: src('Tamil Nadu University Escalation Flow', 'Government of Tamil Nadu', 'https://www.tn.gov.in/', '2026-04-01', '2026-12-12T10:30:00Z'),
      },
    ],
  },
  // Boundary fixtures: stale verification (>90 days), broken link, missing SGRC disclosure, unavailable portal
  {
    id: 'karnataka-hed-stale-fixture',
    authorityId: 'karnataka-hed-stale-fixture',
    authorityName: 'Karnataka Department of Collegiate Education Grievance Notice (Stale Check)',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'sgrc_institution_grievance',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    applicableStatute: 'Karnataka State Higher Education Grievance Circular',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Karnataka'], districts: [], localBody: '' },
    source: src(
      'Karnataka Department of Collegiate & Technical Education',
      'Government of Karnataka',
      'https://dce.karnataka.gov.in/',
      '2026-04-01',
      '2026-06-01T10:00:00Z',
      { freshnessDays: 90 }
    ),
    rules: [
      {
        label: 'Verification timestamp is older than 90 days; confirm active university Ombudsperson details on the official portal before submitting.',
        source: src('Karnataka DCE Portal', 'Govt. of Karnataka', 'https://dce.karnataka.gov.in/', '2026-04-01', '2026-06-01T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 statutory grievance filing fee (re-verify current notice).',
        source: src('Karnataka DCE Portal', 'Govt. of Karnataka', 'https://dce.karnataka.gov.in/', '2026-04-01', '2026-06-01T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Stale verification (>90 days old) — requires fresh verification check.',
        source: src('Karnataka DCE Portal', 'Govt. of Karnataka', 'https://dce.karnataka.gov.in/', '2026-04-01', '2026-06-01T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Cross-check Karnataka University Ombudsperson listing and UGC e-Samadhaan before dispatch.',
        source: src('Karnataka DCE Portal', 'Govt. of Karnataka', 'https://dce.karnataka.gov.in/', '2026-04-01', '2026-06-01T10:00:00Z'),
      },
    ],
  },
  {
    id: 'bihar-university-portal-broken-link',
    authorityId: 'bihar-university-portal-broken-link',
    authorityName: 'Bihar Higher Education Grievance Sub-Portal (Broken Link Flag)',
    authorityLevel: 'state_higher_education',
    serviceCategory: 'regulator_escalation',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    applicableStatute: 'Bihar State Universities Grievance Redressal Directory',
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'state', states: ['Bihar'], districts: [], localBody: '' },
    source: src(
      'Bihar Education Department University Grievance Link',
      'Government of Bihar',
      'https://state.bihar.gov.in/educationbihar/',
      '2026-04-01',
      '2026-10-01T10:00:00Z',
      { linkStatus: 'broken' }
    ),
    rules: [
      {
        label: 'Sub-portal URL returned broken/unreachable status during verification; use UGC e-Samadhaan or registered Speed Post to University Registrar / Ombudsperson.',
        source: src('Bihar Education Dept Notice', 'Govt. of Bihar', 'https://state.bihar.gov.in/', '2026-04-01', '2026-10-01T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 statutory grievance filing; Speed Post postal charge applies for physical dispatch.',
        source: src('UGC e-Samadhaan Fallback', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-20T10:30:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Broken link detected — fallback to UGC e-Samadhaan or offline Registrar counter.',
        source: src('Bihar Education Dept Notice', 'Govt. of Bihar', 'https://state.bihar.gov.in/', '2026-04-01', '2026-10-01T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Use UGC e-Samadhaan and retain Speed Post receipt if state university sub-portal is unreachable.',
        source: src('UGC e-Samadhaan Portal', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-20T10:30:00Z'),
      },
    ],
  },
  {
    id: 'private-univ-sgrc-missing-disclosure',
    authorityId: 'private-univ-sgrc-missing-disclosure',
    authorityName: 'State Private University Unconstituted / Missing SGRC Disclosure Fallback',
    authorityLevel: 'institution_sgrc',
    serviceCategory: 'sgrc_institution_grievance',
    institutionTypes: ['state_private_university', 'deemed_university'],
    applicableStatute: 'UGC Public Self-Disclosure & Regulations, 2023 Compliance',
    dataStatus: 'missing',
    unavailableFallback:
      'Institution SGRC/Ombudsperson contact details are missing from public disclosure. Capture dated page snapshot and report non-constituted SGRC directly on UGC e-Samadhaan.',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Public Disclosure & Defaulting University Escalation Route',
      'University Grants Commission',
      'https://samadhaan.ugc.ac.in/',
      '2026-04-01',
      '2026-12-19T09:00:00Z'
    ),
    rules: [
      {
        label: 'Where an institution fails to display or constitute an SGRC/Ombudsperson as required under UGC Regulations, 2023, students can report the structural non-compliance directly to UGC e-Samadhaan.',
        source: src('UGC e-Samadhaan Escalation Rules', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-19T09:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 on UGC e-Samadhaan.',
        source: src('UGC e-Samadhaan', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-19T09:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Missing institutional SGRC data — explicit regulator fallback active.',
        source: src('UGC e-Samadhaan', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-19T09:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Note the date you checked the university website, file written representation with the University Registrar, and open a UGC e-Samadhaan ticket if no SGRC exists.',
        source: src('UGC Public Disclosure Guidance', 'UGC', 'https://www.ugc.gov.in/', '2026-04-01', '2026-12-19T09:00:00Z'),
      },
    ],
  },
]);

export const STUDENT_GRIEVANCE_SERVICES = Object.freeze([
  {
    id: 'sgrc-first-tier-filing',
    title: 'Institution SGRC First-Tier Grievance & Stamped Acknowledgement Pathway',
    authorityId: 'ugc-sgrc-ombudsperson-2023',
    serviceCategory: 'sgrc_institution_grievance',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 2,
    statutoryReferenceDays: 21,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC (Redressal of Grievances of Students) Regulations, 2023 — SGRC Pathway',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2023-04-11',
      '2026-12-20T10:00:00Z'
    ),
    rules: [
      {
        label: 'Covers admission, merit lists, fee refunds, withholding of certificates, hostel/mess facilities, exam evaluation delays, scholarships, and discrimination grievances.',
        source: src('UGC Regulations 2023 — Reg. 3(1)(g)', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 statutory filing fee.',
        source: src('UGC Regulations 2023', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Reference window: 15 working days (~21 calendar days) for SGRC report; NOT a guaranteed institutional turnaround.',
        source: src('UGC Regulations 2023 — Reg. 5', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Submit concise factual chronology + masked copies of receipts/notices to SGRC and collect dated diary acknowledgement.',
        source: src('UGC Regulations 2023 — Filing Steps', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    checklists: [
      'Confirm institution’s published SGRC Chairperson / Nodal Officer email or physical dispatch desk.',
      'Draft a neutral chronological summary (dates, offices contacted, masked receipt references).',
      'Obtain a dated diary number or Speed Post receipt upon filing.',
    ],
  },
  {
    id: 'university-ombudsperson-appeal-pathway',
    title: 'University Ombudsperson (Lokpal) Appeal Pathway',
    authorityId: 'ugc-sgrc-ombudsperson-2023',
    serviceCategory: 'ombudsperson_appeal',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    dataStatus: 'supported',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 2,
    statutoryReferenceDays: 30,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Regulations 2023 — Appeal to University Ombudsperson',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2023-04-11',
      '2026-12-20T10:00:00Z'
    ),
    rules: [
      {
        label: 'An aggrieved student dissatisfied with the SGRC decision or facing non-redressal beyond the institutional window may file an appeal before the University Ombudsperson within 15 days.',
        source: src('UGC Regulations 2023 — Reg. 7', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 appeal fee under UGC Regulations 2023.',
        source: src('UGC Regulations 2023 — Reg. 7', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Statutory endeavour window: 30 days from receipt of appeal; hearing outcomes or dates are NOT guaranteed.',
        source: src('UGC Regulations 2023 — Reg. 7(5)', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Attach SGRC complaint copy, SGRC acknowledgement/decision (or proof of elapsed reference window), and confidential chronology.',
        source: src('UGC Regulations 2023 — Reg. 7 Appeal Bundle', 'UGC', 'https://www.ugc.gov.in/', '2023-04-11', '2026-12-20T10:00:00Z'),
      },
    ],
    checklists: [
      'Attach SGRC complaint copy and acknowledgement date or screenshot showing SGRC silence beyond 15 working days.',
      'State specific factual discrepancy and relief requested (e.g., fee refund review, certificate return) without legal jargon.',
      'Record Ombudsperson appeal acknowledgement number privately.',
    ],
  },
  {
    id: 'fee-refund-original-certificate-pathway',
    title: 'Admission Fee Refund & Original Certificate Return Escalation',
    authorityId: 'ugc-fee-refund-policy',
    serviceCategory: 'fee_refund_document_return',
    institutionTypes: [
      'central_university',
      'state_public_university',
      'deemed_university',
      'affiliated_public_college',
      'state_private_university',
    ],
    dataStatus: 'conflicting',
    conflictSummary:
      'UGC 2026-27 Fee Refund circular vs. specific State Entrance Counselling / Quota brochure refund clauses — compare both official circulars side-by-side before calculating deductions.',
    schemeYear: '2026-27',
    effectiveFrom: '2026-06-01',
    effectiveTo: null,
    revision: 2,
    statutoryReferenceDays: 21,
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    source: src(
      'UGC Fee Refund Policy 2026-27 & Certificate Retention Prohibition',
      'University Grants Commission',
      'https://www.ugc.gov.in/',
      '2026-06-15',
      '2026-12-19T11:00:00Z'
    ),
    rules: [
      {
        label: 'No HEI may retain original academic or caste/transfer certificates as security for tuition fees.',
        source: src('UGC Certificate Return Mandate', 'UGC', 'https://www.ugc.gov.in/', '2026-06-15', '2026-12-19T11:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Fee refund deductions depend strictly on the active 2026-27 UGC / State Counselling circular; refund is NOT guaranteed by this tool.',
        source: src('UGC Fee Refund Policy 2026-27', 'UGC', 'https://www.ugc.gov.in/', '2026-06-15', '2026-12-19T11:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Conflicting counselling vs UGC circular timelines possible — verify state CET/counselling authority rules alongside UGC circular.',
        source: src('UGC Fee Refund Policy 2026-27', 'UGC', 'https://www.ugc.gov.in/', '2026-06-15', '2026-12-19T11:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Keep dated withdrawal email/receipt, fee transaction reference (masked), and escalate via SGRC -> Ombudsperson -> UGC e-Samadhaan.',
        source: src('UGC Fee Refund Escalation Steps', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-06-15', '2026-12-19T11:00:00Z'),
      },
    ],
    checklists: [
      'Retain dated admission cancellation/withdrawal receipt.',
      'List original certificates submitted (never hand over originals without signed inventory).',
      'Cross-check 2026-27 UGC circular against State Counselling authority refund rules.',
    ],
  },
  {
    id: 'rajasthan-portal-unavailable-boundary',
    title: 'Rajasthan State Higher Education Portal Escalation (Unavailable Service Boundary)',
    authorityId: 'ugc-esamadhaan-regulator',
    serviceCategory: 'regulator_escalation',
    institutionTypes: ['state_public_university', 'affiliated_public_college'],
    dataStatus: 'unavailable',
    unavailableFallback:
      'State higher-education grievance integration is currently unavailable or under maintenance. Use Rajasthan Sampark (sampark.rajasthan.gov.in) directly or file via UGC e-Samadhaan & registered Speed Post to University Ombudsperson.',
    schemeYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: null,
    revision: 1,
    statutoryReferenceDays: 30,
    jurisdiction: { level: 'state', states: ['Rajasthan'], districts: [], localBody: '' },
    source: src(
      'Rajasthan Sampark & Higher Education Fallback Notice',
      'Government of Rajasthan / UGC',
      'https://sampark.rajasthan.gov.in/',
      '2026-04-01',
      '2026-12-18T10:00:00Z'
    ),
    rules: [
      {
        label: 'When a state sub-portal is unavailable, students should document the outage date and proceed via University Registrar / Ombudsperson Speed Post and UGC e-Samadhaan.',
        source: src('UGC e-Samadhaan Fallback Guidance', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-18T10:00:00Z'),
      },
    ],
    fees: [
      {
        label: 'Rs. 0 on official portals.',
        source: src('Rajasthan Sampark Portal', 'Govt. of Rajasthan', 'https://sampark.rajasthan.gov.in/', '2026-04-01', '2026-12-18T10:00:00Z'),
      },
    ],
    statuses: [
      {
        label: 'Service unavailable in live sync — fallback instructions active.',
        source: src('Rajasthan Sampark Portal', 'Govt. of Rajasthan', 'https://sampark.rajasthan.gov.in/', '2026-04-01', '2026-12-18T10:00:00Z'),
      },
    ],
    procedures: [
      {
        label: 'Submit via University Ombudsperson physical/email channel and mirror complaint on UGC e-Samadhaan.',
        source: src('UGC e-Samadhaan', 'UGC', 'https://samadhaan.ugc.ac.in/', '2026-04-01', '2026-12-18T10:00:00Z'),
      },
    ],
    checklists: [
      'Note timestamp of unavailable state portal error without pasting credentials.',
      'Use official fallback (University Registrar Speed Post + UGC e-Samadhaan).',
    ],
  },
]);

export const BOUNDARY_TEST_FIXTURES = Object.freeze({
  duplicateAuthorities: [
    STUDENT_GRIEVANCE_AUTHORITIES[1],
    {
      ...STUDENT_GRIEVANCE_AUTHORITIES[1],
      id: 'ugc-esamadhaan-regulator-dup',
    },
  ],
  unverifiedTimestampAuthority: {
    ...STUDENT_GRIEVANCE_AUTHORITIES[0],
    id: 'unverified-timestamp-boundary',
    source: {
      sourceTitle: 'Unverified university circular draft',
      issuingAuthority: 'Unverified Noticeboard',
      sourceUrl: 'https://www.ugc.gov.in/',
      publishedAt: '2026-04-01',
      verifiedAt: 'unverified-date',
      linkStatus: 'unverified',
    },
  },
});

export const PLAIN_LANGUAGE_JOURNEY_STEPS = Object.freeze([
  {
    step: 1,
    id: 'identify_university_type_and_jurisdiction',
    standardTitle: 'Identify Jurisdiction, University Type & Statutory Scope',
    plainTitle: 'Find out who regulates your university or college',
    standardDetail:
      'Distinguish Central Universities, State Public Universities, Deemed-to-be Universities, Affiliated Colleges, and State Private Universities before choosing CPGRAMS vs. State HED vs. UGC e-Samadhaan.',
    plainDetail:
      'Check if your college/university is Central, State, Deemed, or Private. Central ones can use CPGRAMS; all UGC-recognised institutions must have an SGRC and Ombudsperson.',
  },
  {
    step: 2,
    id: 'build_confidential_chronology_and_checklist',
    standardTitle: 'Build Confidential Chronology & Document Checklist',
    plainTitle: 'Write down dates and facts privately (no IDs or OTPs)',
    standardDetail:
      'Organize dates, offices contacted, neutral factual observations, and non-identifying evidence metadata locally without storing Aadhaar, APAAR, roll numbers, passwords, or scans.',
    plainDetail:
      'List what happened in date order using simple facts. Never save Aadhaar, OTPs, passwords, or full roll numbers in the browser — write personal IDs on paper only after printing.',
  },
  {
    step: 3,
    id: 'file_with_institution_sgrc_or_committee',
    standardTitle: 'Submit to Institution SGRC (or ICC / Anti-Ragging Committee)',
    plainTitle: 'Send your complaint to the college grievance committee first',
    standardDetail:
      'Lodge your written grievance with the institution’s Student Grievance Redressal Committee (or specialized ICC / Anti-Ragging Committee for safety/harassment) and secure a dated receipt.',
    plainDetail:
      'Give your complaint to the college SGRC (or Anti-Ragging / ICC for safety matters) and make sure you get a dated diary or acknowledgement number.',
  },
  {
    step: 4,
    id: 'track_sgrc_acknowledgement',
    standardTitle: 'Track Acknowledgement & Statutory Reference Window',
    plainTitle: 'Keep track of your receipt date and waiting period',
    standardDetail:
      'Log the SGRC submission date and masked docket label in the Acknowledgement Tracker. Under UGC Regulations 2023 guidance, SGRC reports are referenced at 15 working days (~21 calendar days), though never guaranteed.',
    plainDetail:
      'Save your receipt date and masked docket number here so you know when roughly 15 working days have passed without an answer.',
  },
  {
    step: 5,
    id: 'appeal_to_university_ombudsperson',
    standardTitle: 'Appeal to the University Ombudsperson (Lokpal)',
    plainTitle: 'Escalate to the University Ombudsperson if unresolved',
    standardDetail:
      'If the SGRC does not resolve the grievance or you are dissatisfied with its recommendation, file an appeal to the University Ombudsperson within 15 days (Rs. 0 statutory fee).',
    plainDetail:
      'If the college committee does not fix it or ignores it, send an appeal to the University Ombudsperson (free under UGC rules) with your SGRC receipt.',
  },
  {
    step: 6,
    id: 'escalate_to_regulator_portal',
    standardTitle: 'Escalate to UGC e-Samadhaan / State HED / CPGRAMS',
    plainTitle: 'Report non-action or missing Ombudsperson to UGC / State Dept',
    standardDetail:
      'If SGRC or Ombudsperson is unconstituted, unresponsive, or violates UGC fee-refund/certificate-retention norms, escalate via UGC e-Samadhaan, State HED, or CPGRAMS (Central Universities).',
    plainDetail:
      'If your university has no working Ombudsperson or ignores rules, file on UGC e-Samadhaan (or State Portal / CPGRAMS for Central Universities).',
  },
]);

export const CONTEXTUAL_GLOSSARY = Object.freeze([
  {
    term: 'SGRC (Student Grievance Redressal Committee)',
    plainMeaning:
      'The college or university’s mandatory internal committee under UGC Regulations 2023 that hears student academic, fee, hostel, and administrative complaints first.',
    sourceTitle: 'UGC Redressal of Grievances Regulations 2023 — Reg. 5',
    sourceUrl: 'https://www.ugc.gov.in/',
  },
  {
    term: 'University Ombudsperson (Lokpal)',
    plainMeaning:
      'An independent senior retired judge/vice-chancellor/academic appointed by the university to review appeals when a student is unsatisfied with the SGRC or gets no timely reply.',
    sourceTitle: 'UGC Redressal of Grievances Regulations 2023 — Reg. 6 & 7',
    sourceUrl: 'https://www.ugc.gov.in/',
  },
  {
    term: 'UGC e-Samadhaan',
    plainMeaning:
      'UGC’s official national online grievance portal where students escalate unresolved university complaints or report missing SGRC/Ombudsperson setups.',
    sourceTitle: 'UGC e-Samadhaan Portal',
    sourceUrl: 'https://samadhaan.ugc.ac.in/',
  },
  {
    term: 'Confidential Chronology',
    plainMeaning:
      'A private, date-ordered factual timeline kept strictly on your own device (never published) so committees and regulators can verify what happened and when.',
    sourceTitle: 'Civic Help Setu Privacy-by-Default Guide',
    sourceUrl: 'https://www.ugc.gov.in/',
  },
  {
    term: 'Diary / Acknowledgement Number',
    plainMeaning:
      'The stamped date or portal docket code proving you submitted a complaint or appeal on a specific day — essential before escalating to the next tier.',
    sourceTitle: 'UGC Regulations 2023 — Escalation Documentation',
    sourceUrl: 'https://samadhaan.ugc.ac.in/',
  },
  {
    term: 'CPGRAMS vs. State HED Jurisdiction',
    plainMeaning:
      'CPGRAMS (pgportal.gov.in) handles Central Government / Central University complaints; State Universities are generally governed by State Higher Education Departments and UGC e-Samadhaan.',
    sourceTitle: 'CPGRAMS Higher Education Scope',
    sourceUrl: 'https://pgportal.gov.in/',
  },
]);

export const SAMPLE_REPORT_SEED = Object.freeze([
  {
    id: 'UGR-SEED-0001',
    authorityId: 'private-univ-sgrc-missing-disclosure',
    jurisdictionLabel: 'National',
    schemeYear: '2026-27',
    category: 'sgrc_not_constituted_or_missing',
    status: 'pending_review',
  },
  {
    id: 'UGR-SEED-0002',
    authorityId: 'private-univ-sgrc-missing-disclosure',
    jurisdictionLabel: 'National',
    schemeYear: '2026-27',
    category: 'sgrc_not_constituted_or_missing',
    status: 'pending_review',
  },
  // 5 identical reports in Maharashtra to demonstrate non-suppressed aggregate (>= 5) vs suppressed (< 5)
  ...[1, 2, 3, 4, 5].map((n) => ({
    id: `UGR-SEED-MH0${n}`,
    authorityId: 'maharashtra-hed-ombudsperson',
    jurisdictionLabel: 'Maharashtra',
    schemeYear: '2026-27',
    category: 'ombudsperson_not_appointed_or_stale',
    status: n === 1 ? 'approved' : 'pending_review',
  })),
]);

export const CORRECTION_HISTORY_SEED = Object.freeze([
  {
    timestamp: '2026-12-19T11:05:00Z',
    reportId: 'UGR-HIST-0041',
    authorityId: 'ugc-fee-refund-2026-current',
    jurisdictionLabel: 'National',
    schemeYear: '2026-27',
    previousStatus: 'pending_review',
    nextStatus: 'approved',
    reviewerId: 'reviewer-ugc-desk-1',
    reason: 'Verified updated 2026-27 UGC Fee Refund notification; archived superseded 2025-26 circular.',
  },
  {
    timestamp: '2026-12-18T14:20:00Z',
    reportId: 'UGR-HIST-0042',
    authorityId: 'bihar-university-portal-broken-link',
    jurisdictionLabel: 'Bihar',
    schemeYear: '2026-27',
    previousStatus: 'pending_review',
    nextStatus: 'needs_correction',
    reviewerId: 'reviewer-state-desk-2',
    reason: 'Marked sub-portal link broken pending Education Department URL migration; UGC e-Samadhaan fallback displayed.',
  },
]);
