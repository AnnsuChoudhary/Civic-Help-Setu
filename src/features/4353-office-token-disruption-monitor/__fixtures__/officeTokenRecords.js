/**
 * Primary-source fixtures and scenario datasets for the Public Office Appointment Token
 * and Counter Service Disruption Monitor (#4353).
 *
 * Covers central, state, district, municipal, and institutional authorities, including
 * stale sources, conflicting primary notices, incomplete fields, and invalid upload fixtures.
 */

export const MONITOR_SCHEMA_VERSION = '1.0.0';

export const AUTHORITY_LEVELS = Object.freeze({
  central: {
    id: 'central',
    label: 'Central Government / Regulator',
    description: 'Union ministries, statutory bodies, and national agencies (e.g., MEA Passport Seva, UIDAI, EPFO).',
    defaultReviewIntervalDays: 14,
  },
  state: {
    id: 'state',
    label: 'State Department / Authority',
    description: 'State transport, revenue, social welfare, and state e-Governance portals.',
    defaultReviewIntervalDays: 14,
  },
  district: {
    id: 'district',
    label: 'District Administration / Collectorate',
    description: 'District Magistrate, SDM, Tehsil, and Sub-Registrar public counters.',
    defaultReviewIntervalDays: 7,
  },
  municipal: {
    id: 'municipal',
    label: 'Municipal Corporation / Local Body',
    description: 'Ward citizen service bureaus, birth/death registration, property tax, and civic utility counters.',
    defaultReviewIntervalDays: 7,
  },
  institutional: {
    id: 'institutional',
    label: 'Public Institution / Statutory Board',
    description: 'Public hospital medical record / disability boards, university verification cells, and statutory tribunals.',
    defaultReviewIntervalDays: 30,
  },
});

export const COUNTER_STATUSES = Object.freeze([
  'operational',
  'token_limited',
  'disrupted',
  'suspended',
]);

export const REVIEW_STATES = Object.freeze([
  'pending',
  'approved',
  'correction_needed',
  'rejected',
  'retired',
]);

export const DISRUPTION_CATEGORIES = Object.freeze([
  { id: 'token_exhausted_early', label: 'Daily tokens exhausted before published cutoff' },
  { id: 'portal_or_biometric_outage', label: 'Appointment portal / biometric / server outage' },
  { id: 'unannounced_counter_closure', label: 'Counter closed during published working hours' },
  { id: 'walkin_refusal_despite_notice', label: 'Walk-in or priority lane refused despite notice' },
  { id: 'unclear_cutoff_or_queue', label: 'Token cutoff or queue order changed without notice' },
]);

export const PLAIN_LANGUAGE_GLOSSARY = Object.freeze([
  {
    term: 'Prior Online Appointment Required',
    plainMeaning: 'You must book a date and time slot on the official government website before going. Walk-in entry is usually refused unless an official exception applies.',
  },
  {
    term: 'Same-Day Counter Token',
    plainMeaning: 'A numbered slip issued in person at the office gate or helpdesk on the morning of your visit. Tokens stop once the daily cap or cutoff time is reached.',
  },
  {
    term: 'Token Cutoff Window',
    plainMeaning: 'The latest time by which tokens are handed out. The office may remain open in the afternoon only for people who already hold a morning token.',
  },
  {
    term: 'Biometric / NIC Server Outage',
    plainMeaning: 'The central computer network or fingerprint/iris scanner is not working, which can pause all token processing even when the building is open.',
  },
  {
    term: 'Unverified Resident Report',
    plainMeaning: 'A pattern reported by visitors that has not yet been confirmed by an official notice or moderator check. Do not treat it as an official government closure.',
  },
]);

export const OFFICIAL_RECORD_SEEDS = Object.freeze([
  {
    id: 'central--delhi--psk-ito-herald-house--passport-counter',
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName: 'Passport Seva Kendra (PSK) - ITO Herald House',
    counterName: 'Fresh / Renewal Passport & Walk-in Tatkaal Helpdesk',
    authorityLevel: 'central',
    authority: 'Ministry of External Affairs (CPV Division)',
    jurisdiction: 'Delhi',
    district: 'Central Delhi',
    officeAddress: 'Herald House, 5A Bahadur Shah Zafar Marg, ITO, New Delhi 110002',
    timings: {
      workingDays: 'Monday to Friday (closed public holidays)',
      openTime: '09:00',
      closeTime: '17:30',
      lunchBreak: '13:30 - 14:00 (staggered counters)',
      tokenIssueWindow: '09:00 - 15:30 (slot-batch entry 15 mins prior)',
      effectiveFrom: '2026-01-15',
      effectiveTo: '2026-12-31',
    },
    appointmentRule: {
      mode: 'appointment_mandatory',
      summary: 'Confirmed online appointment with ARN receipt required; limited walk-in exceptions only for pre-approved senior citizen/medical emergency categories per RPO notice.',
      dailyTokenQuota: 950,
    },
    counterStatus: 'operational',
    counterNotice: 'Appointment slots released per RPO Delhi schedule; arrive no earlier than 15 minutes before slot batch.',
    bindingRequirements: [
      'Printed or digital Application Reference Number (ARN) appointment slip is mandatory at gate.',
      'Original documents plus self-attested copies must match the booked slot category.',
    ],
    explanatoryNotes: [
      'Entry security screening starts 15 minutes before your reporting batch.',
      'Keep original ID ready alongside the ARN SMS/PDF.',
    ],
    source: {
      sourceName: 'Passport Seva Portal - RPO Delhi Appointment & Walk-in Guidelines',
      authority: 'Ministry of External Affairs (CPV Division)',
      authorityLevel: 'central',
      jurisdiction: 'Delhi',
      url: 'https://www.passportindia.gov.in/',
      issueDate: '2026-11-10',
      lastCheckedAt: '2026-12-20T09:00:00.000Z',
      reviewIntervalDays: 14,
    },
    reviewState: 'approved',
    confidenceLevel: 'verified',
    missingFields: [],
    conflict: null,
    disruptionSummary: {
      verifiedFindingsCount: 0,
      unverifiedReportCount: 1,
      recentPattern: '1 unverified resident note regarding afternoon slot queuing delay.',
    },
    officialHandoffLinks: [
      { label: 'Passport Seva Official Portal', url: 'https://www.passportindia.gov.in/' },
      { label: 'CPGRAMS Central Grievance Portal', url: 'https://pgportal.gov.in/' },
    ],
  },
  {
    id: 'state--delhi--rto-sarai-kale-khan--dl-biometric-counter',
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName: 'Regional Transport Office (RTO) - Sarai Kale Khan',
    counterName: 'Driving Licence Biometric & Document Scrutiny Counter',
    authorityLevel: 'state',
    authority: 'Transport Department, Government of NCT of Delhi',
    jurisdiction: 'Delhi',
    district: 'South East Delhi',
    officeAddress: 'Ring Road, Sarai Kale Khan, New Delhi 110013',
    timings: {
      workingDays: 'Monday to Saturday (closed 2nd Saturday & state holidays)',
      openTime: '08:30',
      closeTime: '16:30',
      lunchBreak: '13:00 - 13:30',
      tokenIssueWindow: '08:30 - 12:30 (Sarathi slot verification)',
      effectiveFrom: '2026-04-01',
      effectiveTo: '2026-12-31',
    },
    appointmentRule: {
      mode: 'hybrid_slot_and_token',
      summary: 'Sarathi Parivahan slot booking required for driving tests and biometrics; manual gate token issued for fee rectification.',
      dailyTokenQuota: 400,
    },
    counterStatus: 'disrupted',
    counterNotice: 'Intermittent Sarathi/Vahan biometric sync slowdowns reported at Counter 3; rectification tokens stop at 12:30.',
    bindingRequirements: [
      'Sarathi appointment confirmation is mandatory for biometric capture and track test.',
      'Fee rectification counter closes token issuance at 12:30 sharp.',
    ],
    explanatoryNotes: [
      'Morning slots (09:00 - 11:00) typically experience shorter server queues.',
    ],
    source: {
      sourceName: 'Delhi Transport Department Sarathi Counter Circular',
      authority: 'Transport Department, Government of NCT of Delhi',
      authorityLevel: 'state',
      jurisdiction: 'Delhi',
      url: 'https://parivahan.gov.in/',
      issueDate: '2026-11-28',
      lastCheckedAt: '2026-12-19T10:30:00.000Z',
      reviewIntervalDays: 7,
    },
    reviewState: 'approved',
    confidenceLevel: 'verified',
    missingFields: [],
    conflict: null,
    disruptionSummary: {
      verifiedFindingsCount: 1,
      unverifiedReportCount: 4,
      recentPattern: 'Repeated Sarathi biometric latency reported between 11:30 and 13:00.',
    },
    officialHandoffLinks: [
      { label: 'Parivahan Sarathi Official Portal', url: 'https://parivahan.gov.in/' },
      { label: 'Delhi Transport Department', url: 'https://transport.delhi.gov.in/' },
    ],
  },
  {
    id: 'district--delhi--south-collectorate--edistrict-certificate-counter',
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName: 'District Magistrate Office - South Delhi (Saket)',
    counterName: 'e-District Income / Caste / Domicile Verification Counter',
    authorityLevel: 'district',
    authority: 'Revenue Department, District Magistrate South Delhi',
    jurisdiction: 'Delhi',
    district: 'South Delhi',
    officeAddress: 'MB Road, Saket, New Delhi 110030',
    timings: {
      workingDays: 'Monday to Friday',
      openTime: '09:30',
      closeTime: '17:30',
      lunchBreak: '13:30 - 14:00',
      tokenIssueWindow: '09:30 - 13:00',
      effectiveFrom: '2026-06-01',
      effectiveTo: '2026-12-31',
    },
    appointmentRule: {
      mode: 'in_person_token',
      summary: 'Walk-in token issued at ground-floor facilitation desk upon presenting e-District acknowledgement number.',
      dailyTokenQuota: 250,
    },
    counterStatus: 'token_limited',
    counterNotice: 'CONFLICTING NOTICE: District web notice lists 13:00 token cutoff, while gate board circular dated 2026-12-01 states 12:15 cutoff.',
    bindingRequirements: [
      'Online e-District application number is required before a counter verification token is issued.',
    ],
    explanatoryNotes: [
      'Arrive before 11:30 until the cutoff discrepancy between the district website and gate board is resolved.',
    ],
    source: {
      sourceName: 'e-District Delhi South Verification Desk Notice',
      authority: 'Revenue Department, District Magistrate South Delhi',
      authorityLevel: 'district',
      jurisdiction: 'Delhi',
      url: 'https://edistrict.delhigovt.nic.in/',
      issueDate: '2026-10-01',
      lastCheckedAt: '2026-12-18T08:00:00.000Z',
      reviewIntervalDays: 7,
    },
    reviewState: 'correction_needed',
    confidenceLevel: 'conflicting',
    missingFields: [],
    conflict: {
      hasConflict: true,
      summary: 'District portal lists token cutoff as 13:00, whereas office notice board circular specifies 12:15 due to biometric load.',
      conflictingSourceName: 'SDM Saket Gate Circular 12/2026',
      conflictingSourceUrl: 'https://dmsouth.delhi.gov.in/',
      conflictingIssueDate: '2026-12-01',
    },
    disruptionSummary: {
      verifiedFindingsCount: 1,
      unverifiedReportCount: 3,
      recentPattern: '3 unverified resident reports of tokens ending at 12:10.',
    },
    officialHandoffLinks: [
      { label: 'e-District Delhi Portal', url: 'https://edistrict.delhigovt.nic.in/' },
      { label: 'Delhi Public Grievance Monitoring System', url: 'https://pgms.delhi.gov.in/' },
    ],
  },
  {
    id: 'municipal--maharashtra--bmc-k-west-cfc--birth-death-tax-counter',
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName: 'Municipal Ward Citizen Facilitation Centre (K-West Ward)',
    counterName: 'Birth/Death Certificate & Property Tax Counter',
    authorityLevel: 'municipal',
    authority: 'Brihanmumbai Municipal Corporation (BMC)',
    jurisdiction: 'Maharashtra',
    district: 'Mumbai Suburban',
    officeAddress: 'Paliram Road, Andheri West, Mumbai 400058',
    timings: {
      workingDays: 'Monday to Friday (1st, 3rd, 5th Saturdays half-day)',
      openTime: '09:45',
      closeTime: '17:30',
      lunchBreak: '13:30 - 14:15',
      tokenIssueWindow: '09:45 - 15:00',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
    },
    appointmentRule: {
      mode: 'walk_in_token_or_online',
      summary: 'Walk-in numbered tokens issued at CFC desk; online self-service available for verified digitally signed records.',
      dailyTokenQuota: 180,
    },
    counterStatus: 'operational',
    counterNotice: 'STALE RECORD WARNING: Last verified over 120 days ago; confirm Saturday counter timing before travel.',
    bindingRequirements: [
      'Hospital discharge / municipal registration reference required for birth or death record correction.',
    ],
    explanatoryNotes: [
      'Senior citizens and persons with disabilities may request Counter 1 priority queue.',
    ],
    source: {
      sourceName: 'BMC Citizen Facilitation Centre Directory',
      authority: 'Brihanmumbai Municipal Corporation (BMC)',
      authorityLevel: 'municipal',
      jurisdiction: 'Maharashtra',
      url: 'https://portal.mcgm.gov.in/',
      issueDate: '2026-05-12',
      lastCheckedAt: '2026-07-01T10:00:00.000Z',
      reviewIntervalDays: 30,
    },
    reviewState: 'approved',
    confidenceLevel: 'stale',
    missingFields: [],
    conflict: null,
    disruptionSummary: {
      verifiedFindingsCount: 0,
      unverifiedReportCount: 0,
      recentPattern: 'No recent disruption reports.',
    },
    officialHandoffLinks: [
      { label: 'BMC Official Portal', url: 'https://portal.mcgm.gov.in/' },
      { label: 'Maharashtra Aaple Sarkar Grievance', url: 'https://grievances.maharashtra.gov.in/' },
    ],
  },
  {
    id: 'institutional--karnataka--public-hospital-udid-board--medical-board-counter',
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName: 'District General Hospital - UDID Disability Assessment Board',
    counterName: 'Medical Board Verification & UDID Counter',
    authorityLevel: 'institutional',
    authority: 'Department of Empowerment of Persons with Disabilities / State Medical Board',
    jurisdiction: 'Karnataka',
    district: 'Bengaluru Urban',
    officeAddress: 'Hospital OPD Block B, Ground Floor, Bengaluru 560002',
    timings: {
      workingDays: 'Tuesday & Thursday (Board Assessment Days)',
      openTime: '09:00',
      closeTime: '13:30',
      lunchBreak: null,
      tokenIssueWindow: '08:30 - 10:30',
      effectiveFrom: '2026-08-01',
      effectiveTo: '2026-12-31',
    },
    appointmentRule: {
      mode: 'referral_and_token',
      summary: 'Swavlamban UDID registration receipt required; morning board slip issued on assessment days.',
      dailyTokenQuota: null,
    },
    counterStatus: 'suspended',
    counterNotice: 'INCOMPLETE SOURCE: Lunch break, daily token quota, and specialist roster are not published in the primary notice; awaiting verification.',
    bindingRequirements: [
      'Swavlamban UDID enrolment number and prior specialist evaluation notes are required.',
    ],
    explanatoryNotes: [
      'Verify directly with hospital Medical Superintendent office if travelling from outside the city.',
    ],
    source: {
      sourceName: 'Swavlamban UDID Assessment Camp Schedule',
      authority: 'Department of Empowerment of Persons with Disabilities',
      authorityLevel: 'institutional',
      jurisdiction: 'Karnataka',
      url: 'https://www.swavlambancard.gov.in/',
      issueDate: '2026-09-15',
      lastCheckedAt: '2026-12-10T09:00:00.000Z',
      reviewIntervalDays: 14,
    },
    reviewState: 'pending',
    confidenceLevel: 'partial',
    missingFields: ['lunchBreak', 'dailyTokenQuota', 'wheelchairTokenLane'],
    conflict: null,
    disruptionSummary: {
      verifiedFindingsCount: 0,
      unverifiedReportCount: 2,
      recentPattern: '2 unverified visitor reports noting Thursday specialist board rescheduled.',
    },
    officialHandoffLinks: [
      { label: 'Swavlamban UDID Official Portal', url: 'https://www.swavlambancard.gov.in/' },
      { label: 'CPGRAMS Official Grievance Portal', url: 'https://pgportal.gov.in/' },
    ],
  },
]);

export const INVALID_UPLOAD_FIXTURES = Object.freeze([
  {
    id: 'invalid-html-script',
    name: 'payload.html',
    type: 'text/html',
    size: 128,
    bytes: new TextEncoder().encode('<script>alert(1)</script>'),
    expectedReason: 'Unsupported file type',
  },
  {
    id: 'invalid-svg-xss',
    name: 'receipt.svg',
    type: 'image/svg+xml',
    size: 96,
    bytes: new TextEncoder().encode('<svg onload="alert(1)"></svg>'),
    expectedReason: 'Unsupported file type',
  },
  {
    id: 'invalid-spoofed-png',
    name: 'fake-receipt.png',
    type: 'image/png',
    size: 32,
    bytes: new TextEncoder().encode('MZ\x90\x00not-a-real-png-binary'),
    expectedReason: 'File signature does not match',
  },
  {
    id: 'invalid-oversized',
    name: 'huge-scan.pdf',
    type: 'application/pdf',
    size: 3 * 1024 * 1024,
    bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]),
    expectedReason: 'exceeds maximum allowed size',
  },
]);
