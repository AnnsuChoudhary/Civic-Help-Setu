/**
 * issue3360RailwayRefundTdrService.js
 *
 * Issue #3360: Railway Passenger Refund, TDR and Ticket-Cancellation Rights Navigator.
 *
 * Explains Indian Railways / IRCTC ticket cancellation, refund eligibility,
 * clerkage/deduction slabs, and Ticket Deposit Receipt (TDR) procedures under
 * current Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules,
 * 2015 and IRCTC guidelines—explicitly distinct from airline disruption guidance.
 *
 * Acceptance Criteria Covered:
 *   1. Separate e-ticket, counter-ticket, waitlisted, confirmed and partially used journeys.
 *   2. Show applicable deadlines, deductions and official source links.
 *   3. Provide a local journey/reference checklist without asking for login credentials.
 *   4. Label refund estimates as indicative and defer to official transaction status.
 */

export const ISSUE_3360_METADATA = Object.freeze({
  issueNumber: 3360,
  title: 'Railway Passenger Refund, TDR and Ticket-Cancellation Rights Navigator',
  jurisdiction: 'India (Indian Railways / IRCTC)',
  governingRules: 'Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015 & IRCTC TDR Rules',
  lastVerified: '2026-12-17',
  distinctFromAirlineGuidance: true,
  requestsLoginCredentials: false,
  asksForIrctcPassword: false,
  asksForOtpOrPin: false,
  storesCredentials: false,
  labelsEstimatesAsIndicative: true,
  defersToOfficialTransactionStatus: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const INDICATIVE_REFUND_DISCLAIMER =
  'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS: Any calculated refund figure or deduction band here is strictly an indicative civic-guide estimate based on published base cancellation slabs. Actual refundable amounts depend on official IRCTC / PRS / Zonal Chief Commercial Manager (CCM Refunds) transaction status, applicable GST on AC/First Class cancellation charges, non-refundable IRCTC convenience and payment-gateway fees, catering/superfast/dynamic fare components, and bank settlement timelines. Always verify final refund approval and credit in your official IRCTC Transaction/TDR History, PRS counter receipt, or bank statement.';

export const NO_CREDENTIALS_POLICY =
  'ZERO-CREDENTIAL LOCAL PREPARATION RULE: This navigator never asks for, accepts, or stores IRCTC usernames, passwords, PINs, OTPs, CAPTCHAs, bank/UPI PINs, card CVVs, or full payment details. Use only official IRCTC or PRS counter channels when authenticating or checking live PNR/TDR transaction status.';

export const RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION = Object.freeze({
  summary:
    'Indian Railways cancellation, refund, and TDR rules operate under the statutory Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015 and IRCTC procedures—NOT under DGCA airline Civil Aviation Requirements (CAR Section 3, Series M, Part IV).',
  keyDifferences: Object.freeze([
    Object.freeze({
      dimension: 'Flight/Train Delay Relief',
      railwayRule:
        'If a train is running more than 3 hours late at the boarding station and the passenger does not travel, a 100% fare refund is admissible only if the ticket is cancelled / TDR is filed BEFORE the actual departure of the train. No statutory hotel stay or meal vouchers apply.',
      airlineGuidanceContrast:
        'DGCA airline CAR norms require airline-provided meals/refreshments, hotel accommodation for overnight delays, or alternate flights depending on delay duration.',
    }),
    Object.freeze({
      dimension: 'Denied Boarding / Waitlist & RAC',
      railwayRule:
        'Indian Railways issues RAC (shared sitting/confirmed entry) and Waitlisted tickets. Fully waitlisted e-tickets after charting auto-cancel with clerkage deduction (Rs. 60 + GST for AC); no DGCA-style denied-boarding cash compensation applies.',
      airlineGuidanceContrast:
        'Airlines do not sell traditional RAC/waitlist tickets for confirmed carriage and owe DGCA statutory denied-boarding compensation when overbooked passengers are offloaded.',
    }),
    Object.freeze({
      dimension: 'Disruption Proof & Formal Claim Mechanism',
      railwayRule:
        'Post-charting, AC failure, lower-class travel, and partially used journeys require an online TDR (e-ticket) or physical PRS/CCM surrender plus a TTE / Guard / Station Master Certificate (GC / EFT) within strict hour windows.',
      airlineGuidanceContrast:
        'Airlines generally handle rebooking, airline credit shells, or refunds directly through airline disruption desks/PNR portals without a physical TTE/Guard certificate or TDR mail-in.',
    }),
    Object.freeze({
      dimension: 'Booking Channel Separation (E-Ticket vs. PRS Counter)',
      railwayRule:
        'IRCTC e-tickets can only be cancelled/TDR-claimed online (refund to original payment source), whereas PRS counter tickets require physical PRS surrender (or online counter-cancellation + physical cash collection at counter) and physical TDR.',
      airlineGuidanceContrast:
        'Airline e-tickets and agency tickets do not use a physical PRS counter cash-collection workflow.',
    }),
  ]),
});

export const OFFICIAL_RAILWAY_REFUND_SOURCES = Object.freeze([
  Object.freeze({
    id: 'irctc-eticketing-portal',
    title: 'IRCTC Next Generation e-Ticketing & TDR Portal',
    authority: 'Indian Railway Catering and Tourism Corporation Ltd. (Ministry of Railways)',
    url: 'https://www.irctc.co.in',
    purpose: 'Online e-ticket cancellation, online TDR filing, and official My Transactions / Refund History status.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'irctc-refund-rules',
    title: 'IRCTC Official Cancellation, Refund & TDR Rules Guide',
    authority: 'IRCTC / Ministry of Railways, Government of India',
    url: 'https://contents.irctc.co.in',
    purpose: 'Published e-ticket cancellation slabs, clerkage rules, TDR filing timelines, and GC/EFT submission instructions.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'irctc-counter-cancellation',
    title: 'IRCTC Online Counter Ticket (PRS) Cancellation Portal',
    authority: 'IRCTC / Centre for Railway Information Systems (CRIS)',
    url: 'https://www.operations.irctc.co.in',
    purpose: 'Online cancellation of PRS counter tickets via OTP to registered booking mobile number prior to counter cash refund collection.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indian-railways-portal',
    title: 'Ministry of Railways — Railway Board Cancellation & Refund Rules',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://indianrailways.gov.in',
    purpose: 'Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015, Zonal CCM (Refunds) directories, and Passenger Charter.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'indianrail-enquiry',
    title: 'Indian Railways Passenger Reservation Enquiry (PNR & Chart Status)',
    authority: 'Centre for Railway Information Systems (CRIS) / Indian Railways',
    url: 'https://www.indianrail.gov.in',
    purpose: 'Official PNR status, train rules, and chart preparation reference.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ntes-train-enquiry',
    title: 'National Train Enquiry System (NTES)',
    authority: 'Centre for Railway Information Systems (CRIS) / Indian Railways',
    url: 'https://enquiry.indianrail.gov.in',
    purpose: 'Live verification of train cancellation, partial cancellation, diversion, short-termination, or >3-hour running delay.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'railmadad-portal',
    title: 'RailMadad — Indian Railways Grievance & Helpline 139',
    authority: 'Ministry of Railways, Government of India',
    url: 'https://railmadad.indianrailways.gov.in',
    purpose: 'Official 24x7 portal and Helpline 139 for refund delays, TDR rejections, and PRS counter grievance escalation.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    url: 'https://pgportal.gov.in',
    purpose: 'Formal escalation for unresolved Zonal CCM (Refunds) or IRCTC refund/TDR disputes.',
    lastVerified: '2026-12-17',
    isOfficial: true,
  }),
]);

export const TICKET_CHANNELS = Object.freeze({
  E_TICKET: 'e_ticket',
  COUNTER_TICKET: 'counter_ticket',
});

export const JOURNEY_BOOKING_STATES = Object.freeze({
  CONFIRMED: 'confirmed',
  RAC: 'rac',
  WAITLISTED: 'waitlisted',
  PARTIALLY_USED: 'partially_used',
});

export const RAIL_CLASS_MINIMUM_CHARGES = Object.freeze({
  '1A': Object.freeze({ code: '1A', label: 'AC First Class / Executive Class (EC)', flatChargeInr: 240, gstApplicable: true }),
  EC: Object.freeze({ code: 'EC', label: 'Executive Class (EC)', flatChargeInr: 240, gstApplicable: true }),
  FC: Object.freeze({ code: 'FC', label: 'First Class (FC)', flatChargeInr: 200, gstApplicable: true }),
  '2A': Object.freeze({ code: '2A', label: 'AC 2 Tier (2A)', flatChargeInr: 200, gstApplicable: true }),
  '3A': Object.freeze({ code: '3A', label: 'AC 3 Tier (3A)', flatChargeInr: 180, gstApplicable: true }),
  '3E': Object.freeze({ code: '3E', label: 'AC 3 Economy (3E)', flatChargeInr: 180, gstApplicable: true }),
  CC: Object.freeze({ code: 'CC', label: 'AC Chair Car (CC)', flatChargeInr: 180, gstApplicable: true }),
  SL: Object.freeze({ code: 'SL', label: 'Sleeper Class (SL)', flatChargeInr: 120, gstApplicable: false }),
  '2S': Object.freeze({ code: '2S', label: 'Second Sitting Reserved (2S)', flatChargeInr: 60, gstApplicable: false }),
});

export const RESERVED_CLERKAGE_CHARGE_INR = 60;
export const UNRESERVED_SECOND_CLASS_CLERKAGE_INR = 30;

export const CHANNEL_SEPARATION_RULES = Object.freeze([
  Object.freeze({
    channel: TICKET_CHANNELS.E_TICKET,
    title: 'E-Ticket (IRCTC Website / Mobile App / Authorized Online Partner)',
    cancellationMethod: 'Cancel strictly online via IRCTC ("Booked Ticket History") or authorized booking partner; physical PRS counters CANNOT cancel e-tickets.',
    tdrMethod: 'File TDR strictly online under IRCTC "File TDR" menu within prescribed deadlines; mail original TTE/GC/EFT certificate to IRCTC where required.',
    refundSettlement: 'Electronic credit only to the original bank account, UPI, wallet, or card (typically 3–7 working days after approval). IRCTC convenience fee and payment gateway charges are non-refundable.',
    waitlistDropRule: 'Fully waitlisted e-tickets remaining unconfirmed after final chart preparation are automatically cancelled by the system (minus Rs. 60/passenger clerkage + GST for AC); no manual TDR needed.',
    officialUrls: Object.freeze(['https://www.irctc.co.in', 'https://contents.irctc.co.in']),
  }),
  Object.freeze({
    channel: TICKET_CHANNELS.COUNTER_TICKET,
    title: 'Counter Ticket (PRS Window Ticket / I-Ticket)',
    cancellationMethod:
      'Surrender physical ticket at any Computerized PRS Counter within deadlines, OR cancel online via IRCTC Counter Ticket Cancellation portal (https://www.operations.irctc.co.in) or Helpline 139 (using booking mobile OTP) and collect cash refund at PRS counter within the allowed window.',
    tdrMethod:
      'Online e-ticket TDR on IRCTC is NOT available for PRS counter tickets. File TDR / refund claim physically at the Station Master / PRS Counter or Zonal Chief Commercial Manager (CCM Refunds) with the original ticket and TTE/GC certificate.',
    refundSettlement: 'Cash refund across the PRS counter upon surrendering the original ticket (or via crossed cheque/ECS from CCM Refunds for special claims).',
    waitlistDropRule:
      'Counter waitlisted tickets are NOT automatically refunded to a bank account. Passenger must surrender the physical ticket at a PRS counter (or cancel via 139/counter portal + collect at counter) up to 30 minutes before scheduled departure.',
    officialUrls: Object.freeze(['https://www.operations.irctc.co.in', 'https://indianrailways.gov.in']),
  }),
]);

export const JOURNEY_STATE_PROCEDURES = Object.freeze([
  Object.freeze({
    state: JOURNEY_BOOKING_STATES.CONFIRMED,
    title: 'Confirmed Ticket (General vs. Tatkal)',
    applicableDeadline:
      'Regular confirmed ticket: cancel up to 4 hours before scheduled departure of train from originating/boarding rule window. Less than 4 hours: 0% normal refund. Confirmed Tatkal ticket: 0% refund on passenger-initiated cancellation at any time.',
    deductionSummary:
      '>48 hrs: Flat minimum per passenger (1A/EC Rs.240, FC/2A Rs.200, 3A/3E/CC Rs.180, SL Rs.120, 2S Rs.60) + GST for AC/FC. 48–12 hrs: 25% of fare (min flat charge) + GST. 12–4 hrs: 50% of fare (min flat charge) + GST. <4 hrs: 100% forfeiture (unless qualifying TDR applies).',
    tdrEligibility:
      'TDR applies after normal cutoff only for qualifying reasons (train >3 hrs late before departure, train cancelled/diverted, AC failure, lower-class travel, partially confirmed party ticket, etc.).',
    officialUrls: Object.freeze(['https://www.irctc.co.in', 'https://contents.irctc.co.in']),
  }),
  Object.freeze({
    state: JOURNEY_BOOKING_STATES.RAC,
    title: 'RAC (Reservation Against Cancellation) Ticket',
    applicableDeadline:
      'Cancel up to 30 minutes before scheduled departure of the train. No refund is admissible if cancelled or TDR filed within 30 minutes of departure or after departure.',
    deductionSummary:
      'Flat clerkage of Rs. 60 per passenger (+ applicable GST for AC classes). Note: If an RAC ticket upgrades to fully Confirmed before charting, Confirmed cancellation rules apply upon upgrade if cancelled after confirmation, or RAC 30-min rule per status.',
    tdrEligibility:
      'E-ticket TDR for RAC (passenger not travelled) must be filed at least 30 minutes before scheduled departure; if filed later, no refund is granted.',
    officialUrls: Object.freeze(['https://contents.irctc.co.in', 'https://indianrailways.gov.in']),
  }),
  Object.freeze({
    state: JOURNEY_BOOKING_STATES.WAITLISTED,
    title: 'Waitlisted (WL) & Partially Waitlisted (Party) Tickets',
    applicableDeadline:
      'Voluntary cancellation: up to 30 minutes before scheduled departure. Partially confirmed/waitlisted (some Confirmed + some WL/RAC on same PNR): all passengers must NOT travel and cancel/file TDR up to 30 minutes before scheduled departure.',
    deductionSummary:
      'Flat clerkage of Rs. 60 per passenger (+ applicable GST for AC classes). Fully waitlisted e-tickets post-charting auto-refund minus Rs. 60/passenger clerkage (+ GST for AC). Counter WL tickets require physical/139 cancellation—no auto-bank refund.',
    tdrEligibility:
      'Fully waitlisted e-ticket: no TDR needed (automatic system refund). Partially confirmed/waitlisted PNR where nobody travels: online TDR up to 30 minutes before scheduled departure (e-ticket) or PRS surrender up to 30 minutes before departure (counter).',
    officialUrls: Object.freeze(['https://www.irctc.co.in', 'https://www.operations.irctc.co.in']),
  }),
  Object.freeze({
    state: JOURNEY_BOOKING_STATES.PARTIALLY_USED,
    title: 'Partially Used / Partially Travelled Journey',
    applicableDeadline:
      'Must obtain TTE / Guard / Station Master Certificate (GC / EFT) at the point where journey terminates/breaks or AC fails, and file TDR within 72 hours of actual arrival at destination (20 hours for AC failure; 48 hours for lower-class travel certificate).',
    deductionSummary:
      'Refund is assessed for the untravelled distance/fare difference (or full untravelled portion if railway-caused termination/diversion), subject to Railway CCM audit and TTE certificate verification; minimum retention/clerkage may apply if passenger terminates voluntarily due to illness/personal emergency.',
    tdrEligibility:
      'Mandatory TTE / Guard / Station Master certificate (GC/EFT). For e-tickets: file online TDR within timeline AND mail the original certificate to IRCTC as instructed. For counter tickets: surrender ticket + certificate at station/PRS or CCM (Refunds).',
    officialUrls: Object.freeze(['https://contents.irctc.co.in', 'https://indianrailways.gov.in']),
  }),
]);

export const CONFIRMED_CANCELLATION_SLABS = Object.freeze([
  Object.freeze({
    id: 'gt_48h',
    windowLabel: 'More than 48 hours before scheduled departure',
    minHoursExclusive: 48,
    maxHoursInclusive: Infinity,
    deductionFormula: 'Flat minimum per passenger (1A/EC Rs.240, FC/2A Rs.200, 3A/3E/CC Rs.180, SL Rs.120, 2S Rs.60) + GST for AC/FC',
    percentageRate: 0,
    usesFlatMinimum: true,
    refundEligible: true,
  }),
  Object.freeze({
    id: '48h_to_12h',
    windowLabel: '48 hours down to 12 hours before scheduled departure',
    minHoursExclusive: 12,
    maxHoursInclusive: 48,
    deductionFormula: '25% of base fare OR flat minimum charge (whichever is higher) + GST for AC/FC',
    percentageRate: 0.25,
    usesFlatMinimum: true,
    refundEligible: true,
  }),
  Object.freeze({
    id: '12h_to_4h',
    windowLabel: '12 hours down to 4 hours before scheduled departure',
    minHoursExclusive: 4,
    maxHoursInclusive: 12,
    deductionFormula: '50% of base fare OR flat minimum charge (whichever is higher) + GST for AC/FC',
    percentageRate: 0.5,
    usesFlatMinimum: true,
    refundEligible: true,
  }),
  Object.freeze({
    id: 'lt_4h',
    windowLabel: 'Less than 4 hours before scheduled departure (or post-departure)',
    minHoursExclusive: -Infinity,
    maxHoursInclusive: 4,
    deductionFormula: '100% forfeiture (0% refund on normal cancellation; only qualifying TDR exceptions apply)',
    percentageRate: 1,
    usesFlatMinimum: false,
    refundEligible: false,
  }),
]);

export const TDR_SCENARIO_RULES = Object.freeze([
  Object.freeze({
    id: 'train_cancelled_by_railways',
    title: 'Train Cancelled by Indian Railways',
    eTicketRule: 'No TDR required. Automatic full fare refund is processed electronically to original payment source.',
    counterTicketRule: 'Surrender physical PRS ticket at counter within 3 days (72 hours) of scheduled departure for full refund.',
    deadline: 'E-ticket: Automatic | Counter ticket: Within 3 days (72 hrs) of scheduled departure',
    deduction: 'Nil fare deduction (IRCTC convenience fee excluded on e-tickets)',
    requiresTteCertificate: false,
    officialUrl: 'https://www.irctc.co.in',
  }),
  Object.freeze({
    id: 'train_late_more_than_3_hours',
    title: 'Train Running Late by More Than 3 Hours (Passenger Not Travelled)',
    eTicketRule: 'File Online TDR BEFORE the actual departure of the train from the passenger boarding station.',
    counterTicketRule: 'Surrender physical ticket at PRS counter BEFORE actual departure of the train.',
    deadline: 'Strictly BEFORE actual departure of the train',
    deduction: 'Nil cancellation/clerkage deduction on fare',
    requiresTteCertificate: false,
    officialUrl: 'https://contents.irctc.co.in',
  }),
  Object.freeze({
    id: 'party_partially_confirmed',
    title: 'Party / Family Ticket Partially Confirmed & Partially WL/RAC (None Travelled)',
    eTicketRule: 'Cancel or file Online TDR up to 30 minutes before scheduled departure confirming none of the passengers travelled.',
    counterTicketRule: 'Surrender physical ticket at PRS counter up to 30 minutes before scheduled departure.',
    deadline: 'Up to 30 minutes before scheduled departure',
    deduction: 'Rs. 60 clerkage per passenger (+ GST for AC classes)',
    requiresTteCertificate: false,
    officialUrl: 'https://contents.irctc.co.in',
  }),
  Object.freeze({
    id: 'ac_failure_in_coach',
    title: 'AC Not Working / AC Failure in Coach',
    eTicketRule: 'Obtain TTE / Guard Certificate (GC/EFT) verifying AC failure, then file Online TDR within 20 hours of actual arrival of train at destination and mail original certificate to IRCTC.',
    counterTicketRule: 'Obtain TTE / Guard Certificate and claim fare difference at destination station PRS / CCM (Refunds) within prescribed window (20 hours / station counter rules).',
    deadline: 'Within 20 hours of actual arrival of the train at destination',
    deduction: 'Difference of fare between AC class paid and non-AC/Sleeper class travelled is refunded',
    requiresTteCertificate: true,
    officialUrl: 'https://contents.irctc.co.in',
  }),
  Object.freeze({
    id: 'travelled_in_lower_class',
    title: 'Passenger Made to Travel in Lower Class (Reserved Accommodation Unavailable)',
    eTicketRule: 'Obtain TTE certificate for lower-class travel and file Online TDR within 2 days (48 hours) of certificate issuance; submit original certificate to IRCTC.',
    counterTicketRule: 'Present ticket + TTE certificate at destination station counter within 2 days of certificate date.',
    deadline: 'Within 2 days (48 hours) of issue of TTE certificate',
    deduction: 'Difference of fare between booked class and lower class travelled is refunded',
    requiresTteCertificate: true,
    officialUrl: 'https://indianrailways.gov.in',
  }),
  Object.freeze({
    id: 'partially_used_journey_terminated',
    title: 'Partially Used / Journey Short-Terminated / Train Diverted',
    eTicketRule: 'Obtain TTE / Station Master Certificate (GC/EFT) at termination/alighting point and file Online TDR within 72 hours of actual arrival/termination (mail original certificate if journey commenced).',
    counterTicketRule: 'Obtain TTE / Station Master Certificate and surrender ticket at termination station or destination PRS / CCM (Refunds) within 72 hours.',
    deadline: 'Within 72 hours of actual arrival / journey termination',
    deduction: 'Refund calculated for untravelled portion subject to Railway CCM verification',
    requiresTteCertificate: true,
    officialUrl: 'https://contents.irctc.co.in',
  }),
  Object.freeze({
    id: 'train_diverted_passenger_not_travelled',
    title: 'Train Diverted and Passenger Does Not Travel (Station Not Touched)',
    eTicketRule: 'File Online TDR within 72 hours of scheduled departure of the train from the boarding station.',
    counterTicketRule: 'Surrender ticket at PRS counter within 72 hours of scheduled departure.',
    deadline: 'Within 72 hours of scheduled departure',
    deduction: 'Nil fare deduction',
    requiresTteCertificate: false,
    officialUrl: 'https://contents.irctc.co.in',
  }),
  Object.freeze({
    id: 'after_charting_no_travel_confirmed',
    title: 'Confirmed Passenger Did Not Travel (Chart Prepared, Within 4 Hours)',
    eTicketRule: 'Online TDR allowed up to 4 hours before scheduled departure (normal cutoff); after 4 hours, no standard refund is granted unless train was >3 hrs late/cancelled/diverted.',
    counterTicketRule: 'No refund on confirmed PRS ticket within 4 hours before departure (except special night-train counter opening rules for >4 hrs prior cases or railway disruption).',
    deadline: 'Up to 4 hours before scheduled departure',
    deduction: '100% forfeiture if missed after 4-hour cutoff without railway fault',
    requiresTteCertificate: false,
    officialUrl: 'https://www.irctc.co.in',
  }),
]);

export const CHECKLIST_DOMAINS = Object.freeze({
  TICKET_IDENTIFICATION: 'ticket_identification',
  STATUS_AND_TIMING: 'status_and_timing',
  STAFF_AND_DISRUPTION_PROOF: 'staff_and_disruption_proof',
  REFUND_AND_TDR_TRACKING: 'refund_and_tdr_tracking',
  CREDENTIAL_AND_PRIVACY_SAFETY: 'credential_and_privacy_safety',
});

export const LOCAL_JOURNEY_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'identify-booking-channel',
    domain: CHECKLIST_DOMAINS.TICKET_IDENTIFICATION,
    label: 'Confirmed booking channel: IRCTC E-Ticket vs. PRS Counter Ticket (determines online TDR vs. physical PRS surrender)',
    mandatory: true,
    keepOfflineOnly: false,
    guidance: 'Never attempt to cancel an e-ticket at a PRS counter or file an online e-ticket TDR for a PRS counter ticket.',
  }),
  Object.freeze({
    id: 'note-pnr-and-transaction-id-offline',
    domain: CHECKLIST_DOMAINS.TICKET_IDENTIFICATION,
    label: 'PNR number, Transaction ID, Train Number, Class, and Journey Date noted strictly OFFLINE on paper or local personal record',
    mandatory: true,
    keepOfflineOnly: true,
    guidance: 'Do not upload PNRs or transaction IDs to public boards; keep offline for official IRCTC/PRS lookup.',
  }),
  Object.freeze({
    id: 'record-charting-and-passenger-status',
    domain: CHECKLIST_DOMAINS.STATUS_AND_TIMING,
    label: 'Verified passenger status at action time: Confirmed vs. RAC vs. Fully Waitlisted vs. Partially Confirmed vs. Partially Used',
    mandatory: true,
    keepOfflineOnly: false,
    guidance: 'Determines 4-hour vs. 30-minute cutoff vs. auto-refund vs. 72-hour partial-journey TDR rule.',
  }),
  Object.freeze({
    id: 'timestamp-departure-vs-action',
    domain: CHECKLIST_DOMAINS.STATUS_AND_TIMING,
    label: 'Recorded scheduled departure, actual departure (via NTES enquiry.indianrail.gov.in if delayed >3 hrs), and exact cancellation/TDR timestamp',
    mandatory: true,
    keepOfflineOnly: false,
    guidance: 'For >3-hour delay refunds, TDR/surrender MUST happen strictly before actual departure.',
  }),
  Object.freeze({
    id: 'obtain-tte-gc-eft-certificate',
    domain: CHECKLIST_DOMAINS.STAFF_AND_DISRUPTION_PROOF,
    label: 'Obtained original TTE / Guard / Station Master Certificate (GC / EFT) if claiming AC failure, lower-class travel, or partially used journey termination',
    mandatory: false,
    keepOfflineOnly: true,
    guidance: 'Keep original paper certificate safely; e-ticket TDRs often require mailing the original GC/EFT to IRCTC.',
  }),
  Object.freeze({
    id: 'save-tdr-or-prs-receipt-offline',
    domain: CHECKLIST_DOMAINS.REFUND_AND_TDR_TRACKING,
    label: 'Saved IRCTC Cancellation/TDR Reference Number or stamped PRS Counter Cancellation Receipt and noted 3–7 working day settlement window',
    mandatory: true,
    keepOfflineOnly: true,
    guidance: 'Official transaction status in IRCTC / PRS / bank statement is the authoritative refund record.',
  }),
  Object.freeze({
    id: 'note-escalation-ladder',
    domain: CHECKLIST_DOMAINS.REFUND_AND_TDR_TRACKING,
    label: 'Noted escalation references: Helpline 139 / RailMadad (railmadad.indianrailways.gov.in) and CPGRAMS (pgportal.gov.in) for overdue CCM/IRCTC claims',
    mandatory: false,
    keepOfflineOnly: false,
    guidance: 'Escalate only after official settlement window or with TDR/CCM reference number.',
  }),
  Object.freeze({
    id: 'verify-zero-credentials-entered',
    domain: CHECKLIST_DOMAINS.CREDENTIAL_AND_PRIVACY_SAFETY,
    label: 'Verified NO IRCTC username/password, OTP, CAPTCHA, bank/UPI PIN, CVV, or full card number is entered or saved outside official IRCTC/bank login',
    mandatory: true,
    keepOfflineOnly: true,
    guidance: 'Never share login credentials or OTPs with third-party helpers or local checklists.',
  }),
]);

export const PROHIBITED_CREDENTIAL_AND_PII_FIELDS = Object.freeze([
  'password',
  'irctcPassword',
  'irctc_password',
  'irctcUsername',
  'irctc_username',
  'userId',
  'username',
  'loginId',
  'login_id',
  'otp',
  'pin',
  'mpin',
  'upiPin',
  'upi_pin',
  'cvv',
  'cvc',
  'cardNumber',
  'card_number',
  'bankAccountNumber',
  'accountNumber',
  'sessionToken',
  'authToken',
  'cookie',
  'captcha',
  'pnr',
  'pnrNumber',
  'transactionId',
  'passengerName',
  'passenger_name',
  'phone',
  'phoneNumber',
  'mobile',
  'mobileNumber',
  'email',
  'emailAddress',
  'aadhaar',
  'pan',
]);

const CREDENTIAL_TEXT_RE =
  /\b(?:password|passwd|pwd|irctc\s*(?:id|user(?:name)?|login|pass(?:word)?)|otp|m?pin|upi\s*pin|cvv|cvc|secret\s*answer)\s*[:=-]?\s*[^\s,;]{2,40}/gi;
const CARD_NUMBER_RE = /\b(?:\d{4}[\s-]?){3}\d{4}\b/g;
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PNR_LABELED_RE = /\b(?:pnr(?:\s*(?:no|number|#))?)\s*[:#-]?\s*\d{3}[-\s]?\d{7}\b/gi;
const PNR_DASH_RE = /\b\d{3}-\d{7}\b/g;

/**
 * Escapes HTML special characters for XSS-safe offline printable output.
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
 * Detects login credentials, OTPs, PINs, card numbers, or passenger PII in objects or text.
 */
export function detectCredentialsOrPii(input) {
  const findings = [];

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [key, value] of Object.entries(input)) {
      const normalizedKey = key.toLowerCase();
      const matchedField = PROHIBITED_CREDENTIAL_AND_PII_FIELDS.some(
        (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
      );
      if (matchedField && value !== undefined && value !== null && String(value).trim() !== '') {
        findings.push(`field:${key}`);
      }
      if (value && typeof value === 'object') {
        for (const nested of detectCredentialsOrPii(value)) {
          if (!findings.includes(nested)) findings.push(nested);
        }
      } else if (typeof value === 'string' && value.trim()) {
        for (const textFinding of detectCredentialsOrPii(value)) {
          if (!findings.includes(textFinding)) findings.push(textFinding);
        }
      }
    }
    return findings;
  }

  const text = String(input ?? '');
  if (!text.trim()) return findings;

  const patterns = [
    ['credential_token', CREDENTIAL_TEXT_RE],
    ['card_number', CARD_NUMBER_RE],
    ['aadhaar_number', AADHAAR_RE],
    ['phone_number', PHONE_RE],
    ['email_address', EMAIL_RE],
    ['pnr_number', PNR_LABELED_RE],
    ['pnr_number', PNR_DASH_RE],
  ];

  for (const [label, regex] of patterns) {
    regex.lastIndex = 0;
    if (regex.test(text) && !findings.includes(label)) {
      findings.push(label);
    }
  }

  return findings;
}

/**
 * Redacts login credentials, OTPs, PINs, card numbers, PNRs, and contact PII from free text.
 */
export function redactCredentialsAndPii(text) {
  return String(text ?? '')
    .replace(CREDENTIAL_TEXT_RE, '[CREDENTIAL REDACTED — NEVER ENTER HERE]')
    .replace(CARD_NUMBER_RE, '[CARD REDACTED]')
    .replace(AADHAAR_RE, '[AADHAAR REDACTED]')
    .replace(PNR_LABELED_RE, '[PNR REDACTED — KEEP OFFLINE]')
    .replace(PNR_DASH_RE, '[PNR REDACTED — KEEP OFFLINE]')
    .replace(PHONE_RE, '[PHONE REDACTED]')
    .replace(EMAIL_RE, '[EMAIL REDACTED]');
}

/**
 * Strips prohibited credential and personal identifier fields from any local checklist payload.
 */
export function sanitizeLocalJourneyPayload(payload = {}) {
  const safePayload = {};
  const strippedFields = [];

  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    for (const [key, value] of Object.entries(payload)) {
      const normalizedKey = key.toLowerCase();
      const isProhibited = PROHIBITED_CREDENTIAL_AND_PII_FIELDS.some(
        (field) => normalizedKey === field.toLowerCase() || normalizedKey.includes(field.toLowerCase())
      );

      if (isProhibited) {
        strippedFields.push(key);
        continue;
      }

      if (typeof value === 'string') {
        safePayload[key] = redactCredentialsAndPii(value);
      } else if (Array.isArray(value)) {
        safePayload[key] = value.map((entry) =>
          typeof entry === 'string'
            ? redactCredentialsAndPii(entry)
            : entry && typeof entry === 'object'
              ? sanitizeLocalJourneyPayload(entry).safePayload
              : entry
        );
      } else if (value && typeof value === 'object') {
        safePayload[key] = sanitizeLocalJourneyPayload(value).safePayload;
      } else {
        safePayload[key] = value;
      }
    }
  }

  return {
    safePayload,
    strippedFields,
    requestsLoginCredentials: false,
    storesCredentials: false,
    policy: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Rejects any attempt to collect or persist IRCTC login credentials or payment secrets.
 */
export function preventCredentialCollection(payload = {}) {
  const detected = detectCredentialsOrPii(payload);
  const { strippedFields } = sanitizeLocalJourneyPayload(payload);

  return {
    accepted: false,
    stored: false,
    requestsLoginCredentials: false,
    detectedSensitiveItems: detected,
    strippedFields,
    policy: NO_CREDENTIALS_POLICY,
    officialLoginPortal: 'https://www.irctc.co.in',
  };
}

/**
 * Returns separated guidance for a specific ticket channel and/or booking state,
 * plus the explicit distinction from airline disruption guidance.
 */
export function getCancellationAndTdrGuidance({ channel = null, bookingState = null } = {}) {
  const normalizedChannel = channel ? String(channel).toLowerCase() : null;
  const normalizedState = bookingState ? String(bookingState).toLowerCase() : null;

  const channelGuidance = normalizedChannel
    ? CHANNEL_SEPARATION_RULES.filter((item) => item.channel === normalizedChannel)
    : CHANNEL_SEPARATION_RULES;

  const stateGuidance = normalizedState
    ? JOURNEY_STATE_PROCEDURES.filter((item) => item.state === normalizedState)
    : JOURNEY_STATE_PROCEDURES;

  return {
    metadata: ISSUE_3360_METADATA,
    distinctFromAirlineGuidance: true,
    railwayVsAirlineDistinction: RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION,
    channelGuidance,
    stateGuidance,
    tdrScenarios: TDR_SCENARIO_RULES,
    officialSources: OFFICIAL_RAILWAY_REFUND_SOURCES,
  };
}

/**
 * Helper to look up rail class minimum deduction metadata safely.
 */
function resolveClassChargeRule(classCode = 'SL') {
  const normalized = String(classCode || 'SL').toUpperCase();
  return RAIL_CLASS_MINIMUM_CHARGES[normalized] || RAIL_CLASS_MINIMUM_CHARGES.SL;
}

/**
 * Computes an INDICATIVE refund estimate under IRCTC/Indian Railways rules,
 * strictly separating e-ticket vs. counter-ticket and confirmed vs. RAC vs.
 * waitlisted vs. partially used journeys, and explicitly deferring to official
 * transaction status.
 */
export function estimateIndicativeRefund({
  ticketChannel = TICKET_CHANNELS.E_TICKET,
  bookingStatus = JOURNEY_BOOKING_STATES.CONFIRMED,
  classCode = '3A',
  baseFarePerPassenger = 1000,
  passengerCount = 1,
  hoursBeforeDeparture = 24,
  isTatkal = false,
  disruptionReason = 'none',
  untravelledFraction = 0.5,
  hasTteCertificate = false,
} = {}) {
  const normalizedChannel =
    String(ticketChannel).toLowerCase() === TICKET_CHANNELS.COUNTER_TICKET
      ? TICKET_CHANNELS.COUNTER_TICKET
      : TICKET_CHANNELS.E_TICKET;
  const normalizedStatus = String(bookingStatus).toLowerCase();
  const normalizedReason = String(disruptionReason || 'none').toLowerCase();
  const safeCount = Math.max(1, Math.floor(Number(passengerCount) || 1));
  const safeFarePerPassenger = Math.max(0, Number(baseFarePerPassenger) || 0);
  const totalBaseFare = safeFarePerPassenger * safeCount;
  const classRule = resolveClassChargeRule(classCode);
  const hours = Number.isFinite(Number(hoursBeforeDeparture)) ? Number(hoursBeforeDeparture) : 0;

  let indicativeDeductionPerPassenger;
  let indicativeRefundAmount;
  let ruleApplied;
  let actionRequired;
  let deadlineLabel;
  let refundEligible = true;

  // Railway-fault / special TDR disruption paths checked first
  if (normalizedReason === 'train_cancelled') {
    indicativeDeductionPerPassenger = 0;
    indicativeRefundAmount = totalBaseFare;
    ruleApplied = 'Train cancelled by Indian Railways — full base fare refundable.';
    deadlineLabel =
      normalizedChannel === TICKET_CHANNELS.E_TICKET
        ? 'Automatic system refund (no TDR needed)'
        : 'Surrender physical ticket at PRS counter within 3 days (72 hours) of scheduled departure';
    actionRequired =
      normalizedChannel === TICKET_CHANNELS.E_TICKET
        ? 'Verify auto-refund status on irctc.co.in (convenience/PG fee excluded).'
        : 'Surrender original PRS ticket at reservation counter within 72 hours.';
  } else if (normalizedReason === 'train_late_over_3h') {
    if (hours > 0) {
      indicativeDeductionPerPassenger = 0;
      indicativeRefundAmount = totalBaseFare;
      ruleApplied = 'Train delayed >3 hours at boarding station & passenger not travelled — full base fare refundable.';
      deadlineLabel = 'Strictly BEFORE actual departure of the train';
      actionRequired =
        normalizedChannel === TICKET_CHANNELS.E_TICKET
          ? 'File Online TDR on irctc.co.in before actual departure.'
          : 'Surrender physical ticket at PRS counter before actual departure.';
    } else {
      refundEligible = false;
      indicativeDeductionPerPassenger = safeFarePerPassenger;
      indicativeRefundAmount = 0;
      ruleApplied = 'Train >3 hrs late TDR/surrender attempted after actual train departure — no refund admissible.';
      deadlineLabel = 'Missed (must be before actual departure)';
      actionRequired = 'Check official IRCTC/PRS transaction status if exceptional railway grounds exist.';
    }
  } else if (normalizedStatus === JOURNEY_BOOKING_STATES.PARTIALLY_USED) {
    const clampedFraction = Math.min(1, Math.max(0, Number(untravelledFraction) || 0));
    refundEligible = hasTteCertificate && clampedFraction > 0;
    if (!hasTteCertificate) {
      indicativeRefundAmount = 0;
      indicativeDeductionPerPassenger = safeFarePerPassenger;
      ruleApplied =
        'Partially used journey requires an original TTE / Guard / Station Master Certificate (GC/EFT); without it, claim is normally rejected.';
    } else {
      indicativeRefundAmount = Math.round(totalBaseFare * clampedFraction);
      indicativeDeductionPerPassenger = Math.max(0, safeFarePerPassenger - Math.round(safeFarePerPassenger * clampedFraction));
      ruleApplied =
        'Partially used journey refund is assessed on untravelled portion subject to original GC/EFT certificate and Railway CCM audit.';
    }
    deadlineLabel = 'Obtain GC/EFT immediately at termination/alighting; file TDR / PRS claim within 72 hours of actual arrival (20h for AC failure)';
    actionRequired =
      normalizedChannel === TICKET_CHANNELS.E_TICKET
        ? 'File Online TDR within deadline and send original GC/EFT certificate to IRCTC.'
        : 'Surrender ticket + original GC/EFT certificate at termination/destination PRS or CCM (Refunds).';
  } else if (normalizedStatus === JOURNEY_BOOKING_STATES.WAITLISTED || normalizedStatus === JOURNEY_BOOKING_STATES.RAC) {
    const isAutoWaitlistDrop = normalizedStatus === JOURNEY_BOOKING_STATES.WAITLISTED && normalizedReason === 'chart_waitlisted_auto_drop';
    if (isAutoWaitlistDrop && normalizedChannel === TICKET_CHANNELS.E_TICKET) {
      indicativeDeductionPerPassenger = Math.min(safeFarePerPassenger, RESERVED_CLERKAGE_CHARGE_INR);
      indicativeRefundAmount = Math.max(0, totalBaseFare - indicativeDeductionPerPassenger * safeCount);
      ruleApplied = `Fully waitlisted e-ticket after charting auto-cancels with Rs. ${RESERVED_CLERKAGE_CHARGE_INR} clerkage per passenger${classRule.gstApplicable ? ' (+ applicable GST for AC)' : ''}.`;
      deadlineLabel = 'Automatic after final chart preparation (no TDR required)';
      actionRequired = 'Check official IRCTC Refund History; refund credits to original payment method.';
    } else if (hours >= 0.5) {
      indicativeDeductionPerPassenger = Math.min(safeFarePerPassenger, RESERVED_CLERKAGE_CHARGE_INR);
      indicativeRefundAmount = Math.max(0, totalBaseFare - indicativeDeductionPerPassenger * safeCount);
      ruleApplied = `${normalizedStatus.toUpperCase()} ticket cancelled >=30 mins before scheduled departure — Rs. ${RESERVED_CLERKAGE_CHARGE_INR} clerkage per passenger${classRule.gstApplicable ? ' (+ applicable GST for AC)' : ''}.`;
      deadlineLabel = 'Up to 30 minutes before scheduled departure';
      actionRequired =
        normalizedChannel === TICKET_CHANNELS.E_TICKET
          ? 'Cancel online or file TDR (for RAC/partially confirmed) at least 30 minutes before departure.'
          : 'Surrender at PRS counter (or cancel via 139/counter portal & collect cash at counter) at least 30 minutes before departure.';
    } else {
      refundEligible = false;
      indicativeDeductionPerPassenger = safeFarePerPassenger;
      indicativeRefundAmount = 0;
      ruleApplied = `${normalizedStatus.toUpperCase()} ticket missed the 30-minute pre-departure cutoff — no refund admissible (unless fully WL e-ticket auto-drops at charting).`;
      deadlineLabel = 'Missed (30 minutes before scheduled departure)';
      actionRequired = 'Verify final chart status and official IRCTC/PRS transaction status.';
    }
  } else if (isTatkal) {
    refundEligible = false;
    indicativeDeductionPerPassenger = safeFarePerPassenger;
    indicativeRefundAmount = 0;
    ruleApplied = 'Confirmed Tatkal ticket carries 0% refund on passenger-initiated cancellation (only railway-side disruption TDR exceptions apply).';
    deadlineLabel = 'Non-refundable on voluntary cancellation';
    actionRequired = 'Eligible only if train is cancelled, >3 hrs late before departure, or coach/AC failure TDR applies.';
  } else {
    // Standard confirmed ticket
    if (hours > 48) {
      indicativeDeductionPerPassenger = Math.min(safeFarePerPassenger, classRule.flatChargeInr);
      indicativeRefundAmount = Math.max(0, totalBaseFare - indicativeDeductionPerPassenger * safeCount);
      ruleApplied = `Confirmed ticket >48h before departure: flat Rs. ${classRule.flatChargeInr} per passenger (${classRule.code})${classRule.gstApplicable ? ' + GST' : ''}.`;
      deadlineLabel = '> 48 hours before scheduled departure';
    } else if (hours > 12) {
      const percentDeduction = Math.round(safeFarePerPassenger * 0.25);
      indicativeDeductionPerPassenger = Math.min(safeFarePerPassenger, Math.max(classRule.flatChargeInr, percentDeduction));
      indicativeRefundAmount = Math.max(0, totalBaseFare - indicativeDeductionPerPassenger * safeCount);
      ruleApplied = `Confirmed ticket 48h–12h before departure: 25% of fare or Rs. ${classRule.flatChargeInr} min (${classRule.code}), whichever is higher${classRule.gstApplicable ? ' + GST' : ''}.`;
      deadlineLabel = '48 hours down to 12 hours before scheduled departure';
    } else if (hours >= 4) {
      const percentDeduction = Math.round(safeFarePerPassenger * 0.5);
      indicativeDeductionPerPassenger = Math.min(safeFarePerPassenger, Math.max(classRule.flatChargeInr, percentDeduction));
      indicativeRefundAmount = Math.max(0, totalBaseFare - indicativeDeductionPerPassenger * safeCount);
      ruleApplied = `Confirmed ticket 12h–4h before departure: 50% of fare or Rs. ${classRule.flatChargeInr} min (${classRule.code}), whichever is higher${classRule.gstApplicable ? ' + GST' : ''}.`;
      deadlineLabel = '12 hours down to 4 hours before scheduled departure';
    } else {
      refundEligible = false;
      indicativeDeductionPerPassenger = safeFarePerPassenger;
      indicativeRefundAmount = 0;
      ruleApplied = 'Confirmed ticket <4 hours before scheduled departure — 0% normal refund.';
      deadlineLabel = 'Missed (4 hours before scheduled departure)';
    }
    actionRequired =
      normalizedChannel === TICKET_CHANNELS.E_TICKET
        ? 'Cancel online on irctc.co.in within cutoff; monitor My Transactions / Refund History.'
        : 'Surrender physical ticket at PRS counter (or cancel via 139/counter portal and collect cash at PRS).';
  }

  return {
    isIndicativeEstimate: true,
    estimateLabel: 'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS',
    defersToOfficialTransactionStatus: true,
    officialTransactionStatusSources: Object.freeze([
      'IRCTC My Transactions / Refund & TDR History (https://www.irctc.co.in)',
      'PRS Counter Cancellation Receipt / Zonal CCM (Refunds)',
      'Originating Bank / UPI / Card Settlement Statement',
    ]),
    ticketChannel: normalizedChannel,
    bookingStatus: normalizedStatus,
    classCode: classRule.code,
    passengerCount: safeCount,
    totalBaseFareInr: totalBaseFare,
    indicativeDeductionPerPassengerInr: indicativeDeductionPerPassenger,
    indicativeTotalDeductionInr: indicativeDeductionPerPassenger * safeCount,
    indicativeRefundAmountInr: indicativeRefundAmount,
    gstNote: classRule.gstApplicable
      ? 'Applicable GST on AC/First Class cancellation charges is deducted additionally by IRCTC/Railways.'
      : 'No GST on Sleeper / Second Sitting cancellation charges.',
    convenienceFeeNote: 'IRCTC convenience fees and payment gateway charges are non-refundable.',
    refundEligibleIndicative: refundEligible,
    ruleApplied,
    deadlineLabel,
    actionRequired,
    disclaimer: INDICATIVE_REFUND_DISCLAIMER,
  };
}

/**
 * Evaluates the local journey/reference preparation checklist without requesting
 * or storing login credentials.
 */
export function evaluateLocalJourneyChecklist({ checkedItemIds = [], localNotes = '' } = {}) {
  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds : []);
  const credentialIssues = detectCredentialsOrPii(localNotes);
  const safeNotes = redactCredentialsAndPii(localNotes);

  const items = LOCAL_JOURNEY_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const mandatoryItems = items.filter((item) => item.mandatory);
  const completedMandatoryCount = mandatoryItems.filter((item) => item.completed).length;
  const totalCompletedCount = items.filter((item) => item.completed).length;
  const readinessPercentage = Math.round((completedMandatoryCount / mandatoryItems.length) * 100);

  return {
    requestsLoginCredentials: false,
    storesCredentials: false,
    totalItems: items.length,
    completedCount: totalCompletedCount,
    mandatoryCount: mandatoryItems.length,
    completedMandatoryCount,
    readinessPercentage,
    readyForOfficialSubmission: completedMandatoryCount === mandatoryItems.length && credentialIssues.length === 0,
    credentialOrPiiDetectedInNotes: credentialIssues.length > 0,
    detectedIssues: credentialIssues,
    safeNotes,
    items,
    policy: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Builds an XSS-safe offline printable journey/reference checklist HTML sheet
 * containing no login credential inputs and explicit indicative disclaimers.
 */
export function buildOfflineRefundPrepSheetHtml({
  ticketChannel = TICKET_CHANNELS.E_TICKET,
  bookingStatus = JOURNEY_BOOKING_STATES.CONFIRMED,
  checkedItemIds = [],
  localNotes = '',
} = {}) {
  const checklist = evaluateLocalJourneyChecklist({ checkedItemIds, localNotes });

  const checklistRows = checklist.items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>(${escapeHtml(
          item.domain.toUpperCase()
        )})</strong> ${escapeHtml(item.label)}</li>`
    )
    .join('');

  const safeNoteSection = checklist.safeNotes
    ? `<p><strong>Redacted Local Reference Note:</strong> ${escapeHtml(checklist.safeNotes)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3360_METADATA.title)}</title>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3360_METADATA.title)}</h1>
  <p><strong>No Login Credentials Policy:</strong> ${escapeHtml(NO_CREDENTIALS_POLICY)}</p>
  <p><strong>Indicative Estimate Notice:</strong> ${escapeHtml(INDICATIVE_REFUND_DISCLAIMER)}</p>
  <p><strong>Ticket Channel:</strong> ${escapeHtml(ticketChannel)} | <strong>Journey Status:</strong> ${escapeHtml(
    bookingStatus
  )}</p>

  <h2>Offline Paper-Only Reference Box (Never Enter Passwords, OTPs, or PINs)</h2>
  <ul>
    <li>PNR Number (Fill on Paper / Official Portal Only): [FILL OFFLINE ON PAPER ONLY]</li>
    <li>Train Number, Boarding Station &amp; Scheduled Departure: [FILL OFFLINE ON PAPER ONLY]</li>
    <li>IRCTC Transaction / TDR Reference or PRS Cancellation Receipt No.: [FILL OFFLINE ON PAPER ONLY]</li>
    <li>TTE / Guard / Station Master Certificate (GC / EFT) No. (if applicable): [FILL OFFLINE ON PAPER ONLY]</li>
  </ul>

  <h2>Local Journey &amp; Reference Checklist (${escapeHtml(checklist.readinessPercentage)}% Mandatory Complete)</h2>
  <ul>${checklistRows}</ul>
  ${safeNoteSection}
</body>
</html>`;
}

/**
 * Returns the complete Issue #3360 Railway Refund, TDR and Cancellation Rights
 * Navigator overview with freshness-evaluated official source links.
 */
export function getRailwayRefundTdrNavigatorOverview(options = {}) {
  const referenceDate = options.referenceDate ? new Date(options.referenceDate) : new Date();

  const officialSources = OFFICIAL_RAILWAY_REFUND_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3360_METADATA,
    indicativeRefundDisclaimer: INDICATIVE_REFUND_DISCLAIMER,
    noCredentialsPolicy: NO_CREDENTIALS_POLICY,
    railwayVsAirlineDistinction: RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION,
    channelSeparationRules: CHANNEL_SEPARATION_RULES,
    journeyStateProcedures: JOURNEY_STATE_PROCEDURES,
    confirmedCancellationSlabs: CONFIRMED_CANCELLATION_SLABS,
    railClassMinimumCharges: RAIL_CLASS_MINIMUM_CHARGES,
    tdrScenarioRules: TDR_SCENARIO_RULES,
    localJourneyChecklistItems: LOCAL_JOURNEY_CHECKLIST_ITEMS,
    officialSources,
  };
}
