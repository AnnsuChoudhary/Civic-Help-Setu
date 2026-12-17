/**
 * issue3362RailwayLuggageReportingService.js
 *
 * Issue #3362: Railway Luggage Loss, Theft and Damage Reporting Guide.
 *
 * Provides a step-by-step civic guide for reporting missing, stolen, or
 * damaged luggage during Indian Railways travel and preserving relevant
 * journey records without publishing passenger names, PNRs, or contact details.
 *
 * Acceptance Criteria Covered:
 *   1. Explains onboard/station reporting and official complaint channels.
 *   2. Provides a structured checklist for train, coach, berth, journey,
 *      property, and record-preservation details.
 *   3. Distinguishes lost property from theft (with urgent police reporting)
 *      and booked/unbooked luggage damage.
 *   4. Strictly prevents publishing passenger names, PNRs, or contact details.
 */

export const ISSUE_3362_METADATA = Object.freeze({
  issueNumber: 3362,
  title: 'Railway Luggage Loss, Theft and Damage Reporting Guide',
  jurisdiction: 'India (Indian Railways / GRP / RPF)',
  lastVerified: '2026-12-17',
  publishesPassengerNames: false,
  publishesPnrDetails: false,
  publishesContactDetails: false,
  guaranteesRecoveryOrCompensation: false,
  localOnlyPreparation: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const PRIVACY_NON_PUBLICATION_NOTICE =
  'PRIVACY & NON-PUBLICATION RULE: Never publish passenger names, PNR numbers, ticket numbers, phone numbers, email addresses, home addresses, Aadhaar/PAN, or bank/UPI details in public boards, social posts, or exported shareable summaries. Keep personal identifiers strictly offline for direct verification with RailMadad (139), Station Master, Lost Property Office (LPO), RPF, or GRP.';

export const URGENT_SAFETY_AND_REPORTING_NOTICE =
  'URGENT SAFETY & REPORTING NOTICE: For active theft, snatching, lock/chain cutting, drugging, or suspect sighting, call 112 (ERSS Police) and 139 (RailMadad / RPF) immediately and alert the onboard TTE/Train Superintendent or RPF escort. Never jump from or chase a suspect off a moving train.';

export const NO_GUARANTEE_DISCLAIMER =
  'INFORMATIONAL GUIDANCE NOTICE: This guide explains official Indian Railways, RPF, GRP, and statutory claim procedures for citizen preparation only. It does NOT constitute legal advice and does NOT guarantee property recovery, FIR registration outcomes, or compensation under the Railways Act, 1989.';

export const OFFICIAL_RAIL_LUGGAGE_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'railmadad-portal',
    title: 'RailMadad — Indian Railways Passenger Assistance & Helpline 139',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://railmadad.indianrailways.gov.in',
    channelType: 'onboard_and_station_complaint',
    scope:
      '24x7 official portal and Helpline 139 for logging onboard/station lost luggage, theft alerts, coach security defects, and damage grievances with a Complaint Reference Number.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indian-railways-portal',
    title: 'Ministry of Railways / Indian Railways Official Portal',
    authority: 'Ministry of Railways (Railway Board), Government of India',
    url: 'https://indianrailways.gov.in',
    channelType: 'railway_rules_and_lpo',
    scope:
      'Official Zonal Railway directories, Operation Amanat (RPF recovered left-behind luggage), Station Lost Property Office (LPO) rules, and Parcel/Luggage booking rules.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erss-112-portal',
    title: 'Emergency Response Support System (ERSS — Helpline 112)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://112.gov.in',
    channelType: 'urgent_police_dispatch',
    scope:
      '24x7 urgent emergency police response for onboard/station theft, robbery, snatching, drugging, or active security threats, coordinating with state Police and GRP.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'digital-police-portal',
    title: 'Digital Police Citizen Portal (MHA / State Police & GRP Reference)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://digitalpolice.gov.in',
    channelType: 'police_fir_and_lost_report',
    scope:
      'Official national police citizen gateway linking to state police/GRP services for cognizable theft FIR / Zero FIR guidance and non-cognizable Lost Property reports.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-code-railways-act',
    title: 'India Code — The Railways Act, 1989 (Sections 93, 99, 100, 103 & 106)',
    authority: 'Legislative Department, Ministry of Law and Justice, Government of India',
    url: 'https://indiacode.nic.in',
    channelType: 'statutory_framework',
    scope:
      'Statutory rules distinguishing unbooked personal luggage (Section 100), booked luggage/parcel liability (Sections 93, 99, 103), and the 6-month written claim notice (Section 106).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erct-tribunal-portal',
    title: 'Railway Claims Tribunal (e-RCT Official Portal)',
    authority: 'Ministry of Railways / Railway Claims Tribunal, Government of India',
    url: 'https://erct.gov.in',
    channelType: 'claims_tribunal',
    scope:
      'Official portal for statutory compensation claims involving booked luggage/parcels or actionable railway liability under Section 13 of the RCT Act, 1987.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    channelType: 'administrative_escalation',
    scope:
      'Formal escalation channel when RailMadad complaints, Station Master memos, or Zonal Railway parcel claim acknowledgements face unresolved administrative delays.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const VERIFIED_RAIL_HELPLINES = Object.freeze([
  Object.freeze({
    id: 'rail-139',
    number: '139',
    name: 'RailMadad & Integrated Railway / RPF Helpline',
    authority: 'Ministry of Railways, Government of India',
    role: '24x7 onboard and station luggage loss/theft/damage complaint logging, RPF security coordination, and complaint reference tracking.',
    hours: '24x7',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erss-112',
    number: '112',
    name: 'Emergency Response Support System (Police / GRP Dispatch)',
    authority: 'Ministry of Home Affairs, Government of India',
    role: 'Immediate emergency police dispatch for active theft, snatching, robbery, drugging, or violent incidents on trains or at stations.',
    hours: '24x7',
    officialUrl: 'https://112.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cyber-1930',
    number: '1930',
    name: 'National Cyber Crime Helpline (If Phone/Bank Cards Stolen)',
    authority: 'Ministry of Home Affairs (I4C), Government of India',
    role: 'Rapid financial-fraud reporting if stolen luggage contained an unlocked mobile phone, SIM, or payment cards.',
    hours: '24x7',
    officialUrl: 'https://cybercrime.gov.in',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const REPORTING_CHANNEL_STAGES = Object.freeze({
  ONBOARD: 'onboard',
  STATION: 'station',
  OFFICIAL_ESCALATION: 'official_escalation',
});

export const ONBOARD_AND_STATION_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'onboard-tte-ts-rpf',
    stage: REPORTING_CHANNEL_STAGES.ONBOARD,
    title: 'Onboard TTE, Train Superintendent (TS), Coach Attendant & RPF Escort',
    whenToUse: 'Immediately upon discovering missing, stolen, or damaged luggage while the train is running.',
    whatToRequest:
      'Log the incident with onboard staff, ask the TTE/TS or RPF escort to alert the next halt station GRP/RPF post, and request the onboard GRP Complaint Form if theft occurred en route.',
    recordToPreserve: 'Complaint form serial/acknowledgement copy, train/coach reference (kept private), and TTE/TS endorsement.',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'onboard-railmadad-139',
    stage: REPORTING_CHANNEL_STAGES.ONBOARD,
    title: 'RailMadad Portal / App & Helpline 139 (Security / Luggage Assistance)',
    whenToUse: 'As soon as loss, theft, or coach-related damage is noticed on board or on station premises.',
    whatToRequest:
      'Submit a complaint under Security / Luggage Lost / Theft / Coach Defect; supply PNR privately inside the official RailMadad portal only (never in public forums).',
    recordToPreserve: 'Official RailMadad Complaint Reference Number and SMS/portal timestamp.',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'onboard-urgent-112',
    stage: REPORTING_CHANNEL_STAGES.ONBOARD,
    title: 'ERSS 112 Urgent Police Dispatch (Active Theft / Snatching / Drugging)',
    whenToUse: 'Whenever theft, chain/lock cutting, snatching, drugging, or co-passenger fraud is suspected.',
    whatToRequest:
      'Request urgent GRP/Police attendance at the next scheduled halt and preserve any cut chain/lock or tampering evidence.',
    recordToPreserve: '112 call/incident ID and receiving GRP station name.',
    officialUrl: 'https://112.gov.in',
  }),
  Object.freeze({
    id: 'station-master-memo',
    stage: REPORTING_CHANNEL_STAGES.STATION,
    title: 'Station Master / Station Superintendent Office & Complaint Book',
    whenToUse: 'At the nearest halt, boarding station, or destination station after alighting.',
    whatToRequest:
      'Record the occurrence in the official Station Complaint Book / register and obtain a stamped Station Master Memo or complaint acknowledgement.',
    recordToPreserve: 'Station Master Memo / Complaint Register entry number, date, and station code.',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'station-grp-fir',
    stage: REPORTING_CHANNEL_STAGES.STATION,
    title: 'Government Railway Police (GRP) Police Station / Outpost (FIR / Zero FIR)',
    whenToUse: 'Mandatory for theft, robbery, snatching, or tampering (even if the theft occurred in another state — insist on Zero FIR).',
    whatToRequest:
      'Register a theft FIR (or Zero FIR if outside local jurisdiction) for cognizable offences, or a Police Lost Report for misplaced items; request prompt station/platform CCTV preservation.',
    recordToPreserve: 'FIR / Zero FIR number, GD/Daily Diary entry number, police station name, and free copy of FIR.',
    officialUrl: 'https://digitalpolice.gov.in',
  }),
  Object.freeze({
    id: 'station-rpf-lpo',
    stage: REPORTING_CHANNEL_STAGES.STATION,
    title: 'RPF Post (Operation Amanat) & Station Lost Property Office (LPO)',
    whenToUse: 'When luggage or personal articles were left behind on a train, waiting hall, or platform.',
    whatToRequest:
      'Alert RPF so ahead-station staff can sweep the coach before turnaround/cleaning, check Operation Amanat found-item logs, and register a claim at the terminating station LPO.',
    recordToPreserve: 'RPF diary/Operation Amanat reference and LPO claim acknowledgement (carry original ID at physical verification only).',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'station-parcel-open-delivery',
    stage: REPORTING_CHANNEL_STAGES.STATION,
    title: 'Parcel & Luggage Office — Open Delivery & Shortage/Damage Certificate',
    whenToUse: 'When luggage booked in the Brake Van (SLR) under a Luggage Ticket (LT) / Railway Receipt (RR) or deposited in a Cloakroom is missing or damaged.',
    whatToRequest:
      'Do NOT sign a clean/unconditional delivery receipt. Demand Open Delivery / Assessment Delivery in the presence of the Parcel/Luggage Supervisor and obtain a written Shortage or Damage Certificate.',
    recordToPreserve: 'Original Luggage Ticket (LT) / Railway Receipt (RR) / Cloakroom token and signed Damage/Shortage Certificate.',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'escalation-sec106-cpgrams-rct',
    stage: REPORTING_CHANNEL_STAGES.OFFICIAL_ESCALATION,
    title: 'Zonal Railway Claims (Sec 106 Notice), CPGRAMS & Railway Claims Tribunal',
    whenToUse: 'When booked-luggage claims require formal notice within 6 months, or official complaints remain unresolved.',
    whatToRequest:
      'Serve written Section 106 notice of claim (within 6 months of entrustment) to the Chief Commercial Manager (Claims) for booked luggage/parcels; escalate administrative inaction via CPGRAMS; or evaluate RCT filing where legally maintainable.',
    recordToPreserve: 'Speed Post / acknowledgement receipt of Section 106 notice, CPGRAMS registration ID, and all prior references.',
    officialUrl: 'https://pgportal.gov.in',
  }),
]);

export const INCIDENT_CATEGORIES = Object.freeze({
  LOST_PROPERTY: 'lost_property',
  THEFT_OR_SNATCHING: 'theft_or_snatching',
  DAMAGED_LUGGAGE: 'damaged_luggage',
});

export const INCIDENT_CATEGORY_DISTINCTIONS = Object.freeze([
  Object.freeze({
    category: INCIDENT_CATEGORIES.LOST_PROPERTY,
    title: 'Lost / Left-Behind Property (Non-Cognizable Missing Article)',
    examples:
      'Bag left on overhead rack, under berth after alighting, on a platform bench, in a waiting hall, or misplaced without signs of forced taking.',
    urgencyLevel: 'HIGH_TIME_SENSITIVE',
    isCognizablePoliceMatter: false,
    primaryChannels: Object.freeze(['RailMadad (139)', 'RPF Post / Operation Amanat', 'Station Lost Property Office (LPO)', 'Police Lost Report']),
    policeDistinction:
      'Normally logged as a non-cognizable Lost Property / Missing Article Report (not a theft FIR) unless later evidence shows theft or tampering. Rapid reporting while the train is still running gives RPF the best window to recover the bag at the next halt.',
    statutoryLiabilityNote:
      'Under Section 100 of the Railways Act, 1989, the Railway Administration is generally not liable for unbooked personal cabin luggage unless negligence or misconduct by the railway or its staff is proved.',
  }),
  Object.freeze({
    category: INCIDENT_CATEGORIES.THEFT_OR_SNATCHING,
    title: 'Theft, Snatching, Robbery or Tampering (Cognizable Offence)',
    examples:
      'Bag stolen while sleeping, security chain or zip lock cut/forced, item snatched through window/door, suspicious drugging/sedation, or co-passenger absconding with luggage.',
    urgencyLevel: 'URGENT_IMMEDIATE',
    isCognizablePoliceMatter: true,
    primaryChannels: Object.freeze(['112 (ERSS Urgent Police)', '139 (RailMadad / RPF)', 'Onboard TTE / GRP Complaint Form', 'GRP Police Station (FIR / Zero FIR)']),
    policeDistinction:
      'Requires URGENT police reporting and registration of a criminal FIR (or Zero FIR if the passenger has already crossed into another station/state jurisdiction). Preserve tampered locks/cut chains, note co-passenger bay context privately for police, and request immediate station/coach CCTV preservation before footage overwrites.',
    statutoryLiabilityNote:
      'Criminal investigation is led by GRP. Civil/railway compensation for unbooked luggage remains subject to Section 100 of the Railways Act, 1989; separate personal travel/baggage insurance (if held) generally requires a formal Police FIR copy.',
  }),
  Object.freeze({
    category: INCIDENT_CATEGORIES.DAMAGED_LUGGAGE,
    title: 'Damaged Luggage (Booked SLR/Cloakroom vs. Unbooked Cabin Luggage)',
    examples:
      'Suitcase crushed/torn/wet in Brake Van (SLR) or Cloakroom, or unbooked cabin luggage damaged by a leaking AC pipe, broken fixture, or staff mishandling.',
    urgencyLevel: 'PRE_DELIVERY_IMMEDIATE',
    isCognizablePoliceMatter: false,
    primaryChannels: Object.freeze(['Parcel/Luggage Office Open Delivery', 'Station Master / TTE Memo', 'RailMadad (139)', 'CCM (Claims) Sec 106 Notice']),
    policeDistinction:
      'Not a police theft matter unless intentional vandalism/pilferage occurred (in which case also report to GRP/RPF). For booked luggage/cloakroom items, NEVER take clean delivery without recording an Open Delivery Damage Certificate.',
    statutoryLiabilityNote:
      'Booked luggage with a Luggage Ticket (LT) / Railway Receipt (RR) is governed by Sections 93, 99, 103, and 106 of the Railways Act, 1989 (requires written Section 106 notice within 6 months). Unbooked cabin luggage damage requires proof of railway negligence/misconduct under Section 100.',
  }),
]);

export const STEP_BY_STEP_REPORTING_GUIDE = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'ensure_safety_and_distinguish_incident',
    title: 'Ensure Immediate Safety & Classify Lost vs. Theft vs. Damage',
    action:
      'Check personal safety first (especially if drugging or snatching occurred). Determine whether the luggage was accidentally left behind (Lost Property), forcibly taken/tampered with (Theft — urgent police), or physically damaged in transit/storage.',
    whereToReport: 'Onboard / Station',
    officialUrl: 'https://112.gov.in',
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'alert_onboard_or_station_staff_immediately',
    title: 'Alert Onboard TTE / RPF Escort or Nearest Station Master Immediately',
    action:
      'If still on the train, notify the TTE, Train Superintendent, Coach Attendant, or RPF escort right away so the next halt station can be alerted. If at a station, report immediately to the Station Master / Station Superintendent.',
    whereToReport: 'Onboard TTE / TS / RPF / Station Master',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'log_official_railmadad_and_police_channels',
    title: 'Log RailMadad (139) and Urgent GRP / 112 Report as Applicable',
    action:
      'Log a complaint via Helpline 139 or RailMadad. For theft, snatching, or lock/chain cutting, call 112 and lodge a GRP FIR (or Zero FIR at the next/destination GRP station, or via onboard TTE GRP form). For left-behind items, also alert RPF Operation Amanat and the Station Lost Property Office.',
    whereToReport: 'RailMadad (139), ERSS (112), GRP, RPF / LPO',
    officialUrl: 'https://digitalpolice.gov.in',
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'request_open_delivery_if_booked_damaged',
    title: 'Demand Open Delivery & Damage/Shortage Certificate (If Booked / Cloakroom)',
    action:
      'If luggage booked in the Brake Van (SLR) or stored in a Cloakroom is damaged or pilfered, refuse unconditional sign-off and insist on Open Delivery / Assessment Delivery with a written Shortage or Damage Certificate from the Parcel/Luggage Supervisor.',
    whereToReport: 'Destination Parcel / Luggage Office / Cloakroom',
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 5,
    id: 'preserve_journey_and_property_records',
    title: 'Preserve Journey, Property, CCTV & Financial/Device Protection Records',
    action:
      'Save your ticket/PNR printout, Luggage Ticket/Cloakroom receipt, RailMadad reference ID, Station Master memo, GRP FIR/Lost Report copy, and photos of damaged bags or coach defects. Request CCTV preservation immediately. If a phone or bank cards were stolen, call 1930 and block SIM/cards/IMEI promptly.',
    whereToReport: 'Offline Personal Record Folder + Station/GRP Desk',
    officialUrl: 'https://cybercrime.gov.in',
  }),
  Object.freeze({
    stepNumber: 6,
    id: 'protect_privacy_no_public_pii',
    title: 'Keep Passenger Names, PNRs & Contact Details Strictly Private',
    action:
      'Share passenger names, PNRs, mobile numbers, and IMEI numbers ONLY inside verified official portals or directly with railway/police officers. Never post PNR numbers, passenger names, or phone numbers on social media, community threads, or public trackers.',
    whereToReport: 'All Public & Community Sharing',
    officialUrl: 'https://railmadad.indianrailways.gov.in',
  }),
  Object.freeze({
    stepNumber: 7,
    id: 'track_and_escalate_within_deadlines',
    title: 'Track References & Escalate Within Statutory Deadlines',
    action:
      'Track your RailMadad Reference ID and GRP FIR/Lost Report status. For booked luggage/parcel loss or damage, serve a written Section 106 notice of claim within 6 months to the Zonal Railway CCM (Claims), escalate stalled administrative responses on CPGRAMS, or consult RCT (erct.gov.in) if applicable.',
    whereToReport: 'RailMadad, Zonal CCM (Claims), CPGRAMS, e-RCT',
    officialUrl: 'https://pgportal.gov.in',
  }),
]);

export const CHECKLIST_DOMAINS = Object.freeze({
  TRAIN: 'train',
  COACH: 'coach',
  BERTH: 'berth',
  JOURNEY: 'journey',
  PROPERTY: 'property',
  RECORDS: 'records',
});

export const JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS = Object.freeze([
  // 1. Train details
  Object.freeze({
    id: 'train-number-and-name',
    domain: CHECKLIST_DOMAINS.TRAIN,
    label: 'Train number and train name (e.g., Express / Superfast / Mail / Suburban corridor)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Needed by RailMadad, RPF, and GRP to identify the rake and upcoming halts.',
  }),
  Object.freeze({
    id: 'train-departure-date-time-window',
    domain: CHECKLIST_DOMAINS.TRAIN,
    label: 'Scheduled journey start date and approximate date/time window when item was last seen vs. discovered missing/damaged',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Narrows down the intermediate stations and CCTV retention window.',
  }),
  // 2. Coach details
  Object.freeze({
    id: 'coach-class-and-code',
    domain: CHECKLIST_DOMAINS.COACH,
    label: 'Coach class (1A / 2A / 3A / 3E / SL / CC / GS / SLR) and coach identifier (keep exact coach/berth combo private in public posts)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: true,
    guidance: 'Essential for RPF coach sweeps and GRP spot inspection; share directly with officials, not publicly.',
  }),
  Object.freeze({
    id: 'coach-position-and-security-condition',
    domain: CHECKLIST_DOMAINS.COACH,
    label: 'Area inside coach (doorway, end vestibule, middle bay, overhead rack) and any security/fixture defect (broken chain ring, window grille, leaky AC duct)',
    mandatory: false,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Supports theft investigation and documents railway maintenance defects for Section 100 review.',
  }),
  // 3. Berth details
  Object.freeze({
    id: 'berth-seat-type-and-number',
    domain: CHECKLIST_DOMAINS.BERTH,
    label: 'Berth or seat number and type (Lower / Middle / Upper / Side Lower / Side Upper) for official GRP/TTE record',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: true,
    guidance: 'Keep exact berth number in your private official record alongside TTE/GRP filing.',
  }),
  Object.freeze({
    id: 'berth-luggage-securing-method',
    domain: CHECKLIST_DOMAINS.BERTH,
    label: 'How luggage was stowed and secured (under-berth chain/cable lock, overhead rack, or Brake Van SLR / Cloakroom)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Clarifies whether lock/chain cutting occurred (theft indicator) or item was left unsecured.',
  }),
  // 4. Journey details
  Object.freeze({
    id: 'journey-boarding-destination-last-halt',
    domain: CHECKLIST_DOMAINS.JOURNEY,
    label: 'Boarding station, intended destination station, and last station passed before discovery',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Determines which GRP station or RPF post has immediate operational reach.',
  }),
  Object.freeze({
    id: 'journey-pnr-ticket-offline',
    domain: CHECKLIST_DOMAINS.JOURNEY,
    label: 'Ticket / PNR / Pass authority & Passenger Name preserved strictly OFFLINE for official submission (NEVER publish publicly)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: true,
    guidance: 'Required by RailMadad, LPO, and GRP to verify bona fide travel; must never be published.',
  }),
  Object.freeze({
    id: 'journey-booking-category',
    domain: CHECKLIST_DOMAINS.JOURNEY,
    label: 'Luggage carriage mode: Unbooked cabin luggage vs. Booked luggage (Luggage Ticket / Railway Receipt) vs. Cloakroom',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Determines whether Railways Act Section 100 or booked-luggage Sections 93/103/106 apply.',
  }),
  // 5. Property details
  Object.freeze({
    id: 'property-physical-description',
    domain: CHECKLIST_DOMAINS.PROPERTY,
    label: 'Bag/suitcase type, brand, primary/secondary color, size, material, lock type, and unique tags/stickers/damage marks',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Allows RPF Operation Amanat and Lost Property Office staff to visually match recovered bags.',
  }),
  Object.freeze({
    id: 'property-contents-and-serials-offline',
    domain: CHECKLIST_DOMAINS.PROPERTY,
    label: 'Itemized contents list and electronics serial/IMEI numbers preserved OFFLINE (excluding bank PINs/passwords)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: true,
    guidance: 'Vital for proof of ownership at LPO and police FIR/CEIR blocking; keep serial/IMEI numbers private.',
  }),
  // 6. Journey & complaint records preservation
  Object.freeze({
    id: 'records-official-references-preserved',
    domain: CHECKLIST_DOMAINS.RECORDS,
    label: 'Preserved RailMadad Reference ID, Station Master Memo / TTE endorsement, GRP FIR/Zero FIR or Lost Report, CCTV request time, and Damage/Open Delivery Certificate (if applicable)',
    mandatory: true,
    keepOfflineOnlyForOfficialDesk: false,
    guidance: 'Forms the verifiable audit trail for recovery, insurance claims, CPGRAMS, or Section 106 notice.',
  }),
]);

export const PROHIBITED_PUBLIC_PII_FIELDS = Object.freeze([
  'passengerName',
  'passenger_name',
  'name',
  'fullName',
  'full_name',
  'coPassengerName',
  'claimantName',
  'pnr',
  'pnrNumber',
  'pnr_number',
  'ticketNumber',
  'ticket_number',
  'phone',
  'phoneNumber',
  'phone_number',
  'mobile',
  'mobileNumber',
  'mobile_number',
  'contact',
  'contactDetails',
  'contact_details',
  'email',
  'emailAddress',
  'email_address',
  'address',
  'homeAddress',
  'aadhaar',
  'pan',
  'otp',
  'password',
  'bankAccount',
  'ifsc',
  'upi',
  'imei',
]);

const PNR_LABELED_RE = /\b(?:pnr(?:\s*(?:no|number|#))?)\s*[:#-]?\s*\d{3}[-\s]?\d{7}\b|\b(?:pnr(?:\s*(?:no|number|#))?)\s*[:#-]?\s*[A-Z0-9-]{6,14}\b/gi;
const PNR_HYPHENATED_RE = /\b\d{3}-\d{7}\b/g;
const PNR_UNLABELED_TEN_DIGIT_RE = /\b\d{3}[-\s]?\d{7}\b/g;
const PASSENGER_NAME_LABELED_RE =
  /\b(?:passenger(?:\s*name)?|name|traveler|traveller|contact\s*person)\s*[:=-]\s*([^\n,;]{2,60})/gi;
const PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
const SENSITIVE_TOKEN_RE = /\b(?:otp|password|mpin|cvv)\s*[:=-]?\s*[A-Z0-9*._-]{2,}\b/gi;

/**
 * Escapes HTML special characters to keep printable summary output XSS-safe.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Evaluates whether an official source verification date is within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const verifiedMs = Date.parse(lastVerifiedDate);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);

  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const fresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    fresh,
    ageDays,
    status: fresh ? 'FRESH' : 'STALE',
  };
}

/**
 * Detects passenger names, PNRs, contact details, or government/financial IDs
 * that must never be published in public summaries or logs.
 */
export function detectProhibitedPublicPii(input) {
  const findings = [];

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [key, value] of Object.entries(input)) {
      const normalizedKey = key.toLowerCase();
      const matchedKey = PROHIBITED_PUBLIC_PII_FIELDS.some(
        (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
      );
      if (matchedKey && value !== undefined && value !== null && String(value).trim() !== '') {
        findings.push(`field:${key}`);
      }
      if (typeof value === 'string' && value.trim()) {
        for (const textFinding of detectProhibitedPublicPii(value)) {
          if (!findings.includes(textFinding)) {
            findings.push(textFinding);
          }
        }
      }
    }
    return findings;
  }

  const text = String(input ?? '');
  if (!text) return findings;

  if (PASSENGER_NAME_LABELED_RE.test(text)) findings.push('passenger_name');
  PASSENGER_NAME_LABELED_RE.lastIndex = 0;

  if (PNR_LABELED_RE.test(text) || PNR_HYPHENATED_RE.test(text) || /\b[0-5]\d{9}\b/.test(text)) {
    findings.push('pnr_number');
  }
  PNR_LABELED_RE.lastIndex = 0;
  PNR_HYPHENATED_RE.lastIndex = 0;

  const textWithoutLabeledPnr = text.replace(PNR_LABELED_RE, ' ');
  if (PHONE_RE.test(textWithoutLabeledPnr)) findings.push('phone_number');
  PHONE_RE.lastIndex = 0;

  if (EMAIL_RE.test(text)) findings.push('email_address');
  EMAIL_RE.lastIndex = 0;

  if (AADHAAR_RE.test(text)) findings.push('aadhaar_number');
  AADHAAR_RE.lastIndex = 0;

  if (PAN_RE.test(text)) findings.push('pan_number');
  PAN_RE.lastIndex = 0;

  if (SENSITIVE_TOKEN_RE.test(text)) findings.push('sensitive_token');
  SENSITIVE_TOKEN_RE.lastIndex = 0;

  return findings;
}

/**
 * Redacts passenger names, PNRs, phone numbers, email addresses, and IDs from text.
 */
export function redactPublicJourneyPii(text) {
  return String(text ?? '')
    .replace(PASSENGER_NAME_LABELED_RE, 'Passenger: [REDACTED-PASSENGER-NAME]')
    .replace(PNR_LABELED_RE, 'PNR: [REDACTED-PNR]')
    .replace(PNR_HYPHENATED_RE, '[REDACTED-PNR]')
    .replace(EMAIL_RE, '[REDACTED-EMAIL]')
    .replace(PHONE_RE, '[REDACTED-PHONE]')
    .replace(PNR_UNLABELED_TEN_DIGIT_RE, '[REDACTED-PNR]')
    .replace(AADHAAR_RE, '[REDACTED-AADHAAR]')
    .replace(PAN_RE, '[REDACTED-PAN]')
    .replace(SENSITIVE_TOKEN_RE, '[REDACTED-TOKEN]');
}

/**
 * Sanitizes a user-supplied incident payload so that passenger names, PNRs,
 * contact details, and government/financial identifiers are never published.
 */
export function sanitizePublicSafeReport(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Report payload must be a non-null object.');
  }

  const sanitized = {};
  const blockedFields = [];
  const redactedTextFields = [];

  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = key.toLowerCase();
    const isProhibitedKey = PROHIBITED_PUBLIC_PII_FIELDS.some(
      (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
    );

    if (isProhibitedKey) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        blockedFields.push(key);
      }
      continue;
    }

    if (typeof value === 'string') {
      const cleaned = redactPublicJourneyPii(value.trim());
      if (cleaned !== value.trim()) {
        redactedTextFields.push(key);
      }
      sanitized[key] = cleaned;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((entry) =>
        typeof entry === 'string' ? redactPublicJourneyPii(entry.trim()) : entry
      );
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    blockedFields,
    redactedTextFields,
    publishesPassengerNames: false,
    publishesPnrDetails: false,
    publishesContactDetails: false,
    privacyNotice: PRIVACY_NON_PUBLICATION_NOTICE,
  };
}

/**
 * Distinguishes lost/left-behind property from theft (urgent police reporting)
 * and damaged luggage (booked vs. unbooked), returning actionable next steps.
 */
export function classifyLuggageIncident(signals = {}) {
  if (!signals || typeof signals !== 'object' || Array.isArray(signals)) {
    throw new Error('Incident signals must be a non-null object.');
  }

  const hasTheftIndicators = Boolean(
    signals.activeThreatOrDrugging ||
      signals.tamperingOrCutLock ||
      signals.suspectedFoulPlayOrSnatching
  );
  const hasDamageIndicators = Boolean(signals.physicalOrWaterDamage);
  const trainStillInTransit = Boolean(signals.trainStillInTransit);
  const isBookedLuggageOrCloakroom = Boolean(signals.isBookedLuggageOrCloakroom);

  let category = INCIDENT_CATEGORIES.LOST_PROPERTY;
  if (hasTheftIndicators) {
    category = INCIDENT_CATEGORIES.THEFT_OR_SNATCHING;
  } else if (hasDamageIndicators) {
    category = INCIDENT_CATEGORIES.DAMAGED_LUGGAGE;
  }

  const distinction = INCIDENT_CATEGORY_DISTINCTIONS.find((item) => item.category === category);

  const recommendedActions = [];
  if (category === INCIDENT_CATEGORIES.THEFT_OR_SNATCHING) {
    recommendedActions.push(
      'Call 112 (ERSS) and 139 (RailMadad / RPF) immediately for urgent police & GRP response.',
      trainStillInTransit
        ? 'Alert onboard TTE / Train Superintendent / RPF escort right away to obtain the onboard GRP Complaint Form and notify the next halt GRP post.'
        : 'Report immediately at the nearest GRP Police Station for an FIR (or Zero FIR if the theft occurred in another jurisdiction).',
      'Preserve cut chains/locks and request immediate station/coach CCTV footage preservation.',
      'If a mobile phone or bank card was taken, call 1930 and block SIM, banking apps, and IMEI immediately.'
    );
  } else if (category === INCIDENT_CATEGORIES.DAMAGED_LUGGAGE) {
    if (isBookedLuggageOrCloakroom) {
      recommendedActions.push(
        'Refuse unconditional sign-off; demand Open Delivery / Assessment Delivery at the Parcel/Luggage Office or Cloakroom.',
        'Obtain a written Shortage or Damage Certificate and preserve your Luggage Ticket (LT) / Railway Receipt (RR) / Cloakroom token.',
        'Log RailMadad (139) and submit a written Section 106 notice of claim within 6 months to the Zonal Railway CCM (Claims).'
      );
    } else {
      recommendedActions.push(
        'Report immediately to onboard TTE / Station Master and log a RailMadad (139) complaint.',
        'Photograph the damaged bag and any coach fixture/leak defect (without exposing PNR or passenger name).',
        'Note Section 100 of the Railways Act, 1989: unbooked luggage claims require proof of railway negligence or staff misconduct.'
      );
    }
  } else {
    recommendedActions.push(
      'Call 139 (RailMadad) or alert the TTE/Station Master immediately so ahead-station RPF can sweep the coach before turnaround.',
      'Check RPF Operation Amanat and register with the terminating/nearest Station Lost Property Office (LPO).',
      'File a non-cognizable Police Lost / Missing Article Report if IDs, keys, or devices were inside (distinct from a theft FIR).'
    );
  }

  return {
    category,
    title: distinction.title,
    urgencyLevel: distinction.urgencyLevel,
    requiresUrgentPoliceReporting: distinction.isCognizablePoliceMatter,
    primaryChannels: distinction.primaryChannels,
    policeDistinction: distinction.policeDistinction,
    statutoryLiabilityNote: distinction.statutoryLiabilityNote,
    recommendedActions,
    privacyRule: PRIVACY_NON_PUBLICATION_NOTICE,
    publishesPassengerNames: false,
    publishesPnrDetails: false,
    publishesContactDetails: false,
  };
}

/**
 * Evaluates checklist readiness across train, coach, berth, journey, property,
 * and record-preservation domains while enforcing strict non-publication of PII.
 */
export function evaluateJourneyPropertyChecklist({
  checkedItemIds = [],
  publicNotes = '',
  details = {},
} = {}) {
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const items = JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const domainSummary = {};
  for (const domain of Object.values(CHECKLIST_DOMAINS)) {
    const domainItems = items.filter((item) => item.domain === domain);
    const completedInDomain = domainItems.filter((item) => item.completed).length;
    domainSummary[domain] = {
      total: domainItems.length,
      completed: completedInDomain,
      complete: domainItems.length > 0 && completedInDomain === domainItems.length,
    };
  }

  const mandatoryItems = items.filter((item) => item.mandatory);
  const completedCount = items.filter((item) => item.completed).length;
  const completedMandatoryCount = mandatoryItems.filter((item) => item.completed).length;

  const sanitizedDetails = sanitizePublicSafeReport(details);
  const piiDetectedInNotes = detectProhibitedPublicPii(publicNotes);
  const safePublicNote = redactPublicJourneyPii(String(publicNotes || '').trim());

  return {
    totalItems: items.length,
    completedCount,
    mandatoryCount: mandatoryItems.length,
    completedMandatoryCount,
    readinessPercentage: Math.round((completedCount / items.length) * 100),
    allMandatoryCompleted: completedMandatoryCount === mandatoryItems.length,
    domainSummary,
    items,
    safePublicNote,
    safePublicDetails: sanitizedDetails.sanitized,
    blockedPiiFields: sanitizedDetails.blockedFields,
    piiDetectedInNotes,
    publishesPassengerNames: false,
    publishesPnrDetails: false,
    publishesContactDetails: false,
  };
}

/**
 * Builds a public-safe, shareable incident summary that strictly strips
 * passenger names, PNRs, and contact details before returning output.
 */
export function buildPublicSafeIncidentSummary(input = {}) {
  const sanitized = sanitizePublicSafeReport(input);
  const classification = classifyLuggageIncident(input.signals || {});
  const checklist = evaluateJourneyPropertyChecklist({
    checkedItemIds: input.checkedItemIds || [],
    publicNotes: input.publicNotes || '',
    details: sanitized.sanitized,
  });

  return {
    issueNumber: ISSUE_3362_METADATA.issueNumber,
    classification: classification.category,
    urgencyLevel: classification.urgencyLevel,
    requiresUrgentPoliceReporting: classification.requiresUrgentPoliceReporting,
    trainCorridorSummary: {
      trainNumber: sanitized.sanitized.trainNumber || 'Not specified',
      trainName: sanitized.sanitized.trainName || 'Not specified',
      coachClass: sanitized.sanitized.coachClass || 'Not specified',
      boardingStation: sanitized.sanitized.boardingStation || 'Not specified',
      destinationStation: sanitized.sanitized.destinationStation || 'Not specified',
      approximateWindow: sanitized.sanitized.approximateWindow || 'Not specified',
    },
    propertySummary: {
      bagDescription: sanitized.sanitized.bagDescription || 'Not specified',
      distinguishingMarks: sanitized.sanitized.distinguishingMarks || 'Not specified',
    },
    checklistReadinessPercentage: checklist.readinessPercentage,
    blockedPiiFields: Array.from(
      new Set([...sanitized.blockedFields, ...checklist.blockedPiiFields])
    ),
    redactedTextFields: sanitized.redactedTextFields,
    publishesPassengerNames: false,
    publishesPnrDetails: false,
    publishesContactDetails: false,
    privacyNotice: PRIVACY_NON_PUBLICATION_NOTICE,
  };
}

/**
 * Builds an XSS-safe offline printable worksheet HTML document where passenger names,
 * PNRs, and contact details remain strictly [FILL OFFLINE — DO NOT PUBLISH].
 */
export function buildOfflineJourneyRecordSheetHtml({
  checkedItemIds = [],
  publicNotes = '',
  signals = {},
} = {}) {
  const checklist = evaluateJourneyPropertyChecklist({ checkedItemIds, publicNotes });
  const classification = classifyLuggageIncident(signals);

  const stepRows = STEP_BY_STEP_REPORTING_GUIDE.map(
    (step) =>
      `<li><strong>Step ${escapeHtml(step.stepNumber)} — ${escapeHtml(step.title)}:</strong> ${escapeHtml(
        step.action
      )} <em>(${escapeHtml(step.whereToReport)})</em></li>`
  ).join('');

  const distinctionRows = INCIDENT_CATEGORY_DISTINCTIONS.map(
    (d) =>
      `<li><strong>${escapeHtml(d.title)}</strong> [${escapeHtml(d.urgencyLevel)}]: ${escapeHtml(
        d.policeDistinction
      )}</li>`
  ).join('');

  const checklistRows = checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>(${escapeHtml(item.domain.toUpperCase())})</strong> ${escapeHtml(
          item.label
        )}</li>`
    )
    .join('');

  const channelRows = OFFICIAL_RAIL_LUGGAGE_CHANNELS.map(
    (c) => `<li><strong>${escapeHtml(c.title)}</strong>: ${escapeHtml(c.url)} — ${escapeHtml(c.scope)}</li>`
  ).join('');

  const safeNoteBlock = checklist.safePublicNote
    ? `<p><strong>Redacted Local Note:</strong> ${escapeHtml(checklist.safePublicNote)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3362_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3362_METADATA.title)}</h1>
  <p><strong>Privacy Rule:</strong> ${escapeHtml(PRIVACY_NON_PUBLICATION_NOTICE)}</p>
  <p><strong>Urgent Safety Notice:</strong> ${escapeHtml(URGENT_SAFETY_AND_REPORTING_NOTICE)}</p>
  <p><strong>Disclaimer:</strong> ${escapeHtml(NO_GUARANTEE_DISCLAIMER)}</p>
  <p><strong>Triage Classification:</strong> ${escapeHtml(classification.title)} (${escapeHtml(
    classification.urgencyLevel
  )})</p>

  <h2>Private Offline Journey &amp; Identity Box (Fill on Paper Only — Do Not Publish)</h2>
  <ul>
    <li>Passenger Legal Name (Official Desk Verification Only): [FILL OFFLINE — DO NOT PUBLISH]</li>
    <li>PNR / Ticket Number / Luggage Ticket (LT) / RR Number: [FILL OFFLINE — DO NOT PUBLISH]</li>
    <li>Passenger Contact Phone &amp; Email (Official Desk Verification Only): [FILL OFFLINE — DO NOT PUBLISH]</li>
    <li>Train Number &amp; Name / Coach Code / Berth Number: [FILL OFFLINE — DO NOT PUBLISH]</li>
    <li>RailMadad Reference ID / Station Master Memo / GRP FIR or Lost Report No.: [FILL OFFLINE]</li>
  </ul>

  <h2>Lost Property vs. Theft vs. Damaged Luggage Distinction</h2>
  <ul>${distinctionRows}</ul>

  <h2>Step-by-Step Reporting &amp; Record Preservation Guide</h2>
  <ol>${stepRows}</ol>

  <h2>Train, Coach, Berth, Journey &amp; Property Checklist (${escapeHtml(
    checklist.readinessPercentage
  )}%)</h2>
  <ul>${checklistRows}</ul>
  ${safeNoteBlock}

  <h2>Official Reporting Channels &amp; Statutory Sources</h2>
  <ul>${channelRows}</ul>
</body>
</html>`;
}

/**
 * Returns the complete Railway Luggage Loss, Theft and Damage Reporting Guide overview
 * with freshness-checked official channels and helplines.
 */
export function getRailwayLuggageReportingOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();

  const officialChannels = OFFICIAL_RAIL_LUGGAGE_CHANNELS.map((channel) => ({
    ...channel,
    freshness: evaluateSourceFreshness(channel.lastVerified, referenceDate),
  }));

  const helplines = VERIFIED_RAIL_HELPLINES.map((helpline) => ({
    ...helpline,
    freshness: evaluateSourceFreshness(helpline.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3362_METADATA,
    privacyNotice: PRIVACY_NON_PUBLICATION_NOTICE,
    urgentNotice: URGENT_SAFETY_AND_REPORTING_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    reportingSteps: STEP_BY_STEP_REPORTING_GUIDE,
    onboardAndStationChannels: ONBOARD_AND_STATION_CHANNELS,
    incidentDistinctions: INCIDENT_CATEGORY_DISTINCTIONS,
    checklistItems: JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS,
    officialChannels,
    verifiedHelplines: helplines,
  };
}
