/**
 * issue3365InterStateBusPermitService.js
 *
 * Issue #3365: Inter-State Bus Permit and Passenger Operator Complaint Reference.
 *
 * Helps inter-state bus passengers understand:
 *   1. Official public permit and vehicle verification routes via MoRTH
 *      Parivahan / Vahan and State Transport Department portals (without exposing
 *      private vehicle-owner data).
 *   2. The clear distinction between passenger service / consumer complaints
 *      (refunds, amenities, cancellations) and regulatory permit enforcement
 *      (unpermitted operation, AITP/counter-signature breach, fitness/safety violations).
 *   3. A safe, privacy-preserving incident and ticket evidence checklist.
 *   4. Strict non-publication guardrails against unverified allegations and
 *      private vehicle-owner / passenger PII.
 */

export const ISSUE_3365_METADATA = Object.freeze({
  issueNumber: 3365,
  title: 'Inter-State Bus Permit and Passenger Operator Complaint Reference',
  domain: 'transport-interstate-bus-permits-and-complaints',
  statutoryBasis:
    'Sections 66, 70–74, 86, 88, 192A, and 207 of the Motor Vehicles Act, 1988; Central Motor Vehicles Rules (CMVR), 1989; All India Tourist Vehicles (Permit) Rules, 2023; Consumer Protection Act, 2019',
  lastVerified: '2026-12-17',
  publishesUnverifiedAllegations: false,
  publishesPrivateVehicleOwnerData: false,
  localOnlyPreparation: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const LOCAL_COMPLAINT_PREP_STORAGE_KEY = 'civic_interstate_bus_permit_prep_v1';

export const EMERGENCY_SAFETY_FIRST_NOTICE =
  'IMMEDIATE SAFETY FIRST: If a bus is being driven dangerously/under intoxication, passengers are threatened or abandoned on a highway at night, or emergency exits/safety devices are compromised in transit, call 112 (ERSS) or 1033 (NHAI National Highway Helpline) immediately. Regulatory portals and consumer helplines are for post-incident reporting and never replace live emergency response.';

export const PUBLICATION_AND_PRIVACY_POLICY_NOTICE =
  'Do NOT publish unverified allegations or private vehicle-owner data. Public Vahan/State Transport lookups intentionally mask owner identity and contact details. Any factual ticket, route, or incident summary prepared here is strictly for private submission to an official grievance/enforcement authority — never for public naming-and-shaming or publishing unverified claims.';

export const PERMIT_TYPES = Object.freeze({
  STAGE_CARRIAGE: 'stage_carriage',
  CONTRACT_CARRIAGE: 'contract_carriage',
  ALL_INDIA_TOURIST_PERMIT: 'all_india_tourist_permit',
  RECIPROCAL_INTER_STATE: 'reciprocal_inter_state',
  UNKNOWN: 'unknown',
});

export const OPERATOR_TYPES = Object.freeze({
  STATE_UNDERTAKING: 'state_undertaking',
  PRIVATE_OPERATOR: 'private_operator',
  AGGREGATOR_BOOKED_PRIVATE: 'aggregator_booked_private',
  UNKNOWN: 'unknown',
});

export const COMPLAINT_TRACKS = Object.freeze({
  PASSENGER_SERVICE: 'passenger_service',
  REGULATORY_PERMIT: 'regulatory_permit',
  IMMEDIATE_SAFETY_EMERGENCY: 'immediate_safety_emergency',
});

export const STATE_CODES = Object.freeze({
  DELHI: 'delhi',
  MAHARASHTRA: 'maharashtra',
  KARNATAKA: 'karnataka',
  UTTAR_PRADESH: 'uttar_pradesh',
  TAMIL_NADU: 'tamil_nadu',
  RAJASTHAN: 'rajasthan',
  GUJARAT: 'gujarat',
  KERALA: 'kerala',
  TELANGANA: 'telangana',
  OTHER_STATE_UT: 'other_state_ut',
});

export const OFFICIAL_NATIONAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'parivahan-sewa',
    name: 'Parivahan Sewa — Ministry of Road Transport and Highways (MoRTH)',
    authority: 'Ministry of Road Transport and Highways (MoRTH) & NIC, Government of India',
    url: 'https://parivahan.gov.in',
    scope:
      'National entry point for Citizen Services, Know Your Vehicle Details, All India Tourist Permit (AITP) / National Permit verification, and state transport links.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'vahan-citizen-portal',
    name: 'Vahan Citizen Portal — Public Vehicle & Permit Validity Lookup',
    authority: 'MoRTH / National Informatics Centre (NIC)',
    url: 'https://vahan.parivahan.gov.in',
    scope:
      'Public lookup of registration status, vehicle class, seating capacity, permit category/validity window, fitness certificate, insurance, and PUC dates (with owner PII masked).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'morth-portal',
    name: 'Ministry of Road Transport and Highways (MoRTH)',
    authority: 'Ministry of Road Transport and Highways, Government of India',
    url: 'https://morth.nic.in',
    scope:
      'Statutory notifications including All India Tourist Vehicles (Permit) Rules, 2023, AIS-140 VLTD & emergency panic-button mandates, and bus body code standards.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indiacode-mv-act',
    name: 'India Code — Motor Vehicles Act, 1988',
    authority: 'Legislative Department, Ministry of Law and Justice, Government of India',
    url: 'https://indiacode.nic.in',
    scope:
      'Official statutory text for Section 66 (necessity for permits), Sections 70–74 (Stage/Contract Carriage), Section 86 (permit cancellation/suspension), Section 88 (inter-state validation & AITP), Section 192A (unpermitted use penalties), and Section 207 (vehicle detention).',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nch-1915',
    name: 'National Consumer Helpline (NCH — 1915)',
    authority: 'Department of Consumer Affairs, Government of India',
    url: 'https://consumerhelpline.gov.in',
    scope:
      'Official consumer complaint portal for ticket fare overcharging, cancellation/refund refusal, promised AC/sleeper non-availability, aggregator disputes, and deficiency in passenger service.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    name: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    scope:
      'Formal administrative escalation when State/Central transport authorities or public-sector units fail to act on documented regulatory or public-undertaking grievances.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'erss-112',
    name: 'ERSS 112 — Emergency Response Support System',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://112.gov.in',
    scope:
      '24x7 Police, Highway Patrol, and Emergency dispatch for live safety threats, drunk/reckless driving, passenger abandonment, or harassment during inter-state travel.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nhai-1033',
    name: 'NHAI 1033 — National Highway Helpline',
    authority: 'National Highways Authority of India (MoRTH)',
    url: 'https://nhai.gov.in',
    scope:
      '24x7 National Highway patrol, stranded-bus safety coordination, and road-emergency assistance on National Highways.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const PUBLIC_VERIFICATION_BOUNDARY = Object.freeze({
  publiclyVerifiableFields: Object.freeze([
    'Registration state/RTO code and active registration status',
    'Vehicle class (e.g., Omni Bus / Stage Carriage / Contract Carriage) and seating/sleeper capacity',
    'Permit type (Stage Carriage, Contract Carriage, All India Tourist Permit) and permit validity dates (where published)',
    'Fitness Certificate (Form 38) expiry date, PUC validity, and Third-Party Insurance validity',
    'Active blacklist / NOC / suspension flag (status indicator only, without alleging unproven criminal guilt)',
  ]),
  nonPublicOrMaskedFields: Object.freeze([
    'Full name and residential address of individual vehicle owner (masked or withheld on public citizen lookup)',
    'Vehicle owner mobile number, email address, Aadhaar, PAN, or bank/financier identity',
    'Full chassis number and engine number (partially masked in public citizen view)',
    'Private driver/crew personal phone numbers, home addresses, or Driving Licence copies',
  ]),
});

export const PERMIT_CATEGORY_GUIDE = Object.freeze([
  Object.freeze({
    permitType: PERMIT_TYPES.STAGE_CARRIAGE,
    title: 'Stage Carriage Permit (Sections 70–72 MV Act)',
    typicalOperators: 'State Road Transport Corporations (SRTCs) and licensed private route buses',
    permittedOperation:
      'Carries passengers for separate individual fares along a fixed, approved route and schedule with designated stopping stages.',
    interStateRequirement:
      'Requires reciprocal inter-state agreement and counter-signature by each transit/destination State Transport Authority (STA) under Section 88(1)–(4) MV Act.',
    commonPermitViolations: Object.freeze([
      'Operating on an inter-state route without valid counter-signature from the destination/transit state',
      'Diverting off the approved route or abandoning scheduled stops mid-journey',
      'Charging fares above state-notified stage carriage tariff where fare caps apply',
    ]),
  }),
  Object.freeze({
    permitType: PERMIT_TYPES.CONTRACT_CARRIAGE,
    title: 'Contract Carriage Permit (Sections 73–74 MV Act)',
    typicalOperators: 'Chartered buses and private inter-state point-to-point operators (subject to state conditions)',
    permittedOperation:
      'Hired as a whole under a prior contract (express or implied) for carrying a defined party/passenger group between agreed points without picking up unbooked street passengers en route.',
    interStateRequirement:
      'Inter-state movement requires counter-signature under Section 88 or valid All India Tourist Permit (AITP) authorization.',
    commonPermitViolations: Object.freeze([
      'Running as an unauthorized parallel stage carriage by picking up random street passengers at unapproved halts',
      'Operating inter-state without counter-signature or valid AITP authorization',
      'Carrying excess passengers beyond RC seating/sleeper capacity or loading commercial cargo on bus roof',
    ]),
  }),
  Object.freeze({
    permitType: PERMIT_TYPES.ALL_INDIA_TOURIST_PERMIT,
    title: 'All India Tourist Permit — AITP (Section 88(9) MV Act & 2023 Rules)',
    typicalOperators: 'Private inter-state luxury/sleeper/AC tourist coaches operating across multiple states',
    permittedOperation:
      'National electronic permit issued through Vahan enabling seamless tourist coach movement across India without state-by-state counter-signature, provided quarterly/annual AITP fees are paid.',
    interStateRequirement:
      'Must hold active online AITP authorization on Vahan, valid fitness, insurance, PUC, and passenger manifest/list; must not violate state stage-carriage exclusivity rules.',
    commonPermitViolations: Object.freeze([
      'Expired or unpaid AITP quarterly/annual authorization shown on Vahan',
      'Operating regular unpermitted stage-carriage shuttle services under the guise of a tourist permit',
      'Missing or non-functional AIS-140 Vehicle Location Tracking Device (VLTD) or emergency panic buttons',
    ]),
  }),
  Object.freeze({
    permitType: PERMIT_TYPES.RECIPROCAL_INTER_STATE,
    title: 'Reciprocal Inter-State Agreement Permit (Section 88(5)–(6) MV Act)',
    typicalOperators: 'Bilateral state SRTCs and quota-allotted private inter-state corridor buses',
    permittedOperation:
      'Operates between two or more states under a notified bilateral reciprocal transport agreement specifying trip frequency, route corridors, and counter-signature terms.',
    interStateRequirement:
      'Both origin and destination State Transport Authorities must issue/counter-sign the permit on the notified corridor.',
    commonPermitViolations: Object.freeze([
      'Running extra unauthorized trips outside the notified reciprocal corridor quota',
      'Using a substitute unregistered/unfit bus not endorsed on the inter-state permit',
    ]),
  }),
]);

export const STATE_TRANSPORT_VERIFICATION_SOURCES = Object.freeze({
  [STATE_CODES.DELHI]: Object.freeze({
    stateCode: STATE_CODES.DELHI,
    stateName: 'Delhi (NCT)',
    authorityName: 'Transport Department, Government of NCT of Delhi (STA)',
    statePortalUrl: 'https://transport.delhi.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://dtc.delhi.gov.in',
    srtcName: 'Delhi Transport Corporation (DTC)',
    publicLookupScope:
      'Public vehicle fitness, permit category, and tax/insurance validity via Vahan Know Your Vehicle Details; Delhi STA publishes notified inter-state bus terminal (ISBT) & permit policy notices on the state portal.',
    regulatoryComplaintChannel:
      'Delhi Transport Department Enforcement Wing / STA & Delhi Police Traffic (`112`) for unauthorized private inter-state buses around ISBTs.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.MAHARASHTRA]: Object.freeze({
    stateCode: STATE_CODES.MAHARASHTRA,
    stateName: 'Maharashtra',
    authorityName: 'Motor Vehicles Department, Maharashtra (STA / RTO)',
    statePortalUrl: 'https://transport.maharashtra.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://msrtc.maharashtra.gov.in',
    srtcName: 'Maharashtra State Road Transport Corporation (MSRTC)',
    publicLookupScope:
      'Public vehicle class, fitness, permit validity, and e-Challan/Vahan status via Parivahan/Vahan; Maharashtra MVD publishes STA/RTO regulatory notices and citizen helpline references.',
    regulatoryComplaintChannel:
      'Maharashtra Motor Vehicles Department (RTO Flying Squads / STA) for illegal contract-carriage stage operations, fare/permit breaches, and safety non-compliance.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.KARNATAKA]: Object.freeze({
    stateCode: STATE_CODES.KARNATAKA,
    stateName: 'Karnataka',
    authorityName: 'Transport Department, Government of Karnataka (STA / RTO)',
    statePortalUrl: 'https://transport.karnataka.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://transport.karnataka.gov.in',
    srtcName: 'Karnataka State Road Transport Corporations (KSRTC / NWKRTC / KKRTC)',
    publicLookupScope:
      'Public Vahan permit/fitness verification linked from Karnataka Transport Department citizen services, plus state transport notifications on tourist/inter-state permits.',
    regulatoryComplaintChannel:
      'Karnataka Transport Commissionerate / Jurisdictional RTO Enforcement Squad for inter-state permit violations, overloading, and AIS-140 compliance.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.UTTAR_PRADESH]: Object.freeze({
    stateCode: STATE_CODES.UTTAR_PRADESH,
    stateName: 'Uttar Pradesh',
    authorityName: 'Transport Department, Government of Uttar Pradesh (STA / ARTO)',
    statePortalUrl: 'https://uptransport.upsdc.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://upsrtc.up.gov.in',
    srtcName: 'Uttar Pradesh State Road Transport Corporation (UPSRTC)',
    publicLookupScope:
      'Public vehicle/permit/fitness status via Vahan Parivahan plus UP Transport Department reciprocal inter-state permit notices and UPSRTC official passenger information.',
    regulatoryComplaintChannel:
      'UP Transport Commissioner / Jurisdictional RTO/ARTO Enforcement & UP Police (`112`) for unauthorized double-decker/sleeper coaches and unpermitted highway pick-ups.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.TAMIL_NADU]: Object.freeze({
    stateCode: STATE_CODES.TAMIL_NADU,
    stateName: 'Tamil Nadu',
    authorityName: 'Tamil Nadu State Transport Authority (TNSTA / Transport Commissionerate)',
    statePortalUrl: 'https://tnsta.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://tnsta.gov.in',
    srtcName: 'SETC / TNSTC (State Express Transport Corporation)',
    publicLookupScope:
      'TNSTA publishes omnibus/inter-state permit rules, omnibuses terminal directives, and Vahan vehicle verification links without disclosing private owner PII.',
    regulatoryComplaintChannel:
      'TNSTA / Regional Transport Officer Enforcement & Motor Vehicle Inspectors for inter-state omnibus permit violations and excess fare/safety breaches.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.RAJASTHAN]: Object.freeze({
    stateCode: STATE_CODES.RAJASTHAN,
    stateName: 'Rajasthan',
    authorityName: 'Transport and Road Safety Department, Government of Rajasthan',
    statePortalUrl: 'https://transport.rajasthan.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://transport.rajasthan.gov.in',
    srtcName: 'Rajasthan State Road Transport Corporation (RSRTC)',
    publicLookupScope:
      'Public Vahan permit/fitness check plus Rajasthan Transport Department reciprocal inter-state route notifications and RSRTC service portals.',
    regulatoryComplaintChannel:
      'Rajasthan Transport Department Flying Squads / DTO-RTO Enforcement for unpermitted sleeper buses and safety/roof-cargo violations.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.GUJARAT]: Object.freeze({
    stateCode: STATE_CODES.GUJARAT,
    stateName: 'Gujarat',
    authorityName: 'Commissioner of Transport (COT), Government of Gujarat',
    statePortalUrl: 'https://cot.gujarat.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://cot.gujarat.gov.in',
    srtcName: 'Gujarat State Road Transport Corporation (GSRTC)',
    publicLookupScope:
      'Gujarat COT citizen portal links to Vahan vehicle/permit verification and publishes state permit, AITP, and enforcement circulars.',
    regulatoryComplaintChannel:
      'Gujarat RTO / ARTO Enforcement Wing & State Highway Police for inter-state luxury/sleeper permit and fitness violations.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.KERALA]: Object.freeze({
    stateCode: STATE_CODES.KERALA,
    stateName: 'Kerala',
    authorityName: 'Motor Vehicles Department (MVD), Government of Kerala',
    statePortalUrl: 'https://mvd.kerala.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://mvd.kerala.gov.in',
    srtcName: 'Kerala State Road Transport Corporation (KSRTC Kerala)',
    publicLookupScope:
      'Kerala MVD portal links to Parivahan/Vahan citizen verification for fitness, permit status, and safety rules for inter-state contract/stage carriages.',
    regulatoryComplaintChannel:
      'Kerala MVD Enforcement Squads / Regional Transport Officers for inter-state tourist/contract-carriage violations and emergency-exit obstructions.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.TELANGANA]: Object.freeze({
    stateCode: STATE_CODES.TELANGANA,
    stateName: 'Telangana',
    authorityName: 'Transport Department, Government of Telangana (STA / RTA)',
    statePortalUrl: 'https://transport.telangana.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://transport.telangana.gov.in',
    srtcName: 'Telangana State Road Transport Corporation (TGSRTC)',
    publicLookupScope:
      'Telangana Transport portal provides vehicle/permit verification access and STA/RTA regulatory circulars alongside Parivahan national records.',
    regulatoryComplaintChannel:
      'Telangana Transport Department Enforcement / RTA Checkposts for inter-state private bus permit, tax, and fitness violations.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  [STATE_CODES.OTHER_STATE_UT]: Object.freeze({
    stateCode: STATE_CODES.OTHER_STATE_UT,
    stateName: 'Other State / Union Territory (National Parivahan / Vahan)',
    authorityName: 'Origin & Destination State Transport Authorities (STA / RTO) via Parivahan',
    statePortalUrl: 'https://parivahan.gov.in',
    publicVerificationUrl: 'https://vahan.parivahan.gov.in',
    srtcPortalUrl: 'https://parivahan.gov.in',
    srtcName: 'Respective State Road Transport Undertaking (if applicable)',
    publicLookupScope:
      'All States and UTs connected to Vahan 4.0 expose masked vehicle registration, fitness, insurance, PUC, and permit validity status via Vahan Citizen Services.',
    regulatoryComplaintChannel:
      'Origin or transit State Transport Commissionerate / Jurisdictional RTO Enforcement Wing and CPGRAMS (`https://pgportal.gov.in`) for unresolved authority inaction.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
});

export const PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS = Object.freeze([
  Object.freeze({
    dimension: 'Core Purpose',
    passengerServiceComplaint:
      'Resolves contractual, ticketing, fare, refund, and onboard comfort/service-quality deficiencies owed to a paying passenger.',
    regulatoryPermitEnforcement:
      'Enforces statutory transport safety and licensing law under the Motor Vehicles Act, 1988 against illegal, unpermitted, or unsafe bus operations.',
  }),
  Object.freeze({
    dimension: 'Typical Examples',
    passengerServiceComplaint:
      'Cancelled trip without refund, denied boarding with valid ticket, non-working AC/charging/sleeper berth, unannounced boarding-point change, baggage loss, staff rudeness, aggregator fee disputes.',
    regulatoryPermitEnforcement:
      'Bus running without valid permit (Sec 66/192A), expired AITP or missing inter-state counter-signature (Sec 88), contract carriage operating illegal stage-carriage pickups, expired Fitness/PUC/Insurance, missing/tampered AIS-140 VLTD/panic button, severe overloading.',
  }),
  Object.freeze({
    dimension: 'Governing Legal Framework',
    passengerServiceComplaint:
      'Consumer Protection Act, 2019; aggregator/operator ticket terms; State Transport Undertaking passenger charter.',
    regulatoryPermitEnforcement:
      'Motor Vehicles Act, 1988 (Sections 66, 72, 74, 86, 88, 192A, 207); CMVR 1989; All India Tourist Vehicles (Permit) Rules, 2023.',
  }),
  Object.freeze({
    dimension: 'Primary Authorities & Portals',
    passengerServiceComplaint:
      'Operator / Aggregator Grievance Officer, SRTC Passenger Helpline (for govt buses), National Consumer Helpline (`1915` / `consumerhelpline.gov.in`), Consumer Commission (e-Daakhil).',
    regulatoryPermitEnforcement:
      'Origin/Transit/Destination State Transport Authority (STA) / RTO Enforcement Wing, Traffic/Highway Police (`112` / `1033`), State Transport Commissionerate, CPGRAMS (`pgportal.gov.in`).',
  }),
  Object.freeze({
    dimension: 'Expected Outcome / Remedy',
    passengerServiceComplaint:
      'Ticket refund, partial compensation, replacement seat/bus, or consumer-court award to the affected passenger.',
    regulatoryPermitEnforcement:
      'Inspection, e-Challan/fine, permit suspension/cancellation (Sec 86), or vehicle detention/impoundment (Sec 207). Does NOT automatically refund passenger tickets.',
  }),
]);

export const COMPLAINT_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'erss-112-highway',
    track: COMPLAINT_TRACKS.IMMEDIATE_SAFETY_EMERGENCY,
    name: 'ERSS 112 & NHAI 1033 Highway Emergency Dispatch',
    handles: 'Active reckless/drunk driving, locked emergency exits, abandoned passengers at night, onboard harassment/assault.',
    officialUrl: 'https://112.gov.in',
    secondaryUrl: 'https://nhai.gov.in',
    helpline: '112 / 1033',
    whenToUse: 'Use immediately while the hazard or transit emergency is occurring.',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'operator-aggregator-srtc',
    track: COMPLAINT_TRACKS.PASSENGER_SERVICE,
    name: 'Bus Operator / Ticketing Aggregator / SRTC Grievance Cell',
    handles: 'First-level ticket cancellation, boarding mismatch, AC/amenity breakdown, luggage or crew service complaints.',
    officialUrl: 'https://parivahan.gov.in',
    helpline: 'Use ticket-printed operator / official SRTC helpline',
    whenToUse: 'First step for contractual service issues; preserve ticket/PNR and written grievance reference.',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nch-1915',
    track: COMPLAINT_TRACKS.PASSENGER_SERVICE,
    name: 'National Consumer Helpline (NCH — 1915)',
    handles: 'Unresolved refund refusals, overcharging beyond booked fare, misleading bus class/amenities, aggregator non-responsiveness.',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915',
    whenToUse: 'When operator or ticketing platform refuses fair refund/service redressal within 48–72 hours.',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'sta-rto-enforcement',
    track: COMPLAINT_TRACKS.REGULATORY_PERMIT,
    name: 'State Transport Authority (STA) / Jurisdictional RTO Enforcement Wing',
    handles: 'Unpermitted inter-state trips, expired permit/AITP/fitness, illegal en-route picking by contract carriages, missing emergency equipment, overloading.',
    officialUrl: 'https://vahan.parivahan.gov.in',
    helpline: 'State Transport Department Enforcement Desk',
    whenToUse: 'Report factual permit/fitness/safety non-compliance with bus registration number, route corridor, date/time, and ticket/Vahan status.',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-escalation',
    track: COMPLAINT_TRACKS.REGULATORY_PERMIT,
    name: 'CPGRAMS (Centralised Public Grievance Redress & Monitoring System)',
    handles: 'Escalation of unresolved public-undertaking grievances or non-action by transport authorities on documented permit violations.',
    officialUrl: 'https://pgportal.gov.in',
    helpline: 'Online portal tracking',
    whenToUse: 'When initial STA/RTO or public-sector grievance receives no timely action.',
    isOfficial: true,
  }),
]);

export const SAFE_EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'ticket-pnr-and-operator',
    category: 'ticket_and_booking',
    label: 'Ticket / PNR & Booked Operator Name',
    critical: true,
    safeInstruction:
      'Keep your booking PNR/ticket ID, operator name printed on the ticket, and booking platform reference. Keep full payment card/UPI account details private.',
  }),
  Object.freeze({
    id: 'journey-corridor-and-timestamps',
    category: 'ticket_and_booking',
    label: 'Route Corridor, Boarding Point & Exact Date/Time',
    critical: true,
    safeInstruction:
      'Record origin state/city, destination state/city, scheduled vs actual boarding/departure times, and exact location of any mid-route drop-off or halt.',
  }),
  Object.freeze({
    id: 'visible-bus-registration-plate',
    category: 'vehicle_and_permit_identifiers',
    label: 'Publicly Displayed Bus Registration Number & Livery',
    critical: true,
    safeInstruction:
      'Note the vehicle registration plate displayed on the exterior of the bus (for official portal verification and STA/RTO filing only — do not publish unverified accusations).',
  }),
  Object.freeze({
    id: 'vahan-public-status-snapshot',
    category: 'official_verification_snapshot',
    label: 'Public Vahan / State Transport Validity Check (Date & Status)',
    critical: true,
    safeInstruction:
      'Check registration, permit type, fitness, and insurance validity on Vahan (`https://vahan.parivahan.gov.in`) and note the check date and status (active/expired) without scraping or exposing masked owner fields.',
  }),
  Object.freeze({
    id: 'factual-incident-chronology',
    category: 'incident_and_safety_facts',
    label: 'Neutral, Factual Incident Chronology (No Speculation)',
    critical: true,
    safeInstruction:
      'Document strictly observable facts (e.g., "AC non-functional for 6 hours", "passengers asked to disembark at highway toll at 02:15", "Vahan showed fitness expired on YYYY-MM-DD") without defamatory labels.',
  }),
  Object.freeze({
    id: 'safety-or-amenity-photo-notes',
    category: 'incident_and_safety_facts',
    label: 'Non-Intrusive Condition Notes (Avoid Bystander Faces/PII)',
    critical: false,
    safeInstruction:
      'If capturing photos of broken seats, blocked emergency exits, or printed fare receipts for official submission, avoid capturing co-passengers’ faces, Aadhaar/IDs, or crew personal documents.',
  }),
  Object.freeze({
    id: 'prior-complaint-reference',
    category: 'official_verification_snapshot',
    label: 'Prior Operator / 112 / 1033 / NCH Complaint Reference ID',
    critical: false,
    safeInstruction:
      'Save official complaint reference numbers from the operator desk, 112/1033 call log, or NCH 1915 portal for escalation tracking.',
  }),
  Object.freeze({
    id: 'privacy-and-non-publication-check',
    category: 'privacy_and_verification_guard',
    label: 'Confirmed Zero Private Owner Data & No Unverified Public Posting',
    critical: true,
    safeInstruction:
      'Verify that owner home address, personal phone/email, Aadhaar/PAN, chassis/engine numbers, and unverified allegations are excluded from any shared summary.',
  }),
]);

const PRIVATE_OWNER_OR_SENSITIVE_PII_KEYS = new Set([
  'ownername',
  'owneraddress',
  'ownerphone',
  'ownermobile',
  'owneremail',
  'owneraadhaar',
  'ownerpan',
  'vehicleownerdata',
  'chassisnumber',
  'enginenumber',
  'aadhaar',
  'aadhaarnumber',
  'pan',
  'pannumber',
  'dlnumber',
  'drivinglicence',
  'passportnumber',
  'phone',
  'phonenumber',
  'mobile',
  'mobilenumber',
  'email',
  'emailaddress',
  'bankaccount',
  'accountnumber',
  'upiid',
  'cardnumber',
  'otp',
  'passengernames',
  'idproof',
  'uploadedfile',
  'rawdocument',
]);

const UNVERIFIED_DEFAMATORY_PATTERNS = [
  /\b(?:scammer|fraudster|thief|crook|mafia|bribe|corrupt|criminal|goon|fake\s+owner|illegal\s+syndicate)\b/i,
  /\b(?:stealing|looted|scamming|bribing)\b/i,
];

const PRIVATE_OWNER_TEXT_PATTERNS = [
  /\bowner\s*(?:name|address|phone|mobile|email|aadhaar|pan)\s*[:=-]\s*[^\n,;]+/gi,
  /\b(?:chassis|engine)\s*(?:no|number|#)?\s*[:=-]?\s*[A-Z0-9]{6,20}\b/gi,
];

const SENSITIVE_PII_PATTERNS = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Aadhaar-like 12-digit
  /\b[A-Z]{5}\d{4}[A-Z]\b/g, // PAN
  /\b[A-Z]{2}[- ]?\d{2}\s?\d{4}\d{7}\b/gi, // DL-like pattern
  /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, // Email
  /\b(?:otp|pin)\s*[:=-]?\s*\d{4,8}\b/gi,
  /\b\d{9,18}\b/g, // Long bank/account numeric string
  /data:[a-z0-9/+.-]+;base64,[a-z0-9+/=]+/gi,
];

function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

function daysBetweenIso(earlierDate, laterDate) {
  const start = new Date(`${earlierDate}T00:00:00Z`).getTime();
  const end = new Date(`${laterDate}T00:00:00Z`).getTime();
  return Math.floor((end - start) / (1000 * 60 * 60 * 24));
}

function isOfficialGovUrl(url) {
  return typeof url === 'string' && /^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in(\/|$)/i.test(url);
}

/**
 * Validates that official national and state sources are verified .gov.in / .nic.in
 * URLs and within the 90-day freshness window.
 */
export function evaluateSourceFreshness(
  sources = [...OFFICIAL_NATIONAL_SOURCES, ...Object.values(STATE_TRANSPORT_VERIFICATION_SOURCES)],
  referenceDate = ISSUE_3365_METADATA.lastVerified
) {
  const refDate = isValidIsoDate(referenceDate) ? referenceDate : ISSUE_3365_METADATA.lastVerified;
  const list = Array.isArray(sources) ? sources : [];
  const results = list.map((src) => {
    const primaryUrl = src?.url || src?.publicVerificationUrl || src?.statePortalUrl || '';
    const lastVerified = src?.lastVerified || '';
    const ageDays = isValidIsoDate(lastVerified) ? daysBetweenIso(lastVerified, refDate) : Infinity;
    const officialDomain = isOfficialGovUrl(primaryUrl);
    const fresh = Number.isFinite(ageDays) && ageDays >= 0 && ageDays <= MAX_SOURCE_AGE_DAYS;
    return {
      id: src?.id || src?.stateCode || 'unknown',
      name: src?.name || src?.stateName || 'Unknown Source',
      url: primaryUrl,
      officialDomain,
      lastVerified,
      ageDays,
      fresh,
      valid: officialDomain && fresh,
    };
  });

  return {
    referenceDate: refDate,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
    totalChecked: results.length,
    allValid: results.length > 0 && results.every((r) => r.valid),
    staleOrInvalidIds: results.filter((r) => !r.valid).map((r) => r.id),
    results,
  };
}

/**
 * Returns the public verification route for an inter-state bus journey across
 * origin and destination states without exposing private vehicle-owner PII.
 */
export function getPublicVerificationGuide({
  originStateCode = STATE_CODES.OTHER_STATE_UT,
  destinationStateCode = STATE_CODES.OTHER_STATE_UT,
  operatorType = OPERATOR_TYPES.UNKNOWN,
  permitType = PERMIT_TYPES.UNKNOWN,
} = {}) {
  const originState =
    STATE_TRANSPORT_VERIFICATION_SOURCES[originStateCode] ||
    STATE_TRANSPORT_VERIFICATION_SOURCES[STATE_CODES.OTHER_STATE_UT];
  const destinationState =
    STATE_TRANSPORT_VERIFICATION_SOURCES[destinationStateCode] ||
    STATE_TRANSPORT_VERIFICATION_SOURCES[STATE_CODES.OTHER_STATE_UT];

  const matchedPermit =
    PERMIT_CATEGORY_GUIDE.find((p) => p.permitType === permitType) || null;

  const isInterStateDifferent = originState.stateCode !== destinationState.stateCode;
  const verificationSteps = [
    {
      step: 1,
      title: 'Check National Public Registry on Vahan / Parivahan',
      action:
        'Open Vahan Citizen Services (`https://vahan.parivahan.gov.in`) -> "Know Your Vehicle Details" using the bus registration number displayed on the vehicle.',
      officialUrl: 'https://vahan.parivahan.gov.in',
    },
    {
      step: 2,
      title: 'Verify Publicly Disclosed Permit, Fitness & Insurance Validity',
      action:
        'Confirm vehicle class (bus/sleeper), permit category (Stage Carriage, Contract Carriage, or All India Tourist Permit), permit expiry, Fitness Certificate (Form 38), PUC, and Insurance status.',
      officialUrl: 'https://parivahan.gov.in',
    },
    {
      step: 3,
      title: 'Check Origin & Destination State Transport Notices',
      action: isInterStateDifferent
        ? `Verify corridor/permit advisories with both ${originState.authorityName} (origin) and ${destinationState.authorityName} (destination), unless operating under an active online All India Tourist Permit (AITP).`
        : `Verify state transport circulars and enforcement contacts on ${originState.authorityName}.`,
      officialUrl: originState.statePortalUrl,
    },
    {
      step: 4,
      title: 'Respect Public-Lookup Privacy Boundary',
      action:
        'Public portals intentionally mask full vehicle-owner identity, residential address, contact details, and full chassis/engine numbers. Do not seek or publish private owner data from unofficial third-party sites.',
      officialUrl: 'https://morth.nic.in',
    },
  ];

  let operatorGuidance =
    'Confirm whether the service is run by a State Road Transport Corporation (SRTC) or a private operator/aggregator so any later grievance reaches the right authority.';
  if (operatorType === OPERATOR_TYPES.STATE_UNDERTAKING) {
    operatorGuidance = `For State Transport Undertaking buses (${originState.srtcName} / ${destinationState.srtcName}), verify route schedules on the official SRTC portal and use official SRTC grievance channels alongside STA oversight if needed.`;
  } else if (operatorType === OPERATOR_TYPES.AGGREGATOR_BOOKED_PRIVATE) {
    operatorGuidance =
      'For private inter-state buses booked via an online aggregator, verify the actual bus registration number on Vahan at boarding time; the ticketing platform handles fare/refund service disputes while STA/RTO handles permit/safety breaches.';
  } else if (operatorType === OPERATOR_TYPES.PRIVATE_OPERATOR) {
    operatorGuidance =
      'For direct private inter-state coaches, verify whether the bus holds an active Stage Carriage counter-signature or valid All India Tourist Permit (AITP) on Vahan before departure.';
  }

  return {
    originState,
    destinationState,
    isInterStateDifferent,
    operatorType,
    operatorGuidance,
    matchedPermit,
    publicVerificationBoundary: PUBLIC_VERIFICATION_BOUNDARY,
    verificationSteps,
    privacyPolicyNotice: PUBLICATION_AND_PRIVACY_POLICY_NOTICE,
  };
}

/**
 * Classifies a passenger's concern into Passenger Service Complaint vs Regulatory
 * Permit Enforcement vs Immediate Safety Emergency (supporting dual-track routing).
 */
export function classifyComplaintAndRoute({
  activeSafetyThreat = false,
  drunkOrRecklessDriving = false,
  abandonedPassengersUnsafe = false,
  unpermittedOrExpiredPermit = false,
  expiredFitnessOrInsurance = false,
  illegalEnRoutePickup = false,
  overloadingOrMissingSafetyGear = false,
  refundOrCancellationDispute = false,
  fareOverchargeOrAmenityFailure = false,
  boardingOrLuggageDispute = false,
  originStateCode = STATE_CODES.OTHER_STATE_UT,
  destinationStateCode = STATE_CODES.OTHER_STATE_UT,
} = {}) {
  const emergencyTriggered = Boolean(
    activeSafetyThreat || drunkOrRecklessDriving || abandonedPassengersUnsafe
  );
  const regulatoryTriggered = Boolean(
    unpermittedOrExpiredPermit ||
      expiredFitnessOrInsurance ||
      illegalEnRoutePickup ||
      overloadingOrMissingSafetyGear
  );
  const serviceTriggered = Boolean(
    refundOrCancellationDispute || fareOverchargeOrAmenityFailure || boardingOrLuggageDispute
  );

  const activeTracks = [];
  if (emergencyTriggered) activeTracks.push(COMPLAINT_TRACKS.IMMEDIATE_SAFETY_EMERGENCY);
  if (regulatoryTriggered) activeTracks.push(COMPLAINT_TRACKS.REGULATORY_PERMIT);
  if (serviceTriggered) activeTracks.push(COMPLAINT_TRACKS.PASSENGER_SERVICE);

  let primaryTrack = COMPLAINT_TRACKS.PASSENGER_SERVICE;
  if (emergencyTriggered) {
    primaryTrack = COMPLAINT_TRACKS.IMMEDIATE_SAFETY_EMERGENCY;
  } else if (regulatoryTriggered) {
    primaryTrack = COMPLAINT_TRACKS.REGULATORY_PERMIT;
  } else if (serviceTriggered) {
    primaryTrack = COMPLAINT_TRACKS.PASSENGER_SERVICE;
  }

  const originState =
    STATE_TRANSPORT_VERIFICATION_SOURCES[originStateCode] ||
    STATE_TRANSPORT_VERIFICATION_SOURCES[STATE_CODES.OTHER_STATE_UT];
  const destinationState =
    STATE_TRANSPORT_VERIFICATION_SOURCES[destinationStateCode] ||
    STATE_TRANSPORT_VERIFICATION_SOURCES[STATE_CODES.OTHER_STATE_UT];

  const recommendedChannels = COMPLAINT_CHANNELS.filter((ch) =>
    activeTracks.length > 0
      ? activeTracks.includes(ch.track)
      : ch.track === COMPLAINT_TRACKS.PASSENGER_SERVICE
  );

  const dualTrackNotice =
    regulatoryTriggered && serviceTriggered
      ? 'Both tracks apply: file a regulatory enforcement report with the origin/destination STA/RTO for permit or safety breaches AND file a consumer/service complaint (Operator/Aggregator -> NCH 1915) for ticket refund or fare relief, because RTO enforcement does not automatically process passenger refunds.'
      : null;

  return {
    primaryTrack,
    activeTracks:
      activeTracks.length > 0 ? activeTracks : [COMPLAINT_TRACKS.PASSENGER_SERVICE],
    emergencyTriggered,
    regulatoryTriggered,
    serviceTriggered,
    isDualTrack: regulatoryTriggered && serviceTriggered,
    dualTrackNotice,
    emergencyNotice: emergencyTriggered ? EMERGENCY_SAFETY_FIRST_NOTICE : null,
    originEnforcementScope: originState.regulatoryComplaintChannel,
    destinationEnforcementScope: destinationState.regulatoryComplaintChannel,
    recommendedChannels,
    distinctionMatrix: PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS,
  };
}

/**
 * Checks whether an object or nested payload contains prohibited private
 * vehicle-owner data or passenger PII keys/patterns.
 */
export function hasPrivateOwnerOrSensitivePii(payload) {
  if (!payload) return false;
  if (typeof payload === 'string') {
    const trimmed = payload;
    return (
      PRIVATE_OWNER_TEXT_PATTERNS.some((re) => {
        re.lastIndex = 0;
        return re.test(trimmed);
      }) ||
      SENSITIVE_PII_PATTERNS.some((re) => {
        re.lastIndex = 0;
        return re.test(trimmed);
      })
    );
  }
  if (Array.isArray(payload)) {
    return payload.some((item) => hasPrivateOwnerOrSensitivePii(item));
  }
  if (typeof payload === 'object') {
    for (const [key, value] of Object.entries(payload)) {
      const normalizedKey = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (PRIVATE_OWNER_OR_SENSITIVE_PII_KEYS.has(normalizedKey)) {
        return true;
      }
      if (hasPrivateOwnerOrSensitivePii(value)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Redacts private vehicle-owner records and sensitive passenger PII from free text.
 */
export function redactPrivateOwnerAndPiiText(text) {
  if (typeof text !== 'string') return '';
  let redacted = text;
  for (const pattern of PRIVATE_OWNER_TEXT_PATTERNS) {
    pattern.lastIndex = 0;
    redacted = redacted.replace(pattern, '[REDACTED_PRIVATE_OWNER_DATA]');
  }
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.lastIndex = 0;
    redacted = redacted.replace(pattern, '[REDACTED_PII]');
  }
  return redacted.trim();
}

/**
 * Detects unverified accusatory or defamatory language that must not be published.
 */
export function detectUnverifiedOrDefamatoryLanguage(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { flagged: false, matchedPhrases: [] };
  }
  const matchedPhrases = [];
  for (const pattern of UNVERIFIED_DEFAMATORY_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[0]) {
      matchedPhrases.push(match[0]);
    }
  }
  return {
    flagged: matchedPhrases.length > 0,
    matchedPhrases,
  };
}

/**
 * Enforces the strict non-publication guardrail:
 * Never publishes unverified allegations or private vehicle-owner data.
 */
export function assessPublicationSafety({
  text = '',
  payload = null,
  allegationVerifiedByOfficialRecord = false,
  includesUnverifiedAllegations = false,
  includesPrivateOwnerData = false,
} = {}) {
  const detectedPrivateDataInText = hasPrivateOwnerOrSensitivePii(text);
  const detectedPrivateDataInPayload = hasPrivateOwnerOrSensitivePii(payload);
  const defamatoryCheck = detectUnverifiedOrDefamatoryLanguage(text);

  const hasPrivateOwnerOrPii = Boolean(
    includesPrivateOwnerData || detectedPrivateDataInText || detectedPrivateDataInPayload
  );
  const hasUnverifiedAllegation = Boolean(
    includesUnverifiedAllegations ||
      !allegationVerifiedByOfficialRecord ||
      defamatoryCheck.flagged
  );

  const blockingReasons = [];
  if (hasPrivateOwnerOrPii) {
    blockingReasons.push(
      'Contains private vehicle-owner data or sensitive passenger PII (strictly prohibited from publication).'
    );
  }
  if (!allegationVerifiedByOfficialRecord || includesUnverifiedAllegations) {
    blockingReasons.push(
      'Allegation is not verified by an official transport authority order/record; unverified allegations cannot be published.'
    );
  }
  if (defamatoryCheck.flagged) {
    blockingReasons.push(
      `Contains unverified accusatory/defamatory phrasing (${defamatoryCheck.matchedPhrases.join(', ')}); keep strictly to factual observations for private official grievance filing.`
    );
  }

  const canPublish = blockingReasons.length === 0;
  return {
    canPublish,
    recommendedMode: canPublish
      ? 'verified_official_reference_only'
      : 'private_official_filing_only',
    hasPrivateOwnerOrPii,
    hasUnverifiedAllegation,
    defamatoryPhrases: defamatoryCheck.matchedPhrases,
    blockingReasons,
    sanitizedText: redactPrivateOwnerAndPiiText(text),
    policyNotice: PUBLICATION_AND_PRIVACY_POLICY_NOTICE,
  };
}

/**
 * Sanitizes complaint preparation input, stripping prohibited private owner/PII keys
 * and redacting free-text notes.
 */
export function sanitizeComplaintPrepInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { sanitized: {}, rejectedKeys: [] };
  }
  const sanitized = {};
  const rejectedKeys = [];

  for (const [key, value] of Object.entries(input)) {
    const normalizedKey = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (PRIVATE_OWNER_OR_SENSITIVE_PII_KEYS.has(normalizedKey)) {
      rejectedKeys.push(key);
      continue;
    }
    if (typeof value === 'string') {
      sanitized[key] = redactPrivateOwnerAndPiiText(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string' ? redactPrivateOwnerAndPiiText(item) : item
      );
    } else if (value && typeof value === 'object') {
      const nested = sanitizeComplaintPrepInput(value);
      sanitized[key] = nested.sanitized;
      rejectedKeys.push(...nested.rejectedKeys);
    } else {
      sanitized[key] = value;
    }
  }

  return { sanitized, rejectedKeys };
}

/**
 * Evaluates a passenger's safe incident and ticket evidence checklist.
 */
export function evaluateEvidenceChecklist({
  checkedItemIds = [],
  incidentNotes = '',
  allegationVerifiedByOfficialRecord = false,
  payload = null,
} = {}) {
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const items = SAFE_EVIDENCE_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const completedCount = items.filter((i) => i.completed).length;
  const criticalItems = items.filter((i) => i.critical);
  const missingCriticalItems = criticalItems.filter((i) => !i.completed);
  const readinessPercentage = Math.round((completedCount / items.length) * 100);

  const publicationSafety = assessPublicationSafety({
    text: incidentNotes,
    payload,
    allegationVerifiedByOfficialRecord,
    includesUnverifiedAllegations: !allegationVerifiedByOfficialRecord,
  });

  return {
    totalItems: items.length,
    completedCount,
    readinessPercentage,
    readyForOfficialSubmission:
      missingCriticalItems.length === 0 && !publicationSafety.hasPrivateOwnerOrPii,
    missingCriticalIds: missingCriticalItems.map((i) => i.id),
    items,
    publicationSafety,
  };
}

/**
 * Builds a privacy-safe, factual summary strictly for private official filing
 * (never for public allegation publishing).
 */
export function buildSafeComplaintReferenceSummary({
  originStateCode = STATE_CODES.OTHER_STATE_UT,
  destinationStateCode = STATE_CODES.OTHER_STATE_UT,
  operatorType = OPERATOR_TYPES.UNKNOWN,
  permitType = PERMIT_TYPES.UNKNOWN,
  scenario = {},
  checkedItemIds = [],
  incidentNotes = '',
  allegationVerifiedByOfficialRecord = false,
} = {}) {
  const verification = getPublicVerificationGuide({
    originStateCode,
    destinationStateCode,
    operatorType,
    permitType,
  });
  const routing = classifyComplaintAndRoute({
    ...scenario,
    originStateCode,
    destinationStateCode,
  });
  const checklist = evaluateEvidenceChecklist({
    checkedItemIds,
    incidentNotes,
    allegationVerifiedByOfficialRecord,
    payload: scenario,
  });

  return {
    issueNumber: ISSUE_3365_METADATA.issueNumber,
    verification,
    routing,
    checklist,
    publicationSafety: checklist.publicationSafety,
    factualSummaryForOfficialFilingOnly: checklist.publicationSafety.sanitizedText,
    neverPublishPublicly: !checklist.publicationSafety.canPublish,
  };
}

function resolveStorage(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
    return storage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Persists local-only complaint preparation progress (rejects private owner data & PII).
 */
export function saveLocalComplaintPrep(state = {}, storage = null) {
  const { sanitized, rejectedKeys } = sanitizeComplaintPrepInput({
    ...(state && typeof state === 'object' && !Array.isArray(state) ? state : {}),
    originStateCode: Object.values(STATE_CODES).includes(state?.originStateCode)
      ? state.originStateCode
      : STATE_CODES.OTHER_STATE_UT,
    destinationStateCode: Object.values(STATE_CODES).includes(state?.destinationStateCode)
      ? state.destinationStateCode
      : STATE_CODES.OTHER_STATE_UT,
    operatorType: Object.values(OPERATOR_TYPES).includes(state?.operatorType)
      ? state.operatorType
      : OPERATOR_TYPES.UNKNOWN,
    permitType: Object.values(PERMIT_TYPES).includes(state?.permitType)
      ? state.permitType
      : PERMIT_TYPES.UNKNOWN,
    checkedItemIds: Array.isArray(state?.checkedItemIds)
      ? state.checkedItemIds.filter((id) =>
          SAFE_EVIDENCE_CHECKLIST_ITEMS.some((item) => item.id === id)
        )
      : [],
    incidentNotes: typeof state?.incidentNotes === 'string' ? state.incidentNotes : '',
  });
  if (rejectedKeys.length > 0) {
    return {
      saved: false,
      reason: 'Rejected: private vehicle-owner data or passenger PII cannot be stored.',
    };
  }
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) {
    return { saved: false, reason: 'Local storage unavailable.' };
  }
  const persistedState = {
    originStateCode: sanitized.originStateCode,
    destinationStateCode: sanitized.destinationStateCode,
    operatorType: sanitized.operatorType,
    permitType: sanitized.permitType,
    checkedItemIds: sanitized.checkedItemIds,
    incidentNotes: sanitized.incidentNotes,
  };
  try {
    targetStorage.setItem(LOCAL_COMPLAINT_PREP_STORAGE_KEY, JSON.stringify(persistedState));
    return { saved: true, state: persistedState };
  } catch {
    return { saved: false, reason: 'Failed to write local complaint preparation state.' };
  }
}

/**
 * Loads local-only complaint preparation progress with PII redaction enforced.
 */
export function loadLocalComplaintPrep(storage = null) {
  const defaultState = {
    originStateCode: STATE_CODES.OTHER_STATE_UT,
    destinationStateCode: STATE_CODES.OTHER_STATE_UT,
    operatorType: OPERATOR_TYPES.UNKNOWN,
    permitType: PERMIT_TYPES.UNKNOWN,
    checkedItemIds: [],
    incidentNotes: '',
  };
  const targetStorage = resolveStorage(storage);
  if (!targetStorage) return defaultState;
  try {
    const raw = targetStorage.getItem(LOCAL_COMPLAINT_PREP_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultState;
    return {
      originStateCode: Object.values(STATE_CODES).includes(parsed.originStateCode)
        ? parsed.originStateCode
        : STATE_CODES.OTHER_STATE_UT,
      destinationStateCode: Object.values(STATE_CODES).includes(parsed.destinationStateCode)
        ? parsed.destinationStateCode
        : STATE_CODES.OTHER_STATE_UT,
      operatorType: Object.values(OPERATOR_TYPES).includes(parsed.operatorType)
        ? parsed.operatorType
        : OPERATOR_TYPES.UNKNOWN,
      permitType: Object.values(PERMIT_TYPES).includes(parsed.permitType)
        ? parsed.permitType
        : PERMIT_TYPES.UNKNOWN,
      checkedItemIds: Array.isArray(parsed.checkedItemIds)
        ? parsed.checkedItemIds.filter((id) =>
            SAFE_EVIDENCE_CHECKLIST_ITEMS.some((item) => item.id === id)
          )
        : [],
      incidentNotes: redactPrivateOwnerAndPiiText(parsed.incidentNotes || ''),
    };
  } catch {
    return defaultState;
  }
}

/**
 * Escapes HTML special characters for safe offline reference HTML generation.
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
 * Generates an XSS-safe printable HTML reference sheet with [FILL OFFLINE] placeholders
 * and strict non-publication / privacy guardrails.
 */
export function buildPrintableComplaintReferenceHtml({
  originStateCode = STATE_CODES.OTHER_STATE_UT,
  destinationStateCode = STATE_CODES.OTHER_STATE_UT,
  operatorType = OPERATOR_TYPES.UNKNOWN,
  permitType = PERMIT_TYPES.UNKNOWN,
  scenario = {},
  checkedItemIds = [],
  incidentNotes = '',
} = {}) {
  const summary = buildSafeComplaintReferenceSummary({
    originStateCode,
    destinationStateCode,
    operatorType,
    permitType,
    scenario,
    checkedItemIds,
    incidentNotes,
    allegationVerifiedByOfficialRecord: false,
  });

  const checklistHtml = summary.checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong> — ${escapeHtml(
          item.safeInstruction
        )}</li>`
    )
    .join('');

  const channelsHtml = summary.routing.recommendedChannels
    .map(
      (ch) =>
        `<li><strong>${escapeHtml(ch.name)}</strong> (${escapeHtml(ch.helpline)}): ${escapeHtml(
          ch.handles
        )} — ${escapeHtml(ch.officialUrl)}</li>`
    )
    .join('');

  const distinctionsHtml = PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS.map(
    (row) =>
      `<li><strong>${escapeHtml(row.dimension)}:</strong> Service Complaint = ${escapeHtml(
        row.passengerServiceComplaint
      )} | Regulatory Enforcement = ${escapeHtml(row.regulatoryPermitEnforcement)}</li>`
  ).join('');

  const noteHtml = summary.factualSummaryForOfficialFilingOnly
    ? `<p><strong>Factual Notes (Private Official Filing Only):</strong> ${escapeHtml(
        summary.factualSummaryForOfficialFilingOnly
      )}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3365_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3365_METADATA.title)}</h1>
  <p><strong>Corridor:</strong> ${escapeHtml(summary.verification.originState.stateName)} to ${escapeHtml(
    summary.verification.destinationState.stateName
  )} | <strong>Primary Track:</strong> ${escapeHtml(summary.routing.primaryTrack)} | <strong>Evidence Readiness:</strong> ${escapeHtml(
    summary.checklist.readinessPercentage
  )}%</p>
  <p><strong>Privacy &amp; Non-Publication Rule:</strong> ${escapeHtml(PUBLICATION_AND_PRIVACY_POLICY_NOTICE)}</p>
  <p><strong>Emergency Notice:</strong> ${escapeHtml(EMERGENCY_SAFETY_FIRST_NOTICE)}</p>

  <h2>Offline Reference Box (Keep Private — Fill on Paper Only)</h2>
  <ul>
    <li>Ticket / PNR Reference: [FILL OFFLINE]</li>
    <li>Bus Registration Number (as displayed on vehicle): [FILL OFFLINE]</li>
    <li>Vahan Check Date &amp; Permit/Fitness Status: [FILL OFFLINE]</li>
    <li>Operator / 112 / 1033 / NCH Complaint Reference No.: [FILL OFFLINE]</li>
  </ul>

  <h2>Public Verification Portals</h2>
  <ul>
    <li>Origin State Authority (${escapeHtml(summary.verification.originState.authorityName)}): ${escapeHtml(
      summary.verification.originState.statePortalUrl
    )}</li>
    <li>Destination State Authority (${escapeHtml(
      summary.verification.destinationState.authorityName
    )}): ${escapeHtml(summary.verification.destinationState.statePortalUrl)}</li>
    <li>National Vahan Public Lookup: https://vahan.parivahan.gov.in</li>
  </ul>

  <h2>Passenger Service Complaint vs. Regulatory Permit Enforcement</h2>
  <ul>${distinctionsHtml}</ul>

  <h2>Recommended Official Channels</h2>
  <ul>${channelsHtml}</ul>

  <h2>Safe Incident &amp; Ticket Evidence Checklist</h2>
  <ul>${checklistHtml}</ul>
  ${noteHtml}
</body>
</html>`;
}

/**
 * Returns the complete static reference overview for Issue #3365.
 */
export function getInterStateBusPermitReferenceOverview() {
  return {
    metadata: ISSUE_3365_METADATA,
    emergencySafetyNotice: EMERGENCY_SAFETY_FIRST_NOTICE,
    publicationAndPrivacyNotice: PUBLICATION_AND_PRIVACY_POLICY_NOTICE,
    publicVerificationBoundary: PUBLIC_VERIFICATION_BOUNDARY,
    permitCategories: PERMIT_CATEGORY_GUIDE,
    nationalSources: OFFICIAL_NATIONAL_SOURCES,
    stateVerificationSources: Object.values(STATE_TRANSPORT_VERIFICATION_SOURCES),
    serviceVsRegulatoryDistinctions: PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS,
    complaintChannels: COMPLAINT_CHANNELS,
    evidenceChecklist: SAFE_EVIDENCE_CHECKLIST_ITEMS,
    sourceFreshness: evaluateSourceFreshness(),
  };
}
