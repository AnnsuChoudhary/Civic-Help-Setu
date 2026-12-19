/**
 * Locality-configurable data contracts and baseline profiles for
 * Municipal Bulk Waste Pickup Booking and Missed-Collection Follow-Up (#3595).
 *
 * Integrity rule:
 * - Local rules, booking channels, and fees are NEVER guessed.
 * - Any locality or field without a verified official municipal circular
 *   is explicitly marked as `unconfirmed` or `unavailable`.
 */

export const BULK_ITEM_CATEGORIES = Object.freeze([
  {
    id: 'furniture',
    label: 'Bulky Furniture & Mattresses',
    examples: 'Sofas, bed frames, wardrobes, tables, mattresses',
    safetyNote: 'Dismantle loose glass or protruding nails before staging on private property.',
  },
  {
    id: 'appliances',
    label: 'Large Household Appliances (White Goods)',
    examples: 'Refrigerators, washing machines, air conditioners, geysers',
    safetyNote: 'Do not vent refrigerant or crack compressor lines; municipal pickup or PRO channel may be required.',
  },
  {
    id: 'ewaste',
    label: 'Household Electronic Waste (E-Waste)',
    examples: 'Televisions, monitors, printers, UPS units, cables',
    safetyNote: 'Covered by E-Waste (Management) Rules; keep dry and separate from general bulky waste.',
  },
  {
    id: 'garden',
    label: 'Horticulture & Garden Trimmings',
    examples: 'Pruned branches, dry leaves, garden clippings',
    safetyNote: 'Separate from mixed household waste; never burn garden waste in the open.',
  },
  {
    id: 'construction_debris',
    label: 'Construction & Demolition (C&D) Renovation Debris',
    examples: 'Broken tiles, concrete rubble, bricks, plaster, bathroom fixtures',
    safetyNote: 'Usually requires a dedicated C&D debris collection request or authorised malba point, not regular bulk waste.',
  },
  {
    id: 'hazardous',
    label: 'Domestic Hazardous Waste',
    examples: 'Paint cans, solvents, batteries, fluorescent tubes, expired chemicals',
    safetyNote: 'Must be segregated as domestic hazardous waste under SWM Rules, 2016; rarely accepted in standard bulk pickup.',
  },
]);

export const STATUTORY_BASELINE = Object.freeze({
  title: 'Solid Waste Management Rules, 2016 (Baseline Generator Duties)',
  authority: 'Ministry of Housing and Urban Affairs (MoHUA), Government of India',
  sourceUrl: 'https://mohua.gov.in/',
  lastVerified: '2026-12-18',
  rules: Object.freeze([
    'Segregate household waste streams (including horticulture waste, construction & demolition debris, and domestic hazardous waste) as required by local municipal bye-laws.',
    'Never throw, burn, or deposit bulky waste on streets, footpaths, open public spaces, drains, or water bodies.',
    'Bulky waste pickup availability, slot booking methods, quantity limits, and user charges are set individually by each Urban Local Body (ULB) and cannot be assumed nationally.',
  ]),
});

export const FOOTPATH_AND_EMERGENCY_WARNING = Object.freeze({
  title: 'Do Not Leave Items on Footpaths or Emergency Access Routes',
  summary:
    'Never place bulky furniture, appliances, or renovation debris on pedestrian footpaths, tactile paving, stormwater drains, fire hydrants, building exits, or emergency vehicle lanes.',
  guidance: Object.freeze([
    'Keep bulky items inside your premises or boundary wall until the confirmed municipal collection window.',
    'Blocking footpaths creates severe hazards for wheelchair users, older adults, children, and people with visual disabilities.',
    'Obstructing narrow lanes or emergency access gates delays fire engines and ambulances and may invite municipal penalties.',
    'Blocking stormwater drains or catchpits can trigger localised flooding.',
  ]),
});

/**
 * Locality configurations.
 * Only verified official rules carry `serviceStatus: 'available'` and cited `sourceUrl`.
 * Real ULBs without verified bulky-waste rules in this repository are explicitly marked
 * `unconfirmed` with `null` charges and `null` instructions so nothing is ever guessed.
 */
export const LOCALITY_BULK_WASTE_CONFIGS = Object.freeze([
  {
    id: 'bengaluru-bbmp-unconfirmed',
    localityName: 'Bengaluru — BBMP Ward Jurisdiction',
    state: 'Karnataka',
    authorityName: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Solid Waste Management',
    serviceStatus: 'unconfirmed',
    isTemplate: false,
    sourceName: 'BBMP Official Portal (Doorstep bulky-pickup tariff not yet verified in guide)',
    sourceUrl: 'https://bbmp.gov.in/',
    lastVerified: '2026-12-18',
    bookingMethods: [],
    publishedCharges: null,
    collectionInstructions: null,
    missedPickupChannel: null,
    itemRules: {},
    unconfirmedReason:
      'Ward-level bulky household waste booking slots, eligible item caps, and notified user charges are not verified in this guide. Confirm directly with your BBMP ward SWM office before placing items outside.',
  },
  {
    id: 'delhi-mcd-unconfirmed',
    localityName: 'Delhi — MCD Municipal Zone',
    state: 'Delhi NCT',
    authorityName: 'Municipal Corporation of Delhi (MCD) — Sanitation / DEMS',
    serviceStatus: 'unconfirmed',
    isTemplate: false,
    sourceName: 'MCD Official Portal (Bulky waste pickup rules not yet verified in guide)',
    sourceUrl: 'https://mcdonline.nic.in/',
    lastVerified: '2026-12-18',
    bookingMethods: [],
    publishedCharges: null,
    collectionInstructions: null,
    missedPickupChannel: null,
    itemRules: {},
    unconfirmedReason:
      'Zone-specific bulky waste pickup booking rules and published fee schedules are not verified in this guide. Confirm with your MCD zonal sanitation office before setting items out.',
  },
  {
    id: 'non-notified-unavailable',
    localityName: 'Unverified / No Doorstep Bulk Service Configured',
    state: 'Unspecified Locality',
    authorityName: 'Local Municipal / Panchayat Solid Waste Office',
    serviceStatus: 'unavailable',
    isTemplate: false,
    sourceName: null,
    sourceUrl: null,
    lastVerified: null,
    bookingMethods: [],
    publishedCharges: null,
    collectionInstructions: null,
    missedPickupChannel: null,
    itemRules: {},
    unconfirmedReason:
      'Authorised municipal bulk waste doorstep collection is unavailable or unconfirmed for this locality. Do not leave bulky waste on footpaths or roadsides; ask your local municipal office about authorised collection yards or dry-waste centres.',
  },
  {
    id: 'illustrative-verified-template',
    localityName: 'Sample Verified Locality Template (Configure with Your ULB Circular)',
    state: 'Reference Template',
    authorityName: 'Authorised Municipal Solid Waste Department (Template)',
    serviceStatus: 'available',
    isTemplate: true,
    sourceName: 'MoHUA SWM Rules 2016 Baseline + Local ULB Circular Slot (Template)',
    sourceUrl: 'https://mohua.gov.in/',
    lastVerified: '2026-12-18',
    bookingMethods: [
      {
        channel: 'Official Municipal Portal / Grievance App',
        details: 'Submit bulky waste slot request using property/ward ID from your municipal notice.',
        url: 'https://mohua.gov.in/',
        verified: true,
      },
      {
        channel: 'Ward Sanitation Counter / Authorised Helpline',
        details: 'Request a printed or SMS booking reference number before staging items.',
        url: null,
        verified: true,
      },
    ],
    publishedCharges: {
      verified: false,
      summary: 'Template only — enter the exact published charge from your municipal circular (never guess fees).',
      tiers: [],
    },
    collectionInstructions: {
      stagingWindow: 'Place items inside property gate or designated collection bay only on the confirmed pickup morning.',
      preparation: 'Keep items dry, remove loose glass/nails, and bundle garden trimmings separately.',
      prohibitedPlacement: 'Never leave items on footpaths, tactile strips, storm drains, or emergency access lanes.',
    },
    missedPickupChannel: {
      slaHours: 48,
      instructions:
        'If pickup is missed past the confirmed window, log the booking reference and file a missed-collection follow-up on the official municipal grievance channel.',
    },
    itemRules: {
      furniture: {
        status: 'accepted',
        ruleText: 'Accepted when pre-booked under template rules; keep within ULB item count limit.',
        conditions: 'Confirm maximum pieces per trip with ward office.',
      },
      appliances: {
        status: 'restricted',
        ruleText: 'Restricted — verify whether ULB vehicle collects white goods or routes to authorised e-waste/PRO.',
        conditions: 'Must remain intact; do not dismantle refrigerant coils.',
      },
      ewaste: {
        status: 'restricted',
        ruleText: 'Restricted — route through ULB e-waste collection point or registered recycler.',
        conditions: 'Keep separate from furniture and wet waste.',
      },
      garden: {
        status: 'accepted',
        ruleText: 'Accepted when tied into manageable bundles and declared at booking.',
        conditions: 'Do not mix with soil, plastic bags, or rubble.',
      },
      construction_debris: {
        status: 'excluded',
        ruleText: 'Excluded from household bulk pickup — requires separate C&D (malba) booking.',
        conditions: 'Must not be mixed with household furniture or left on roadsides.',
      },
      hazardous: {
        status: 'excluded',
        ruleText: 'Excluded from bulk waste pickup — use designated domestic hazardous waste drop-off.',
        conditions: 'Keep sealed in original containers.',
      },
    },
    unconfirmedReason: null,
  },
]);
