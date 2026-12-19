/**
 * Verified Municipal & Authorised Carcass Removal Contacts, Safety Rules, and Categories (#3592).
 *
 * Integrity & Anti-Hallucination Rules:
 * - Only verified official URLs and control room helplines already verified in Civic-Help-Setu
 *   are marked `verificationStatus: 'verified'`.
 * - Response turnaround SLAs and municipal fee schedules are NEVER fabricated; where not
 *   published in the cited municipal source, disclosures explicitly say Unknown / Unverified.
 * - An explicit `unverified-other` fallback exists for municipalities not yet verified here.
 */

export const UNVERIFIED_AUTHORITY_ID = 'unverified-other';
export const VERIFICATION_STALE_DAYS = 90;

export const CARCASS_ANIMAL_CATEGORIES = Object.freeze([
  {
    id: 'small_companion_stray',
    label: 'Small Stray / Companion Animal (Dog, Cat)',
    equipmentHint: 'Standard municipal sanitation / veterinary pickup van',
    specialAdvisory:
      'Do not touch or move the body. Keep children and street or pet animals away from the spot.',
  },
  {
    id: 'large_livestock',
    label: 'Large Livestock / Bovine / Equine (Cow, Buffalo, Horse, Donkey, Goat)',
    equipmentHint: 'May require hydraulic carcass-lifting van or municipal cattle squad',
    specialAdvisory:
      'Large animals on roads create severe collision hazards. Do not attempt to drag the body; alert municipal control room and traffic helpline 112 if blocking traffic.',
  },
  {
    id: 'poultry_bird',
    label: 'Bird / Poultry',
    equipmentHint: 'Sanitation pickup; notify veterinary desk if multiple dead birds are seen',
    specialAdvisory:
      'Never pick up dead birds bare-handed. If multiple dead birds are found together, inform the State Animal Husbandry / Veterinary helpline (1962) as well.',
  },
  {
    id: 'wild_protected_species',
    label: 'Wild or Protected Species (Monkey, Snake, Peacock, Deer, etc.)',
    equipmentHint: 'Joint Municipal Sanitation & State Forest / Wildlife Range clearance',
    specialAdvisory:
      'Do not touch, handle, or bury protected wildlife yourself. Notify both the municipal control room and the State Forest / Wildlife division.',
  },
  {
    id: 'unknown_other',
    label: 'Unidentified / Other Animal',
    equipmentHint: 'Municipal sanitation inspection and safe removal unit',
    specialAdvisory:
      'Maintain a safe distance and describe only visible size/approximate category without approaching or moving the carcass.',
  },
]);

export const ROAD_SAFETY_RISK_LEVELS = Object.freeze([
  {
    id: 'active_traffic_obstruction',
    severity: 'critical',
    label: 'Blocking active traffic lane or highway',
    immediateGuidance:
      'Critical road hazard. Do NOT enter moving traffic to pull the carcass aside. Stand safely off the road and call Emergency 112 / Traffic Police alongside your municipal control room.',
  },
  {
    id: 'blind_curve_low_visibility',
    severity: 'high',
    label: 'Blind curve, flyover ramp, or poorly lit stretch',
    immediateGuidance:
      'High collision risk for two-wheelers and night traffic. Stay clear of the carriageway and flag the blind-spot risk immediately to municipal control room and 112.',
  },
  {
    id: 'school_hospital_market_zone',
    severity: 'high',
    label: 'Near school gate, hospital entrance, bus stop, or crowded market',
    immediateGuidance:
      'High pedestrian exposure. Keep children and passers-by at a distance without touching or covering the animal.',
  },
  {
    id: 'drain_water_contamination',
    severity: 'high',
    label: 'Inside or beside open drain, stormwater catchpit, or waterbody',
    immediateGuidance:
      'Do NOT try to pull the animal out of drains or water. Report water/drainage contamination risk immediately to municipal sanitation.',
  },
  {
    id: 'off_carriageway_verge',
    severity: 'moderate',
    label: 'Off carriageway (footpath edge, park corner, or open ground)',
    immediateGuidance:
      'Lower immediate vehicle impact, but biohazard risk remains. Keep pets and bystanders away until municipal pickup and disinfection.',
  },
]);

export const PUBLIC_SPACE_TYPES = Object.freeze([
  { id: 'public_road', label: 'Public road / main carriageway' },
  { id: 'footpath_verge', label: 'Footpath / roadside verge' },
  { id: 'market_transit_hub', label: 'Market area / bus stand / station approach' },
  { id: 'public_park_open_ground', label: 'Public park / civic open ground' },
  { id: 'drain_waterbody_edge', label: 'Open drain / culvert / public waterbody edge' },
]);

export const NON_CONTACT_HYGIENE_PRECAUTIONS = Object.freeze([
  {
    id: 'do_not_touch_or_move',
    title: 'Do NOT touch, lift, drag, or move the carcass',
    detail:
      'Never handle, bag, cover, bury, or burn a deceased animal yourself, even with household gloves, sticks, or cloth. Leave physical removal strictly to trained municipal or veterinary crews with PPE.',
  },
  {
    id: 'keep_safe_perimeter',
    title: 'Keep bystanders, children, and pets away',
    detail:
      'Prevent children, street dogs, and pets from approaching the carcass or sniffing/licking surrounding surfaces where bodily fluids may have spilled.',
  },
  {
    id: 'no_traffic_entry',
    title: 'Do NOT step into live traffic to shift the animal',
    detail:
      'If the carcass obstructs vehicles, stay on a safe footpath or verge and notify Emergency 112 / Traffic Police and the municipal control room instead of entering the carriageway.',
  },
  {
    id: 'no_drain_or_bin_disposal',
    title: 'Never push or dump carcasses into drains, waterbodies, or garbage bins',
    detail:
      'Under Solid Waste Management Rules, 2016 and municipal sanitation bye-laws, carcasses must be safely collected and disposed of at authorised rendering, burial, or incineration facilities—never in drains or bins.',
  },
  {
    id: 'accidental_exposure_wash',
    title: 'If accidental contact occurred before you saw this notice',
    detail:
      'Wash exposed skin immediately with soap and running water for at least 15 minutes, disinfect soiled footwear without bare-hand contact, and consult a government clinic for rabies/tetanus evaluation if fluids touched broken skin.',
  },
  {
    id: 'post_removal_sanitization',
    title: 'Request surface sweeping and disinfectant sprinkling on removal',
    detail:
      'When confirming removal with the municipal crew or docket desk, verify whether surface washing and lime/bleach disinfection were completed on the public spot.',
  },
]);

export const CARCASS_REQUEST_STAGES = Object.freeze([
  {
    id: 'submitted',
    order: 1,
    label: 'Request Logged',
    description: 'Approximate public location, animal category, and road-safety risk recorded (no login).',
  },
  {
    id: 'acknowledged',
    order: 2,
    label: 'Authority Acknowledged',
    description: 'Official municipal complaint/docket number and control room channel recorded.',
  },
  {
    id: 'removal_dispatched',
    order: 3,
    label: 'Removal Crew Dispatched',
    description: 'Authorised municipal sanitation/veterinary lifting unit assigned or en route.',
  },
  {
    id: 'removed_confirmed',
    order: 4,
    label: 'Removal Confirmed & Receipt Issued',
    description: 'Carcass removed, spot sanitization recorded, and formal Completion Receipt issued.',
  },
  {
    id: 'reopened',
    order: 5,
    label: 'Reopened (Not Removed / Needs Sanitization)',
    description: 'Carcass remains on site or spot sanitization is incomplete; follow-up escalation required.',
  },
]);

export const STATUTORY_SANITATION_BASELINE = Object.freeze({
  title: 'Public Sanitation & Safe Carcass Disposal Framework',
  authorities: 'Ministry of Housing and Urban Affairs (MoHUA) — Swachh Bharat Mission (Urban) & Solid Waste Management Rules, 2016',
  sourceUrl: 'https://swachhbharaturban.gov.in',
  secondaryUrl: 'https://mohua.gov.in/',
  lastVerified: '2026-11-16',
  points: Object.freeze([
    'Urban Local Bodies (ULBs) are responsible for safe collection, transport, and authorised disposal of unclaimed animal carcasses from public streets and spaces.',
    'Residents are never required to touch, move, or transport a deceased animal to receive municipal removal.',
    'Precise personal reporter addresses or phone numbers should never be exposed on public complaint feeds or shared completion receipts.',
  ]),
});

export const VERIFIED_CARCASS_REMOVAL_AUTHORITIES = Object.freeze([
  {
    id: 'delhi-mcd',
    name: 'Municipal Corporation of Delhi (MCD) — Sanitation & Veterinary Desk',
    shortCode: 'MCD',
    managingAuthority: 'Municipal Corporation of Delhi',
    city: 'Delhi',
    state: 'Delhi',
    jurisdiction: 'MCD Municipal Zones, NCT of Delhi',
    verificationStatus: 'verified',
    officialSource: {
      name: 'MCD Official Portal & Citizen Helpline',
      url: 'https://mcdonline.nic.in',
      lastVerified: '2026-11-05',
      verifiedBy: 'Civic Help Setu Municipal Services Registry',
    },
    channels: [
      {
        type: 'helpline',
        name: 'MCD Unified Citizen Helpline',
        phone: '155305',
        url: 'https://mcdonline.nic.in',
        notes: 'Report road/public-space animal carcass removal and sanitation complaints; request docket ID.',
      },
      {
        type: 'helpline',
        name: 'Swachhata Urban Sanitation Helpline',
        phone: '1969',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'National urban sanitation helpline routing to ULB control rooms.',
      },
      {
        type: 'emergency',
        name: 'Emergency Traffic Hazard Response (if blocking fast lane)',
        phone: '112',
        url: 'https://mcdonline.nic.in',
        notes: 'Use alongside municipal reporting when a large carcass blocks active traffic.',
      },
    ],
    slaDisclosure:
      'Unknown / not published as a uniform carcass-removal SLA in verified repository sources; confirm expected crew ETA on 155305.',
    feeDisclosure:
      'Unknown / unverified — public-road unclaimed carcass removal charges are governed by ULB bye-laws; verify via MCD portal before paying any fee.',
  },
  {
    id: 'mumbai-bmc',
    name: 'Brihanmumbai Municipal Corporation (BMC / MCGM) — Solid Waste & Disaster Control',
    shortCode: 'BMC',
    managingAuthority: 'Municipal Corporation of Greater Mumbai (MCGM)',
    city: 'Mumbai',
    state: 'Maharashtra',
    jurisdiction: 'Greater Mumbai Municipal Wards',
    verificationStatus: 'verified',
    officialSource: {
      name: 'MCGM Official Portal & Central Control Room',
      url: 'https://portal.mcgm.gov.in',
      lastVerified: '2026-11-05',
      verifiedBy: 'Civic Help Setu Municipal Services Registry',
    },
    channels: [
      {
        type: 'helpline',
        name: 'BMC Central Control Room',
        phone: '1916',
        url: 'https://portal.mcgm.gov.in',
        notes: '24x7 municipal control room for ward sanitation, road obstructions, and dead-animal removal.',
      },
      {
        type: 'helpline',
        name: 'Swachhata Urban Sanitation Helpline',
        phone: '1969',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'National MoHUA Swachhata sanitation escalation channel.',
      },
      {
        type: 'emergency',
        name: 'Emergency Traffic Hazard Response (if blocking fast lane)',
        phone: '112',
        url: 'https://portal.mcgm.gov.in',
        notes: 'Alert traffic police immediately if a carcass blocks arterial roads or highways.',
      },
    ],
    slaDisclosure:
      'Unknown / not published as a uniform carcass-removal SLA in verified repository sources; confirm ward dispatch ETA on 1916.',
    feeDisclosure:
      'Unknown / unverified — confirm any applicable ward bye-laws directly with BMC on 1916 or portal.mcgm.gov.in.',
  },
  {
    id: 'bengaluru-bbmp',
    name: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — SWM & Control Room',
    shortCode: 'BBMP',
    managingAuthority: 'Bruhat Bengaluru Mahanagara Palike',
    city: 'Bengaluru',
    state: 'Karnataka',
    jurisdiction: 'BBMP Ward Limits, Bengaluru Urban',
    verificationStatus: 'verified',
    officialSource: {
      name: 'BBMP Official Portal & Control Room',
      url: 'https://bbmp.gov.in',
      lastVerified: '2026-11-16',
      verifiedBy: 'Civic Help Setu Municipal Services Registry',
    },
    channels: [
      {
        type: 'helpline',
        name: 'BBMP Sahaya / Citizen Helpline',
        phone: '1533',
        url: 'https://bbmp.gov.in',
        notes: 'Ward sanitation, road-safety obstruction, and public-space carcass removal requests.',
      },
      {
        type: 'helpline',
        name: 'BBMP 24x7 Control Room',
        phone: '080-22660000',
        url: 'https://bbmp.gov.in',
        notes: '24x7 BBMP municipal control room for urgent road hazards and ward escalation.',
      },
      {
        type: 'helpline',
        name: 'Swachhata Urban Sanitation Helpline',
        phone: '1969',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'MoHUA urban sanitation helpline.',
      },
    ],
    slaDisclosure:
      'Unknown / not published as a uniform carcass-removal SLA in verified repository sources; confirm crew ETA on 1533.',
    feeDisclosure:
      'Unknown / unverified — verify applicable BBMP rules directly on bbmp.gov.in before paying any amount.',
  },
  {
    id: 'national-swachhata',
    name: 'Swachh Bharat Mission (Urban) — National Swachhata Helpline',
    shortCode: 'SBM-U',
    managingAuthority: 'Ministry of Housing and Urban Affairs (MoHUA), Govt. of India',
    city: 'All Urban Local Bodies (India)',
    state: 'National',
    jurisdiction: 'Participating Municipal Corporations & Municipalities across India',
    verificationStatus: 'verified',
    officialSource: {
      name: 'Swachh Bharat Mission (Urban) Portal',
      url: 'https://swachhbharaturban.gov.in',
      lastVerified: '2026-11-16',
      verifiedBy: 'Civic Help Setu Municipal Services Registry',
    },
    channels: [
      {
        type: 'helpline',
        name: 'National Swachhata Citizen Helpline',
        phone: '1969',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'Routes urban sanitation and public-space dead-animal removal complaints to your local ULB.',
      },
      {
        type: 'emergency',
        name: 'National Emergency / Highway Traffic Hazard',
        phone: '112',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'For active lane obstructions on highways or busy city roads.',
      },
    ],
    slaDisclosure:
      'Unknown / varies by Urban Local Body; request the ULB docket ID when routed via 1969.',
    feeDisclosure:
      'Unknown / varies by Urban Local Body bye-laws.',
  },
  {
    id: UNVERIFIED_AUTHORITY_ID,
    name: 'Other / Unverified Municipality or Panchayat',
    shortCode: 'OTHER',
    managingAuthority: 'Local Urban Body / Gram Panchayat (Not verified in this registry)',
    city: 'Unspecified',
    state: 'Unspecified',
    jurisdiction: 'Outside verified ULB registry entries',
    verificationStatus: 'unverified',
    officialSource: {
      name: 'No verified municipal carcass-removal circular recorded in this registry',
      url: '',
      lastVerified: '',
      verifiedBy: 'Unverified',
    },
    channels: [
      {
        type: 'helpline',
        name: 'National Swachhata Urban Helpline (for urban areas)',
        phone: '1969',
        url: 'https://swachhbharaturban.gov.in',
        notes: 'Can assist with routing to participating urban local bodies; verify your local .gov.in / .nic.in portal.',
      },
      {
        type: 'emergency',
        name: 'Emergency Response (if blocking active traffic)',
        phone: '112',
        url: '',
        notes: 'Contact traffic/emergency services immediately if the carcass blocks a live traffic lane.',
      },
    ],
    slaDisclosure:
      'Unknown / unverified — local removal turnaround times are not verified for this jurisdiction.',
    feeDisclosure:
      'Unknown / unverified — verify directly with your municipal body (.gov.in / .nic.in) before paying any charge.',
  },
]);
