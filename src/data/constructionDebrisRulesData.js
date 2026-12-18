/**
 * Verified Municipal Construction & Demolition (C&D) Waste Rules & Evidence-Gated Directory
 * Issue #3618: Municipal Construction Debris Collection Rules and Authorised Drop-Off Finder
 *
 * Anti-fabrication policy:
 * - Only cite statutory rules from MoEFCC Construction & Demolition Waste Management Rules, 2016 (G.S.R. 317(E)).
 * - Never invent municipal fees, pickup deadlines, helpline numbers, or drop-off facility addresses.
 * - Any local parameter not backed by a verified official (.gov.in / .nic.in) source MUST remain null/unknown.
 */

export const DATASET_METADATA = Object.freeze({
  issueNumber: 3618,
  rulesetId: 'cd-waste-rules-2016-v1',
  statutoryBaseline: 'Construction and Demolition Waste Management Rules, 2016 (MoEFCC G.S.R. 317(E))',
  officialSourceName: 'Central Pollution Control Board (CPCB) / MoEFCC',
  officialSourceUrl: 'https://cpcb.nic.in/',
  lastVerified: '2026-12-18',
});

export const UNKNOWN_FIELD_LABEL = 'Unknown — verify on official ULB notice';

export const WASTE_STREAMS = Object.freeze([
  {
    id: 'concrete',
    label: 'Concrete & Cement Blocks',
    guidance: 'Keep free of plastic, wood, and household wet waste so authorised recyclers can crush into aggregate.',
    sourceCitation: 'Rule 4(2), C&D Waste Management Rules, 2016',
  },
  {
    id: 'soil-sand',
    label: 'Soil, Sand & Excavated Earth',
    guidance: 'Store separately within site boundaries; prevent runoff into storm drains or footpaths.',
    sourceCitation: 'Rule 4(1)–(2), C&D Waste Management Rules, 2016',
  },
  {
    id: 'bricks-masonry',
    label: 'Bricks, Mortar & Ceramic Tiles',
    guidance: 'Stack away from carriageways and deposit only at ULB-designated C&D points or approved haulers.',
    sourceCitation: 'Rule 4(2), C&D Waste Management Rules, 2016',
  },
  {
    id: 'steel-wood-plastic',
    label: 'Steel, Wood, Metals & Plastics',
    guidance: 'Segregate reusable scrap separately from inert masonry; do not burn wood or plastic debris.',
    sourceCitation: 'Rule 4(2), C&D Waste Management Rules, 2016',
  },
]);

export const NATIONAL_BASELINE_RULES = Object.freeze({
  segregation: [
    'Segregate construction and demolition waste into four core streams: (1) concrete, (2) soil/sand, (3) bricks and mortar, and (4) steel, wood, and plastics.',
    'Do not mix C&D debris with wet kitchen waste, dry municipal household waste, or hazardous paints/asbestos.',
  ],
  storage: [
    'Keep debris strictly inside your plot or site boundary; never dump on footpaths, carriageways, open plots, waterbodies, or storm drains.',
    'Cover loose sand, cement, and fine debris to control dust dispersion as required by local pollution/municipal directives.',
  ],
  pickupAndDropOff: [
    'Small / household generators (below 20 tonnes/day and below 300 tonnes/project in a month) must deposit segregated waste at municipal collection centres or hand over to ULB-authorised collection services.',
    'Bulk generators (>20 tonnes/day or >300 tonnes/project in a month) must obtain local authority approval for a Waste Management Plan before starting demolition or construction.',
  ],
  receiptGuidance: [
    'Always obtain a dated acknowledgement slip, collection challan, or weighbridge receipt showing waste category, approximate quantity/weight, vehicle/hauler reference, and receiving facility name.',
    'Keep receipts for municipal inspection, building completion/occupancy checks, or if debris is wrongly attributed to your site.',
  ],
  complaintGuidance: [
    'Report illegal roadside dumping, drain blockage, or refusal of authorised collection through your Urban Local Body (ULB) official grievance portal or Swachhata/state municipal helpline.',
    'Attach only non-personal location landmarks, date/time observed, waste stream description, and masked receipt/reference numbers when filing.',
  ],
  bulkDailyThresholdTonnes: 20,
  bulkMonthlyProjectThresholdTonnes: 300,
  sourceName: 'Ministry of Environment, Forest and Climate Change (MoEFCC) — G.S.R. 317(E)',
  sourceUrl: 'https://cpcb.nic.in/',
  lastVerified: '2026-12-18',
});

/**
 * Curated jurisdiction registry.
 * Notice: Where local fees, deadlines, contacts, or verified facility lists have not been published
 * in machine-verifiable form here, they are explicitly null and flagged as missing/unknown rather than invented.
 */
export const VERIFIED_JURISDICTIONS = Object.freeze([
  {
    id: 'national-baseline',
    name: 'All India — National Statutory Baseline (MoEFCC / CPCB)',
    state: 'All States & UTs',
    authorityName: 'Central Pollution Control Board (CPCB) & Local Urban Local Body (ULB)',
    coverageStatus: 'baseline_only',
    missingInformationFlags: [
      'Municipal tipping/pickup user charges vary by city and are not published as a single national rate.',
      'Local collection booking deadlines, helpline numbers, and ward drop-off sites must be confirmed on your municipality’s official .gov.in / .nic.in portal.',
    ],
    sourceName: 'CPCB C&D Waste Management Portal',
    sourceUrl: 'https://cpcb.nic.in/',
    lastVerified: '2026-12-18',
    localRulesSummary:
      'Applies nationwide under C&D Waste Management Rules, 2016. Check your city corporation or municipality for notified collection centres and user fees.',
    feeSchedule: null,
    pickupDeadline: null,
    officialContact: null,
    grievanceChannel: 'Respective Municipal Corporation Official Portal / CPGRAMS (https://pgportal.gov.in/)',
  },
  {
    id: 'bengaluru-bbmp',
    name: 'Bengaluru — Bruhat Bengaluru Mahanagara Palike (BBMP)',
    state: 'Karnataka',
    authorityName: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Solid Waste Management',
    coverageStatus: 'partial_missing_facilities',
    missingInformationFlags: [
      'Current ward-wise authorised C&D drop-off site coordinates and active empanelled hauler list are not verified in this local snapshot.',
      'Exact municipal pickup user charges and booking turnaround deadlines are marked unknown until confirmed from current BBMP SWM notifications.',
    ],
    sourceName: 'Bruhat Bengaluru Mahanagara Palike Official Portal',
    sourceUrl: 'https://bbmp.gov.in/',
    lastVerified: '2026-12-18',
    localRulesSummary:
      'BBMP enforces segregated C&D waste handling inside premises without obstructing roads or stormwater drains, aligned with C&D Rules 2016.',
    feeSchedule: null,
    pickupDeadline: null,
    officialContact: null,
    grievanceChannel: 'BBMP Official Portal / Sahaya Grievance Channel (verify active link on bbmp.gov.in)',
  },
  {
    id: 'delhi-mcd',
    name: 'Delhi — Municipal Corporation of Delhi (MCD)',
    state: 'Delhi (NCT)',
    authorityName: 'Municipal Corporation of Delhi (MCD) / DPCC',
    coverageStatus: 'partial_missing_facilities',
    missingInformationFlags: [
      'Specific C&D processing plant intake slots, per-tonne tipping fees, and ward malba collection centre addresses require confirmation on the current MCD circular.',
      'Dedicated pickup booking SLA deadline and ward helpline numbers are not verified in this dataset.',
    ],
    sourceName: 'Municipal Corporation of Delhi Official Portal',
    sourceUrl: 'https://mcdonline.nic.in/',
    lastVerified: '2026-12-18',
    localRulesSummary:
      'Generators in MCD limits must store C&D debris (malba) within premises, cover dust-prone material, and route waste only through MCD-notified sites or authorised recyclers.',
    feeSchedule: null,
    pickupDeadline: null,
    officialContact: null,
    grievanceChannel: 'MCD Official Portal / Green Delhi / 311 App (verify active portal on mcdonline.nic.in)',
  },
  {
    id: 'pune-pmc',
    name: 'Pune — Pune Municipal Corporation (PMC)',
    state: 'Maharashtra',
    authorityName: 'Pune Municipal Corporation (PMC) — Solid Waste Management Department',
    coverageStatus: 'partial_missing_facilities',
    missingInformationFlags: [
      'Ward-level C&D collection vehicle fees, booking turnaround deadlines, and current authorised drop-off site capacities are unverified in this offline bundle.',
    ],
    sourceName: 'Pune Municipal Corporation Official Portal',
    sourceUrl: 'https://pmc.gov.in/',
    lastVerified: '2026-12-18',
    localRulesSummary:
      'PMC requires segregated construction debris to be kept off public footpaths and drains and routed only through PMC-authorised collection or processing channels.',
    feeSchedule: null,
    pickupDeadline: null,
    officialContact: null,
    grievanceChannel: 'PMC Grievance Portal (verify current link on pmc.gov.in)',
  },
  {
    id: 'unlisted-ulb',
    name: 'Other Municipality / Town Panchayat (Local Data Not Yet Verified)',
    state: 'Not specified',
    authorityName: 'Local Municipal Council / Nagar Panchayat / Gram Panchayat',
    coverageStatus: 'missing_local_data',
    missingInformationFlags: [
      'No verified local municipal rules, fees, pickup deadlines, contacts, or authorised C&D drop-off facilities are available for this jurisdiction.',
      'Do not rely on unverified private dumpers; confirm authorised disposal sites directly with your local municipal office or State Pollution Control Board.',
    ],
    sourceName: 'National Portal of India — Local Governance Directory',
    sourceUrl: 'https://www.india.gov.in/',
    lastVerified: '2026-12-18',
    localRulesSummary:
      'Only the national C&D Waste Management Rules, 2016 baseline applies automatically. Local drop-off locations and user charges are unknown.',
    feeSchedule: null,
    pickupDeadline: null,
    officialContact: null,
    grievanceChannel: null,
  },
]);

/**
 * Curated authorised facility registry.
 * Starts empty by default unless backed by explicit per-facility official ULB/SPCB evidence
 * (evidenceRef + authorisingBody + .gov.in/.nic.in sourceUrl + verifiedAt) so we never fabricate
 * local drop-off addresses, fees, or phone numbers.
 */
export const AUTHORISED_FACILITIES = Object.freeze([]);

export const RECEIPT_CHECKLIST_ITEMS = Object.freeze([
  { id: 'rec-date', label: 'Date and time of handover or drop-off', required: true },
  { id: 'rec-facility', label: 'Authorised facility or municipal collection vehicle ID', required: true },
  { id: 'rec-stream', label: 'Waste stream(s) handed over (concrete, soil, bricks, mixed)', required: true },
  { id: 'rec-quantity', label: 'Approximate tonnage, trips, or weighbridge net weight', required: true },
  { id: 'rec-challan', label: 'Receipt / challan / grievance reference number (masked if needed)', required: false },
]);
