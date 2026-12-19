/**
 * issue3329CourierParcelDisputeGuideService.js
 *
 * Issue #3329: Courier and Private Parcel Loss, Damage and Delivery-Proof Dispute Guide.
 *
 * Helps consumers prepare a complaint when a private courier parcel is lost,
 * damaged, misdelivered, or marked delivered without receipt ("ghost delivery"),
 * strictly separated from India Post services.
 *
 * Acceptance Criteria Covered:
 * 1. Capture tracking reference locally, booking party, and service provider.
 * 2. Explain sender/recipient complaint routes and relevant consumer remedies.
 * 3. Provide proof-of-value, packaging, and delivery-evidence checklist.
 * 4. Link to verified provider channels and avoid exposing full addresses publicly.
 *
 * Privacy & Legal Boundaries:
 * - Local-only complaint preparation; never uploads personal records remotely.
 * - Redacts full street/house/PIN addresses and sensitive PII from public/shareable outputs.
 * - Strictly separates private courier disputes from India Post statutory/CRM channels.
 * - Informational guidance only; does not guarantee refund, recovery, or Commission awards.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3329_METADATA = Object.freeze({
  issueNumber: 3329,
  title: 'Courier and Private Parcel Loss, Damage and Delivery-Proof Dispute Guide',
  domain: 'consumer-protection-private-courier-disputes',
  sourceVersion: '2026.12.19-cpa-2019-private-courier',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  exposesFullAddressesPublicly: false,
  separatesIndiaPostServices: true,
  guaranteesCompensationOrOutcome: false,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 600;
export const MAX_TRACKING_REF_LENGTH = 48;

export const SOURCE_VERSION_INFO = Object.freeze({
  versionId: '2026.12.19-cpa-2019-private-courier',
  primaryStatute: 'Consumer Protection Act, 2019 (Act 35 of 2019 — Sections 2(7), 2(11), 2(47), 34 & 69)',
  supportingRules:
    'Consumer Protection (E-Commerce) Rules, 2020; Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021; Carriage by Road Act, 2007 (Section 16 notice context)',
  issuingAuthority: 'Department of Consumer Affairs, Ministry of Consumer Affairs, Food & Public Distribution, Govt. of India',
  officialReferenceUrl: 'https://consumeraffairs.gov.in',
  lastVerified: '2026-12-19',
});

export const INDIA_POST_SEPARATION_NOTICE =
  'SERVICE BOUNDARY — PRIVATE COURIERS ONLY: This guide applies strictly to private courier and logistics companies (e.g., Blue Dart, DTDC, Delhivery, Xpressbees, Ecom Express, DHL, FedEx, Shadowfax, Safexpress, Trackon, Allcargo Gati, Ekart, Amazon Shipping). Parcels sent via India Post (Speed Post, Registered Post, Business Parcel, or 13-character S10 tracking IDs ending in IN) are governed by Department of Posts rules and must be raised separately on India Post CRM (https://crmportal.indiapost.gov.in) or Helpline 1800 266 6868 / 1924.';

export const ADDRESS_PRIVACY_NON_PUBLICATION_NOTICE =
  'ADDRESS & PII PRIVACY RULE: Never publish full street addresses, house/flat numbers, building names, PIN codes with street details, phone numbers, email addresses, Aadhaar/PAN, UPI/bank details, or unmasked tracking numbers in public posts or shared exports. Retain unredacted AWB receipts and addresses strictly offline for direct submission to the courier Grievance Officer, NCH (1915), or e-Jagriti.';

export const NO_GUARANTEE_AND_LIABILITY_CLAUSE_NOTICE =
  'INFORMATIONAL GUIDANCE NOTICE: This guide helps consumers organize evidence and navigate private courier and statutory consumer routes under the Consumer Protection Act, 2019. It is NOT legal advice and does NOT guarantee compensation or recovery. Note that unilateral small-print liability caps (e.g., Rs. 100/500 on courier receipts) are routinely contested in Consumer Commissions where gross negligence or deficiency in service is proved, especially when parcel value and invoices are documented.';

export const DISPUTE_TYPES = Object.freeze({
  PARCEL_LOST: 'parcel_lost',
  PARCEL_DAMAGED: 'parcel_damaged',
  MISDELIVERED: 'misdelivered',
  MARKED_DELIVERED_NO_RECEIPT: 'marked_delivered_no_receipt',
  INDIA_POST_REDIRECT: 'india_post_redirect',
});

export const BOOKING_PARTIES = Object.freeze({
  DIRECT_SENDER: 'direct_sender',
  ECOMMERCE_SELLER_OR_MARKETPLACE: 'ecommerce_seller_or_marketplace',
  RECIPIENT_SELF_BOOKED_OR_TO_PAY: 'recipient_self_booked_or_to_pay',
  CORPORATE_OR_THIRD_PARTY_SHIPPER: 'corporate_or_third_party_shipper',
});

export const USER_ROLES = Object.freeze({
  SENDER: 'sender',
  RECIPIENT: 'recipient',
});

export const SHIPMENT_MODES = Object.freeze({
  DOMESTIC_SURFACE_OR_AIR: 'domestic_surface_or_air',
  ECOMMERCE_PREPAID: 'ecommerce_prepaid',
  ECOMMERCE_COD: 'ecommerce_cod',
  REVERSE_RETURN_PICKUP: 'reverse_return_pickup',
  INSURED_OR_DECLARED_HIGH_VALUE: 'insured_or_declared_high_value',
});

export const PRIVATE_COURIER_PROVIDERS = Object.freeze([
  Object.freeze({
    id: 'bluedart',
    name: 'Blue Dart Express',
    aliases: Object.freeze(['blue dart', 'bluedart', 'bd']),
    serviceScope: 'Domestic & international express air/surface private courier',
    officialHomeUrl: 'https://www.bluedart.com',
    supportPortalUrl: 'https://www.bluedart.com/write-to-us',
    grievanceNotes:
      'Log a consignment query via "Write to Us" with the 9-to-11 digit Waybill number, request POD copy for disputed deliveries, and escalate to Customer Service / Nodal Officer if unresolved.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'dtdc',
    name: 'DTDC Express',
    aliases: Object.freeze(['dtdc', 'dtdc express']),
    serviceScope: 'Retail booking centres, domestic express, and e-commerce parcels',
    officialHomeUrl: 'https://www.dtdc.com',
    supportPortalUrl: 'https://www.dtdc.com',
    grievanceNotes:
      'Raise a ticket through DTDC Contact Us / E-Claim with the consignment number and retail booking receipt; note franchise centre code if booked at a walk-in desk.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'delhivery',
    name: 'Delhivery',
    aliases: Object.freeze(['delhivery']),
    serviceScope: 'E-commerce logistics, D2C parcels, and consumer-to-consumer express',
    officialHomeUrl: 'https://www.delhivery.com',
    supportPortalUrl: 'https://www.delhivery.com/support/',
    grievanceNotes:
      'Raise a delivery/POD dispute from your authenticated Delhivery portal/app session using the AWB; for marketplace orders, raise parallel refund/replacement request with the seller.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'dhl-india',
    name: 'DHL Express India',
    aliases: Object.freeze(['dhl', 'dhl express', 'dhl india']),
    serviceScope: 'International express documents and parcels (import/export)',
    officialHomeUrl: 'https://www.dhl.com/in-en/home/our-divisions/express/customer-service.html',
    supportPortalUrl:
      'https://www.dhl.com/in-en/home/our-divisions/express/customer-service/complaints-or-claims.html',
    grievanceNotes:
      'Submit formal loss/damage claim through DHL Express India Complaints or Claims with the 10-digit waybill, commercial invoice, and packaging damage photos.',
    nchConvergencePartnerNote: 'Cross-border claims may involve Warsaw/Montreal Convention or carrier terms alongside CPA 2019 where Indian service applies.',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'fedex-india',
    name: 'FedEx India',
    aliases: Object.freeze(['fedex', 'fedex india']),
    serviceScope: 'Domestic/international express and heavy freight',
    officialHomeUrl: 'https://www.fedex.com/en-in/customer-support.html',
    supportPortalUrl: 'https://www.fedex.com/en-in/customer-support/write-to-top.html',
    grievanceNotes:
      'Open a support case first; if unresolved, escalate via FedEx India "Write to the Top" with tracking number, invoice, and inspection photos.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'xpressbees',
    name: 'Xpressbees',
    aliases: Object.freeze(['xpressbees', 'xpress bees']),
    serviceScope: 'E-commerce last-mile, B2C, and reverse pickup logistics',
    officialHomeUrl: 'https://www.xpressbees.com',
    supportPortalUrl: 'https://www.xpressbees.com',
    grievanceNotes:
      'Contact Xpressbees official support with the AWB and request delivery-agent geo-tag/OTP audit while simultaneously notifying the e-commerce seller/marketplace.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'ecom-express',
    name: 'Ecom Express',
    aliases: Object.freeze(['ecom express', 'ecomexpress']),
    serviceScope: 'E-commerce forward delivery and reverse logistics',
    officialHomeUrl: 'https://www.ecomexpress.in',
    supportPortalUrl: 'https://www.ecomexpress.in',
    grievanceNotes:
      'Log POD/non-receipt dispute on the official Ecom Express portal and keep screenshots of the order tracking timeline for seller/NCH escalation.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'shadowfax',
    name: 'Shadowfax',
    aliases: Object.freeze(['shadowfax']),
    serviceScope: 'Hyperlocal, e-commerce last-mile, and reverse pickup courier',
    officialHomeUrl: 'https://www.shadowfax.in',
    supportPortalUrl: 'https://www.shadowfax.in',
    grievanceNotes:
      'Report false-delivered or reverse-pickup handover disputes on Shadowfax official support with order/AWB reference and marketplace ticket ID.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'safexpress',
    name: 'Safexpress',
    aliases: Object.freeze(['safexpress', 'safe express']),
    serviceScope: 'B2B/B2C express distribution, household shifting, and parcel cargo',
    officialHomeUrl: 'https://www.safexpress.com',
    supportPortalUrl: 'https://www.safexpress.com',
    grievanceNotes:
      'Record shortage/damage remarks on the delivery receipt before signing (Open/Qualified Delivery), then raise a claim with the waybill and invoice.',
    nchConvergencePartnerNote: 'Carriage by Road Act, 2007 Section 16 written notice norms may apply to road consignments.',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'trackon',
    name: 'Trackon Couriers',
    aliases: Object.freeze(['trackon', 'trackon couriers']),
    serviceScope: 'Retail and commercial domestic courier',
    officialHomeUrl: 'https://www.trackon.in',
    supportPortalUrl: 'https://www.trackon.in',
    grievanceNotes:
      'Contact Trackon Customer Service with booking slip, origin/destination city, and consignment number; escalate via NCH if no tracer resolution is received.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'allcargo-gati',
    name: 'Allcargo Gati',
    aliases: Object.freeze(['gati', 'allcargo gati', 'allcargo']),
    serviceScope: 'Surface & air express parcels and cargo',
    officialHomeUrl: 'https://www.allcargologistics.com',
    supportPortalUrl: 'https://www.allcargologistics.com',
    grievanceNotes:
      'File non-delivery or damage claim with docket number, weight slip, and invoice; ensure damage is endorsed on POD at receipt where delivered damaged.',
    nchConvergencePartnerNote: 'Eligible for pre-litigation escalation on National Consumer Helpline (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'ekart',
    name: 'Ekart Logistics',
    aliases: Object.freeze(['ekart', 'ekart logistics']),
    serviceScope: 'Marketplace and D2C e-commerce parcel delivery',
    officialHomeUrl: 'https://www.ekartlogistics.com',
    supportPortalUrl: 'https://www.ekartlogistics.com',
    grievanceNotes:
      'Dispute "marked delivered" or open-box/OTP delivery issues through both Ekart support and the marketplace order support desk immediately.',
    nchConvergencePartnerNote: 'Marketplaces using Ekart are subject to Consumer Protection (E-Commerce) Rules, 2020.',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'amazon-shipping',
    name: 'Amazon Shipping India',
    aliases: Object.freeze(['amazon shipping', 'ats', 'amazon transportation']),
    serviceScope: 'Amazon and D2C e-commerce parcel transport',
    officialHomeUrl: 'https://shipping.amazon.in',
    supportPortalUrl: 'https://shipping.amazon.in',
    grievanceNotes:
      'For Amazon orders, escalate directly via the Amazon order issue/A-to-z Guarantee route; for off-Amazon D2C shipments, raise a support case with the shipper and Amazon Shipping.',
    nchConvergencePartnerNote: 'Subject to Consumer Protection (E-Commerce) Rules, 2020 and NCH (1915).',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
  Object.freeze({
    id: 'other-private-courier',
    name: 'Other Registered Private Courier / Regional Carrier',
    aliases: Object.freeze(['other', 'private courier', 'regional courier', 'professional couriers', 'shree maruti', 'tirupati']),
    serviceScope: 'Regional or franchise private courier operators (non-India Post)',
    officialHomeUrl: 'https://consumerhelpline.gov.in',
    supportPortalUrl: 'https://consumerhelpline.gov.in',
    grievanceNotes:
      'Verify the courier entity’s registered corporate name and GSTIN/address from the booking receipt before escalating to its Grievance Desk, NCH (1915), or e-Jagriti.',
    nchConvergencePartnerNote: 'All private courier operators supplying paid services in India fall under CPA 2019.',
    lastVerified: '2026-12-19',
    isPrivateCourier: true,
  }),
]);

export const OFFICIAL_CONSUMER_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'nch-1915',
    title: 'National Consumer Helpline (NCH / INGRAM)',
    authority: 'Department of Consumer Affairs, Ministry of Consumer Affairs, Food & Public Distribution',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000 | WhatsApp: +91 8800001915',
    channelType: 'pre_litigation_mediation',
    scope:
      'Pre-litigation consumer grievance intake and Convergence Partner escalation against private courier operators and e-commerce platforms.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'e-jagriti-commission',
    title: 'e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)',
    authority: 'National / State / District Consumer Disputes Redressal Commissions (NCDRC / SCDRC / DCDRC)',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    helpline: null,
    channelType: 'statutory_adjudication',
    scope:
      'Online filing of formal consumer complaints under the Consumer Protection Act, 2019 for deficiency in service, parcel loss/damage compensation, refund of freight, and harassment costs.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'doca-consumer-affairs',
    title: 'Department of Consumer Affairs (DoCA)',
    authority: 'Ministry of Consumer Affairs, Food & Public Distribution, Govt. of India',
    officialUrl: 'https://consumeraffairs.gov.in',
    helpline: null,
    channelType: 'policy_and_rules_reference',
    scope: 'Official statutory rules under CPA 2019 and Consumer Protection (E-Commerce) Rules, 2020.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'india-code-statutes',
    title: 'India Code — Consumer Protection Act, 2019 & Carriage by Road Act, 2007',
    authority: 'Legislative Department, Ministry of Law and Justice, Govt. of India',
    officialUrl: 'https://www.indiacode.nic.in',
    helpline: null,
    channelType: 'statutory_text',
    scope:
      'Official text of Consumer Protection Act, 2019 (deficiency in service Sec 2(11), 2-year limitation Sec 69) and Carriage by Road Act, 2007 (Section 16 notice).',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cybercrime-1930',
    title: 'National Cyber Crime Reporting Portal (Fake Courier / Customs Scam Alert)',
    authority: 'Ministry of Home Affairs (I4C), Govt. of India',
    officialUrl: 'https://cybercrime.gov.in',
    helpline: '1930',
    channelType: 'fraud_and_impersonation',
    scope:
      'Report impersonation scams such as fake "parcel held by customs/police", phishing tracking links, or fraudulent UPI/QR requests demanding re-delivery fees.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

export const INDIA_POST_SEPARATE_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'india-post-crm',
    title: 'India Post Customer Grievance / CRM Portal (Separate Government Postal Service)',
    authority: 'Department of Posts, Ministry of Communications, Govt. of India',
    officialUrl: 'https://crmportal.indiapost.gov.in',
    alternateOfficialUrl: 'https://www.indiapost.gov.in',
    helpline: '1800 266 6868 / 1924',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-posts',
    title: 'CPGRAMS (Escalation for Unresolved Department of Posts Grievances)',
    authority: 'DARPG, Govt. of India',
    officialUrl: 'https://pgportal.gov.in',
    helpline: null,
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'booking_awb_receipt',
    category: 'proof_of_booking',
    title: 'Air Waybill (AWB) / Consignment Note & Booking Slip',
    description:
      'Retain the original courier booking receipt showing AWB number, booking date, declared weight, freight paid, and origin/destination city.',
    applicableDisputes: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'sender_authorization_noc',
    category: 'proof_of_booking',
    title: 'Booking Party / Consignor Authorization or Marketplace Order Linkage',
    description:
      'If you are the recipient of a directly booked parcel, obtain the booking slip and a short signed authorization/NOC email from the sender; for e-commerce, retain the marketplace order ID linking you as buyer.',
    applicableDisputes: Object.freeze(['all']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'reverse_pickup_handover_scan',
    category: 'proof_of_booking',
    title: 'Reverse-Pickup Handover Receipt / OTP Confirmation',
    description:
      'For return pickups, keep the physical/SMS pickup acknowledgement, agent scan timestamp, and photo of the handed-over parcel with AWB visible.',
    applicableDisputes: Object.freeze(['reverse_pickup']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'proof_of_value_invoice',
    category: 'proof_of_value',
    title: 'Tax Invoice / GST Bill / Purchase Receipt of Contents',
    description:
      'Keep the itemized invoice or seller bill establishing the actual market value of goods packed, plus masked payment proof (UPI/card reference without full account/card digits).',
    applicableDisputes: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'serial_imei_or_valuation_proof',
    category: 'proof_of_value',
    title: 'Serial / IMEI Number, Declared Value or Transit Insurance Copy',
    description:
      'Record unique device serial/IMEI numbers, E-Way Bill (where applicable), or courier transit insurance/declared-value endorsement.',
    applicableDisputes: Object.freeze(['parcel_lost', 'parcel_damaged', 'insured']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'pre_dispatch_packaging_photos',
    category: 'packaging_evidence',
    title: 'Pre-Dispatch Packaging & Sealing Photos / Video',
    description:
      'Photos/video of contents, internal cushioning/bubble wrap, sealed outer carton, tamper-evident tape, fragile markings, and pasted AWB label before handover.',
    applicableDisputes: Object.freeze(['parcel_lost', 'parcel_damaged', 'reverse_pickup']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'unboxing_and_damage_photos',
    category: 'packaging_evidence',
    title: 'Continuous 360-Degree Unboxing Video & Damage / Weight Discrepancy Photos',
    description:
      'Record an uncut video showing all 6 sides and intact AWB label before cutting tape; photograph crushed corners, torn seals, leakage, and digital scale weight vs AWB weight.',
    applicableDisputes: Object.freeze(['parcel_damaged']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'qualified_pod_endorsement',
    category: 'packaging_evidence',
    title: 'Qualified / Open-Delivery Remark on Delivery Receipt (If Delivered Damaged)',
    description:
      'Never sign an unconditional "Received in Good Condition" POD if outer packaging is crushed, wet, or tampered; endorse "Damaged/Tampered Outer Pack — Subject to Verification".',
    applicableDisputes: Object.freeze(['parcel_damaged']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'tracking_timeline_screenshot',
    category: 'delivery_proof_evidence',
    title: 'Timestamped Courier Tracking Timeline Screenshot',
    description:
      'Capture the complete scan history showing pickup, transit hubs, "Out for Delivery", and disputed "Delivered" or stalled scan timestamps.',
    applicableDisputes: Object.freeze(['all']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'pod_otp_signature_dispute_record',
    category: 'delivery_proof_evidence',
    title: 'Disputed Proof of Delivery (POD), OTP Non-Sharing & Signature Mismatch Record',
    description:
      'Request the carrier’s signed/photo POD and delivery GPS coordinates; document that no delivery OTP was shared and compare any POD signature/photo against building security logs.',
    applicableDisputes: Object.freeze(['misdelivered', 'marked_delivered_no_receipt']),
    mandatory: true,
  }),
  Object.freeze({
    id: 'gate_cctv_and_neighbour_check',
    category: 'delivery_proof_evidence',
    title: 'Building Gate Register / CCTV Timestamp Note & Neighbour Non-Receipt Check',
    description:
      'Note visitor/courier entry log status and CCTV time window (masking third-party faces/names) plus written confirmation from reception/security or neighbours if misdelivered.',
    applicableDisputes: Object.freeze(['misdelivered', 'marked_delivered_no_receipt']),
    mandatory: false,
  }),
  Object.freeze({
    id: 'written_complaint_trail_and_redaction',
    category: 'delivery_proof_evidence',
    title: 'Written Complaint Ticket Trail & Public Address Redaction Check',
    description:
      'Save dated courier/marketplace complaint ticket IDs and NCH docket numbers; verify full street addresses, house/flat numbers, and personal contacts are stripped from any public summaries.',
    applicableDisputes: Object.freeze(['all']),
    mandatory: true,
  }),
]);

export const CONSUMER_REMEDY_PATHWAYS = Object.freeze([
  Object.freeze({
    id: 'courier-grievance-and-pod-audit',
    tier: 1,
    title: 'Written Courier Grievance Ticket & POD / Tracer Audit',
    legalBasis: 'Contract of Carriage / Carrier Terms & Conditions',
    applicableTo: 'All private courier disputes (lost, damaged, misdelivered, false POD)',
    actionSummary:
      'File a dated written ticket with the courier’s official support/grievance desk citing the AWB number. For "marked delivered without receipt" or misdelivery, explicitly demand the signed POD, delivery-agent photo, OTP verification log, and GPS delivery coordinates.',
  }),
  Object.freeze({
    id: 'ecommerce-seller-and-payment-route',
    tier: 1,
    title: 'Seller / Marketplace Grievance Officer & Payment Chargeback Route',
    legalBasis: 'Consumer Protection (E-Commerce) Rules, 2020 (Rule 4 & Rule 5)',
    applicableTo: 'E-commerce / marketplace orders where seller or platform booked the courier',
    actionSummary:
      'Escalate primarily to the seller/e-commerce platform (which bears primary fulfillment responsibility to the buyer and must acknowledge grievances within 48 hours and resolve within 1 month). If prepaid by card/UPI and non-delivery persists, initiate a bank/issuer dispute/chargeback with the tracking & ticket record.',
  }),
  Object.freeze({
    id: 'national-consumer-helpline',
    tier: 2,
    title: 'National Consumer Helpline (NCH / INGRAM) Pre-Litigation Escalation',
    legalBasis: 'Department of Consumer Affairs — Convergence Partner Redressal Mechanism',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000 | WhatsApp: +91 8800001915',
    applicableTo: 'Unresolved private courier or e-commerce fulfillment complaints',
    actionSummary:
      'Register a grievance on NCH with masked/relevant docket references, booking receipt, invoice value, and carrier ticket number. Many major couriers and e-commerce marketplaces respond directly via NCH Convergence.',
  }),
  Object.freeze({
    id: 'consumer-commission-e-jagriti',
    tier: 3,
    title: 'Consumer Disputes Redressal Commission via e-Jagriti / e-Daakhil',
    legalBasis:
      'Consumer Protection Act, 2019 — Deficiency in Service (Sec 2(11)), Unfair Trade Practice (Sec 2(47)), Jurisdiction (Sec 34 / 2021 Rules), 2-Year Limitation (Sec 69)',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    applicableTo: 'Claims for refund of freight, value of lost/damaged parcel, compensation, and litigation costs',
    actionSummary:
      'File online in the District Commission (up to Rs. 50 lakh), State Commission (above Rs. 50 lakh up to Rs. 2 crore), or National Commission (above Rs. 2 crore) within 2 years of the cause of action. Unilateral small-print liability caps on receipts do not automatically defeat proved gross negligence.',
  }),
  Object.freeze({
    id: 'carriage-by-road-notice',
    tier: 3,
    title: 'Carriage by Road Act, 2007 — Written Notice Context (Where Applicable)',
    legalBasis: 'Carriage by Road Act, 2007 (Section 16 — written notice within 180 days)',
    officialUrl: 'https://www.indiacode.nic.in',
    applicableTo: 'Goods/parcels transported by registered common road carriers',
    actionSummary:
      'Send a written notice of loss or damage promptly (and preserve postal/email proof of service within 180 days of booking or knowledge of loss) so statutory notice defences are not raised if formal recovery proceedings follow.',
  }),
  Object.freeze({
    id: 'cybercrime-impersonation-route',
    tier: 1,
    title: 'Cyber Crime Reporting (Fake Courier / Customs Hold / Phishing Scam)',
    legalBasis: 'Information Technology Act & Bharatiya Nyaya Sanhita fraud reporting',
    officialUrl: 'https://cybercrime.gov.in',
    helpline: '1930',
    applicableTo: 'Fraudulent SMS/calls claiming an illegal parcel, customs fee, or fake re-delivery payment link',
    actionSummary:
      'Do NOT pay unknown links or share OTPs/screen-sharing access. Report financial fraud immediately to Helpline 1930 and cybercrime.gov.in.',
  }),
]);

const ADDRESS_PATTERNS = [
  [
    /\b(?:house|h\.?\s*no\.?|flat|apt|apartment|door\s*no\.?|plot\s*no\.?|shop\s*no\.?|room\s*no\.?|building|bldg|tower|wing|floor|flr|block|sector|sec|phase|gali|lane|street|st\.?|road|rd\.?|marg|nagar|colony|enclave|vihar|puram|society|chawl|khasra)\s*(?:no\.?|#|:|-)?\s*[A-Za-z0-9/\-.,\s]{1,40}/gi,
    '[REDACTED_ADDRESS]',
  ],
  [/\b(?:pin(?:\s*code)?\s*[:-]?\s*)?[1-8]\d{5}\b/gi, '[REDACTED_PIN]'],
];

const EXTRA_PII_PATTERNS = [
  [/\b[A-Za-z0-9._-]+@[A-Za-z]{2,}\b/g, '[REDACTED_UPI]'],
  [/\b\d{9,18}\b/g, '[REDACTED_ACCOUNT_OR_LONG_NUM]'],
];

const INDIA_POST_KEYWORDS = [
  'india post',
  'indian post',
  'indiapost',
  'post office',
  'dak ghar',
  'speed post',
  'speedpost',
  'registered post',
  'ems speed',
  'bpc parcel',
  'business parcel post',
];

const INDIA_POST_S10_REGEX = /^[A-Z]{2}\d{9}IN$/i;

/**
 * Validates whether a date string is a real YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Validates an official Indian government HTTPS URL (.gov.in / .nic.in).
 */
export function isOfficialGovUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

/**
 * Validates a verified private courier provider HTTPS URL (no localhost, IP literal, or credentials).
 */
export function isVerifiedProviderUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
      return false;
    }
    return host.includes('.');
  } catch {
    return false;
  }
}

/**
 * Evaluates source verification freshness relative to referenceDate.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, message: 'Missing or invalid lastVerified date.' };
  }
  const ref =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate.trim()}T00:00:00Z`)
        : new Date();
  const refMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const verMs = Date.parse(`${lastVerified.trim()}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verMs) / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, message: 'Verification date is in the future.' };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, message: `Verified within ${FRESH_SOURCE_MAX_AGE_DAYS} days.` };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, message: 'Source verification is aging; confirm live carrier portal.' };
  }
  return { status: 'stale', ageDays, message: 'Source verification exceeds 180 days; re-verify links.' };
}

/**
 * Detects full street addresses, PIN codes, and sensitive PII in consumer-entered text.
 */
export function detectAddressAndPII(text = '') {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text)) findings.push('email address');
  if (/(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/.test(text)) findings.push('phone number');
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) findings.push('Aadhaar-like 12-digit number');
  if (/\b[A-Z]{5}[0-9]{4}[A-Z]\b/i.test(text)) findings.push('PAN');
  if (/\b[A-Za-z0-9._-]+@(?:ok|ybl|ibl|axl|paytm|upi|icici|sbi|hdfcbank)[A-Za-z0-9._-]*\b/i.test(text)) {
    findings.push('UPI handle');
  }
  if (ADDRESS_PATTERNS[0][0].test(text)) findings.push('street/house/building address');
  ADDRESS_PATTERNS[0][0].lastIndex = 0;
  if (ADDRESS_PATTERNS[1][0].test(text)) findings.push('6-digit PIN code');
  ADDRESS_PATTERNS[1][0].lastIndex = 0;
  return findings;
}

/**
 * Redacts full street addresses, PIN codes, secrets, and personal identifiers.
 * Intended for both public-safe summaries and sanitizing free-text notes.
 */
export function redactAddressAndPII(text = '', maxLength = MAX_NOTE_LENGTH) {
  if (text === null || text === undefined) return '';
  let out = minimizeForExternal(String(text));
  for (const [pattern, replacement] of ADDRESS_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of EXTRA_PII_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/\s+/g, ' ').trim();
  if (maxLength > 0 && out.length > maxLength) {
    return `${out.slice(0, maxLength - 3)}...`;
  }
  return out;
}

/**
 * Masks an AWB / tracking reference so public outputs never expose full identifiers.
 */
export function maskTrackingReference(trackingReference = '') {
  const cleaned = typeof trackingReference === 'string' ? trackingReference.replace(/[^A-Za-z0-9_-]/g, '').trim() : '';
  if (!cleaned) return '[NOT_PROVIDED]';
  if (cleaned.length <= 4) return '****';
  if (cleaned.length <= 8) return `${'*'.repeat(cleaned.length - 3)}${cleaned.slice(-3)}`;
  return `${cleaned.slice(0, 3)}${'*'.repeat(cleaned.length - 7)}${cleaned.slice(-4)}`;
}

/**
 * Detects whether a parcel query, carrier name, or tracking ID belongs to India Post
 * (Speed Post / Registered Post / Department of Posts), which is separate from private couriers.
 */
export function detectIndiaPostBoundary({
  serviceProviderQuery = '',
  trackingReference = '',
  notes = '',
} = {}) {
  const combinedText = `${serviceProviderQuery} ${notes}`.toLowerCase();
  const matchedSignals = INDIA_POST_KEYWORDS.filter((kw) => combinedText.includes(kw));

  const cleanedTracking = typeof trackingReference === 'string' ? trackingReference.trim().toUpperCase() : '';
  if (INDIA_POST_S10_REGEX.test(cleanedTracking)) {
    matchedSignals.push(`UPU S10 India Post format (${cleanedTracking.slice(0, 2)}...IN)`);
  }

  const isIndiaPost = matchedSignals.length > 0;
  return {
    isIndiaPost,
    matchedSignals,
    boundaryNotice: INDIA_POST_SEPARATION_NOTICE,
    redirectChannels: isIndiaPost ? INDIA_POST_SEPARATE_CHANNELS : [],
  };
}

/**
 * Looks up a verified private courier provider by ID or name/alias.
 * Never returns India Post as a private courier provider.
 */
export function lookupPrivateCourierProvider(query = '') {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!q) {
    return PRIVATE_COURIER_PROVIDERS[PRIVATE_COURIER_PROVIDERS.length - 1];
  }
  return (
    PRIVATE_COURIER_PROVIDERS.find(
      (provider) =>
        provider.id.toLowerCase() === q ||
        provider.name.toLowerCase() === q ||
        provider.aliases.some((alias) => q.includes(alias))
    ) || PRIVATE_COURIER_PROVIDERS[PRIVATE_COURIER_PROVIDERS.length - 1]
  );
}

/**
 * Filters the private courier provider directory by search query.
 */
export function filterPrivateCourierProviders(query = '') {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!q) return [...PRIVATE_COURIER_PROVIDERS];
  return PRIVATE_COURIER_PROVIDERS.filter(
    (p) =>
      p.id.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.serviceScope.toLowerCase().includes(q) ||
      p.aliases.some((a) => a.includes(q))
  );
}

/**
 * Sanitizes a city/state locality label for public outputs while rejecting street/PIN exposure.
 */
function sanitizeCityStateOnly(localityCityState = '') {
  if (typeof localityCityState !== 'string' || !localityCityState.trim()) {
    return '[City / State only — full address kept offline]';
  }
  const redacted = redactAddressAndPII(localityCityState, 80);
  if (!redacted || redacted.includes('[REDACTED_ADDRESS]') || redacted.includes('[REDACTED_PIN]')) {
    return '[City / State only — street/PIN stripped for privacy]';
  }
  return redacted;
}

/**
 * Captures tracking reference locally along with booking party and private service provider,
 * enforcing India Post separation and public address protection.
 */
export function captureLocalShipmentRecord({
  trackingReference = '',
  bookingParty = BOOKING_PARTIES.DIRECT_SENDER,
  userRole = USER_ROLES.SENDER,
  serviceProviderId = '',
  serviceProviderName = '',
  disputeType = DISPUTE_TYPES.PARCEL_LOST,
  shipmentMode = SHIPMENT_MODES.DOMESTIC_SURFACE_OR_AIR,
  bookingDate = '',
  eventDate = '',
  localityCityState = '',
  declaredValueInr = null,
  freightPaidInr = null,
  notes = '',
} = {}) {
  const boundaryCheck = detectIndiaPostBoundary({
    serviceProviderQuery: `${serviceProviderId} ${serviceProviderName}`,
    trackingReference,
    notes,
  });

  const normalizedBookingParty = Object.values(BOOKING_PARTIES).includes(bookingParty)
    ? bookingParty
    : BOOKING_PARTIES.DIRECT_SENDER;
  const normalizedRole = Object.values(USER_ROLES).includes(userRole) ? userRole : USER_ROLES.SENDER;
  const normalizedShipmentMode = Object.values(SHIPMENT_MODES).includes(shipmentMode)
    ? shipmentMode
    : SHIPMENT_MODES.DOMESTIC_SURFACE_OR_AIR;

  const rawTracking = typeof trackingReference === 'string' ? trackingReference.trim().slice(0, MAX_TRACKING_REF_LENGTH) : '';
  const cleanedTracking = rawTracking.replace(/[^A-Za-z0-9_-]/g, '');
  const trackingCapturedLocally = cleanedTracking.length >= 4;

  const resolvedProvider = boundaryCheck.isIndiaPost
    ? null
    : lookupPrivateCourierProvider(serviceProviderId || serviceProviderName);

  const normalizedDisputeType = boundaryCheck.isIndiaPost
    ? DISPUTE_TYPES.INDIA_POST_REDIRECT
    : Object.values(DISPUTE_TYPES).includes(disputeType) && disputeType !== DISPUTE_TYPES.INDIA_POST_REDIRECT
      ? disputeType
      : DISPUTE_TYPES.PARCEL_LOST;

  const valueNum =
    declaredValueInr !== null && declaredValueInr !== undefined && declaredValueInr !== '' && Number.isFinite(Number(declaredValueInr)) && Number(declaredValueInr) >= 0
      ? Math.round(Number(declaredValueInr) * 100) / 100
      : null;
  const freightNum =
    freightPaidInr !== null && freightPaidInr !== undefined && freightPaidInr !== '' && Number.isFinite(Number(freightPaidInr)) && Number(freightPaidInr) >= 0
      ? Math.round(Number(freightPaidInr) * 100) / 100
      : null;

  const detectedIssues = [
    ...detectAddressAndPII(notes),
    ...detectAddressAndPII(localityCityState),
    ...detectAddressAndPII(serviceProviderName),
  ];

  return {
    localOnlyStorage: true,
    remoteUploadEnabled: false,
    isIndiaPost: boundaryCheck.isIndiaPost,
    indiaPostBoundary: boundaryCheck,
    trackingReferenceCaptured: trackingCapturedLocally,
    localTrackingReference: trackingCapturedLocally ? cleanedTracking : '[FILL OFFLINE: AWB / Tracking Reference]',
    maskedTrackingReference: trackingCapturedLocally ? maskTrackingReference(cleanedTracking) : '[NOT_PROVIDED]',
    bookingParty: normalizedBookingParty,
    userRole: normalizedRole,
    serviceProvider: resolvedProvider,
    customProviderLabel:
      !boundaryCheck.isIndiaPost && resolvedProvider?.id === 'other-private-courier' && serviceProviderName
        ? redactAddressAndPII(serviceProviderName, 80)
        : null,
    disputeType: normalizedDisputeType,
    shipmentMode: normalizedShipmentMode,
    bookingDate: isValidIsoDate(bookingDate) ? bookingDate.trim() : '[FILL OFFLINE: YYYY-MM-DD]',
    eventDate: isValidIsoDate(eventDate) ? eventDate.trim() : '[FILL OFFLINE: YYYY-MM-DD]',
    publicSafeLocality: sanitizeCityStateOnly(localityCityState),
    offlineAddressPlaceholder: '[KEEP OFFLINE ONLY: Full Pickup & Delivery Addresses + PIN]',
    declaredValueInr: valueNum,
    freightPaidInr: freightNum,
    sanitizedNotes: redactAddressAndPII(notes, MAX_NOTE_LENGTH),
    addressAndPiiRedacted: [...new Set(detectedIssues)],
  };
}

/**
 * Determines the pecuniary Consumer Commission tier under the Consumer Protection
 * (Jurisdiction) Rules, 2021 based on claimed goods/service value + compensation.
 */
export function resolveConsumerCommissionTier(claimValueInr = null) {
  const amount = Number(claimValueInr);
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      tier: 'District Consumer Disputes Redressal Commission (typical retail parcel claims up to Rs. 50 lakh)',
      statutoryBasis: 'Section 34(1), Consumer Protection Act, 2019 & 2021 Jurisdiction Rules',
      filingPortal: 'https://e-jagriti.gov.in',
    };
  }
  if (amount <= 5000000) {
    return {
      tier: 'District Consumer Disputes Redressal Commission (claims up to Rs. 50 lakh)',
      statutoryBasis: 'Section 34(1), Consumer Protection Act, 2019 & 2021 Jurisdiction Rules',
      filingPortal: 'https://e-jagriti.gov.in',
    };
  }
  if (amount <= 20000000) {
    return {
      tier: 'State Consumer Disputes Redressal Commission (claims above Rs. 50 lakh up to Rs. 2 crore)',
      statutoryBasis: 'Section 47(1), Consumer Protection Act, 2019 & 2021 Jurisdiction Rules',
      filingPortal: 'https://e-jagriti.gov.in',
    };
  }
  return {
    tier: 'National Consumer Disputes Redressal Commission (claims above Rs. 2 crore)',
    statutoryBasis: 'Section 58(1), Consumer Protection Act, 2019 & 2021 Jurisdiction Rules',
    filingPortal: 'https://e-jagriti.gov.in',
  };
}

const ROUTE_PROFILES = Object.freeze({
  [BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE]: Object.freeze({
    primaryContractHolder: 'Seller / E-Commerce Marketplace (which booked the courier SLA)',
    consumerStandingNote:
      'As the buyer/recipient, your primary consumer contract is with the seller or marketplace under the Consumer Protection (E-Commerce) Rules, 2020. The courier is the seller’s fulfillment agent.',
    routeSteps: Object.freeze([
      'Raise a non-receipt, damage, or false-POD ticket immediately inside the marketplace/seller order portal (within their return/dispute window) demanding refund or replacement.',
      'Simultaneously log a delivery-proof / damage ticket with the courier using the AWB number and request the signed POD, delivery photo, and GPS/OTP log.',
      'If prepaid and the seller/courier stalls beyond reasonable timelines, initiate a bank/card/UPI payment dispute with screenshots of the tracking and ticket IDs.',
      'Escalate unresolved cases to the marketplace Grievance Officer (48-hour acknowledgement / 1-month resolution norm), National Consumer Helpline (1915), and e-Jagriti naming both seller/platform and courier where appropriate.',
    ]),
  }),
  [BOOKING_PARTIES.DIRECT_SENDER]: Object.freeze({
    primaryContractHolder: 'Sender / Consignor (who booked and paid for the AWB)',
    consumerStandingNote:
      'For directly booked parcels, the sender holds the primary Air Waybill contract. A recipient is still a beneficiary of the service under Section 2(7) CPA 2019, though carriers routinely ask for the sender’s booking slip and authorization/NOC to settle claims.',
    routeSteps: Object.freeze([
      'If you are the sender, file the written loss/damage/POD claim directly with the courier using the original booking slip and invoice.',
      'If you are the recipient, immediately dispute the POD/non-receipt with the courier AND ask the sender to share the booking receipt plus a short written authorization/NOC (or file jointly).',
      'Demand a formal tracer report (for lost parcels) or written POD/OTP/GPS audit (for misdelivered or ghost-delivered parcels).',
      'Escalate unresolved disputes to National Consumer Helpline (1915) and e-Jagriti under Section 2(11) CPA 2019 (deficiency in service), preserving written notice under Section 16 Carriage by Road Act, 2007 where applicable.',
    ]),
  }),
  [BOOKING_PARTIES.RECIPIENT_SELF_BOOKED_OR_TO_PAY]: Object.freeze({
    primaryContractHolder: 'Recipient / Self-Booking Consumer (direct payer of freight / To-Pay / pickup)',
    consumerStandingNote:
      'Because you directly paid freight or booked the pickup/To-Pay consignment, you hold direct consideration and consumer standing against the private courier under Section 2(7) CPA 2019.',
    routeSteps: Object.freeze([
      'File a written claim directly with the courier’s grievance portal citing your AWB, freight payment receipt, and item invoice.',
      'For reverse pickups, attach the pickup handover scan/OTP SMS so the courier cannot deny collection.',
      'For damaged deliveries, avoid clean POD sign-off and submit 360-degree unboxing/damage photos immediately.',
      'Escalate unresolved claims to NCH (1915) and e-Jagriti within the 2-year statutory limitation period.',
    ]),
  }),
  [BOOKING_PARTIES.CORPORATE_OR_THIRD_PARTY_SHIPPER]: Object.freeze({
    primaryContractHolder: 'Corporate / Institutional Shipper (employer, bank, university, or logistics aggregator)',
    consumerStandingNote:
      'When an institution or third-party shipper booked the parcel (e.g., certificates, cards, equipment), they control the corporate B2B courier account, while you are the aggrieved beneficiary.',
    routeSteps: Object.freeze([
      'Notify the dispatching institution’s nodal desk immediately so they raise an SLA tracer/POD dispute on their corporate courier account.',
      'Log a parallel consumer delivery-proof dispute ticket with the courier quoting the AWB and request the POD/OTP audit.',
      'If documents/goods are time-sensitive or lost, request written non-delivery confirmation from both courier and shipper for re-issuance or claim escalation.',
      'Escalate unresolved service failures via NCH (1915) or e-Jagriti as an aggrieved beneficiary where consumer consideration/service applies.',
    ]),
  }),
});

/**
 * Explains sender/recipient complaint routes and relevant consumer remedies tailored to the dispute.
 */
export function resolveComplaintRouteAndRemedies({
  bookingParty = BOOKING_PARTIES.DIRECT_SENDER,
  userRole = USER_ROLES.SENDER,
  disputeType = DISPUTE_TYPES.PARCEL_LOST,
  shipmentMode = SHIPMENT_MODES.DOMESTIC_SURFACE_OR_AIR,
  claimValueInr = null,
  isIndiaPost = false,
} = {}) {
  if (isIndiaPost || disputeType === DISPUTE_TYPES.INDIA_POST_REDIRECT) {
    return {
      isIndiaPost: true,
      boundaryNotice: INDIA_POST_SEPARATION_NOTICE,
      primaryContractHolder: 'Department of Posts (Government Postal Service — separate from private couriers)',
      consumerStandingNote:
        'Do not use private courier complaint routes for Speed Post, Registered Post, or India Post parcels. Use India Post CRM and Helpline 1800 266 6868 / 1924.',
      routeSteps: [
        'Locate your 13-character UPU S10 consignment number (ending in IN) and original Post Office booking receipt.',
        'Lodge a tracking/loss/damage complaint on India Post CRM (https://crmportal.indiapost.gov.in) or call 1800 266 6868 / 1924.',
        'Escalate unresolved India Post grievances on CPGRAMS (https://pgportal.gov.in) under Ministry of Communications / Department of Posts.',
      ],
      disputeSpecificFocus: 'Separated India Post route — outside private courier dispute scope.',
      commissionTier: null,
      remedyPathways: [],
      officialChannels: INDIA_POST_SEPARATE_CHANNELS,
    };
  }

  const profile = ROUTE_PROFILES[bookingParty] || ROUTE_PROFILES[BOOKING_PARTIES.DIRECT_SENDER];
  const commissionTier = resolveConsumerCommissionTier(claimValueInr);

  const disputeSpecificFocusByType = {
    [DISPUTE_TYPES.PARCEL_LOST]:
      'Demand a written transit tracer and final "Lost in Transit" confirmation rather than indefinite "In Transit" updates, and preserve proof of actual contents value.',
    [DISPUTE_TYPES.PARCEL_DAMAGED]:
      'Preserve outer packaging, tamper seals, and continuous unboxing video; record qualified damage remarks on POD if not yet signed unconditionally.',
    [DISPUTE_TYPES.MISDELIVERED]:
      'Demand the exact delivery geo-location, recipient name/signature captured on the POD, and retrieval attempt by the hub supervisor.',
    [DISPUTE_TYPES.MARKED_DELIVERED_NO_RECEIPT]:
      'Challenge false/"ghost" POD immediately: assert in writing that no OTP/PIN was shared, demand the delivery photo/GPS coordinates, and preserve building gate/CCTV time logs.',
  };

  const roleSpecificTip =
    userRole === USER_ROLES.RECIPIENT && bookingParty === BOOKING_PARTIES.DIRECT_SENDER
      ? 'Recipient Action Note: Request the sender to email you the booking receipt and a 2-line claim authorization letter so the courier cannot reject your claim for lack of consignor standing.'
      : shipmentMode === SHIPMENT_MODES.REVERSE_RETURN_PICKUP
        ? 'Reverse-Pickup Action Note: Retain the pickup agent’s scan receipt / OTP SMS; once scanned at pickup, risk of transit loss shifts to the courier/platform.'
        : 'Preserve all written timestamps from day one; do not rely on unrecorded phone calls.';

  const applicableRemedies = CONSUMER_REMEDY_PATHWAYS.filter((remedy) => {
    if (remedy.id === 'ecommerce-seller-and-payment-route') {
      return (
        bookingParty === BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE ||
        shipmentMode === SHIPMENT_MODES.ECOMMERCE_PREPAID ||
        shipmentMode === SHIPMENT_MODES.ECOMMERCE_COD
      );
    }
    return true;
  });

  return {
    isIndiaPost: false,
    bookingParty,
    userRole,
    disputeType,
    primaryContractHolder: profile.primaryContractHolder,
    consumerStandingNote: profile.consumerStandingNote,
    roleSpecificTip,
    disputeSpecificFocus: disputeSpecificFocusByType[disputeType] || disputeSpecificFocusByType[DISPUTE_TYPES.PARCEL_LOST],
    routeSteps: [...profile.routeSteps],
    liabilityClauseNotice: NO_GUARANTEE_AND_LIABILITY_CLAUSE_NOTICE,
    commissionTier,
    remedyPathways: applicableRemedies,
    officialChannels: OFFICIAL_CONSUMER_CHANNELS,
  };
}

/**
 * Builds the proof-of-value, packaging, and delivery-evidence checklist tailored
 * to the parcel dispute type, booking party, and shipment mode.
 */
export function buildCourierEvidenceChecklist({
  disputeType = DISPUTE_TYPES.PARCEL_LOST,
  bookingParty = BOOKING_PARTIES.DIRECT_SENDER,
  shipmentMode = SHIPMENT_MODES.DOMESTIC_SURFACE_OR_AIR,
  completedIds = [],
} = {}) {
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);
  const isReverse = shipmentMode === SHIPMENT_MODES.REVERSE_RETURN_PICKUP;
  const isInsured = shipmentMode === SHIPMENT_MODES.INSURED_OR_DECLARED_HIGH_VALUE;

  const items = EVIDENCE_CHECKLIST_ITEMS.map((item) => {
    const applicableNow =
      item.applicableDisputes.includes('all') ||
      item.applicableDisputes.includes(disputeType) ||
      (isReverse && item.applicableDisputes.includes('reverse_pickup')) ||
      (isInsured && item.applicableDisputes.includes('insured'));

    const priorityBoost =
      (item.id === 'sender_authorization_noc' && bookingParty === BOOKING_PARTIES.DIRECT_SENDER) ||
      (item.id === 'qualified_pod_endorsement' && disputeType === DISPUTE_TYPES.PARCEL_DAMAGED);

    return {
      ...item,
      applicableNow,
      recommendedForCurrentParty: Boolean(priorityBoost),
      completed: completedSet.has(item.id),
    };
  });

  const activeItems = items.filter((item) => item.applicableNow);
  const mandatoryItems = activeItems.filter((item) => item.mandatory);
  const mandatoryCompleted = mandatoryItems.filter((item) => item.completed).length;

  const byCategory = ['proof_of_booking', 'proof_of_value', 'packaging_evidence', 'delivery_proof_evidence'].reduce(
    (acc, category) => {
      const catItems = activeItems.filter((i) => i.category === category);
      acc[category] = {
        total: catItems.length,
        completed: catItems.filter((i) => i.completed).length,
      };
      return acc;
    },
    {}
  );

  return {
    items,
    total: activeItems.length,
    completed: activeItems.filter((item) => item.completed).length,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompleted,
    readyForComplaintFiling: mandatoryCompleted === mandatoryItems.length,
    byCategory,
  };
}

/**
 * Builds ordered verified provider and statutory consumer escalation links.
 */
export function buildVerifiedProviderAndConsumerLinks({
  serviceProviderId = '',
  serviceProviderName = '',
  bookingParty = BOOKING_PARTIES.DIRECT_SENDER,
  isIndiaPost = false,
} = {}) {
  if (isIndiaPost) {
    return INDIA_POST_SEPARATE_CHANNELS.map((ch, idx) => ({
      step: idx + 1,
      channelType: 'india_post_separate',
      title: ch.title,
      officialUrl: ch.officialUrl,
      alternateOfficialUrl: ch.alternateOfficialUrl || null,
      helpline: ch.helpline || null,
      lastVerified: ch.lastVerified,
    }));
  }

  const provider = lookupPrivateCourierProvider(serviceProviderId || serviceProviderName);
  const links = [
    {
      step: 1,
      channelType: 'private_courier_provider',
      title: `${provider.name} — Official Support / Grievance Channel`,
      officialUrl: provider.supportPortalUrl,
      officialHomeUrl: provider.officialHomeUrl,
      notes: provider.grievanceNotes,
      lastVerified: provider.lastVerified,
    },
  ];

  if (bookingParty === BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE) {
    links.push({
      step: 2,
      channelType: 'ecommerce_platform_grievance',
      title: 'Seller / E-Commerce Marketplace Grievance Officer (Consumer Protection E-Commerce Rules, 2020)',
      officialUrl: 'https://consumeraffairs.gov.in',
      notes: 'Raise an order-level refund/replacement dispute in the marketplace account where the shipment was booked.',
      lastVerified: SOURCE_VERSION_INFO.lastVerified,
    });
  }

  OFFICIAL_CONSUMER_CHANNELS.forEach((ch) => {
    links.push({
      step: links.length + 1,
      channelType: ch.channelType,
      title: ch.title,
      officialUrl: ch.officialUrl,
      alternateOfficialUrl: ch.alternateOfficialUrl || null,
      helpline: ch.helpline || null,
      notes: ch.scope,
      lastVerified: ch.lastVerified,
    });
  });

  return links;
}

/**
 * Generates a complete local-only private courier dispute preparation package
 * with separate public-safe privacy masking (no full addresses exposed publicly).
 */
export function generateCourierDisputePackage(input = {}) {
  const referenceDate = input.referenceDate || new Date();
  const capturedRecord = captureLocalShipmentRecord(input);
  const routeAndRemedies = resolveComplaintRouteAndRemedies({
    bookingParty: capturedRecord.bookingParty,
    userRole: capturedRecord.userRole,
    disputeType: capturedRecord.disputeType,
    shipmentMode: capturedRecord.shipmentMode,
    claimValueInr: input.claimValueInr ?? capturedRecord.declaredValueInr,
    isIndiaPost: capturedRecord.isIndiaPost,
  });

  const checklist = buildCourierEvidenceChecklist({
    disputeType: capturedRecord.disputeType,
    bookingParty: capturedRecord.bookingParty,
    shipmentMode: capturedRecord.shipmentMode,
    completedIds: input.checklistCompletedIds,
  });

  const verifiedLinks = buildVerifiedProviderAndConsumerLinks({
    serviceProviderId: capturedRecord.serviceProvider?.id,
    serviceProviderName: input.serviceProviderName,
    bookingParty: capturedRecord.bookingParty,
    isIndiaPost: capturedRecord.isIndiaPost,
  });

  const freshness = evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate);

  return {
    status: capturedRecord.isIndiaPost ? 'redirected_to_india_post' : 'ready_for_local_preparation',
    issueNumber: ISSUE_3329_METADATA.issueNumber,
    localOnlyPreparation: true,
    remoteUploadEnabled: false,
    exposesFullAddressesPublicly: false,
    sourceVersion: {
      ...SOURCE_VERSION_INFO,
      freshness,
    },
    notices: {
      indiaPostSeparation: INDIA_POST_SEPARATION_NOTICE,
      addressPrivacy: ADDRESS_PRIVACY_NON_PUBLICATION_NOTICE,
      noGuaranteeAndLiability: NO_GUARANTEE_AND_LIABILITY_CLAUSE_NOTICE,
    },
    localPrivateDraft: {
      trackingReference: capturedRecord.localTrackingReference,
      bookingParty: capturedRecord.bookingParty,
      userRole: capturedRecord.userRole,
      serviceProviderName: capturedRecord.isIndiaPost
        ? 'India Post (Separated — Not a Private Courier)'
        : capturedRecord.customProviderLabel || capturedRecord.serviceProvider.name,
      disputeType: capturedRecord.disputeType,
      shipmentMode: capturedRecord.shipmentMode,
      bookingDate: capturedRecord.bookingDate,
      eventDate: capturedRecord.eventDate,
      declaredValueInr: capturedRecord.declaredValueInr,
      freightPaidInr: capturedRecord.freightPaidInr,
      offlinePlaceholders: {
        complainantName: '[FILL OFFLINE]',
        fullPickupAndDeliveryAddresses: capturedRecord.offlineAddressPlaceholder,
        contactPhoneOrEmail: '[FILL OFFLINE]',
      },
      sanitizedNotes: capturedRecord.sanitizedNotes,
    },
    publicShareableSummary: {
      maskedTrackingReference: capturedRecord.maskedTrackingReference,
      bookingParty: capturedRecord.bookingParty,
      userRole: capturedRecord.userRole,
      serviceProviderName: capturedRecord.isIndiaPost
        ? 'India Post (Redirected)'
        : capturedRecord.customProviderLabel || capturedRecord.serviceProvider.name,
      disputeType: capturedRecord.disputeType,
      publicSafeLocality: capturedRecord.publicSafeLocality,
      fullAddressesExposed: false,
      addressAndPiiRedacted: capturedRecord.addressAndPiiRedacted,
      sanitizedNotes: capturedRecord.sanitizedNotes,
    },
    routeAndRemedies,
    evidenceChecklist: checklist,
    verifiedLinks,
  };
}

/**
 * Exports a courier dispute preparation summary as plain text.
 * Supports 'public_safe' (default — masks tracking ID and omits full address)
 * or 'local_private' (includes local tracking ref and offline address placeholders).
 */
export function exportCourierDisputeText(disputePackage = {}, { mode = 'public_safe' } = {}) {
  const pkg = disputePackage?.localPrivateDraft ? disputePackage : null;
  if (!pkg) {
    return 'COURIER DISPUTE PACKAGE NOT GENERATED — missing dispute payload.';
  }

  const isLocalPrivate = mode === 'local_private';
  const draft = pkg.localPrivateDraft;
  const pub = pkg.publicShareableSummary;
  const sv = pkg.sourceVersion;

  const lines = [
    isLocalPrivate
      ? 'PRIVATE COURIER DISPUTE PREPARATION DRAFT (LOCAL OFFLINE COPY)'
      : 'PRIVATE COURIER DISPUTE SUMMARY (PUBLIC-SAFE — FULL ADDRESSES REDACTED)',
    '======================================================================',
    `Source Version: ${sv.versionId} | Verified: ${sv.lastVerified}`,
    `Boundary Notice: ${pkg.notices.indiaPostSeparation}`,
    `Privacy Notice: ${pkg.notices.addressPrivacy}`,
    '',
    '1. SHIPMENT & PARTY DETAILS',
    `- Tracking Reference: ${isLocalPrivate ? draft.trackingReference : pub.maskedTrackingReference}`,
    `- Service Provider: ${draft.serviceProviderName}`,
    `- Booking Party: ${draft.bookingParty} | Role: ${draft.userRole}`,
    `- Dispute Type: ${draft.disputeType} | Mode: ${draft.shipmentMode}`,
    `- Locality (Public-Safe): ${pub.publicSafeLocality}`,
  ];

  if (isLocalPrivate) {
    lines.push(`- Full Address Handling: ${draft.offlinePlaceholders.fullPickupAndDeliveryAddresses}`);
  } else {
    lines.push('- Full Address Handling: Omitted from public summary (retained offline only)');
  }

  lines.push(
    '',
    '2. COMPLAINT ROUTE & CONSUMER REMEDIES',
    `- Primary Contract Holder: ${pkg.routeAndRemedies.primaryContractHolder}`,
    `- Focus: ${pkg.routeAndRemedies.disputeSpecificFocus}`,
    ...pkg.routeAndRemedies.routeSteps.map((step, i) => `  ${i + 1}. ${step}`),
    '',
    '3. EVIDENCE CHECKLIST PROGRESS',
    `- Mandatory Evidence Ready: ${pkg.evidenceChecklist.mandatoryCompleted}/${pkg.evidenceChecklist.mandatoryTotal}`,
    `- Total Applicable Items Completed: ${pkg.evidenceChecklist.completed}/${pkg.evidenceChecklist.total}`,
    '',
    '4. VERIFIED PROVIDER & OFFICIAL CONSUMER CHANNELS',
    ...pkg.verifiedLinks.map(
      (link) =>
        `- Step ${link.step}: ${link.title} (${link.officialUrl})${link.helpline ? ` | Helpline: ${link.helpline}` : ''}`
    )
  );

  if (pub.sanitizedNotes) {
    lines.push('', `Notes (Address & PII Sanitized): ${pub.sanitizedNotes}`);
  }

  return lines.join('\n');
}

/**
 * Returns a complete overview of the Issue #3329 guide, verified private providers,
 * official consumer channels, and India Post separation links.
 */
export function getCourierDisputeGuideOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3329_METADATA,
    sourceVersion: {
      ...SOURCE_VERSION_INFO,
      freshness: evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate),
    },
    notices: {
      indiaPostSeparation: INDIA_POST_SEPARATION_NOTICE,
      addressPrivacy: ADDRESS_PRIVACY_NON_PUBLICATION_NOTICE,
      noGuaranteeAndLiability: NO_GUARANTEE_AND_LIABILITY_CLAUSE_NOTICE,
    },
    privateCourierProviders: PRIVATE_COURIER_PROVIDERS.map((p) => ({
      ...p,
      freshness: evaluateSourceFreshness(p.lastVerified, referenceDate),
    })),
    officialConsumerChannels: OFFICIAL_CONSUMER_CHANNELS.map((c) => ({
      ...c,
      freshness: evaluateSourceFreshness(c.lastVerified, referenceDate),
    })),
    indiaPostSeparateChannels: INDIA_POST_SEPARATE_CHANNELS,
    evidenceChecklistCount: EVIDENCE_CHECKLIST_ITEMS.length,
    remedyPathwayCount: CONSUMER_REMEDY_PATHWAYS.length,
  };
}
