/**
 * Verified Municipal Water-Authority Channels for Public Drinking-Water Standpost Repairs (#3604).
 *
 * Anti-hallucination & provenance rules:
 * - Official sources, jurisdiction, and verification date are attached to every verified authority.
 * - Repair deadlines, statutory fees, and legal penalties are NEVER fabricated; where not verified
 *   from an official standpost repair circular, fields are explicitly labelled as unknown/unverified.
 * - An explicit 'unverified-other' fallback exists for municipalities without verified records.
 */

export const STANDPOST_ISSUE_TYPES = Object.freeze([
  {
    id: 'broken_tap',
    label: 'Broken or missing public tap',
    description: 'Tap handle snapped, spindle broken, valve jammed shut, or no water flow at a functional line.',
  },
  {
    id: 'leaking_standpost',
    label: 'Leaking standpost or continuous wastage',
    description: 'Continuous flow from faulty valve, cracked standpost riser pipe, or leaking joint/base.',
  },
  {
    id: 'inaccessible_point',
    label: 'Inaccessible community water point',
    description: 'Blocked approach, missing/damaged ramp, locked enclosure during hours, drainage flooding, or unreachable tap height.',
  },
]);

export const STANDPOST_ASSET_TYPES = Object.freeze([
  { id: 'public_standpost', label: 'Municipal public standpost' },
  { id: 'public_tap', label: 'Public drinking-water tap' },
  { id: 'community_handpump', label: 'Community handpump' },
  { id: 'water_kiosk', label: 'Public water kiosk / pyaau' },
  { id: 'other_public_point', label: 'Other public community water point' },
]);

export const REPAIR_MILESTONE_STAGES = Object.freeze([
  { id: 'submitted', order: 1, label: 'Report Logged', description: 'Public asset location & issue captured (no login).' },
  { id: 'acknowledged', order: 2, label: 'Authority Acknowledged', description: 'Official docket/reference number recorded from authority channel.' },
  { id: 'repair_visit', order: 3, label: 'Repair Visit Logged', description: 'Inspection or maintenance crew visit recorded.' },
  { id: 'resident_confirmed', order: 4, label: 'Resident Confirmed', description: 'Resident verified restored water flow and safe access.' },
  { id: 'reopened', order: 5, label: 'Reopened (Unresolved)', description: 'Resident reported issue persists after visit; follow-up needed.' },
]);

export const ACCESSIBILITY_BARRIERS = Object.freeze([
  { id: 'none', label: 'Not an accessibility barrier / N/A' },
  { id: 'blocked_approach', label: 'Blocked or obstructed approach path' },
  { id: 'missing_ramp_step', label: 'Steps or uneven ground without ramp' },
  { id: 'unreachable_height', label: 'Tap or valve unreachable from seated height' },
  { id: 'waterlogged_drainage', label: 'Standing wastewater / slippery drainage around post' },
  { id: 'locked_or_restricted', label: 'Gate or enclosure locked during public hours' },
]);

export const VERIFICATION_STALE_DAYS = 90;

export const VERIFIED_WATER_STANDPOST_AUTHORITIES = Object.freeze([
  {
    id: 'delhi-djb',
    name: 'Delhi Jal Board (DJB)',
    shortCode: 'DJB',
    managingAuthority: 'Delhi Jal Board, Govt. of NCT of Delhi',
    city: 'Delhi',
    state: 'Delhi',
    jurisdiction: 'NCT of Delhi (Municipal Water Supply)',
    verificationStatus: 'verified',
    officialSource: {
      name: 'Delhi Jal Board Citizen Charter & Grievance Contacts',
      url: 'https://delhijalboard.delhi.gov.in/water-supply-citizen-charter',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    },
    channels: [
      {
        type: 'helpline',
        name: 'DJB 24x7 Central Control Room',
        phone: '1916',
        url: 'https://delhijalboard.delhi.gov.in/contact-us',
        notes: 'Toll-free water breakdown, tap leakage, and standpost repair reporting helpline.',
      },
      {
        type: 'portal',
        name: 'DJB Grievance / Delhi PGMS Portal',
        phone: '1031',
        url: 'https://pgms.delhi.gov.in',
        notes: 'Submit public water-supply grievance without consumer K-No for public standposts.',
      },
    ],
    repairDeadlineDisclosure: 'Unknown / not published as a uniform standpost SLA in verified source; confirm docket timeline on 1916 or PGMS.',
    feeDisclosure: 'Unverified / public standpost repair complaints carry no citizen fee shown on official contact pages; confirm locally.',
    legalRequirementDisclosure: 'Unknown / unverified statutory penalty terms for public standpost maintenance.',
  },
  {
    id: 'bengaluru-bwssb',
    name: 'Bangalore Water Supply and Sewerage Board (BWSSB)',
    shortCode: 'BWSSB',
    managingAuthority: 'Bangalore Water Supply and Sewerage Board, Govt. of Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    jurisdiction: 'BBMP Limits, Bengaluru Urban',
    verificationStatus: 'verified',
    officialSource: {
      name: 'BWSSB Citizen Charter & Helpline',
      url: 'https://bwssb.karnataka.gov.in/citizen-charter',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    },
    channels: [
      {
        type: 'helpline',
        name: 'BWSSB 24x7 Call Centre',
        phone: '1916',
        url: 'https://bwssb.karnataka.gov.in/helpline',
        notes: 'Call 1916 or 080-22238888 to report public tap breakage or leaking standposts.',
      },
      {
        type: 'portal',
        name: 'Karnataka Integrated Public Grievance Redressal (IPGRS)',
        phone: '1902',
        url: 'https://ipgrs.karnataka.gov.in',
        notes: 'Official Karnataka state grievance portal for unresolved municipal water-point complaints.',
      },
    ],
    repairDeadlineDisclosure: 'Unknown / no verified standpost-specific repair deadline recorded; ask 1916 call centre for sub-division turnaround.',
    feeDisclosure: 'Unverified / no citizen repair fee listed on verified BWSSB helpline page.',
    legalRequirementDisclosure: 'Unknown / unverified legal escalation mandate beyond general IPGRS tracking.',
  },
  {
    id: 'chennai-cmwssb',
    name: 'Chennai Metropolitan Water Supply and Sewerage Board (CMWSSB)',
    shortCode: 'CMWSSB',
    managingAuthority: 'Chennai Metro Water, Govt. of Tamil Nadu',
    city: 'Chennai',
    state: 'Tamil Nadu',
    jurisdiction: 'Greater Chennai Corporation Area',
    verificationStatus: 'verified',
    officialSource: {
      name: 'CMWSSB Citizen Charter & Grievance Channels',
      url: 'https://cmwssb.tn.gov.in/citizen-charter',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    },
    channels: [
      {
        type: 'helpline',
        name: 'CMWSSB 24x7 Customer Care',
        phone: '044-45674567',
        url: 'https://cmwssb.tn.gov.in/contact-us',
        notes: 'Report damaged public street taps, leaking standposts, or area depot issues.',
      },
      {
        type: 'portal',
        name: 'CMWSSB Grievance Portal',
        phone: '1100',
        url: 'https://cmwssb.tn.gov.in/grievance',
        notes: 'Official online complaint registration; state escalation via Mudhalvar Mugavari (1100).',
      },
    ],
    repairDeadlineDisclosure: 'Unknown / standpost-specific repair turnaround is not verified; confirm via Area Office or 044-45674567.',
    feeDisclosure: 'Unverified / no fee listed on verified CMWSSB complaint portal.',
    legalRequirementDisclosure: 'Unknown / unverified statutory provisions.',
  },
  {
    id: 'mumbai-bmc',
    name: 'Brihanmumbai Municipal Corporation (BMC / MCGM) - Hydraulic Engineer Dept',
    shortCode: 'BMC',
    managingAuthority: 'Municipal Corporation of Greater Mumbai, Govt. of Maharashtra',
    city: 'Mumbai',
    state: 'Maharashtra',
    jurisdiction: 'Greater Mumbai Municipal Limits',
    verificationStatus: 'verified',
    officialSource: {
      name: 'BMC Citizen Charter & Hydraulic Complaints',
      url: 'https://portal.mcgm.gov.in/citizen-charter',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    },
    channels: [
      {
        type: 'helpline',
        name: 'BMC 24x7 Control Room',
        phone: '1916',
        url: 'https://portal.mcgm.gov.in/contact',
        notes: 'Report public standpost leakage, broken taps, or water wastage.',
      },
      {
        type: 'portal',
        name: 'BMC Citizen Complaints Portal',
        phone: '',
        url: 'https://portal.mcgm.gov.in/complaints',
        notes: 'Online municipal complaint filing; Maharashtra Aaple Sarkar portal available for escalation.',
      },
    ],
    repairDeadlineDisclosure: 'Unknown / standpost repair SLA is not verified in this registry; note docket number from 1916.',
    feeDisclosure: 'Unverified / no fee listed on verified BMC complaint portal.',
    legalRequirementDisclosure: 'Unknown / unverified legal requirements.',
  },
  {
    id: 'hyderabad-hmwssb',
    name: 'Hyderabad Metropolitan Water Supply and Sewerage Board (HMWSSB)',
    shortCode: 'HMWSSB',
    managingAuthority: 'Hyderabad Metropolitan Water Supply and Sewerage Board, Govt. of Telangana',
    city: 'Hyderabad',
    state: 'Telangana',
    jurisdiction: 'GHMC / HMWSSB Service Area, Telangana',
    verificationStatus: 'verified',
    officialSource: {
      name: 'HMWSSB Citizen Charter & Metro Customer Care',
      url: 'https://hyderabadwater.gov.in/citizen-charter',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
    },
    channels: [
      {
        type: 'helpline',
        name: 'HMWSSB Metro Customer Care',
        phone: '155313',
        url: 'https://hyderabadwater.gov.in/contact',
        notes: '24x7 helpline (155313 or 040-23442844) for public tap/standpost faults.',
      },
      {
        type: 'portal',
        name: 'HMWSSB Grievance Portal',
        phone: '1800-425-1553',
        url: 'https://hyderabadwater.gov.in/grievance',
        notes: 'Official complaint submission; Telangana Prajavani available for unresolved escalations.',
      },
    ],
    repairDeadlineDisclosure: 'Unknown / standpost-specific SLA not verified; confirm docket turnaround on 155313.',
    feeDisclosure: 'Unverified / no citizen repair fee listed on verified HMWSSB portal.',
    legalRequirementDisclosure: 'Unknown / unverified legal requirements.',
  },
]);

export const UNVERIFIED_AUTHORITY_ID = 'unverified-other';

export function buildUnknownAuthorityRecord(customJurisdiction = '') {
  const cleanName = typeof customJurisdiction === 'string' && customJurisdiction.trim()
    ? customJurisdiction.trim()
    : 'Unspecified Local Water Body';
  return {
    id: UNVERIFIED_AUTHORITY_ID,
    name: `${cleanName} (Unverified Jurisdiction)`,
    shortCode: 'UNVERIFIED',
    managingAuthority: 'Unknown — verify responsible Municipal Corporation, Gram Panchayat, or State PHED',
    city: cleanName,
    state: 'Unknown',
    jurisdiction: cleanName,
    verificationStatus: 'unverified',
    officialSource: {
      name: 'Unverified — no official local water-authority source stored for this jurisdiction',
      url: '',
      lastVerified: null,
      verifiedBy: null,
    },
    channels: [],
    repairDeadlineDisclosure: 'Unknown / unverified — never assume a repair deadline; confirm directly with your local municipal ward office or PHED.',
    feeDisclosure: 'Unknown / unverified — do not pay unverified informal fees; confirm with local water authority.',
    legalRequirementDisclosure: 'Unknown / unverified — check your state Municipal Act or Public Services Guarantee portal.',
  };
}
