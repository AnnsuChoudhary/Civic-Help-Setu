/**
 * issue3324AirlinePassengerDisruptionService.js
 *
 * Issue #3324: Airline Passenger Disruption, Refund and Baggage-Claim Rights Navigator.
 *
 * Source-backed civic guide for air passengers dealing with flight cancellation,
 * flight delay, denied boarding, ticket refunds, or baggage issues (delayed,
 * damaged, or lost) under DGCA Civil Aviation Requirements (CAR), Ministry of
 * Civil Aviation Passenger Charter, Carriage by Air Act, 1972, and Montreal
 * Convention, 1999.
 *
 * Explicitly distinct from general transport-rights practice games (#3561) and
 * Indian Railways / IRCTC TDR rules (#3360).
 *
 * Acceptance Criteria Covered:
 * 1. Separate each disruption type and show applicable DGCA/CAR guidance.
 * 2. Provide airline-first complaint steps and escalation channels.
 * 3. Generate a travel-document and expense-evidence checklist.
 * 4. Show effective dates and avoid guaranteeing compensation without checking the rule conditions.
 *
 * Privacy & Safety Boundaries:
 * - Local-only preparation; never transmits passenger records remotely.
 * - Redacts Aadhaar, PAN, passport numbers, phone/email, payment card/UPI
 *   details, and auth secrets via src/utils/dataMinimization.js.
 * - Never guarantees compensation: all evaluations verify rule conditions and
 *   defer final entitlement determination to the airline, AirSewa/DGCA, or
 *   competent Consumer Disputes Redressal Commission / court.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3324_METADATA = Object.freeze({
  issueNumber: 3324,
  title: 'Airline Passenger Disruption, Refund and Baggage-Claim Rights Navigator',
  domain: 'aviation-passenger-rights-dgca',
  sourceVersion: '2026.12.19-dgca-car-moca-montreal',
  lastVerified: '2026-12-19',
  distinctFromTransportGames: true,
  distinctFromRailwayGuidance: true,
  guaranteesCompensationWithoutConditionChecks: false,
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 600;
export const MAX_EXPENSE_ITEMS = 30;

export const EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER =
  'NO AUTOMATIC COMPENSATION GUARANTEE — RULE CONDITIONS APPLY: Displayed DGCA CAR compensation caps, care duties, refund timelines, and baggage liability limits are informational summaries subject to statutory conditions and effective dates. Actual eligibility depends on verified facts (confirmed ticket, timely check-in before cut-off, notice timing, flight block duration, domestic vs. international sector, absence of extraordinary circumstances / Force Majeure, timely PIR and 7/21-day written notices, and itemized proof). Only the airline Nodal/Appellate Authority, DGCA/AirSewa review, or a competent Consumer Commission / court can issue a binding determination.';

export const PRIVACY_AND_OFFLINE_EVIDENCE_NOTICE =
  'LOCAL PREPARATION & PII SAFETY: Keep unredacted boarding passes, tax invoices, passport/ID copies, and payment proofs offline for direct submission to the airline, AirSewa, or e-Jagriti. Never paste Aadhaar, PAN, passport numbers, full credit/debit card numbers, UPI IDs, OTPs, or passwords into sharable notes.';

export const TRANSPORT_GAME_DISTINCTION = Object.freeze({
  summary:
    'This navigator is a source-backed DGCA / Ministry of Civil Aviation / Montreal Convention aviation rights tool—explicitly distinct from general public-transport disruption practice games (#3561) and Indian Railways / IRCTC TDR guidance (#3360).',
  distinctFromModules: Object.freeze([
    'transitDisruptionGameService.js (#3561)',
    'issue3360RailwayRefundTdrService.js (#3360)',
  ]),
  keyDifferences: Object.freeze([
    Object.freeze({
      dimension: 'Real Statutory Rules vs. Practice Simulation',
      airlineNavigatorApproach:
        'Applies published DGCA CAR Section 3, Series M, Parts II & IV, MoCA Passenger Charter, and Carriage by Air Act / Montreal Convention limits with effective dates and rule-condition checks.',
      generalTransportGameContrast:
        'General transport rights games use fictional routes, synthetic bus/metro alerts, and educational scoring with zero regulatory escalation pathways.',
    }),
    Object.freeze({
      dimension: 'Aviation-Specific Remedies vs. Rail/Bus Workflows',
      airlineNavigatorApproach:
        'Covers involuntary denied-boarding compensation slabs (200%/400% basic fare + fuel charge), <24h cancellation payouts, delay meal/hotel care by block time, 48-hour direct-booking look-in, and PIR + 7/21-day baggage claims.',
      generalTransportGameContrast:
        'Bus/metro games and railway TDR rules do not provide DGCA CAR hotel accommodation, denied-boarding cash slabs, or Montreal Convention SDR baggage caps.',
    }),
    Object.freeze({
      dimension: 'Aviation Escalation Channels',
      airlineNavigatorApproach:
        'Follows an airline-first workflow (Airport Desk -> Airline Customer Care -> Airline Nodal Officer & Appellate Authority) before escalating to AirSewa (DGCA/MoCA), NCH (1915), CPGRAMS, or e-Jagriti.',
      generalTransportGameContrast:
        'Practice games do not generate airline-first complaint drafts or travel-document/expense-evidence checklists for AirSewa and Consumer Commissions.',
    }),
  ]),
});

export const DISRUPTION_TYPES = Object.freeze({
  FLIGHT_CANCELLATION: 'flight_cancellation',
  FLIGHT_DELAY: 'flight_delay',
  DENIED_BOARDING: 'denied_boarding',
  BAGGAGE_ISSUE: 'baggage_issue',
  TICKET_REFUND: 'ticket_refund',
});

export const BAGGAGE_ISSUE_SUBTYPES = Object.freeze({
  DELAYED: 'delayed',
  DAMAGED: 'damaged',
  LOST: 'lost',
});

export const FLIGHT_SECTORS = Object.freeze({
  DOMESTIC: 'domestic',
  INTERNATIONAL: 'international',
});

export const BOOKING_PAYMENT_CHANNELS = Object.freeze({
  CREDIT_CARD: 'credit_card',
  CASH_COUNTER: 'cash_counter',
  OTA_OR_TRAVEL_AGENT: 'ota_or_travel_agent',
  DIRECT_NETBANKING_UPI: 'direct_netbanking_upi',
});

export const REGULATORY_INSTRUMENTS_EFFECTIVE_DATES = Object.freeze([
  Object.freeze({
    id: 'car_section3_series_m_part_iv',
    title: 'DGCA CAR Section 3, Series M, Part IV',
    subtitle: 'Facilities to be provided to passengers by airlines due to denied boarding, cancellation of flights and delays in flights',
    authority: 'Directorate General of Civil Aviation (DGCA), Government of India',
    originalEffectiveDate: '2010-08-15',
    latestRevision: 'Revision 4 (issued 2023-01-25)',
    effectiveDate: '2023-02-15',
    lastVerified: '2026-12-19',
    officialUrl: 'https://www.dgca.gov.in',
    scope: 'Denied boarding, flight cancellation notice windows & compensation, delay meals/hotel/alternate options, and extraordinary circumstances exemptions.',
  }),
  Object.freeze({
    id: 'car_section3_series_m_part_ii',
    title: 'DGCA CAR Section 3, Series M, Part II',
    subtitle: 'Refund of Airline Tickets to Passengers of Public Transport Undertakings',
    authority: 'Directorate General of Civil Aviation (DGCA), Government of India',
    originalEffectiveDate: '2008-05-22',
    latestRevision: 'Revision 3 (issued 2026-02-24)',
    effectiveDate: '2026-03-26',
    lastVerified: '2026-12-19',
    officialUrl: 'https://www.dgca.gov.in',
    scope: '7-day credit card refunds, immediate cash refunds, 14-working-day OTA/agent refunds (airline onus), 48-hour look-in option, 24-hour name correction, mandatory tax/UDF/PSF refund, and prohibition of forced credit shells.',
  }),
  Object.freeze({
    id: 'moca_passenger_charter',
    title: 'Ministry of Civil Aviation / DGCA Passenger Charter',
    subtitle: 'Consolidation of Air Passenger Rights in India',
    authority: 'Ministry of Civil Aviation (MoCA) & DGCA, Government of India',
    originalEffectiveDate: '2019-02-27',
    latestRevision: 'Passenger Charter 2019',
    effectiveDate: '2019-02-27',
    lastVerified: '2026-12-19',
    officialUrl: 'https://www.civilaviation.gov.in',
    scope: 'Consolidated passenger rights reference including domestic checked-baggage liability cap (Rs. 20,000 per passenger) and grievance escalation.',
  }),
  Object.freeze({
    id: 'carriage_by_air_montreal_convention',
    title: 'Carriage by Air Act, 1972 (as amended) & Montreal Convention, 1999',
    subtitle: 'International & Domestic Baggage Liability Caps and Written Notice Deadlines',
    authority: 'Ministry of Civil Aviation, Govt. of India / ICAO SDR Liability Limits',
    originalEffectiveDate: '2009-07-01',
    latestRevision: 'ICAO Montreal Convention Limit Revision (1,519 SDRs)',
    effectiveDate: '2024-12-28',
    lastVerified: '2026-12-19',
    officialUrl: 'https://www.dgca.gov.in',
    scope: 'International baggage liability cap (1,519 SDRs effective 2024-12-28; previously 1,288 SDRs), 7-day damaged baggage notice, 21-day delayed baggage notice, and 2-year suit limitation.',
  }),
  Object.freeze({
    id: 'consumer_protection_act_2019',
    title: 'Consumer Protection Act, 2019',
    subtitle: 'Deficiency in Service & Unfair Trade Practice Redressal (NCH / e-Jagriti)',
    authority: 'Department of Consumer Affairs, Government of India',
    originalEffectiveDate: '2020-07-20',
    latestRevision: 'Act 35 of 2019',
    effectiveDate: '2020-07-20',
    lastVerified: '2026-12-19',
    officialUrl: 'https://consumerhelpline.gov.in',
    scope: 'Escalation to National Consumer Helpline (1915) and Consumer Disputes Redressal Commissions (e-Jagriti / e-Daakhil) within 2 years of cause of action.',
  }),
]);

export const OFFICIAL_AVIATION_SOURCES = Object.freeze([
  Object.freeze({
    id: 'dgca-official-portal',
    title: 'Directorate General of Civil Aviation (DGCA) — Passenger Charters & CARs',
    authority: 'DGCA, Ministry of Civil Aviation, Government of India',
    url: 'https://www.dgca.gov.in',
    purpose: 'Authoritative text of CAR Section 3, Series M, Parts II & IV and airline Nodal/Appellate Officer directories.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'airsewa-portal',
    title: 'AirSewa — Ministry of Civil Aviation Passenger Grievance Portal',
    authority: 'Ministry of Civil Aviation, Government of India',
    url: 'https://airsewa.gov.in',
    purpose: 'Official aviation grievance escalation linked to airlines, airports, and DGCA after airline-first complaint.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'moca-portal',
    title: 'Ministry of Civil Aviation (MoCA) — Passenger Charter',
    authority: 'Ministry of Civil Aviation, Government of India',
    url: 'https://www.civilaviation.gov.in',
    purpose: 'Published Passenger Charter and civil aviation policy notifications.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nch-ingram-portal',
    title: 'National Consumer Helpline (NCH / INGRAM)',
    authority: 'Department of Consumer Affairs, Government of India',
    url: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    purpose: 'Pre-litigation mediation for unresolved airline or OTA refund, cancellation, and baggage disputes.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ejagriti-consumer-portal',
    title: 'e-Jagriti / e-Daakhil — Consumer Disputes Redressal Commission',
    authority: 'National Consumer Disputes Redressal Commission (NCDRC)',
    url: 'https://e-jagriti.gov.in',
    alternateUrl: 'https://edaakhil.nic.in',
    purpose: 'Formal consumer complaint filing for deficiency in service or withheld statutory compensation/refunds.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    purpose: 'Escalation regarding regulatory inaction or systemic airport/DGCA grievance handling delays.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

export const DISRUPTION_GUIDANCE_CATALOG = Object.freeze({
  [DISRUPTION_TYPES.FLIGHT_CANCELLATION]: Object.freeze({
    disruptionType: DISRUPTION_TYPES.FLIGHT_CANCELLATION,
    title: 'Flight Cancellation & Missed Connection on Single PNR',
    governingInstrumentIds: Object.freeze([
      'car_section3_series_m_part_iv',
      'car_section3_series_m_part_ii',
      'moca_passenger_charter',
    ]),
    distinctGuidanceNote:
      'Cancellation rights hinge strictly on WHEN the airline notified the passenger (>=2 weeks, 2 weeks to 24 hours, or <24 hours before scheduled departure) and whether extraordinary circumstances caused the cancellation.',
    mandatoryConditions: Object.freeze([
      'Confirmed reservation on the cancelled flight (or single-PNR connecting flight missed due to first-leg cancellation/delay).',
      'Passenger provided valid contact information (mobile/email) at booking; airlines are exempt from notice-based compensation if unreachable due to missing/incorrect passenger contact details.',
      'For cash compensation (<24h notice or missed connection), cancellation must NOT be caused by extraordinary circumstances beyond airline control (Force Majeure).',
    ]),
    ruleMatrix: Object.freeze([
      Object.freeze({
        noticeWindow: 'Informed >= 2 weeks before scheduled departure',
        rebookingOrRefund: 'Choice of alternate flight OR full ticket refund.',
        financialCompensation: 'None (Rs. 0)',
      }),
      Object.freeze({
        noticeWindow: 'Informed between 2 weeks and 24 hours before scheduled departure',
        rebookingOrRefund:
          'Alternate flight allowing departure within 2 hours of original scheduled departure OR full refund of ticket.',
        financialCompensation: 'None if alternate within 2 hours or full refund accepted per CAR terms.',
      }),
      Object.freeze({
        noticeWindow: 'Informed < 24 hours before departure OR missed connecting flight booked on same ticket/PNR',
        rebookingOrRefund:
          'Choice of alternate flight OR full refund (plus meals/refreshments while waiting at airport for alternate flight).',
        financialCompensation:
          'Block time <= 1 hr: Rs. 5,000 (or 1-way basic fare + fuel charge, whichever is lower); Block time > 1 hr to 2 hrs: Rs. 7,500 (or 1-way basic fare + fuel charge); Block time > 2 hrs: Rs. 10,000 (or 1-way basic fare + fuel charge).',
      }),
    ]),
    exclusionsAndCaveats: Object.freeze([
      'Extraordinary circumstances (political instability, natural disaster, civil war, insurrection/riot, flood, explosion, government regulation/order, meteorological conditions, security risks, ATC restrictions, or unforeseen safety issues) exempt cash compensation—but refund or alternate flight options still apply.',
      'Passenger who refuses an alternate flight offered when notified within the permissible 2-week to 24-hour / 2-hour window may receive full refund without additional cash compensation.',
    ]),
  }),

  [DISRUPTION_TYPES.FLIGHT_DELAY]: Object.freeze({
    disruptionType: DISRUPTION_TYPES.FLIGHT_DELAY,
    title: 'Flight Delay (Tarmac / Terminal Care, Hotel & Refund Option)',
    governingInstrumentIds: Object.freeze([
      'car_section3_series_m_part_iv',
      'car_section3_series_m_part_ii',
      'moca_passenger_charter',
    ]),
    distinctGuidanceNote:
      'Unlike denied boarding or <24h cancellation, DGCA CAR does NOT mandate fixed cash compensation for simple delays; instead it mandates scaled care (meals, hotel transfers) and a 6-hour domestic alternate/refund option.',
    mandatoryConditions: Object.freeze([
      'Confirmed reservation AND passenger checked in within the stipulated reporting time before scheduled departure.',
      'Meal/refreshment thresholds depend on BOTH scheduled flight block time and delay duration.',
      'Airlines are exempt from providing care/hotel if delay is caused by extraordinary circumstances beyond airline control (though reasonable assistance/refund choices for long delays should still be requested).',
    ]),
    ruleMatrix: Object.freeze([
      Object.freeze({
        condition: 'Block time <= 2.5 hrs AND delay >= 2 hrs',
        entitlement: 'Free meals and refreshments in relation to waiting time.',
      }),
      Object.freeze({
        condition: 'Block time > 2.5 hrs to 5 hrs AND delay >= 3 hrs',
        entitlement: 'Free meals and refreshments in relation to waiting time.',
      }),
      Object.freeze({
        condition: 'Block time > 5 hrs AND delay >= 4 hrs',
        entitlement: 'Free meals and refreshments in relation to waiting time.',
      }),
      Object.freeze({
        condition: 'Domestic flight delayed > 6 hrs (or revised schedule > 6 hrs after prior 24h notice)',
        entitlement: 'Airline must offer choice of alternate flight within 6 hours OR full refund of ticket.',
      }),
      Object.freeze({
        condition: 'Delay > 24 hrs OR > 6 hrs for flight scheduled between 20:00 and 03:00 hrs',
        entitlement: 'Free hotel accommodation (including airport transfers), subject to non-Force-Majeure conditions.',
      }),
    ]),
    exclusionsAndCaveats: Object.freeze([
      'No statutory DGCA cash compensation is prescribed solely for flight delays.',
      'Extraordinary circumstances (weather, ATC congestion, security alert, natural calamities) exempt mandatory hotel/meal liability under CAR Clause 1.4.',
    ]),
  }),

  [DISRUPTION_TYPES.DENIED_BOARDING]: Object.freeze({
    disruptionType: DISRUPTION_TYPES.DENIED_BOARDING,
    title: 'Denied Boarding (Overbooking / Involuntary Offloading)',
    governingInstrumentIds: Object.freeze([
      'car_section3_series_m_part_iv',
      'car_section3_series_m_part_ii',
      'moca_passenger_charter',
    ]),
    distinctGuidanceNote:
      'Airlines must first seek volunteers in exchange for mutually agreed benefits before involuntarily offloading any checked-in passenger with a confirmed ticket.',
    mandatoryConditions: Object.freeze([
      'Valid confirmed booking on the flight.',
      'Passenger presented themselves at check-in within the time specified by the airline (and at the boarding gate on time).',
      'Denied boarding was involuntary (not a voluntary offload for vouchers/benefits).',
      'Not refused carriage for health, safety, security, unruly behaviour, or inadequate travel documents/visas.',
    ]),
    ruleMatrix: Object.freeze([
      Object.freeze({
        alternateFlightWindow: 'Alternate flight arranged within 1 hour of original scheduled departure',
        compensationCap: 'No financial compensation payable (Rs. 0).',
      }),
      Object.freeze({
        alternateFlightWindow: 'Alternate flight arranged within 24 hours of original scheduled departure',
        compensationCap:
          '200% of booked one-way basic fare + airline fuel charge, subject to a maximum of Rs. 10,000.',
      }),
      Object.freeze({
        alternateFlightWindow: 'Alternate flight arranged > 24 hours later OR passenger opts not to travel on alternate',
        compensationCap:
          '400% of booked one-way basic fare + airline fuel charge, subject to a maximum of Rs. 20,000 (plus full ticket refund if passenger declines alternate flight).',
      }),
    ]),
    exclusionsAndCaveats: Object.freeze([
      'Late arrival at check-in counter or boarding gate forfeits denied-boarding compensation.',
      'Passengers who voluntarily accept airline travel vouchers/rebooking waive statutory involuntary compensation.',
      'No compensation if denied boarding results from Force Majeure / regulatory weight restrictions beyond airline control, or invalid passport/visa.',
    ]),
  }),

  [DISRUPTION_TYPES.BAGGAGE_ISSUE]: Object.freeze({
    disruptionType: DISRUPTION_TYPES.BAGGAGE_ISSUE,
    title: 'Checked Baggage Issues (Delayed, Damaged, or Lost)',
    governingInstrumentIds: Object.freeze([
      'carriage_by_air_montreal_convention',
      'moca_passenger_charter',
      'consumer_protection_act_2019',
    ]),
    distinctGuidanceNote:
      'Baggage compensation is NEVER automatic per-kg cash without proof of loss and depends on domestic vs. international sector, immediate Property Irregularity Report (PIR) filing before leaving the terminal, and strict 7-day / 21-day written notice windows.',
    mandatoryConditions: Object.freeze([
      'Property Irregularity Report (PIR) filed at the airline arrival baggage desk BEFORE exiting the terminal baggage-claim area.',
      'Original checked baggage tag stub and boarding pass retained.',
      'Written claim submitted within 7 days (damaged baggage) or 21 days (delayed baggage, counted from delivery date).',
      'Baggage is treated as lost only if unlocated for more than 21 days from expected arrival (or earlier airline written admission).',
      'Proven itemized value / essential replacement receipts required (liability caps are maximum ceilings, not automatic flat payouts).',
    ]),
    ruleMatrix: Object.freeze([
      Object.freeze({
        sector: 'Domestic (within India)',
        liabilityCeiling: 'Up to Rs. 20,000 per passenger (MoCA Passenger Charter / Carriage by Air Act domestic limits).',
        noticeDeadlines: 'PIR before terminal exit; Damaged: 7 days; Delayed: 21 days; Lost threshold: >21 days.',
      }),
      Object.freeze({
        sector: 'International (Montreal Convention 1999)',
        liabilityCeiling:
          'Up to 1,519 Special Drawing Rights (SDRs) per passenger (effective 2024-12-28; previously 1,288 SDRs), unless a higher special declaration of interest was made with supplementary fee.',
        noticeDeadlines: 'PIR before terminal exit; Damaged: 7 days; Delayed: 21 days; Suit limitation: 2 years.',
      }),
    ]),
    exclusionsAndCaveats: Object.freeze([
      'Carriage by Air / airline Conditions of Carriage exclude or limit liability for inherent defect, fragile/perishable items, cash, jewellery, electronics, or inadequately packed goods unless specially declared.',
      'Failure to file a PIR at the airport or missing the 7-day / 21-day written notice deadline can legally bar claims under Montreal Convention Article 31.',
      'Cabin/unchecked baggage requires proof of airline fault/negligence under Carriage by Air / Montreal Convention rules.',
    ]),
  }),

  [DISRUPTION_TYPES.TICKET_REFUND]: Object.freeze({
    disruptionType: DISRUPTION_TYPES.TICKET_REFUND,
    title: 'Airline Ticket Refunds, 48-Hour Look-In & Credit Shell Rules',
    governingInstrumentIds: Object.freeze([
      'car_section3_series_m_part_ii',
      'moca_passenger_charter',
    ]),
    distinctGuidanceNote:
      'Governs refund timelines by payment/booking channel, the 48-hour look-in window on direct website bookings, mandatory refund of statutory taxes/UDF/PSF even on non-refundable fares, and passenger consent before issuing credit shells.',
    mandatoryConditions: Object.freeze([
      'For the 48-hour look-in option (CAR Part II Rev. 3, effective 2026-03-26): ticket must be booked directly on the airline website and departure must be >= 7 days away (domestic) or >= 15 days away (international) at booking.',
      'For OTA/travel-agent bookings, the airline remains legally responsible for ensuring the refund reaches the passenger within 14 working days.',
      'Credit shells cannot be forced as default; passenger retains the option of refund to original payment mode.',
    ]),
    ruleMatrix: Object.freeze([
      Object.freeze({
        channelOrProvision: 'Credit Card Payment',
        timelineOrRule: 'Refund credited within 7 days of cancellation.',
      }),
      Object.freeze({
        channelOrProvision: 'Cash Payment (Airline Counter)',
        timelineOrRule: 'Immediate refund at the counter where ticket was purchased.',
      }),
      Object.freeze({
        channelOrProvision: 'Travel Agent / Online Travel Agency (OTA)',
        timelineOrRule: 'Refund completed within 14 working days (onus lies on the airline).',
      }),
      Object.freeze({
        channelOrProvision: '48-Hour Look-In Option (Direct Airline Website)',
        timelineOrRule:
          'Zero cancellation/amendment fee within 48 hours of booking if travel is >= 7 days away (domestic) or >= 15 days away (international).',
      }),
      Object.freeze({
        channelOrProvision: 'Statutory Taxes / UDF / PSF / ADF',
        timelineOrRule:
          '100% refundable on ALL tickets (including non-refundable/no-show fares); cancellation charge cannot exceed Basic Fare + Fuel Surcharge.',
      }),
    ]),
    exclusionsAndCaveats: Object.freeze([
      'The 48-hour look-in waiver applies only to direct airline website bookings meeting the 7-day domestic / 15-day international advance window (standard fare rules apply outside these conditions).',
      'Fare difference still applies when exercising free look-in flight date/sector amendments.',
    ]),
  }),
});

export const AIRLINE_FIRST_COMPLAINT_STEPS = Object.freeze([
  Object.freeze({
    step: 1,
    stage: 'On-Ground Airport Evidence & Immediate Relief',
    owner: 'Passenger + Airline Airport Duty Manager / Ground Handling Desk',
    action:
      'Request written confirmation of flight cancellation, delay duration/reason, or involuntary denied boarding at the counter/gate. For baggage issues, file a Property Irregularity Report (PIR) BEFORE exiting the arrivals baggage-claim hall and retain the PIR number + bag tag sticker.',
    criticalDeadline: 'Same day / before leaving airport terminal (mandatory for PIR).',
  }),
  Object.freeze({
    step: 2,
    stage: 'Official Airline Customer Care & Refund Claim',
    owner: 'Airline Customer Care / Refund Portal (or OTA + Airline if booked via agent)',
    action:
      'Submit written claim quoting PNR, flight number, date, PIR/disruption slip, and itemized receipts. Explicitly state preference for refund to original payment mode (not credit shell) where applicable under CAR Part II.',
    criticalDeadline:
      'Damaged baggage written claim <= 7 days of receipt; Delayed baggage written claim <= 21 days of delivery; track 7-day card / 14-working-day OTA refund clock.',
  }),
  Object.freeze({
    step: 3,
    stage: 'Airline Nodal Officer (Mandatory Airline-First Grievance Step)',
    owner: 'Designated Airline Nodal Officer (listed on airline website & DGCA directory)',
    action:
      'If Customer Care rejects, ignores, or under-settles within 7–14 days, escalate in writing to the Airline Nodal Officer attaching all Step 1–2 references and citing the specific DGCA CAR Section 3, Series M part and effective date.',
    criticalDeadline: 'Promptly after customer-care refusal or expiry of refund timeline (keep written acknowledgement).',
  }),
  Object.freeze({
    step: 4,
    stage: 'Airline Appellate Authority',
    owner: 'Designated Airline Appellate Authority',
    action:
      'If the Airline Nodal Officer response is unsatisfactory or unaddressed, file an internal appeal with the Airline Appellate Authority before external statutory escalation.',
    criticalDeadline: 'Preserve Nodal Officer reference number and timestamped rejection/non-response.',
  }),
]);

export const ESCALATION_CHANNELS = Object.freeze([
  Object.freeze({
    level: 1,
    channelId: 'airline_customer_care_nodal_appellate',
    name: 'Airline Customer Care -> Nodal Officer -> Appellate Authority',
    type: 'airline_first',
    authority: 'Operating Airline (mandatory first tier under DGCA CAR grievance redressal)',
    officialUrl: 'https://www.dgca.gov.in',
    whenToUse:
      'Always initiate here first with PNR, PIR/disruption slip, and itemized bills. Required before regulatory escalation on AirSewa.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    level: 2,
    channelId: 'airsewa_moca_dgca',
    name: 'AirSewa Portal / Mobile App (MoCA & DGCA)',
    type: 'aviation_regulator_grievance',
    authority: 'Ministry of Civil Aviation & DGCA, Government of India',
    officialUrl: 'https://airsewa.gov.in',
    whenToUse:
      'When the airline Nodal/Appellate Officer fails to resolve, denies statutory DGCA CAR care/compensation, or delays refunds past 7 days / 14 working days.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    level: 3,
    channelId: 'nch_ingram',
    name: 'National Consumer Helpline (NCH / INGRAM)',
    type: 'consumer_mediation',
    authority: 'Department of Consumer Affairs, Government of India',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    whenToUse:
      'Pre-litigation mediation against airlines or OTAs/travel agents withholding refunds, forcing credit shells, or refusing documented expense/baggage claims.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    level: 4,
    channelId: 'cpgrams',
    name: 'CPGRAMS',
    type: 'public_grievance',
    authority: 'DARPG / Ministry of Civil Aviation Public Grievance Cell',
    officialUrl: 'https://pgportal.gov.in',
    whenToUse:
      'Escalation if an AirSewa/DGCA regulatory grievance remains unresolved or unactioned without reasoned closure.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    level: 5,
    channelId: 'ejagriti_consumer_commission',
    name: 'e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)',
    type: 'quasi_judicial_adjudication',
    authority: 'District / State / National Consumer Disputes Redressal Commission',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    whenToUse:
      'Binding legal adjudication for deficiency in service, withheld statutory compensation, or proven baggage loss within the 2-year limitation period (Consumer Protection Act, 2019 / Carriage by Air Act, 1972).',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

export const CHECKLIST_CATEGORIES = Object.freeze({
  TRAVEL_DOCUMENT: 'travel_document',
  DISRUPTION_PROOF: 'disruption_proof',
  EXPENSE_EVIDENCE: 'expense_evidence',
  PRIVACY_AND_FILING: 'privacy_and_filing',
});

export const TRAVEL_DOCUMENT_AND_EXPENSE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'ticket_itinerary_fare_breakup',
    category: CHECKLIST_CATEGORIES.TRAVEL_DOCUMENT,
    title: 'E-Ticket Itinerary & Tax Invoice with Fare Breakup',
    description:
      'Preserve the booking invoice showing Basic Fare, Airline Fuel Surcharge (YQ), and statutory taxes (UDF/PSF/GST)—needed to compute 200%/400% compensation or statutory tax refunds.',
    disruptionTypes: Object.freeze(['all']),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'boarding_pass_and_checkin_proof',
    category: CHECKLIST_CATEGORIES.TRAVEL_DOCUMENT,
    title: 'Boarding Pass / Check-In Timestamp Proof',
    description:
      'Keep paper boarding pass or mobile boarding-pass screenshot showing timely check-in before airline counter closure.',
    disruptionTypes: Object.freeze(['all']),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'booking_contact_detail_proof',
    category: CHECKLIST_CATEGORIES.TRAVEL_DOCUMENT,
    title: 'Booking Contact Info Confirmation',
    description:
      'Confirm the itinerary shows your active mobile number and email address (required under CAR Part IV for notice-window cancellation checks).',
    disruptionTypes: Object.freeze([
      DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      DISRUPTION_TYPES.FLIGHT_DELAY,
    ]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'cancellation_notice_timestamp',
    category: CHECKLIST_CATEGORIES.DISRUPTION_PROOF,
    title: 'Airline Cancellation SMS / Email with Exact Timestamp',
    description:
      'Screenshot or export full email headers/SMS showing the exact date and time the airline notified you of cancellation (proves <24h vs. 24h-2w notice).',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.FLIGHT_CANCELLATION]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'delay_certificate_and_fids_photo',
    category: CHECKLIST_CATEGORIES.DISRUPTION_PROOF,
    title: 'Written Delay / Disruption Slip & Airport Display Photo',
    description:
      'Obtain a written delay/cancellation/offloading statement from the airline desk plus timestamped photos of the airport Flight Information Display System (FIDS).',
    disruptionTypes: Object.freeze([
      DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      DISRUPTION_TYPES.FLIGHT_DELAY,
      DISRUPTION_TYPES.DENIED_BOARDING,
    ]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'denied_boarding_involuntary_slip',
    category: CHECKLIST_CATEGORIES.DISRUPTION_PROOF,
    title: 'Involuntary Denied-Boarding & Gate Reporting Proof',
    description:
      'Written airline confirmation that offloading was involuntary (not voluntary voucher acceptance) and alternate flight boarding pass/itinerary showing >1h or >24h arrival gap.',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.DENIED_BOARDING]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'baggage_pir_and_claim_tag',
    category: CHECKLIST_CATEGORIES.DISRUPTION_PROOF,
    title: 'Property Irregularity Report (PIR) & Checked Baggage Tag Stub',
    description:
      'Copy of airport-filed PIR with reference number plus the checked-in baggage tag sticker attached to your boarding pass.',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.BAGGAGE_ISSUE]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'baggage_damage_photos_and_delivery_receipt',
    category: CHECKLIST_CATEGORIES.DISRUPTION_PROOF,
    title: 'Timestamped Damage Photos & Bag Delivery / Weight Receipt',
    description:
      'Clear photos of broken shell/wheels/zippers taken at arrival, check-in baggage weight tag, and final delivery slip (establishes 7-day damaged / 21-day delayed claim windows).',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.BAGGAGE_ISSUE]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'itemized_contents_and_purchase_invoices',
    category: CHECKLIST_CATEGORIES.EXPENSE_EVIDENCE,
    title: 'Itemized Contents List & Original Item Invoices (Baggage Loss/Damage)',
    description:
      'List of lost/damaged belongings with approximate purchase dates/values and original invoices or suitcase repair estimates (statutory caps require proven loss).',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.BAGGAGE_ISSUE]),
    sectors: Object.freeze(['all']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'delay_meals_hotel_transfer_receipts',
    category: CHECKLIST_CATEGORIES.EXPENSE_EVIDENCE,
    title: 'Itemized Meal, Hotel & Airport-Transfer GST Receipts',
    description:
      'Keep itemized invoices (no handwritten unitemized slips) if you paid out of pocket for meals, overnight hotel, or cab transfers after the airline failed to provide statutory delay care.',
    disruptionTypes: Object.freeze([
      DISRUPTION_TYPES.FLIGHT_DELAY,
      DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      DISRUPTION_TYPES.DENIED_BOARDING,
    ]),
    sectors: Object.freeze(['all']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'essential_replacement_purchases',
    category: CHECKLIST_CATEGORIES.EXPENSE_EVIDENCE,
    title: 'Essential Replacement Clothing / Toiletries Receipts (Delayed Bag)',
    description:
      'Itemized bills for immediate, reasonable essentials purchased while checked baggage was delayed away from home.',
    disruptionTypes: Object.freeze([DISRUPTION_TYPES.BAGGAGE_ISSUE]),
    sectors: Object.freeze(['all']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'payment_and_refund_trail',
    category: CHECKLIST_CATEGORIES.EXPENSE_EVIDENCE,
    title: 'Payment Deduction & Refund Non-Credit Proof',
    description:
      'Masked card/bank/OTA transaction reference and refund-status screenshot showing delay beyond 7 days (credit card) or 14 working days (OTA/agent), plus any non-consent to credit shell.',
    disruptionTypes: Object.freeze([
      DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      DISRUPTION_TYPES.FLIGHT_DELAY,
      DISRUPTION_TYPES.DENIED_BOARDING,
      DISRUPTION_TYPES.TICKET_REFUND,
    ]),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'international_sdr_and_passport_record_offline',
    category: CHECKLIST_CATEGORIES.PRIVACY_AND_FILING,
    title: 'Offline Passport / Visa & International Sector Reference',
    description:
      'Keep passport/visa pages offline (do NOT paste passport numbers into public notes) to prove international carriage under Montreal Convention (1,519 SDR cap) or document readiness in denied boarding.',
    disruptionTypes: Object.freeze(['all']),
    sectors: Object.freeze([FLIGHT_SECTORS.INTERNATIONAL]),
    mandatory: true,
  }),
  Object.freeze({
    id: 'airline_grievance_correspondence_log',
    category: CHECKLIST_CATEGORIES.PRIVACY_AND_FILING,
    title: 'Airline Customer Care / Nodal Officer Ticket IDs & Replies',
    description:
      'Save ticket numbers, email threads, and dates of airline responses before escalating to AirSewa, NCH (1915), or e-Jagriti.',
    disruptionTypes: Object.freeze(['all']),
    sectors: Object.freeze(['all']),
    mandatory: true,
  }),
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const EXTRA_SENSITIVE_PATTERNS = Object.freeze([
  Object.freeze({ code: 'CREDIT_CARD_LIKE', regex: /\b(?:\d[ -]*?){13,19}\b/g, replacement: '[REDACTED_CARD]' }),
  Object.freeze({ code: 'UPI_VPA', regex: /\b[a-z0-9._-]{2,}@[a-z]{2,}\b/gi, replacement: '[REDACTED_UPI]' }),
  Object.freeze({ code: 'OTP_OR_PIN', regex: /\b(?:otp|pin|cvv|mpin)\s*[:=]?\s*\d{3,8}\b/gi, replacement: '[REDACTED_SECRET]' }),
]);

/**
 * Validates strict YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

/**
 * Validates that a URL uses HTTPS and belongs to an official .gov.in or .nic.in domain.
 */
export function isOfficialGovUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return false;
  }
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.gov.in') ||
      host === 'gov.in' ||
      host.endsWith('.nic.in') ||
      host === 'nic.in'
    );
  } catch {
    return false;
  }
}

/**
 * Evaluates freshness of a verified regulatory date against referenceDate.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return {
      status: 'stale',
      ageDays: null,
      lastVerified: lastVerified || null,
      warning: 'Verification date is invalid or missing; verify directly on DGCA/AirSewa.',
    };
  }
  const refIso =
    referenceDate instanceof Date
      ? referenceDate.toISOString().slice(0, 10)
      : String(referenceDate).slice(0, 10);

  if (!isValidIsoDate(refIso)) {
    return {
      status: 'stale',
      ageDays: null,
      lastVerified,
      warning: 'Reference date invalid.',
    };
  }

  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const refMs = Date.parse(`${refIso}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verifiedMs) / (24 * 60 * 60 * 1000));

  if (ageDays < 0) {
    return {
      status: 'future_dated',
      ageDays,
      lastVerified,
      warning: 'Verification date is ahead of reference date.',
    };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, lastVerified, warning: null };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return {
      status: 'aging',
      ageDays,
      lastVerified,
      warning: 'Source is over 90 days old; check DGCA CAR revisions before filing.',
    };
  }
  return {
    status: 'stale',
    ageDays,
    lastVerified,
    warning: 'Source is over 180 days old; verify latest DGCA CAR / ICAO SDR limits.',
  };
}

/**
 * Escapes HTML special characters for XSS-safe offline printable output.
 */
export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Detects sensitive PII or payment/credential tokens in user text.
 */
export function detectSensitivePII(text = '') {
  const input = String(text ?? '');
  const detected = [];
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(input)) detected.push('AADHAAR_LIKE');
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/i.test(input)) detected.push('PAN_LIKE');
  if (/\b[A-PR-WY][0-9]{7}\b/i.test(input)) detected.push('PASSPORT_LIKE');
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(input)) detected.push('EMAIL');
  if (/(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/.test(input)) detected.push('PHONE');
  for (const rule of EXTRA_SENSITIVE_PATTERNS) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(input)) {
      detected.push(rule.code);
    }
    rule.regex.lastIndex = 0;
  }
  return [...new Set(detected)];
}

/**
 * Sanitizes passenger-entered text by redacting PII, secrets, cards, and UPI IDs.
 */
export function sanitizePassengerText(text = '', maxLength = MAX_NOTE_LENGTH) {
  if (text === null || text === undefined) {
    return '';
  }
  let sanitized = minimizeForExternal(String(text));
  for (const rule of EXTRA_SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(rule.regex, rule.replacement);
  }
  sanitized = sanitized.replace(/\s+/g, ' ').trim();
  if (sanitized.length > maxLength) {
    sanitized = `${sanitized.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
  }
  return sanitized;
}

/**
 * Returns regulatory effective dates for selected or all instruments.
 */
export function getEffectiveDatesCatalog({ instrumentIds = null, referenceDate = new Date() } = {}) {
  const filterSet = Array.isArray(instrumentIds) && instrumentIds.length > 0 ? new Set(instrumentIds) : null;
  const instruments = REGULATORY_INSTRUMENTS_EFFECTIVE_DATES.filter((item) =>
    filterSet ? filterSet.has(item.id) : true
  ).map((item) => ({
    ...item,
    freshness: evaluateSourceFreshness(item.lastVerified, referenceDate),
  }));

  return {
    sourceVersion: ISSUE_3324_METADATA.sourceVersion,
    instruments,
    disclaimer: EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER,
  };
}

/**
 * Helper to build the consistent conditional result envelope so no evaluator ever
 * claims guaranteed compensation without checking rule conditions.
 */
function buildConditionalEvaluationResult({
  disruptionType,
  guidanceEntry,
  effectiveDates,
  allRequiredConditionsKnown,
  isPreliminaryEligibilitySupported,
  unmetConditions = [],
  unverifiedConditions = [],
  conditionalEntitlements = [],
  summary,
  warnings = [],
}) {
  const status = !allRequiredConditionsKnown
    ? 'conditions_incomplete_check_required'
    : isPreliminaryEligibilitySupported
      ? 'conditionally_applicable_subject_to_verification'
      : 'conditions_not_met_for_cash_compensation';

  return {
    disruptionType,
    title: guidanceEntry.title,
    status,
    compensationGuaranteed: false,
    requiresRuleConditionVerification: true,
    allRequiredConditionsKnown,
    isPreliminaryEligibilitySupported,
    unmetConditions,
    unverifiedConditions,
    conditionalEntitlements,
    effectiveDates,
    summary,
    warnings,
    disclaimer: EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER,
  };
}

/**
 * Evaluates Flight Cancellation rights under DGCA CAR Section 3, Series M, Part IV & Part II.
 */
export function evaluateFlightCancellationGuidance({
  noticeHoursBeforeDeparture = null,
  blockTimeHours = null,
  oneWayBasicFarePlusFuelInr = null,
  missedConnectingFlightSamePnr = false,
  hasConfirmedReservation = null,
  contactInfoProvidedAtBooking = null,
  extraordinaryCircumstances = null,
  alternateFlightDepartureGapHours = null,
  travelDate = null,
  referenceDate = new Date(),
} = {}) {
  const guidance = DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.FLIGHT_CANCELLATION];
  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const unmetConditions = [];
  const unverifiedConditions = [];
  const conditionalEntitlements = [];
  const warnings = [];

  if (hasConfirmedReservation === false) {
    unmetConditions.push('Confirmed ticket reservation is required.');
  } else if (hasConfirmedReservation === null) {
    unverifiedConditions.push('Confirm whether the passenger held a confirmed reservation.');
  }

  if (contactInfoProvidedAtBooking === false) {
    unmetConditions.push(
      'Passenger contact details were missing/unreachable at booking; notice-based compensation may be denied under CAR Part IV.'
    );
  } else if (contactInfoProvidedAtBooking === null) {
    unverifiedConditions.push('Verify that valid phone/email contact details were recorded at booking.');
  }

  if (extraordinaryCircumstances === true) {
    unmetConditions.push(
      'Extraordinary circumstances (Force Majeure) exempt cash compensation under CAR Part IV, though refund or alternate flight options still apply.'
    );
  } else if (extraordinaryCircumstances === null) {
    unverifiedConditions.push(
      'Verify the airline’s stated cancellation reason to check whether Force Majeure / extraordinary circumstances apply.'
    );
  }

  if (noticeHoursBeforeDeparture === null && !missedConnectingFlightSamePnr) {
    unverifiedConditions.push(
      'Provide exact hours between airline cancellation notice and scheduled departure (or confirm missed connection on same PNR).'
    );
  }

  const noticeHours =
    typeof noticeHoursBeforeDeparture === 'number' && Number.isFinite(noticeHoursBeforeDeparture)
      ? noticeHoursBeforeDeparture
      : null;

  let noticeBand = 'unknown';
  let potentialCashCapInr = 0;

  if (missedConnectingFlightSamePnr) {
    noticeBand = 'missed_connection_same_pnr';
  } else if (noticeHours !== null) {
    if (noticeHours >= 336) {
      noticeBand = 'at_least_2_weeks';
    } else if (noticeHours >= 24) {
      noticeBand = 'between_2_weeks_and_24_hours';
    } else {
      noticeBand = 'less_than_24_hours';
    }
  }

  const fareCap =
    typeof oneWayBasicFarePlusFuelInr === 'number' && Number.isFinite(oneWayBasicFarePlusFuelInr) && oneWayBasicFarePlusFuelInr >= 0
      ? oneWayBasicFarePlusFuelInr
      : null;

  if (noticeBand === 'at_least_2_weeks') {
    conditionalEntitlements.push('Choice of alternate flight OR full refund of ticket (no cash compensation).');
  } else if (noticeBand === 'between_2_weeks_and_24_hours') {
    if (
      typeof alternateFlightDepartureGapHours === 'number' &&
      alternateFlightDepartureGapHours <= 2
    ) {
      conditionalEntitlements.push(
        'Alternate flight within 2 hours of original schedule OR full refund (no extra cash compensation).'
      );
    } else {
      conditionalEntitlements.push(
        'Full refund OR alternate flight within 2 hours of original schedule; if alternate exceeds 2 hours and conditions are met, verify CAR compensation rules.'
      );
    }
  } else if (noticeBand === 'less_than_24_hours' || noticeBand === 'missed_connection_same_pnr') {
    conditionalEntitlements.push('Choice of alternate flight OR full ticket refund (plus meals/refreshments while awaiting alternate flight).');
    if (typeof blockTimeHours === 'number' && Number.isFinite(blockTimeHours) && blockTimeHours >= 0) {
      const statutoryCap = blockTimeHours <= 1 ? 5000 : blockTimeHours <= 2 ? 7500 : 10000;
      potentialCashCapInr = fareCap !== null ? Math.min(statutoryCap, fareCap) : statutoryCap;
      conditionalEntitlements.push(
        `Conditional compensation ceiling (only if all CAR conditions & non-Force-Majeure verified): up to Rs. ${potentialCashCapInr} (statutory cap Rs. ${statutoryCap} or 1-way basic fare + fuel charge, whichever is lower).`
      );
    } else {
      unverifiedConditions.push(
        'Provide scheduled flight block time (hours) to identify the Rs. 5,000 / Rs. 7,500 / Rs. 10,000 compensation bracket.'
      );
    }
  }

  if (travelDate && isValidIsoDate(travelDate) && travelDate < '2023-02-15') {
    warnings.push(
      `Travel date ${travelDate} precedes CAR Part IV Rev. 4 effective date (2023-02-15); check earlier CAR revision terms.`
    );
  }

  const allRequiredConditionsKnown = unverifiedConditions.length === 0;
  const isPreliminaryEligibilitySupported =
    unmetConditions.length === 0 &&
    (noticeBand === 'less_than_24_hours' ||
      noticeBand === 'missed_connection_same_pnr' ||
      noticeBand === 'at_least_2_weeks' ||
      noticeBand === 'between_2_weeks_and_24_hours');

  return {
    ...buildConditionalEvaluationResult({
      disruptionType: DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      guidanceEntry: guidance,
      effectiveDates,
      allRequiredConditionsKnown,
      isPreliminaryEligibilitySupported,
      unmetConditions,
      unverifiedConditions,
      conditionalEntitlements,
      warnings,
      summary:
        'Cancellation rights depend on notice timing, block duration, contact details, and absence of Force Majeure; refund/alternate flight applies broadly, while cash compensation requires verifying all CAR Part IV conditions.',
    }),
    noticeBand,
    potentialCashCapInr,
  };
}

/**
 * Evaluates Flight Delay care & alternate/refund options under DGCA CAR Section 3, Series M, Part IV.
 */
export function evaluateFlightDelayGuidance({
  delayHours = null,
  blockTimeHours = null,
  sector = FLIGHT_SECTORS.DOMESTIC,
  scheduledDepartureHourLocal = null,
  checkedInOnTime = null,
  extraordinaryCircumstances = null,
  revisedScheduleGivenOver24hPrior = false,
  referenceDate = new Date(),
} = {}) {
  const guidance = DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.FLIGHT_DELAY];
  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const unmetConditions = [];
  const unverifiedConditions = [];
  const conditionalEntitlements = [];
  const warnings = [];

  if (checkedInOnTime === false) {
    unmetConditions.push('Passenger did not check in within stipulated reporting time.');
  } else if (checkedInOnTime === null) {
    unverifiedConditions.push('Confirm that the passenger checked in before the airline reporting cut-off.');
  }

  if (extraordinaryCircumstances === true) {
    unmetConditions.push(
      'Extraordinary circumstances (CAR Clause 1.4 Force Majeure) exempt mandatory airline-funded meal/hotel liability, though refund/rebooking assistance should still be requested.'
    );
  } else if (extraordinaryCircumstances === null) {
    unverifiedConditions.push('Verify whether the airline attributes the delay to extraordinary circumstances (weather/ATC/security).');
  }

  const delay = typeof delayHours === 'number' && Number.isFinite(delayHours) ? delayHours : null;
  const block = typeof blockTimeHours === 'number' && Number.isFinite(blockTimeHours) ? blockTimeHours : null;

  if (delay === null) {
    unverifiedConditions.push('Provide total delay duration in hours.');
  }
  if (block === null) {
    unverifiedConditions.push('Provide scheduled flight block time in hours (2h / 3h / 4h meal thresholds depend on block time).');
  }

  let mealCareTriggered = false;
  let alternateOrRefundTriggered = false;
  let hotelCareTriggered = false;

  if (delay !== null && block !== null && checkedInOnTime !== false) {
    const mealThreshold = block <= 2.5 ? 2 : block <= 5 ? 3 : 4;
    if (delay >= mealThreshold) {
      mealCareTriggered = true;
      conditionalEntitlements.push(
        `Free meals and refreshments (delay ${delay}h meets >= ${mealThreshold}h threshold for ${block}h block time, subject to non-Force-Majeure verification).`
      );
    }
  }

  if (delay !== null && sector === FLIGHT_SECTORS.DOMESTIC && delay > 6 && !revisedScheduleGivenOver24hPrior) {
    alternateOrRefundTriggered = true;
    conditionalEntitlements.push(
      'Domestic delay > 6 hours: choice of alternate flight within 6 hours OR full ticket refund.'
    );
  }

  const isNightWindow =
    typeof scheduledDepartureHourLocal === 'number' &&
    (scheduledDepartureHourLocal >= 20 || scheduledDepartureHourLocal < 3);

  if (delay !== null && (delay > 24 || (isNightWindow && delay > 6))) {
    hotelCareTriggered = true;
    conditionalEntitlements.push(
      'Free hotel accommodation including airport transfers (delay > 24h, or > 6h for 20:00–03:00 departure, subject to non-Force-Majeure verification).'
    );
  }

  warnings.push(
    'DGCA CAR Section 3, Series M, Part IV provides care (meals/hotel) and alternate/refund options for flight delays—not fixed cash compensation.'
  );

  const allRequiredConditionsKnown = unverifiedConditions.length === 0;
  const isPreliminaryEligibilitySupported =
    unmetConditions.length === 0 && (mealCareTriggered || alternateOrRefundTriggered || hotelCareTriggered);

  return {
    ...buildConditionalEvaluationResult({
      disruptionType: DISRUPTION_TYPES.FLIGHT_DELAY,
      guidanceEntry: guidance,
      effectiveDates,
      allRequiredConditionsKnown,
      isPreliminaryEligibilitySupported,
      unmetConditions,
      unverifiedConditions,
      conditionalEntitlements,
      warnings,
      summary:
        'Flight delay rights under DGCA CAR focus on scaled meals/refreshments, hotel stay for overnight/24h+ delays, and a >6h domestic alternate-flight/refund option—not cash compensation.',
    }),
    mealCareTriggered,
    alternateOrRefundTriggered,
    hotelCareTriggered,
  };
}

/**
 * Evaluates Denied Boarding rights under DGCA CAR Section 3, Series M, Part IV.
 */
export function evaluateDeniedBoardingGuidance({
  hasConfirmedReservation = null,
  checkedInAndAtGateOnTime = null,
  isInvoluntary = null,
  validTravelDocsAndNoSafetyIssue = null,
  alternateFlightArrivalDelayHours = null,
  passengerDeclinedAlternate = false,
  oneWayBasicFarePlusFuelInr = null,
  extraordinaryCircumstances = false,
  referenceDate = new Date(),
} = {}) {
  const guidance = DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.DENIED_BOARDING];
  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const unmetConditions = [];
  const unverifiedConditions = [];
  const conditionalEntitlements = [];

  if (hasConfirmedReservation === false) {
    unmetConditions.push('Confirmed reservation is required.');
  } else if (hasConfirmedReservation === null) {
    unverifiedConditions.push('Verify confirmed ticket status.');
  }

  if (checkedInAndAtGateOnTime === false) {
    unmetConditions.push('Late reporting at check-in or boarding gate disqualifies denied-boarding compensation.');
  } else if (checkedInAndAtGateOnTime === null) {
    unverifiedConditions.push('Confirm passenger reported at check-in and boarding gate within airline cut-off times.');
  }

  if (isInvoluntary === false) {
    unmetConditions.push('Voluntary offloading (accepting airline voucher/rebooking) replaces statutory compensation.');
  } else if (isInvoluntary === null) {
    unverifiedConditions.push('Confirm offloading was involuntary rather than a voluntary volunteer offer.');
  }

  if (validTravelDocsAndNoSafetyIssue === false) {
    unmetConditions.push('Refusal of carriage for safety, security, health, unruly behaviour, or invalid visa/ID is excluded.');
  } else if (validTravelDocsAndNoSafetyIssue === null) {
    unverifiedConditions.push('Confirm travel documents/visas were valid and no safety/security exclusion applied.');
  }

  if (extraordinaryCircumstances === true) {
    unmetConditions.push('Extraordinary circumstances / regulatory weight restrictions beyond airline control may exempt compensation.');
  }

  const fareBase =
    typeof oneWayBasicFarePlusFuelInr === 'number' && Number.isFinite(oneWayBasicFarePlusFuelInr) && oneWayBasicFarePlusFuelInr >= 0
      ? oneWayBasicFarePlusFuelInr
      : null;

  const altDelay =
    typeof alternateFlightArrivalDelayHours === 'number' && Number.isFinite(alternateFlightArrivalDelayHours)
      ? alternateFlightArrivalDelayHours
      : null;

  let potentialCashCapInr = 0;

  if (passengerDeclinedAlternate || (altDelay !== null && altDelay > 24)) {
    const computed = fareBase !== null ? Math.min(20000, fareBase * 4) : 20000;
    potentialCashCapInr = computed;
    conditionalEntitlements.push(
      `Alternate > 24h or passenger declined alternate: conditional compensation up to 400% of 1-way basic fare + fuel charge capped at Rs. 20,000 (estimated ceiling Rs. ${computed}) plus full ticket refund if not travelling.`
    );
  } else if (altDelay !== null && altDelay > 1) {
    const computed = fareBase !== null ? Math.min(10000, fareBase * 2) : 10000;
    potentialCashCapInr = computed;
    conditionalEntitlements.push(
      `Alternate within 24h (>1h): conditional compensation up to 200% of 1-way basic fare + fuel charge capped at Rs. 10,000 (estimated ceiling Rs. ${computed}).`
    );
  } else if (altDelay !== null && altDelay <= 1) {
    conditionalEntitlements.push('Alternate flight within 1 hour of original schedule: Rs. 0 financial compensation.');
  } else {
    unverifiedConditions.push('Specify alternate flight delay duration (<=1h, 1-24h, >24h) or whether passenger declined alternate.');
  }

  const allRequiredConditionsKnown = unverifiedConditions.length === 0;
  const isPreliminaryEligibilitySupported = unmetConditions.length === 0 && allRequiredConditionsKnown;

  return {
    ...buildConditionalEvaluationResult({
      disruptionType: DISRUPTION_TYPES.DENIED_BOARDING,
      guidanceEntry: guidance,
      effectiveDates,
      allRequiredConditionsKnown,
      isPreliminaryEligibilitySupported,
      unmetConditions,
      unverifiedConditions,
      conditionalEntitlements,
      summary:
        'Denied-boarding compensation (200% up to Rs. 10,000 or 400% up to Rs. 20,000) applies only to involuntary offloading after timely check-in with valid documents.',
    }),
    potentialCashCapInr,
  };
}

/**
 * Evaluates Checked Baggage claims (Delayed, Damaged, or Lost) under MoCA Charter & Montreal Convention.
 */
export function evaluateBaggageClaimGuidance({
  issueSubtype = BAGGAGE_ISSUE_SUBTYPES.DELAYED,
  sector = FLIGHT_SECTORS.DOMESTIC,
  pirFiledAtAirport = null,
  daysSinceDeliveryOrArrival = null,
  writtenClaimSubmitted = null,
  hasProvenItemizedReceipts = null,
  flightDate = null,
  referenceDate = new Date(),
} = {}) {
  const guidance = DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.BAGGAGE_ISSUE];
  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const unmetConditions = [];
  const unverifiedConditions = [];
  const conditionalEntitlements = [];
  const warnings = [];

  if (pirFiledAtAirport === false) {
    unmetConditions.push(
      'No Property Irregularity Report (PIR) filed at the airport before exit—airlines routinely reject unrecorded baggage claims.'
    );
  } else if (pirFiledAtAirport === null) {
    unverifiedConditions.push('Confirm whether a PIR was filed at the arrival baggage desk before exiting the terminal.');
  }

  if (hasProvenItemizedReceipts === false) {
    warnings.push(
      'Without itemized purchase/essential-expense receipts, airlines often dispute or heavily depreciate settlement offers.'
    );
  } else if (hasProvenItemizedReceipts === null) {
    unverifiedConditions.push('Confirm availability of baggage tag stub and itemized invoices/replacement bills.');
  }

  const days =
    typeof daysSinceDeliveryOrArrival === 'number' && Number.isFinite(daysSinceDeliveryOrArrival)
      ? daysSinceDeliveryOrArrival
      : null;

  if (issueSubtype === BAGGAGE_ISSUE_SUBTYPES.DAMAGED) {
    if (days !== null && days > 7 && writtenClaimSubmitted !== true) {
      unmetConditions.push('7-day statutory written-claim window for damaged baggage appears elapsed.');
    } else if (writtenClaimSubmitted === null) {
      unverifiedConditions.push('Written claim for damaged baggage must be filed within 7 days of bag receipt.');
    }
  } else if (issueSubtype === BAGGAGE_ISSUE_SUBTYPES.DELAYED) {
    if (days !== null && days > 21 && writtenClaimSubmitted !== true) {
      unmetConditions.push('21-day statutory written-claim window for delayed baggage appears elapsed (or reclassify as Lost if still unlocated after 21 days).');
    } else if (writtenClaimSubmitted === null) {
      unverifiedConditions.push('Written claim for delayed baggage must be filed within 21 days from delivery (or treat as lost if >21 days unlocated).');
    }
  } else if (issueSubtype === BAGGAGE_ISSUE_SUBTYPES.LOST) {
    if (days !== null && days <= 21) {
      warnings.push('Checked baggage is generally classified as permanently lost after 21 days unlocated (unless airline confirms loss earlier).');
    }
  }

  if (sector === FLIGHT_SECTORS.INTERNATIONAL) {
    const usesPre2024Sdr = flightDate && isValidIsoDate(flightDate) && flightDate < '2024-12-28';
    const sdrCap = usesPre2024Sdr ? 1288 : 1519;
    conditionalEntitlements.push(
      `International Montreal Convention maximum liability ceiling: ${sdrCap} SDRs per passenger (${usesPre2024Sdr ? 'pre-2024-12-28 travel' : 'effective 2024-12-28'}), subject to proven loss and timely PIR/written notice.`
    );
  } else {
    conditionalEntitlements.push(
      'Domestic maximum liability ceiling: Rs. 20,000 per passenger under MoCA Passenger Charter / Carriage by Air Act, subject to proven loss and timely PIR/written notice.'
    );
  }

  const allRequiredConditionsKnown = unverifiedConditions.length === 0;
  const isPreliminaryEligibilitySupported = unmetConditions.length === 0 && pirFiledAtAirport === true;

  return {
    ...buildConditionalEvaluationResult({
      disruptionType: DISRUPTION_TYPES.BAGGAGE_ISSUE,
      guidanceEntry: guidance,
      effectiveDates,
      allRequiredConditionsKnown,
      isPreliminaryEligibilitySupported,
      unmetConditions,
      unverifiedConditions,
      conditionalEntitlements,
      warnings,
      summary:
        'Baggage claims are capped ceilings (Rs. 20,000 domestic; 1,519 SDRs international effective 2024-12-28)—never automatic payouts—and depend on airport PIR, 7/21-day written notice, and proven loss.',
    }),
    issueSubtype,
    sector,
    statutoryNoticeWindowDays:
      issueSubtype === BAGGAGE_ISSUE_SUBTYPES.DAMAGED ? 7 : 21,
  };
}

/**
 * Evaluates Ticket Refund timelines & 48-hour look-in conditions under CAR Section 3, Series M, Part II.
 */
export function evaluateTicketRefundGuidance({
  paymentChannel = BOOKING_PAYMENT_CHANNELS.CREDIT_CARD,
  bookedDirectOnAirlineWebsite = null,
  hoursSinceBooking = null,
  daysBeforeDepartureAtBooking = null,
  sector = FLIGHT_SECTORS.DOMESTIC,
  airlineForcedCreditShell = false,
  bookingDate = null,
  referenceDate = new Date(),
} = {}) {
  const guidance = DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.TICKET_REFUND];
  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const unmetConditions = [];
  const unverifiedConditions = [];
  const conditionalEntitlements = [];
  const warnings = [];

  const timelineMap = {
    [BOOKING_PAYMENT_CHANNELS.CREDIT_CARD]: 'Within 7 days to cardholder account.',
    [BOOKING_PAYMENT_CHANNELS.CASH_COUNTER]: 'Immediate refund at the purchase counter.',
    [BOOKING_PAYMENT_CHANNELS.OTA_OR_TRAVEL_AGENT]: 'Within 14 working days (onus remains on the airline).',
    [BOOKING_PAYMENT_CHANNELS.DIRECT_NETBANKING_UPI]: 'Reasonable banking cycle / within CAR timeline (track 7 days).',
  };

  conditionalEntitlements.push(
    `Expected refund timeline (${paymentChannel}): ${timelineMap[paymentChannel] || timelineMap[BOOKING_PAYMENT_CHANNELS.CREDIT_CARD]}`
  );
  conditionalEntitlements.push(
    'All statutory taxes, UDF, PSF, and ADF are refundable even on non-refundable or no-show tickets.'
  );

  if (airlineForcedCreditShell) {
    conditionalEntitlements.push(
      'No forced credit shell: under CAR Part II, passenger cannot be compelled to accept a credit shell without consent.'
    );
  }

  const minDaysRequired = sector === FLIGHT_SECTORS.INTERNATIONAL ? 15 : 7;
  let lookIn48hPotentiallyApplicable = false;

  if (
    bookedDirectOnAirlineWebsite === true &&
    typeof hoursSinceBooking === 'number' &&
    hoursSinceBooking <= 48 &&
    typeof daysBeforeDepartureAtBooking === 'number' &&
    daysBeforeDepartureAtBooking >= minDaysRequired
  ) {
    lookIn48hPotentiallyApplicable = true;
    conditionalEntitlements.push(
      `48-hour look-in window (CAR Part II Rev. 3, effective 2026-03-26) conditions satisfied for ${sector} direct booking (>=${minDaysRequired} days prior to departure).`
    );
  } else if (bookedDirectOnAirlineWebsite === false) {
    unmetConditions.push('48-hour look-in facility applies only to direct airline website bookings (not OTAs/agents).');
  } else if (bookedDirectOnAirlineWebsite === null || hoursSinceBooking === null || daysBeforeDepartureAtBooking === null) {
    unverifiedConditions.push(
      `Check direct-website booking status, <=48h since booking, and >=${minDaysRequired} days advance before departure for 48-hour look-in eligibility.`
    );
  }

  if (bookingDate && isValidIsoDate(bookingDate) && bookingDate < '2026-03-26') {
    warnings.push(
      `Booking date ${bookingDate} precedes CAR Part II Rev. 3 effective date (2026-03-26); 14-working-day OTA / 48-hour look-in provisions may be governed by the earlier CAR revision.`
    );
  }

  return {
    ...buildConditionalEvaluationResult({
      disruptionType: DISRUPTION_TYPES.TICKET_REFUND,
      guidanceEntry: guidance,
      effectiveDates,
      allRequiredConditionsKnown: unverifiedConditions.length === 0,
      isPreliminaryEligibilitySupported: true,
      unmetConditions,
      unverifiedConditions,
      conditionalEntitlements,
      warnings,
      summary:
        'Ticket refund timelines and 48-hour look-in relief depend on booking channel, payment method, effective date (2026-03-26 for Rev. 3), and advance departure window.',
    }),
    lookIn48hPotentiallyApplicable,
    expectedTimeline: timelineMap[paymentChannel] || timelineMap[BOOKING_PAYMENT_CHANNELS.CREDIT_CARD],
  };
}

/**
 * Uniform dispatcher to evaluate any disruption type separately.
 */
export function evaluateDisruptionRights(disruptionType, params = {}) {
  switch (disruptionType) {
    case DISRUPTION_TYPES.FLIGHT_CANCELLATION:
      return evaluateFlightCancellationGuidance(params);
    case DISRUPTION_TYPES.FLIGHT_DELAY:
      return evaluateFlightDelayGuidance(params);
    case DISRUPTION_TYPES.DENIED_BOARDING:
      return evaluateDeniedBoardingGuidance(params);
    case DISRUPTION_TYPES.BAGGAGE_ISSUE:
      return evaluateBaggageClaimGuidance(params);
    case DISRUPTION_TYPES.TICKET_REFUND:
      return evaluateTicketRefundGuidance(params);
    default:
      throw new Error(`Unsupported disruptionType: ${String(disruptionType)}`);
  }
}

/**
 * Builds airline-first complaint steps, escalation channels, and a PII-safe
 * draft template for the passenger's chosen disruption type.
 */
export function buildAirlineComplaintAndEscalationPlan({
  disruptionType = DISRUPTION_TYPES.FLIGHT_CANCELLATION,
  airlineName = '',
  flightNumber = '',
  flightDate = '',
  sector = FLIGHT_SECTORS.DOMESTIC,
  summaryNotes = '',
  airlineCustomerCareRef = '',
  airlineNodalRef = '',
  referenceDate = new Date(),
} = {}) {
  const guidance =
    DISRUPTION_GUIDANCE_CATALOG[disruptionType] ||
    DISRUPTION_GUIDANCE_CATALOG[DISRUPTION_TYPES.FLIGHT_CANCELLATION];

  const safeAirline = sanitizePassengerText(airlineName, 80) || '[FILL OFFLINE: Airline Name]';
  const safeFlight = sanitizePassengerText(flightNumber, 24) || '[FILL OFFLINE: Flight No.]';
  const safeDate = isValidIsoDate(flightDate) ? flightDate : '[FILL OFFLINE: YYYY-MM-DD]';
  const safeNotes = sanitizePassengerText(summaryNotes, MAX_NOTE_LENGTH);
  const piiDetected = [
    ...detectSensitivePII(airlineName),
    ...detectSensitivePII(summaryNotes),
    ...detectSensitivePII(airlineCustomerCareRef),
  ];

  const effectiveDates = getEffectiveDatesCatalog({
    instrumentIds: guidance.governingInstrumentIds,
    referenceDate,
  });

  const escalationChannels = ESCALATION_CHANNELS.map((ch) => ({
    ...ch,
    freshness: evaluateSourceFreshness(ch.lastVerified, referenceDate),
    recommendedNow:
      ch.level === 1
        ? !airlineCustomerCareRef || !airlineNodalRef
        : ch.level === 2
          ? Boolean(airlineCustomerCareRef && airlineNodalRef)
          : false,
  }));

  const draftGrievanceText = [
    `Subject: ${guidance.title} — Flight ${safeFlight} (${safeDate}) | PNR: [FILL OFFLINE: PNR]`,
    `To: Customer Care / Nodal Officer, ${safeAirline}`,
    '',
    `1. Flight Details: Airline ${safeAirline} | Flight ${safeFlight} | Date ${safeDate} | Sector: ${sector}`,
    `2. Disruption Category: ${guidance.title}`,
    `3. Applicable Guidance & Effective Dates: ${effectiveDates.instruments
      .map((i) => `${i.title} (effective ${i.effectiveDate})`)
      .join('; ')}`,
    `4. Prior Airline Reference(s): Customer Care Ref: ${sanitizePassengerText(airlineCustomerCareRef, 48) || '[None yet]'} | Nodal Officer Ref: ${sanitizePassengerText(airlineNodalRef, 48) || '[None yet]'}`,
    safeNotes ? `5. Factual Summary (Sanitized): ${safeNotes}` : '5. Factual Summary: [FILL OFFLINE: Timeline & relief sought]',
    '6. Attachments (Held Offline): Ticket invoice with fare breakup, boarding pass, airport PIR/disruption slip, and itemized receipts.',
    '',
    `Note: ${EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER}`,
  ].join('\n');

  return {
    disruptionType: guidance.disruptionType,
    airlineFirstMandatory: true,
    airlineFirstSteps: AIRLINE_FIRST_COMPLAINT_STEPS,
    escalationChannels,
    effectiveDates,
    piiDetectedAndRedacted: [...new Set(piiDetected)],
    draftGrievanceText,
  };
}

/**
 * Generates a tailored travel-document and expense-evidence checklist with
 * sanitized expense tracking and completion metrics.
 */
export function generateTravelDocumentAndExpenseChecklist({
  disruptionType = DISRUPTION_TYPES.FLIGHT_CANCELLATION,
  sector = FLIGHT_SECTORS.DOMESTIC,
  completedItemIds = [],
  expenseItems = [],
} = {}) {
  const completedSet = new Set(Array.isArray(completedItemIds) ? completedItemIds : []);

  const applicableItems = TRAVEL_DOCUMENT_AND_EXPENSE_CHECKLIST_ITEMS.filter((item) => {
    const typeMatch =
      item.disruptionTypes.includes('all') || item.disruptionTypes.includes(disruptionType);
    const sectorMatch = item.sectors.includes('all') || item.sectors.includes(sector);
    return typeMatch && sectorMatch;
  }).map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  const mandatoryItems = applicableItems.filter((i) => i.mandatory);
  const mandatoryCompleted = mandatoryItems.filter((i) => i.completed).length;
  const totalCompleted = applicableItems.filter((i) => i.completed).length;

  const sanitizedExpenses = (Array.isArray(expenseItems) ? expenseItems : [])
    .slice(0, MAX_EXPENSE_ITEMS)
    .map((exp, idx) => {
      const amount =
        typeof exp?.amountInr === 'number' && Number.isFinite(exp.amountInr) && exp.amountInr >= 0
          ? Math.round(exp.amountInr * 100) / 100
          : 0;
      return {
        index: idx + 1,
        category: sanitizePassengerText(exp?.category || 'other_expense', 40),
        description: sanitizePassengerText(exp?.description || '', 120) || '[Describe expense offline]',
        amountInr: amount,
        hasItemizedReceipt: Boolean(exp?.hasItemizedReceipt),
        date: isValidIsoDate(exp?.date) ? exp.date : null,
      };
    });

  const loggedExpenseTotalInr = Math.round(
    sanitizedExpenses.reduce((sum, e) => sum + e.amountInr, 0) * 100
  ) / 100;

  return {
    disruptionType,
    sector,
    privacyNotice: PRIVACY_AND_OFFLINE_EVIDENCE_NOTICE,
    items: applicableItems,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompleted,
    totalItems: applicableItems.length,
    totalCompleted,
    readyForAirlineSubmission: mandatoryItems.length > 0 && mandatoryCompleted === mandatoryItems.length,
    expenses: sanitizedExpenses,
    loggedExpenseTotalInr,
    expensesWithItemizedReceipts: sanitizedExpenses.filter((e) => e.hasItemizedReceipt).length,
  };
}

/**
 * Generates an XSS-safe printable HTML preparation sheet for offline passenger use.
 */
export function buildPrintableAirlineDisputeSummaryHtml(plan = {}, checklist = {}, evaluation = {}) {
  const safeTitle = escapeHtml(
    plan?.disruptionType
      ? `Airline Passenger Rights Prep — ${plan.disruptionType}`
      : 'Airline Passenger Rights Preparation Sheet'
  );
  const safeDisclaimer = escapeHtml(EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER);
  const safeDraft = escapeHtml(plan?.draftGrievanceText || '');
  const items = Array.isArray(checklist?.items) ? checklist.items : [];
  const listHtml = items
    .map(
      (item) =>
        `<li><strong>[${item.completed ? 'DONE' : 'TODO'}]</strong> ${escapeHtml(item.title)} — ${escapeHtml(item.description)}</li>`
    )
    .join('\n');

  const statusText = escapeHtml(evaluation?.status || 'conditions_incomplete_check_required');

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>',
    safeTitle,
    '</title></head>',
    '<body>',
    `<h1>${safeTitle}</h1>`,
    `<p><strong>Condition Check Status:</strong> ${statusText} (Compensation Guaranteed: No — Verification Required)</p>`,
    `<p><strong>Notice:</strong> ${safeDisclaimer}</p>`,
    '<h2>Travel-Document &amp; Expense-Evidence Checklist</h2>',
    `<ul>${listHtml}</ul>`,
    '<h2>Airline-First Draft Summary</h2>',
    `<pre>${safeDraft}</pre>`,
    '</body>',
    '</html>',
  ].join('\n');
}

/**
 * Returns the complete overview of Issue #3324 navigator capabilities,
 * effective dates, official sources, and transport-game distinction.
 */
export function getAirlineDisruptionNavigatorOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3324_METADATA,
    distinctFromTransportGames: true,
    transportGameDistinction: TRANSPORT_GAME_DISTINCTION,
    notices: {
      effectiveDateAndCondition: EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER,
      privacyAndOfflineEvidence: PRIVACY_AND_OFFLINE_EVIDENCE_NOTICE,
    },
    disruptionTypes: Object.values(DISRUPTION_TYPES),
    disruptionGuidanceCatalog: DISRUPTION_GUIDANCE_CATALOG,
    effectiveDates: getEffectiveDatesCatalog({ referenceDate }),
    airlineFirstComplaintSteps: AIRLINE_FIRST_COMPLAINT_STEPS,
    escalationChannels: ESCALATION_CHANNELS.map((c) => ({
      ...c,
      freshness: evaluateSourceFreshness(c.lastVerified, referenceDate),
    })),
    officialSources: OFFICIAL_AVIATION_SOURCES.map((s) => ({
      ...s,
      freshness: evaluateSourceFreshness(s.lastVerified, referenceDate),
    })),
    checklistItemCount: TRAVEL_DOCUMENT_AND_EXPENSE_CHECKLIST_ITEMS.length,
  };
}
