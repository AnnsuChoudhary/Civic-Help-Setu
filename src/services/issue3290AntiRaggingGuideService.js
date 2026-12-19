/**
 * issue3290AntiRaggingGuideService.js
 *
 * Issue #3290: Anti-Ragging Complaint Confidentiality and University Escalation Guide.
 *
 * Explains official UGC anti-ragging reporting channels, confidentiality options,
 * institutional responsibilities, retaliation safeguards, immediate safety vs.
 * institutional complaint processing, follow-up steps for students and families,
 * and a local-only private incident-preparation checklist without publishing
 * allegations or collecting sensitive PII.
 */

export const ISSUE_3290_METADATA = Object.freeze({
  issueNumber: 3290,
  title: 'Anti-Ragging Complaint Confidentiality and University Escalation Guide',
  domain: 'higher-education-safety',
  lastVerified: '2026-12-16',
  publishesAllegations: false,
  collectsSensitivePII: false,
  localOnlyPreparation: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NO_PUBLISHING_AND_PRIVACY_NOTICE =
  'Informational guidance only. Keep incident-preparation notes strictly private for official submission to authorized anti-ragging authorities or police. Never publish allegations, names of students, or raw evidence on social media or public forums, and never enter Aadhaar, PAN, passwords, OTPs, or bank details.';

export const OFFICIAL_ANTI_RAGGING_SOURCES = Object.freeze([
  {
    id: 'ugc-antiragging-portal',
    title: 'National Anti-Ragging Portal & 24x7 Helpline',
    authority: 'University Grants Commission (UGC) / Monitoring Agency',
    url: 'https://www.antiragging.in',
    helpline: '1800-180-5522',
    email: 'helpline@antiragging.in',
    regulationRef: 'UGC Anti-Ragging Helpline & Undertaking System',
    publishedDate: '2009-07-04',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: '24x7 toll-free complaint registration, tracking, and mandatory online student/parent undertaking',
  },
  {
    id: 'ugc-regulations-2009',
    title: 'UGC Regulations on Curbing the Menace of Ragging in Higher Educational Institutions, 2009',
    authority: 'University Grants Commission (UGC)',
    url: 'https://www.ugc.gov.in',
    regulationRef: 'Gazette Notification No. F.1-16/2007(CPP-II)',
    publishedDate: '2009-07-04',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Defines ragging, mandatory Anti-Ragging Committee & Squad duties, 24-hour FIR rule, and penalties (Regulation 9)',
  },
  {
    id: 'ugc-regulations-third-amendment-2016',
    title: 'UGC Curbing the Menace of Ragging (Third Amendment) Regulations, 2016',
    authority: 'University Grants Commission (UGC)',
    url: 'https://www.ugc.gov.in',
    regulationRef: '3rd Amendment to 2009 Regulations (expanding discriminatory/mental abuse grounds)',
    publishedDate: '2016-06-29',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Clarifies ragging includes physical/mental abuse on grounds of colour, race, religion, caste, ethnicity, gender, sexual orientation, appearance, nationality, regional origins, linguistic identity, place of birth/residence, or economic background',
  },
  {
    id: 'ugc-esamadhaan',
    title: 'UGC e-Samadhaan Online Grievance Portal',
    authority: 'University Grants Commission (UGC)',
    url: 'https://samadhaan.ugc.ac.in',
    regulationRef: 'UGC Student Grievance Redressal & Escalation Portal',
    publishedDate: '2022-09-05',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Escalation portal when an institution fails to act on ragging or student grievances',
  },
  {
    id: 'erss-112',
    title: 'Emergency Response Support System (ERSS - 112)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://112.gov.in',
    helpline: '112',
    regulationRef: 'National Emergency Police / Medical / Rescue Dispatch',
    publishedDate: '2019-02-19',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope: 'Immediate emergency response for active physical threat, assault, wrongful confinement, or medical emergency',
  },
]);

export const RESPONSE_PATHWAYS = Object.freeze({
  IMMEDIATE_EMERGENCY: 'immediate_safety_emergency',
  INSTITUTIONAL_PROCESSING: 'institutional_complaint_processing',
});

export const RESPONSE_PATHWAY_GUIDES = Object.freeze([
  {
    pathway: RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY,
    title: 'Immediate Safety & Emergency Response',
    urgency: 'IMMEDIATE',
    publishesAllegations: false,
    whenToUse:
      'Active physical assault, threat of violence, unlawful confinement in a hostel/room, severe medical injury, or acute safety risk.',
    keyDistinction:
      'Physical safety and medical care take absolute priority over university committee procedures. Do NOT wait for administrative hours or Anti-Ragging Committee meetings.',
    steps: [
      'Move immediately to a safe, supervised place (campus security gate, warden office, trusted faculty office, or off-campus safe location).',
      'Call 112 (Emergency Response Support System) or local police, and seek urgent medical attention (108/102 or nearest hospital; request Medico-Legal Case documentation if injured).',
      'Alert a parent/guardian or trusted family contact with your current safe location.',
      'Once physically safe, preserve time-sensitive evidence privately (medical slip, emergency call log, CCTV time window) without posting anything publicly.',
    ],
  },
  {
    pathway: RESPONSE_PATHWAYS.INSTITUTIONAL_PROCESSING,
    title: 'Institutional & Regulatory Complaint Processing',
    urgency: 'FORMAL_WORKFLOW',
    publishesAllegations: false,
    whenToUse:
      'After immediate safety is secured, or for ongoing/non-emergent ragging, intimidation, coercion, extortion, or institutional inaction.',
    keyDistinction:
      'Operates under UGC Regulations, 2009 through the Head of Institution, Anti-Ragging Squad, Anti-Ragging Committee, and UGC escalation portals.',
    steps: [
      'Submit a formal complaint via the National Anti-Ragging Helpline (1800-180-5522 / helpline@antiragging.in / https://www.antiragging.in) and/or in writing to the Head of Institution / Anti-Ragging Committee.',
      'Explicitly select your confidentiality preference and request interim protective accommodations (hostel wing change, escort, or academic/attendance protection).',
      'Record the official complaint docket number / written acknowledgement with date and time.',
      'Track institutional milestones (Anti-Ragging Squad spot check, mandatory 24-hour police FIR in cognizable cases, and Anti-Ragging Committee inquiry) and escalate to UGC if delayed.',
    ],
  },
]);

export const REPORTING_CHANNELS = Object.freeze([
  {
    id: 'national-anti-ragging-helpline',
    name: 'National Anti-Ragging Helpline & Portal',
    channelType: 'national_ugc_helpline',
    contact: '1800-180-5522 (24x7 Toll-Free) / helpline@antiragging.in',
    url: 'https://www.antiragging.in',
    supportsConfidentialFiling: true,
    supportsFamilyFiling: true,
    sourceLastVerified: '2026-12-16',
    role: 'Registers complaints centrally, forwards alerts to the institution Head, police/district authorities, and tracks action taken.',
  },
  {
    id: 'institutional-committee',
    name: 'University / College Anti-Ragging Committee, Squad & Proctor',
    channelType: 'institutional_body',
    contact: 'Institution-specific (verify on your university website, hostel noticeboard, or admission prospectus)',
    url: 'https://www.ugc.gov.in',
    supportsConfidentialFiling: true,
    supportsFamilyFiling: true,
    sourceLastVerified: '2026-12-16',
    role: 'Conducts immediate spot inquiries (Squad), takes interim protective steps, files FIR within 24 hours where required, and adjudicates Regulation 9 penalties (Committee).',
  },
  {
    id: 'ugc-esamadhaan-escalation',
    name: 'UGC e-Samadhaan Portal (Escalation for Inaction or Cover-Up)',
    channelType: 'regulatory_escalation',
    contact: 'https://samadhaan.ugc.ac.in',
    url: 'https://samadhaan.ugc.ac.in',
    supportsConfidentialFiling: true,
    supportsFamilyFiling: true,
    sourceLastVerified: '2026-12-16',
    role: 'Formal regulatory escalation if the college/university delays inquiry, pressures the student to compromise, or ignores helpline alerts.',
  },
  {
    id: 'police-erss-112',
    name: 'Local Police / Emergency Response Support System (112)',
    channelType: 'law_enforcement',
    contact: '112 (Emergency) / Local Police Station',
    url: 'https://112.gov.in',
    supportsConfidentialFiling: false,
    supportsFamilyFiling: true,
    sourceLastVerified: '2026-12-16',
    role: 'Independent criminal law enforcement for assault, wrongful restraint, criminal intimidation, extortion, or threats; available directly even if the university delays.',
  },
]);

export const CONFIDENTIALITY_OPTIONS = Object.freeze([
  {
    id: 'confidential_identity_protected',
    label: 'Confidential / Identity-Protected Complaint',
    whoCanFile: ['Affected student', 'Parent / guardian', 'Faculty or warden'],
    visibilityRule:
      'Complainant and witness identities are shared strictly on a need-to-know basis with authorized Anti-Ragging Committee/Squad members and withheld from accused students during inquiry where permissible.',
    tradeOffs:
      'Maintains victim protection while allowing full formal disciplinary action; ask for written confirmation that identity is sealed in inquiry notices.',
  },
  {
    id: 'family_or_third_party_report',
    label: 'Parent / Family / Third-Party Representative Filing',
    whoCanFile: ['Parent / legal guardian', 'Fellow student', 'Warden or faculty member'],
    visibilityRule:
      'UGC Regulations permit third parties and parents/guardians to lodge complaints so an intimidated student does not have to confront hostel/campus seniors alone.',
    tradeOffs:
      'Reduces direct pressure on the student; coordinate with the institution on safe communication channels with the student.',
  },
  {
    id: 'anonymous_tip_for_inspection',
    label: 'Anonymous Information / Tip',
    whoCanFile: ['Any student, parent, or bystander'],
    visibilityRule:
      'Does not disclose complainant identity; triggers Anti-Ragging Squad surprise hostel/campus inspections and preventive vigilance.',
    tradeOffs:
      'Protects absolute anonymity, but formal individual penalties against named perpetrators may require independent corroborating evidence (CCTV, warden spot report, or witness statements).',
  },
]);

export const INSTITUTIONAL_RESPONSIBILITIES = Object.freeze([
  {
    id: 'governance-and-prevention',
    stage: 'Prevention & Mandatory Structures',
    regulationBasis: 'UGC Regulations, 2009 — Regulation 6',
    duties: [
      'Constitute an Anti-Ragging Committee (headed by the Head of Institution with civil/police, media, NGO, faculty, parent, and student representatives) and an Anti-Ragging Squad for surprise checks.',
      'Display 24x7 Anti-Ragging Helpline (1800-180-5522) and local nodal contacts prominently in hostels, mess halls, classrooms, and prospectus.',
      'Obtain mandatory annual online anti-ragging undertakings from students and parents/guardians.',
    ],
  },
  {
    id: 'immediate-action-and-fir',
    stage: 'Complaint Receipt & 24-Hour FIR Duty',
    regulationBasis: 'UGC Regulations, 2009 — Regulation 7 & 8',
    duties: [
      'Take immediate cognizance of any ragging report from a student, parent, helpline, or anonymous inspection.',
      'Ensure the Head of Institution files an FIR with the local police within 24 hours of receipt of information or Anti-Ragging Squad recommendation in cognizable/serious incidents.',
      'Preserve relevant campus CCTV footage and hostel entry/duty logs promptly before routine overwrite.',
    ],
  },
  {
    id: 'inquiry-and-penalties',
    stage: 'Inquiry, Sanctions & UGC Reporting',
    regulationBasis: 'UGC Regulations, 2009 — Regulation 9',
    duties: [
      'Conduct an impartial Anti-Ragging Committee inquiry and impose proportionate Regulation 9 penalties (suspension, hostel expulsion, rustication, cancellation of admission, withholding scholarships/results).',
      'Report action taken to the UGC Anti-Ragging Monitoring Agency and affiliating university without suppression.',
    ],
  },
]);

export const RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS = Object.freeze([
  {
    id: 'non-retaliation-academic-protection',
    title: 'Protection Against Academic or Administrative Retaliation',
    safeguard:
      'Complainants and witnesses must not face adverse attendance marks, grade penalties, exam debarment, hostel eviction, or scholarship denial for reporting ragging in good faith.',
    regulationBasis: 'UGC Regulations, 2009 (Institutional Duty of Care & Fair Inquiry)',
    sourceDate: '2009-07-04',
    lastVerified: '2026-12-16',
  },
  {
    id: 'no-forced-compromise',
    title: 'Prohibition of Coerced "Compromise" or Forced Withdrawal',
    safeguard:
      'Hostel wardens, seniors, or staff cannot pressure a student or family into signing an informal apology, compromise letter, or complaint withdrawal in place of statutory inquiry.',
    regulationBasis: 'UGC Regulations, 2009 — Mandatory Institutional Action & Monitoring',
    sourceDate: '2009-07-04',
    lastVerified: '2026-12-16',
  },
  {
    id: 'identity-and-record-confidentiality',
    title: 'Identity, Witness & Counselling Record Confidentiality',
    safeguard:
      'Complainant/witness identities and medical/counselling records must be restricted to authorized committee/law-enforcement personnel and never circulated in public notices or peer groups.',
    regulationBasis: 'UGC Anti-Ragging Framework & Privacy Safeguards',
    sourceDate: '2016-06-29',
    lastVerified: '2026-12-16',
  },
  {
    id: 'interim-protective-relocation',
    title: 'Interim Safety Separation & Hostel/Escort Support',
    safeguard:
      'Institutions must ensure immediate physical separation (suspending/relocating accused students or offering safe voluntary hostel transfer and campus escort) without penalizing the complainant.',
    regulationBasis: 'UGC Regulations, 2009 — Preventive & Protective Measures',
    sourceDate: '2009-07-04',
    lastVerified: '2026-12-16',
  },
]);

export const STUDENT_AND_FAMILY_FOLLOW_UP_STEPS = Object.freeze([
  {
    step: 1,
    actor: 'Student & Family',
    title: 'Confirm Physical Safety & Medical Care',
    detail: 'Ensure the student is in a secure room/location with trusted support; retain any medical or MLC record privately if physical or severe psychological harm occurred.',
  },
  {
    step: 2,
    actor: 'Student / Parent / Guardian',
    title: 'Save Official Docket & Written Acknowledgements',
    detail: 'Keep the National Anti-Ragging Helpline docket number (1800-180-5522 / antiragging.in) and dated receipt/email acknowledgement of the written institutional complaint.',
  },
  {
    step: 3,
    actor: 'Student & Family',
    title: 'Request Written Interim Safeguards',
    detail: 'Ask the Head of Institution / Chief Warden in writing for protective hostel separation, CCTV footage preservation for the incident time window, and attendance/exam protection.',
  },
  {
    step: 4,
    actor: 'Student & Family',
    title: 'Track Institutional Milestones Without Public Posting',
    detail: 'Follow up on Anti-Ragging Squad inquiry, 24-hour police FIR confirmation (for cognizable offences), and Committee findings without posting allegations or names publicly.',
  },
  {
    step: 5,
    actor: 'Student & Family (Escalation)',
    title: 'Escalate Delay, Cover-Up, or Retaliation Externally',
    detail: 'If the institution delays action, suppresses the complaint, or permits retaliation, escalate with the docket ID to UGC Helpline (1800-180-5522), UGC e-Samadhaan (https://samadhaan.ugc.ac.in), the affiliating university/regulator, or local police (112).',
  },
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'secretKeyword', regex: /\b(?:otp|password|pin)\s*[:=]?\s*\S+/gi, replacement: '[REDACTED-CREDENTIAL]' },
]);

const DISALLOWED_PUBLIC_FIELDS = Object.freeze([
  'namedAccused',
  'accusedNames',
  'victimName',
  'witnessNames',
  'hostelRoomNumber',
  'publicPostText',
]);

/**
 * Checks whether a string contains sensitive PII such as Aadhaar, PAN,
 * phone number, email, bank account number, or OTP/password tokens.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_PII_PATTERNS.some((p) => {
    p.regex.lastIndex = 0;
    return p.regex.test(input);
  });
}

/**
 * Redacts sensitive PII patterns from free-text input.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Evaluates source verification freshness against a reference date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const diffMs = referenceDate.getTime() - parsed.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { state: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= 180) {
    return { state: 'aging', ageDays, needsReview: false };
  }
  return { state: 'stale', ageDays, needsReview: true };
}

/**
 * Distinguishes immediate safety/emergency response from institutional complaint
 * processing based on present risk indicators.
 */
export function classifySituationRoute(indicators = {}) {
  const {
    immediateDanger = false,
    medicalEmergency = false,
    unlawfulConfinement = false,
    activeThreat = false,
  } = indicators && typeof indicators === 'object' ? indicators : {};

  const requiresImmediateEmergency = Boolean(
    immediateDanger || medicalEmergency || unlawfulConfinement || activeThreat
  );

  const primaryPathway = requiresImmediateEmergency
    ? RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY
    : RESPONSE_PATHWAYS.INSTITUTIONAL_PROCESSING;

  const primaryGuide = RESPONSE_PATHWAY_GUIDES.find((g) => g.pathway === primaryPathway);

  return {
    primaryPathway,
    requiresImmediateEmergency,
    urgency: primaryGuide.urgency,
    title: primaryGuide.title,
    keyDistinction: primaryGuide.keyDistinction,
    recommendedSteps: primaryGuide.steps,
    followWithInstitutionalComplaint: requiresImmediateEmergency,
    publishesAllegations: false,
  };
}

/**
 * Builds a private, local-only incident-preparation checklist without publishing
 * allegations or storing sensitive PII or named individuals.
 */
export function createPrivateIncidentPreparationChecklist(options = {}) {
  const input = options && typeof options === 'object' && !Array.isArray(options) ? options : {};

  const confidentiality =
    CONFIDENTIALITY_OPTIONS.find((c) => c.id === input.confidentialityOption) ||
    CONFIDENTIALITY_OPTIONS[0];

  const route = classifySituationRoute(input.riskIndicators);

  const blockedFields = [];
  for (const field of DISALLOWED_PUBLIC_FIELDS) {
    if (input[field] !== undefined && input[field] !== null && String(input[field]).trim() !== '') {
      blockedFields.push(field);
    }
  }

  const rawNotes = typeof input.privateNotes === 'string' ? input.privateNotes : '';
  const notesContainedPII = containsSensitivePII(rawNotes);
  const sanitizedPrivateNotes = notesContainedPII ? redactSensitiveText(rawNotes) : rawNotes.trim();
  const publicPostingBlocked = Boolean(input.publishPublicly) || blockedFields.length > 0;

  const items = [];

  if (route.requiresImmediateEmergency) {
    items.push({
      id: 'prep-immediate-safety',
      category: 'emergency_safety',
      label: 'Move to a safe supervised location and call 112 / seek immediate medical care (retain MLC/medical slip privately)',
      mandatory: true,
      completed: false,
    });
  }

  items.push(
    {
      id: 'prep-timeline',
      category: 'factual_notes',
      label: 'Record private date, approximate time window, and general campus/hostel zone (do not publish names or details online)',
      mandatory: true,
      completed: false,
    },
    {
      id: 'prep-evidence-preservation',
      category: 'evidence',
      label: 'Preserve private copies of screenshots, call/message logs, or medical slips and note CCTV camera locations/time window for preservation request',
      mandatory: true,
      completed: false,
    },
    {
      id: 'prep-confidentiality-choice',
      category: 'confidentiality',
      label: `Confirm filing preference: ${confidentiality.label} (request sealed identity handling in writing)`,
      mandatory: true,
      completed: false,
    },
    {
      id: 'prep-interim-protections',
      category: 'safeguards',
      label: 'List needed interim safeguards (hostel room/wing separation, campus escort, attendance/exam protection)',
      mandatory: false,
      completed: false,
    },
    {
      id: 'prep-official-submission',
      category: 'official_channel',
      label: 'Submit via UGC Anti-Ragging Helpline (1800-180-5522 / https://www.antiragging.in) and/or institutional Anti-Ragging Committee, and save the docket ID',
      mandatory: true,
      completed: false,
    }
  );

  return {
    issueNumber: 3290,
    localOnly: true,
    publishesAllegations: false,
    sharedPublicly: false,
    publicPostingBlocked,
    blockedFields,
    notesContainedPII,
    sanitizedPrivateNotes,
    pathway: route.primaryPathway,
    requiresImmediateEmergency: route.requiresImmediateEmergency,
    confidentialityOption: confidentiality,
    items,
    noPublicPostingNotice: NO_PUBLISHING_AND_PRIVACY_NOTICE,
  };
}

/**
 * Exports a privacy-safe local preparation summary that omits raw notes,
 * names, and sensitive PII, and never publishes allegations.
 */
export function exportPrivateChecklistSummary(checklist) {
  if (!checklist || typeof checklist !== 'object') {
    throw new Error('Valid preparation checklist object is required.');
  }
  const items = Array.isArray(checklist.items) ? checklist.items : [];
  const completedCount = items.filter((item) => Boolean(item.completed)).length;

  return {
    issueNumber: 3290,
    localOnly: true,
    publishesAllegations: false,
    sharedPublicly: false,
    pathway: checklist.pathway || RESPONSE_PATHWAYS.INSTITUTIONAL_PROCESSING,
    confidentialityOptionId: checklist.confidentialityOption?.id || CONFIDENTIALITY_OPTIONS[0].id,
    totalItems: items.length,
    completedCount,
    exportedAt: new Date().toISOString(),
    noPublicPostingNotice: NO_PUBLISHING_AND_PRIVACY_NOTICE,
  };
}

/**
 * Returns the complete Anti-Ragging Confidentiality and University Escalation Guide,
 * optionally filtered by pathway or referenceDate for source-freshness checks.
 */
export function getAntiRaggingGuideOverview(options = {}) {
  const { pathway = null, referenceDate = new Date() } =
    options && typeof options === 'object' ? options : {};

  const sourcesWithFreshness = OFFICIAL_ANTI_RAGGING_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  const responsePathways = pathway
    ? RESPONSE_PATHWAY_GUIDES.filter((p) => p.pathway === pathway)
    : RESPONSE_PATHWAY_GUIDES;

  return {
    metadata: ISSUE_3290_METADATA,
    privacyNotice: NO_PUBLISHING_AND_PRIVACY_NOTICE,
    officialSources: sourcesWithFreshness,
    responsePathways,
    reportingChannels: REPORTING_CHANNELS,
    confidentialityOptions: CONFIDENTIALITY_OPTIONS,
    institutionalResponsibilities: INSTITUTIONAL_RESPONSIBILITIES,
    retaliationAndConfidentialitySafeguards: RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS,
    followUpSteps: STUDENT_AND_FAMILY_FOLLOW_UP_STEPS,
  };
}
