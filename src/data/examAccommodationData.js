/**
 * Jurisdiction-aware data structures for the Public Examination Accommodation
 * Request and Appeal Journey Planner (#3833).
 *
 * Design principles:
 * - Every authority, rule, fee statement, status, and appeal step links to an
 *   official source URL, circular/OM reference, published date, and verification
 *   timestamp.
 * - Jurisdiction (National vs State/UT + Exam Board) and Exam Year / Effective
 *   Dates are first-class fields wherever they affect applicability.
 * - Official verified records are strictly separated from community reports and
 *   carry an auditable correction history.
 * - Never fabricates eligibility, payment, clinical, legal, or service outcomes.
 */

export const STALE_SOURCE_MAX_AGE_DAYS = 180;

export const NON_GUARANTEE_DISCLAIMER =
  'Informational Guidance Only: Civic Help Setu does not guarantee eligibility, scribe approval, compensatory time, fee waivers, medical certification, legal outcomes, or exam-centre availability. Final accommodation decisions rest solely with the notified Examination Authority under its active circulars and the Rights of Persons with Disabilities (RPwD) Act, 2016.';

export const PRIVACY_BY_DEFAULT_NOTICE =
  'Privacy-by-Default: Never enter OTPs, passwords, Aadhaar, PAN, phone numbers, email addresses, exam roll numbers, admit card numbers, or clinical diagnosis details. Private progress notes stay on this device only and are never transmitted to any server.';

export const ACCOMMODATION_SERVICE_TYPES = Object.freeze([
  {
    id: 'scribe',
    label: 'Scribe / Reader / Lab Assistant',
    shortLabel: 'Scribe / Reader',
    description: 'Board-appointed or candidate-arranged scribe, reader, or laboratory assistant.',
  },
  {
    id: 'extra_time',
    label: 'Compensatory Time (Extra Time)',
    shortLabel: 'Extra Time',
    description: 'Additional writing/reading time (minimum 20 minutes per hour under DEPwD guidelines).',
  },
  {
    id: 'assistive_device',
    label: 'Assistive Devices & Alternate Formats',
    shortLabel: 'Assistive Device',
    description: 'Magnifiers, Braille/large-print papers, talking calculators, screen-reader systems, or computer aids where permitted.',
  },
  {
    id: 'accessible_centre',
    label: 'Accessible Exam Centre & Seating',
    shortLabel: 'Accessible Centre',
    description: 'Ground-floor allotment, wheelchair ramp, accessible washroom, medical support seating, or separate room.',
  },
]);

export const RULE_STATUS_META = Object.freeze({
  verified: {
    id: 'verified',
    label: 'Official Verified',
    description: 'Verified against an active official circular within the 180-day review window.',
  },
  changed_notice: {
    id: 'changed_notice',
    label: 'Changed Notice',
    description: 'Official board issued a newer circular or amendment; check effective dates carefully.',
  },
  expired: {
    id: 'expired',
    label: 'Expired / Stale (>180d or Past Window)',
    description: 'Source verification is older than 180 days or the exam-year window has closed; re-verify on the board portal.',
  },
  conflicting: {
    id: 'conflicting',
    label: 'Conflicting Rule Notice',
    description: 'Board circular and baseline national guideline differ on a requirement; verify directly with the Exam Controller.',
  },
  stale_link: {
    id: 'stale_link',
    label: 'Stale / Broken Official Link',
    description: 'Previously referenced official circular URL returned stale/unavailable status and awaits replacement link.',
  },
  unavailable: {
    id: 'unavailable',
    label: 'Unavailable / Coverage Gap',
    description: 'No verified official procedure is available in this dataset for this board/service; do not assume availability.',
  },
});

export const EXAM_AUTHORITIES = Object.freeze([
  {
    id: 'depwd-national',
    name: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    shortName: 'DEPwD (National Baseline)',
    jurisdiction: {
      level: 'national',
      country: 'India',
      state: 'All India',
      examBoard: 'National Baseline Guidelines',
    },
    officialPortalUrl: 'https://depwd.gov.in',
    grievancePortalUrl: 'https://pgportal.gov.in',
    lastVerifiedAt: '2026-11-20T09:00:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'cbse',
    name: 'Central Board of Secondary Education (CBSE)',
    shortName: 'CBSE',
    jurisdiction: {
      level: 'national',
      country: 'India',
      state: 'All India',
      examBoard: 'CBSE Board Exams (Class X / XII)',
    },
    officialPortalUrl: 'https://www.cbse.gov.in',
    grievancePortalUrl: 'https://pgportal.gov.in',
    lastVerifiedAt: '2026-11-18T10:30:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'upsc',
    name: 'Union Public Service Commission (UPSC)',
    shortName: 'UPSC',
    jurisdiction: {
      level: 'national',
      country: 'India',
      state: 'All India',
      examBoard: 'UPSC Civil Services & National Exams',
    },
    officialPortalUrl: 'https://upsc.gov.in',
    grievancePortalUrl: 'https://pgportal.gov.in',
    lastVerifiedAt: '2026-11-15T11:00:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'nta',
    name: 'National Testing Agency (NTA)',
    shortName: 'NTA',
    jurisdiction: {
      level: 'national',
      country: 'India',
      state: 'All India',
      examBoard: 'NTA Entrance Exams (JEE / NEET / CUET / UGC-NET)',
    },
    officialPortalUrl: 'https://www.nta.ac.in',
    grievancePortalUrl: 'https://pgportal.gov.in',
    lastVerifiedAt: '2026-12-01T08:45:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'maharashtra-msbshse',
    name: 'Maharashtra State Board of Secondary and Higher Secondary Education (MSBSHSE)',
    shortName: 'Maharashtra Board',
    jurisdiction: {
      level: 'state',
      country: 'India',
      state: 'Maharashtra',
      examBoard: 'Maharashtra SSC / HSC Board',
    },
    officialPortalUrl: 'https://mahahsscboard.in',
    grievancePortalUrl: 'https://grievance.maharashtra.gov.in',
    lastVerifiedAt: '2026-11-10T09:30:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'tamilnadu-dge',
    name: 'Directorate of Government Examinations, Tamil Nadu (TNDGE)',
    shortName: 'Tamil Nadu DGE',
    jurisdiction: {
      level: 'state',
      country: 'India',
      state: 'Tamil Nadu',
      examBoard: 'Tamil Nadu SSLC / HSC Board',
    },
    officialPortalUrl: 'https://www.dge.tn.gov.in',
    grievancePortalUrl: 'https://cmcell.tn.gov.in',
    lastVerifiedAt: '2026-11-05T12:00:00Z',
    coverageStatus: 'verified',
  },
  {
    id: 'up-upmsp',
    name: 'Uttar Pradesh Madhyamik Shiksha Parishad (UPMSP)',
    shortName: 'UP Board (UPMSP)',
    jurisdiction: {
      level: 'state',
      country: 'India',
      state: 'Uttar Pradesh',
      examBoard: 'UP Board High School / Intermediate',
    },
    officialPortalUrl: 'https://upmsp.edu.in',
    grievancePortalUrl: 'https://jansunwai.up.nic.in',
    lastVerifiedAt: '2025-10-15T09:00:00Z',
    coverageStatus: 'stale_or_partial',
  },
  {
    id: 'bihar-bseb',
    name: 'Bihar School Examination Board (BSEB)',
    shortName: 'Bihar Board (BSEB)',
    jurisdiction: {
      level: 'state',
      country: 'India',
      state: 'Bihar',
      examBoard: 'Bihar Matric / Intermediate Board',
    },
    officialPortalUrl: 'https://secondary.biharboardonline.com',
    grievancePortalUrl: 'https://lokshikayat.bihar.gov.in',
    lastVerifiedAt: null,
    coverageStatus: 'unavailable',
  },
]);

export const EXAM_ACCOMMODATION_RULES = Object.freeze([
  {
    id: 'depwd-2018-2022-scribe-extratime',
    authorityId: 'depwd-national',
    jurisdiction: {
      level: 'national',
      state: 'All India',
      examBoard: 'National Baseline Guidelines',
    },
    examYear: '2026-27',
    effectiveFrom: '2022-08-10',
    effectiveTo: null,
    serviceType: 'scribe',
    title: 'DEPwD National Scribe & Compensatory Time Guidelines (Benchmark & Specified Disabilities)',
    plainLanguageSummary:
      'Persons with benchmark disabilities (40% or more) in specified categories have the option of a scribe/reader/lab assistant and at least 20 minutes of compensatory time per hour. Candidates with <40% disability who have difficulty writing may apply using the prescribed medical certificate format under the 2022 OM.',
    eligibilityScope:
      'Applies to public examinations conducted by Central recruitment/educational bodies; State boards generally align with RPwD Act, 2016 but issue their own circulars.',
    advanceRequestWindow:
      'Follow the specific exam notification window; candidates opting for their own scribe usually submit scribe details prior to exam day or per board timetable.',
    feeRule: {
      amountInr: 0,
      summary: 'No separate fee is prescribed by DEPwD guidelines for opting for a scribe or compensatory time.',
      sourceUrl: 'https://depwd.gov.in',
      verifiedAt: '2026-11-20T09:00:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Select the scribe/compensatory-time option during the exam application or via the board accommodation window.',
        sourceUrl: 'https://depwd.gov.in',
      },
      {
        stepNumber: 2,
        text: 'Choose either a board-provided scribe or candidate-arranged scribe meeting the board qualification cap.',
        sourceUrl: 'https://depwd.gov.in',
      },
      {
        stepNumber: 3,
        text: 'Meet the board-provided scribe at least 1–2 days before the examination where the board provides interaction time.',
        sourceUrl: 'https://depwd.gov.in',
      },
    ],
    documentChecklist: [
      'Valid UDID card or Disability Certificate issued by notified Medical Authority (carry physical copy; do not upload here)',
      'Appendix-I / Appendix-II certificate for candidates with <40% specified disability with writing limitation (2022 OM)',
      'Scribe undertaking / declaration proforma with qualification proof if bringing own scribe',
      'Application acknowledgment / accommodation confirmation slip for exam-day centre verification',
    ],
    appealProcedure: {
      steps: [
        'Submit a written representation to the Controller of Examinations / Nodal Accessibility Officer with circular reference.',
        'If unresolved before exam date or after refusal, escalate to the Chief Commissioner for Persons with Disabilities (CCPD) or State Commissioner (SCPD) and CPGRAMS.',
      ],
      deadlineDays: 7,
      appellateAuthority: 'Examination Controller / Chief Commissioner for Persons with Disabilities (CCPD)',
      sourceUrl: 'https://www.ccdisabilities.nic.in',
      verifiedAt: '2026-11-20T09:00:00Z',
    },
    officialSource: {
      title: 'DEPwD Office Memorandum — Guidelines for Conducting Written Examination for Persons with Benchmark Disabilities (2018 & 2022 Addendum)',
      url: 'https://depwd.gov.in',
      circularRef: 'F.No. 34-02/2015-DD-III & F.No. 29-6/2019-DD-III',
      publishedDate: '2022-08-10',
      verifiedAt: '2026-11-20T09:00:00Z',
    },
    status: 'verified',
    changedNotice: null,
    conflictGroupId: 'own-scribe-qualification-rule',
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'cbse-2026-scribe-extratime',
    authorityId: 'cbse',
    jurisdiction: {
      level: 'national',
      state: 'All India',
      examBoard: 'CBSE Board Exams (Class X / XII)',
    },
    examYear: '2026-27',
    effectiveFrom: '2026-09-01',
    effectiveTo: '2027-06-30',
    serviceType: 'extra_time',
    title: 'CBSE CWSN Portal Scribe, Compensatory Time & Exam Exemptions (2026-27)',
    plainLanguageSummary:
      'Schools submit CWSN accommodation requests on the CBSE Pariksha Sangam CWSN portal within the notified schedule. Approved candidates receive 20 minutes extra per hour (e.g., 60 minutes for a 3-hour paper) and scribe/reader support as per category rules.',
    eligibilityScope:
      'Regular and private CBSE Class X/XII candidates holding valid notified disability/medical documentation registered through school or regional office.',
    advanceRequestWindow:
      'Submitted via school on the CBSE Pariksha Sangam portal during the notified CWSN window (typically 60–90 days before board exams).',
    feeRule: {
      amountInr: 0,
      summary: 'CBSE does not charge an extra accommodation processing fee; check annual exam fee exemption notifications separately.',
      sourceUrl: 'https://www.cbse.gov.in',
      verifiedAt: '2026-11-18T10:30:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Submit parent/candidate written request and supporting certificate to the school Principal / Special Educator before the CWSN portal cutoff.',
        sourceUrl: 'https://www.cbse.gov.in',
      },
      {
        stepNumber: 2,
        text: 'Verify that the school uploads the request under the Pariksha Sangam CWSN module and obtain an acknowledgement reference.',
        sourceUrl: 'https://www.cbse.gov.in',
      },
      {
        stepNumber: 3,
        text: 'Verify approved accommodations printed on the CBSE Admit Card at least 10 days before the first exam.',
        sourceUrl: 'https://www.cbse.gov.in',
      },
    ],
    documentChecklist: [
      'UDID card or notified Government Medical Authority disability certificate',
      'Written parent/candidate request specifying required accommodations (scribe, extra time, ground floor, calculator/computer)',
      'Scribe qualification & declaration proforma (one class below candidate where required by CBSE)',
      'School forwarding letter & Pariksha Sangam CWSN submission acknowledgment',
    ],
    appealProcedure: {
      steps: [
        'Contact the School Principal and CBSE Regional Office CWSN Helpdesk immediately if the admit card omits an approved accommodation.',
        'File a formal written review request with the CBSE Controller of Examinations before exam commencement.',
        'Escalate unresolved denials via CPGRAMS or CCPD/SCPD.',
      ],
      deadlineDays: 5,
      appellateAuthority: 'CBSE Regional Officer / Controller of Examinations',
      sourceUrl: 'https://www.cbse.gov.in',
      verifiedAt: '2026-11-18T10:30:00Z',
    },
    officialSource: {
      title: 'CBSE Circular on Exemptions/Concessions to CWSN Candidates (Pariksha Sangam)',
      url: 'https://www.cbse.gov.in',
      circularRef: 'CBSE/COORD/CWSN/2026',
      publishedDate: '2026-09-01',
      verifiedAt: '2026-11-18T10:30:00Z',
    },
    status: 'verified',
    changedNotice: null,
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'nta-2026-changed-notice-scribe',
    authorityId: 'nta',
    jurisdiction: {
      level: 'national',
      state: 'All India',
      examBoard: 'NTA Entrance Exams (JEE / NEET / CUET / UGC-NET)',
    },
    examYear: '2026-27',
    effectiveFrom: '2026-11-01',
    effectiveTo: '2027-05-31',
    serviceType: 'scribe',
    title: 'NTA Updated Scribe & Compensatory Time Public Notice (2026-27 Cycle)',
    plainLanguageSummary:
      'NTA updated its scribe proforma requirement: candidates opting for their own scribe must upload the revised undertaking and scribe photo ID per the latest exam-specific Information Bulletin, while NTA-provided scribes are requested during form submission.',
    eligibilityScope:
      'Candidates covered under RPwD Act Section 2(r) (benchmark disability) and Section 2(s) (writing limitation with Appendix certificate).',
    advanceRequestWindow:
      'Must be opted during online exam application or the notified correction window; exam-day requests without prior approval are usually not entertained.',
    feeRule: {
      amountInr: 0,
      summary: 'No extra charge for scribe or 20 min/hour compensatory time; PwBD application fee concessions vary by exam bulletin.',
      sourceUrl: 'https://www.nta.ac.in',
      verifiedAt: '2026-12-01T08:45:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Check the active exam-specific NTA Information Bulletin for revised scribe Appendices.',
        sourceUrl: 'https://www.nta.ac.in',
      },
      {
        stepNumber: 2,
        text: 'Select whether you require an NTA-appointed scribe or will bring your own scribe during form submission.',
        sourceUrl: 'https://www.nta.ac.in',
      },
      {
        stepNumber: 3,
        text: 'Carry original disability certificate / Appendix certificate and scribe undertaking to the centre.',
        sourceUrl: 'https://www.nta.ac.in',
      },
    ],
    documentChecklist: [
      'UDID card or Disability Certificate (or Appendix certificate for <40% writing limitation)',
      'Revised 2026-27 Scribe Undertaking Proforma from the active Information Bulletin',
      'Copy of NTA Admit Card showing PwBD / Scribe endorsement',
    ],
    appealProcedure: {
      steps: [
        'Write to the exam-specific NTA helpdesk email with application reference (never share passwords/OTPs) during the correction window.',
        'If centre refuses an approved accommodation on exam day, obtain written refusal from Centre Superintendent and lodge a grievance on NTA Grievance Portal & CPGRAMS.',
      ],
      deadlineDays: 3,
      appellateAuthority: 'NTA Director / Exam Grievance Redressal Cell',
      sourceUrl: 'https://www.nta.ac.in',
      verifiedAt: '2026-12-01T08:45:00Z',
    },
    officialSource: {
      title: 'NTA Public Notice — Revised Scribe & Compensatory Time Formats (2026-27)',
      url: 'https://www.nta.ac.in',
      circularRef: 'NTA/PN/PwBD/2026-11',
      publishedDate: '2026-11-01',
      verifiedAt: '2026-12-01T08:45:00Z',
    },
    status: 'changed_notice',
    changedNotice: {
      previousCircularRef: 'NTA/PN/PwBD/2024-02',
      changedOn: '2026-11-01',
      summary: 'Replaced older 2024 scribe undertaking format; own-scribe qualification and pre-exam verification rules updated for 2026-27 bulletins.',
    },
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'upsc-2026-accessible-centre',
    authorityId: 'upsc',
    jurisdiction: {
      level: 'national',
      state: 'All India',
      examBoard: 'UPSC Civil Services & National Exams',
    },
    examYear: '2026-27',
    effectiveFrom: '2026-08-15',
    effectiveTo: '2027-08-14',
    serviceType: 'accessible_centre',
    title: 'UPSC Accessible Exam Centre, Ground-Floor Seating & Assistive Aid Request',
    plainLanguageSummary:
      'UPSC allots accessible ground-floor rooms and permits prescribed assistive devices (such as Braille slate/stylus or magnifying glass where listed in the exam notification) when declared in the Detailed Application Form / initial application.',
    eligibilityScope:
      'Candidates with locomotor, visual, hearing, or multiple disabilities registered under PwBD categories in UPSC exam rules.',
    advanceRequestWindow:
      'Declared at initial application stage; centre accessibility confirmation must be requested at least 15 days before exam date if venue lacks ground-floor detail.',
    feeRule: {
      amountInr: 0,
      summary: 'No fee for ground-floor or accessible-room allotment; PwBD candidates are exempt from UPSC application fee under notified rules.',
      sourceUrl: 'https://upsc.gov.in',
      verifiedAt: '2026-11-15T11:00:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Select PwBD accessibility needs (wheelchair access, ground-floor room, scribe, or assistive aid) in the application.',
        sourceUrl: 'https://upsc.gov.in',
      },
      {
        stepNumber: 2,
        text: 'Check allotted e-Admit Card venue details as soon as released; contact UPSC facilitation counter if stairs/barrier issues are expected.',
        sourceUrl: 'https://upsc.gov.in',
      },
    ],
    documentChecklist: [
      'Notified Disability Certificate / UDID card',
      'UPSC e-Admit Card copy showing PwBD category and scribe/aid permission',
      'Written venue-access request if specific physical ramp or washroom need requires confirmation',
    ],
    appealProcedure: {
      steps: [
        'Submit representation to UPSC Facilitation Counter / Under Secretary (Exam) immediately upon venue release.',
        'Escalate unresolved physical barrier issues to CCPD and CPGRAMS.',
      ],
      deadlineDays: 7,
      appellateAuthority: 'UPSC Examination Controller / CCPD',
      sourceUrl: 'https://upsc.gov.in',
      verifiedAt: '2026-11-15T11:00:00Z',
    },
    officialSource: {
      title: 'UPSC Examination Rules — Facilities for PwBD Candidates',
      url: 'https://upsc.gov.in',
      circularRef: 'UPSC/EXAM/PwBD/2026',
      publishedDate: '2026-08-15',
      verifiedAt: '2026-11-15T11:00:00Z',
    },
    status: 'verified',
    changedNotice: null,
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'maharashtra-2026-assistive-device',
    authorityId: 'maharashtra-msbshse',
    jurisdiction: {
      level: 'state',
      state: 'Maharashtra',
      examBoard: 'Maharashtra SSC / HSC Board',
    },
    examYear: '2026-27',
    effectiveFrom: '2026-07-01',
    effectiveTo: '2027-06-30',
    serviceType: 'assistive_device',
    title: 'Maharashtra SSC/HSC Assistive Devices, Large Print & Computer/Calculator Concessions',
    plainLanguageSummary:
      'Maharashtra State Board provides concessions for magnifying aids, large-print papers, basic calculators (for specific learning/dyscalculia or notified categories), or computer typing where approved by the Divisional Board.',
    eligibilityScope:
      'Regular/private SSC & HSC students in Maharashtra with certified disability/SLD documentation submitted through school/junior college.',
    advanceRequestWindow:
      'Submit through school/college to the Divisional Board prior to practical and theory exam hall-ticket generation.',
    feeRule: {
      amountInr: 0,
      summary: 'No additional board fee is listed for assistive-aid concession applications; confirm school administrative charges if any.',
      sourceUrl: 'https://mahahsscboard.in',
      verifiedAt: '2026-11-10T09:30:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Submit disability / SLD assessment certificate from a Government Civil Hospital or authorised centre to the school principal.',
        sourceUrl: 'https://mahahsscboard.in',
      },
      {
        stepNumber: 2,
        text: 'School forwards concession proposal to the Maharashtra Divisional Board and receives the official concession approval letter.',
        sourceUrl: 'https://mahahsscboard.in',
      },
    ],
    documentChecklist: [
      'Notified Government Hospital Disability / SLD Certificate',
      'Application form requesting specific assistive device (magnifier, large-print, basic calculator, computer)',
      'Divisional Board written approval letter to carry to the exam centre',
    ],
    appealProcedure: {
      steps: [
        'Apply to the Divisional Secretary, MSBSHSE for review of rejected or incomplete concession letters.',
        'If unresolved, file a complaint with the Maharashtra State Commissioner for Persons with Disabilities, Pune.',
      ],
      deadlineDays: 10,
      appellateAuthority: 'Divisional Secretary, MSBSHSE / Maharashtra SCPD',
      sourceUrl: 'https://mahahsscboard.in',
      verifiedAt: '2026-11-10T09:30:00Z',
    },
    officialSource: {
      title: 'Maharashtra State Board Divyang Concession Guidelines',
      url: 'https://mahahsscboard.in',
      circularRef: 'MSBSHSE/DIVYANG/2026-27',
      publishedDate: '2026-07-01',
      verifiedAt: '2026-11-10T09:30:00Z',
    },
    status: 'verified',
    changedNotice: null,
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'tn-dge-2026-conflicting-scribe-rule',
    authorityId: 'tamilnadu-dge',
    jurisdiction: {
      level: 'state',
      state: 'Tamil Nadu',
      examBoard: 'Tamil Nadu SSLC / HSC Board',
    },
    examYear: '2026-27',
    effectiveFrom: '2026-08-01',
    effectiveTo: '2027-05-31',
    serviceType: 'scribe',
    title: 'Tamil Nadu DGE Scribe Qualification & Departmental Selection Rule (Conflict Advisory)',
    plainLanguageSummary:
      'Tamil Nadu DGE generally requires scribes arranged through the Chief Educational Officer / school to be one academic grade below the candidate and not from the same subject stream, whereas DEPwD national OM emphasises candidate choice of own scribe subject to qualification ceiling. Verify which proforma applies at your district CEO desk.',
    eligibilityScope:
      'Students appearing for TN SSLC / HSC public examinations with certified disability.',
    advanceRequestWindow:
      'Apply through Headmaster to the District Chief Educational Officer (CEO) at least 30 days before exams.',
    feeRule: {
      amountInr: 0,
      summary: 'No fee charged to the candidate for scribe permission; departmental scribe honorarium (if applicable) is borne by the Board per G.O.',
      sourceUrl: 'https://www.dge.tn.gov.in',
      verifiedAt: '2026-11-05T12:00:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Submit request and UDID / Medical Board certificate to the School Headmaster.',
        sourceUrl: 'https://www.dge.tn.gov.in',
      },
      {
        stepNumber: 2,
        text: 'Obtain written scribe-allotment order from the District Chief Educational Officer (CEO) / DGE Regional Office.',
        sourceUrl: 'https://www.dge.tn.gov.in',
      },
    ],
    documentChecklist: [
      'UDID / Government Medical Board Disability Certificate',
      'Headmaster forwarding letter with candidate’s requested accommodation list',
      'Scribe academic qualification verification sheet (as required by CEO office)',
    ],
    appealProcedure: {
      steps: [
        'Represent to the Director of Government Examinations, Chennai if CEO rejects own-scribe request.',
        'Escalate to the Tamil Nadu State Commissioner for the Welfare of the Differently Abled.',
      ],
      deadlineDays: 7,
      appellateAuthority: 'Director of Government Examinations, TN / TN SCPD',
      sourceUrl: 'https://www.dge.tn.gov.in',
      verifiedAt: '2026-11-05T12:00:00Z',
    },
    officialSource: {
      title: 'TNDGE Circular — Concessions for Differently Abled Candidates (SSLC/HSC)',
      url: 'https://www.dge.tn.gov.in',
      circularRef: 'TNDGE/CWSN/2026',
      publishedDate: '2026-08-01',
      verifiedAt: '2026-11-05T12:00:00Z',
    },
    status: 'conflicting',
    changedNotice: null,
    conflictGroupId: 'own-scribe-qualification-rule',
    conflictSummary:
      'Conflict between DEPwD national OM (candidate option to bring own scribe within max qualification cap) and State Board practice requiring CEO-nominated/one-grade-junior departmental scribe. Confirm active 2026-27 G.O. with the CEO office before exam week.',
    staleLink: false,
    unavailableFields: [],
  },
  {
    id: 'upmsp-2025-stale-expired-rule',
    authorityId: 'up-upmsp',
    jurisdiction: {
      level: 'state',
      state: 'Uttar Pradesh',
      examBoard: 'UP Board High School / Intermediate',
    },
    examYear: '2025-26',
    effectiveFrom: '2025-09-01',
    effectiveTo: '2026-04-30',
    serviceType: 'extra_time',
    title: 'UPMSP Writer/Scribe & Extra Time Circular (2025-26 — Needs 2026-27 Renewal Check)',
    plainLanguageSummary:
      'Previous 2025-26 UPMSP guidelines allowed 20 minutes per hour extra time and DIOS-approved writers. Because this circular is older than 180 days and covers the closed 2025-26 cycle, verify the current 2026-27 DIOS/UPMSP notice before relying on deadlines.',
    eligibilityScope:
      'UP Board High School & Intermediate candidates with Chief Medical Officer (CMO) / UDID disability certification.',
    advanceRequestWindow:
      'Historically submitted through School Principal to District Inspector of Schools (DIOS) prior to centre allotment; current-year cutoff unverified.',
    feeRule: {
      amountInr: null,
      summary: 'Fee rule unverified for 2026-27 cycle; prior cycle charged no separate scribe fee.',
      sourceUrl: 'https://upmsp.edu.in',
      verifiedAt: '2025-10-15T09:00:00Z',
    },
    procedureSteps: [
      {
        stepNumber: 1,
        text: 'Confirm the active 2026-27 circular directly at the DIOS office or upmsp.edu.in before submitting.',
        sourceUrl: 'https://upmsp.edu.in',
      },
    ],
    documentChecklist: [
      'CMO Disability Certificate / UDID card',
      'Written request forwarded by School Principal to DIOS',
    ],
    appealProcedure: {
      steps: [
        'Escalate to UPMSP Regional Office / DIOS and file on UP Jansunwai (jansunwai.up.nic.in) if no written response is received.',
      ],
      deadlineDays: 7,
      appellateAuthority: 'District Inspector of Schools (DIOS) / UP SCPD',
      sourceUrl: 'https://jansunwai.up.nic.in',
      verifiedAt: '2025-10-15T09:00:00Z',
    },
    officialSource: {
      title: 'UPMSP 2025-26 Examination Manual Extract (Needs Current-Year Verification)',
      url: 'https://upmsp.edu.in',
      circularRef: 'UPMSP/EXAM/2025-26',
      publishedDate: '2025-09-01',
      verifiedAt: '2025-10-15T09:00:00Z',
    },
    status: 'verified',
    changedNotice: null,
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: true,
    unavailableFields: ['2026-27 DIOS submission cutoff date not yet verified'],
  },
  {
    id: 'bseb-unavailable-coverage-gap',
    authorityId: 'bihar-bseb',
    jurisdiction: {
      level: 'state',
      state: 'Bihar',
      examBoard: 'Bihar Matric / Intermediate Board',
    },
    examYear: '2026-27',
    effectiveFrom: null,
    effectiveTo: null,
    serviceType: 'accessible_centre',
    title: 'Bihar BSEB Accessible Centre & Assistive Device Procedure (Coverage Gap)',
    plainLanguageSummary:
      'No verified 2026-27 Bihar BSEB circular detailing accessible-centre or assistive-device application steps has been confirmed in this dataset yet. Do not assume accommodation rules—contact your District Education Officer (DEO) or submit an official circular via the correction form.',
    eligibilityScope: 'Unknown — official board circular awaiting human verification.',
    advanceRequestWindow: 'Unavailable — verify directly with BSEB / DEO office.',
    feeRule: {
      amountInr: null,
      summary: 'Unavailable — no verified fee circular on record.',
      sourceUrl: null,
      verifiedAt: null,
    },
    procedureSteps: [],
    documentChecklist: [
      'Carry UDID / Medical Authority Disability Certificate and consult your school / DEO office directly.',
    ],
    appealProcedure: {
      steps: [
        'Use the Bihar Public Grievance Redressal portal or State Commissioner for Persons with Disabilities if a written accommodation request is unanswered.',
      ],
      deadlineDays: null,
      appellateAuthority: 'District Education Officer (DEO) / Bihar SCPD',
      sourceUrl: 'https://lokshikayat.bihar.gov.in',
      verifiedAt: null,
    },
    officialSource: {
      title: 'Coverage Gap — Official BSEB 2026-27 Circular Not Yet Verified',
      url: null,
      circularRef: null,
      publishedDate: null,
      verifiedAt: null,
    },
    status: 'unavailable',
    changedNotice: null,
    conflictGroupId: null,
    conflictSummary: '',
    staleLink: false,
    unavailableFields: [
      'Official circular URL & publication date',
      'Advance submission deadline',
      'Accessible-centre & assistive-device checklist',
    ],
  },
]);

export const JOURNEY_STAGES = Object.freeze([
  {
    id: 'discover_rules',
    stepNumber: 1,
    label: '1. Board & Exam-Year Rules',
    shortLabel: '1. Check Rules',
    plainSummary: 'Confirm your exact Exam Board, Jurisdiction, and Exam Year so you do not rely on an outdated or mismatched circular.',
    actions: [
      'Verify whether the circular status is Official Verified, Changed Notice, Conflicting, Expired, or Unavailable.',
      'Note the advance request cutoff window and check whether own-scribe or board-scribe options apply.',
    ],
  },
  {
    id: 'prepare_checklist',
    stepNumber: 2,
    label: '2. Document Checklist',
    shortLabel: '2. Checklist',
    plainSummary: 'Gather only the documents required by your board—keep clinical files physical and never enter sensitive IDs or OTPs here.',
    actions: [
      'Check whether you need a UDID / Benchmark Certificate or a Section 2(s) writing-limitation Appendix certificate.',
      'Prepare any scribe undertaking proforma before the portal or school deadline.',
    ],
  },
  {
    id: 'submit_request',
    stepNumber: 3,
    label: '3. Submit Request',
    shortLabel: '3. Submit',
    plainSummary: 'Submit your request through the official portal, school CWSN desk, or District Officer and save a written acknowledgment.',
    actions: [
      'Record your submission date and non-sensitive acknowledgment label in your device-only private tracker.',
      'Keep a printable summary of the active circular reference and requested accommodations.',
    ],
  },
  {
    id: 'track_decision',
    stepNumber: 4,
    label: '4. Track Decision',
    shortLabel: '4. Decision',
    plainSummary: 'Verify your admit card or written approval letter early enough to fix omissions before exam day.',
    actions: [
      'Check that extra time, scribe approval, assistive aids, and ground-floor centre details appear on the admit card.',
      'If approved partially or pending past the expected date, record the shortfall immediately.',
    ],
  },
  {
    id: 'file_appeal',
    stepNumber: 5,
    label: '5. Appeal & Grievance',
    shortLabel: '5. Appeal',
    plainSummary: 'If an accommodation is refused, delayed, or denied at the exam centre, escalate promptly with written provenance.',
    actions: [
      'Submit a written review to the board Controller / Regional Officer citing the exact circular reference and verification date.',
      'Escalate unresolved denials to the Chief/State Commissioner for Persons with Disabilities (CCPD/SCPD) or CPGRAMS.',
    ],
  },
]);

export const TERMINOLOGY_GLOSSARY = Object.freeze([
  {
    term: 'Benchmark Disability (RPwD Act, 2016)',
    plainMeaning:
      'A specified disability certified as 40% or more by a notified Government Medical Authority. This site never assesses or infers disability percentage.',
  },
  {
    term: 'Specified Disability (<40% Writing Limitation)',
    plainMeaning:
      'Under DEPwD’s August 2022 Office Memorandum, candidates with less than 40% disability who have difficulty writing may apply for a scribe/compensatory time using the prescribed Appendix medical certificate.',
  },
  {
    term: 'Compensatory Time (Extra Time)',
    plainMeaning:
      'Additional exam time—minimum 20 minutes per hour of examination under DEPwD baseline guidelines (e.g., 60 minutes for a 3-hour paper).',
  },
  {
    term: 'Own Scribe vs Board-Appointed Scribe',
    plainMeaning:
      'Some exams allow candidates to bring their own scribe (subject to qualification limits), while others require choosing a board-appointed scribe in advance.',
  },
  {
    term: 'CWSN / PwBD Nodal Desk',
    plainMeaning:
      'Children With Special Needs (school boards) or Persons with Benchmark Disabilities (recruitment/entrance exams) desk responsible for forwarding or approving requests.',
  },
  {
    term: 'CCPD / SCPD / CPGRAMS',
    plainMeaning:
      'Chief Commissioner (National) or State Commissioner for Persons with Disabilities, and the Centralised Public Grievance Redress and Monitoring System (pgportal.gov.in) for formal appeals.',
  },
]);

export const OFFICIAL_CORRECTION_HISTORY = Object.freeze([
  {
    id: 'hist-nta-2026-11',
    ruleId: 'nta-2026-changed-notice-scribe',
    examBoard: 'NTA',
    examYear: '2026-27',
    changedAt: '2026-12-01T08:45:00Z',
    changeType: 'changed_notice',
    summary: 'Updated NTA 2026-27 scribe undertaking requirement and marked 2024 proforma superseded.',
    officialSourceUrl: 'https://www.nta.ac.in',
    verifiedBy: 'Human Reviewer (Civic Catalog)',
  },
  {
    id: 'hist-upmsp-2026-11',
    ruleId: 'upmsp-2025-stale-expired-rule',
    examBoard: 'UPMSP',
    examYear: '2025-26',
    changedAt: '2026-11-12T14:20:00Z',
    changeType: 'stale_link_flagged',
    summary: 'Flagged UPMSP 2025-26 circular as expired (>180 days) and stale link pending 2026-27 DIOS notice.',
    officialSourceUrl: 'https://upmsp.edu.in',
    verifiedBy: 'Human Reviewer (Civic Catalog)',
  },
]);
