/**
 * Versioned multi-state and 5-tier authoritative source catalog for the
 * Streetlight Failure Mapping and Repair Service-Level Monitor (#4294).
 *
 * Grounding & provenance policy:
 *  - Every URL is strictly HTTPS and points to an authoritative government portal
 *    already verified in Civic Help Setu.
 *  - `publicationDate` and `effectiveDate` are `null` wherever an exact circular
 *    date was not verified directly (never invented).
 *  - `officialRequirement`, `explanatoryTip`, `communityObservationNote`, and
 *    `maintainerNote` are separated explicitly so unofficial guidance or user
 *    observations are never presented as official rules.
 *  - Missing, partial, conflicting, and unsupported jurisdictions are modelled
 *    explicitly instead of falling back to another city's portal.
 */

import { STREETLIGHT_MONITOR_SCHEMA_VERSION } from '../constants/streetlightMonitor.js';

export const STREETLIGHT_CATALOG_VERSION = '2026.12.27';

export const STREETLIGHT_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Delhi',
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'West Bengal',
]);

export const STREETLIGHT_APPROVED_HOSTS = Object.freeze({
  'All-India / Central': Object.freeze([
    'mohua.gov.in',
    'powermin.gov.in',
    'morth.nic.in',
    'nhai.gov.in',
    'pgportal.gov.in',
    'rtionline.gov.in',
  ]),
  'Tamil Nadu': Object.freeze([
    'www.chennaicorporation.gov.in',
    'erp.chennaicorporation.gov.in',
    'chennaicorporation.gov.in',
  ]),
  Maharashtra: Object.freeze([
    'www.mcgm.gov.in',
    'portal.mcgm.gov.in',
  ]),
  Delhi: Object.freeze(['mcdonline.nic.in']),
  Karnataka: Object.freeze(['bbmp.gov.in', 'site.bbmp.gov.in']),
  'Uttar Pradesh': Object.freeze(['jansunwai.up.nic.in']),
  'West Bengal': Object.freeze(['www.kmcgov.in']),
});

export const STREETLIGHT_SOURCE_CATALOG = Object.freeze([
  {
    id: 'tn-source',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'TN',
    legacyTopic: 'Service level',
    legacyNext: 'tn-report',
    title: 'Greater Chennai Corporation (GCC) — Streetlight Complaints Directory',
    authorityLevel: 'municipal',
    category: 'service_level_charter',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'GCC complaints directory',
      issuingAuthority: 'Greater Chennai Corporation',
      jurisdiction: 'Chennai, Tamil Nadu',
      url: 'https://www.chennaicorporation.gov.in/gcc/complaints/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    dataCompleteness: 'partial',
    freshnessTier: 'repair_sla_circular',
    reviewIntervalDays: 30,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'flickering_or_dim',
      'accessibility_concern',
      'repair_verification',
    ],
    feeDisclosure: 'No complaint filing fee disclosed on directory page.',
    deadlineDisclosure: 'No single current repair time is verified here; confirm fault-specific SLA directly with GCC.',
    helpline: '1913',
    slaMinutes: null,
    officialRequirement:
      'Greater Chennai Corporation lists non-burning streetlights as a municipal complaint category. No single current repair SLA hours target is verified in this repository across fault types.',
    explanatoryTip:
      'Ask GCC which fault category (single pole vs feeder cable fault) and current service target apply when registering your observation.',
    communityObservationNote:
      'Resident reports of dark stretches or crossing hazards remain unverified observations until checked by GCC electrical staff.',
    maintainerNote:
      'Preserves baseline #4314 ID `tn-source`. Marked partial because fault-type repair hours are not published on the directory URL.',
    limitationNotice:
      'Does not cover state highways, NHAI corridors, or private/campus lighting inside Chennai.',
    missingFields: ['publicationDate', 'slaMinutes'],
    conflictingNotes: null,
  },
  {
    id: 'tn-report',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'TN',
    legacyTopic: 'Report',
    legacyNext: 'tn-status',
    title: 'Greater Chennai Corporation — Register Streetlight Complaint',
    authorityLevel: 'municipal',
    category: 'grievance_portal',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'Register Complaint (GCC PGRS)',
      issuingAuthority: 'Greater Chennai Corporation',
      jurisdiction: 'Chennai, Tamil Nadu',
      url: 'https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'flickering_or_dim',
      'accessibility_concern',
      'pole_or_wiring_hazard',
    ],
    feeDisclosure: 'No fee disclosed.',
    deadlineDisclosure: 'Complaint number issued on submission; SLA unverified here.',
    helpline: '1913',
    slaMinutes: null,
    officialRequirement:
      'The GCC online grievance form provides a complaint reference number upon submission for municipal ward lighting faults.',
    explanatoryTip:
      'Describe the outage and pedestrian accessibility impact factually. Provide exact location details directly on the GCC portal and keep your complaint number private.',
    communityObservationNote:
      'Opening this link leaves Civic Help Setu. No complaint is submitted by this application.',
    maintainerNote:
      'Preserves baseline #4314 ID `tn-report`. Publication date unavailable on transactional PGR endpoint.',
    limitationNotice:
      'Confirm road ownership before filing if the pole is on an arterial highway or railway land.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'tn-status',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'TN',
    legacyTopic: 'Follow-up',
    legacyNext: null,
    title: 'Greater Chennai Corporation — Public Grievance Redressal Status',
    authorityLevel: 'municipal',
    category: 'follow_up_tracking',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation',
    },
    source: {
      title: 'Public Grievance Redressal System (GCC)',
      issuingAuthority: 'Greater Chennai Corporation',
      jurisdiction: 'Chennai, Tamil Nadu',
      url: 'https://erp.chennaicorporation.gov.in/pgr/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'repeat_outage',
      'repair_verification',
      'escalation_or_rti',
    ],
    feeDisclosure: 'No fee disclosed.',
    deadlineDisclosure: 'Confirm escalation intervals directly with GCC.',
    helpline: '1913',
    slaMinutes: null,
    officialRequirement:
      'GCC provides online complaint status lookup and phone registration/follow-up on helpline 1913.',
    explanatoryTip:
      'Check status with your GCC complaint number, then verify lighting at night separately. If darkness returns, ask GCC how to reference the earlier ticket.',
    communityObservationNote:
      'A municipal status showing closed does not verify actual dusk-to-dawn lighting unless confirmed separately.',
    maintainerNote:
      'Preserves baseline #4314 ID `tn-status`.',
    limitationNotice:
      'Helpline availability and escalation rules should be confirmed on the live GCC portal.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'mh-source',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'MH',
    legacyTopic: 'Service level',
    legacyNext: 'mh-report',
    title: 'Brihanmumbai Municipal Corporation (BMC) — Sankalan Street Light FAQ',
    authorityLevel: 'municipal',
    category: 'service_level_charter',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'Sankalan FAQ · Street Light Department, questions 1–4',
      issuingAuthority: 'Brihanmumbai Municipal Corporation',
      jurisdiction: 'Mumbai, Maharashtra',
      url: 'https://www.mcgm.gov.in/irj/go/km/docs/documents/HomePage%20Data/FAQ/SANKALAN%20FAQ%20-ENGLISH%20COPY-%20MCGM%20MUMBAI.pdf#page=159',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'repair_sla_circular',
    reviewIntervalDays: 30,
    supportedIssueTypes: [
      'broken_streetlight',
      'repeat_outage',
      'repair_verification',
    ],
    feeDisclosure: 'No fee disclosed in FAQ reference.',
    deadlineDisclosure: '24-hour repair period stated for BMC streetlight pole complaints (Q1–Q4); confirm ownership and feeder exceptions directly.',
    helpline: '1916',
    slaMinutes: 1440,
    officialRequirement:
      'BMC Sankalan FAQ (Street Light Department, Q1–Q4, page 159) identifies the ward electrical sub-engineer for complaints and states a 24-hour repair period for streetlight poles.',
    explanatoryTip:
      'Confirm whether the pole is maintained by BMC or a utility/highway authority. Elapsed minutes use the receipt and repair times you record and do not establish legal liability.',
    communityObservationNote:
      'When this record is stale, disputed, or retired, Civic Help Setu hides the 24-hour reference and warns you to confirm current targets with BMC.',
    maintainerNote:
      'Preserves baseline #4314 ID `mh-source`. 24-hour target applies strictly to municipal streetlight pole repairs when source is fresh and approved.',
    limitationNotice:
      'Underground cable faults, BEST/discom supply failures, or highway/MMRDA stretches may follow different timelines.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'mh-report',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'MH',
    legacyTopic: 'Report',
    legacyNext: 'mh-status',
    title: 'Brihanmumbai Municipal Corporation — Complaint Handling Procedure (1916 / Portal)',
    authorityLevel: 'municipal',
    category: 'grievance_portal',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'General procedure for handling complaints · page 3',
      issuingAuthority: 'Brihanmumbai Municipal Corporation',
      jurisdiction: 'Mumbai, Maharashtra',
      url: 'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Disaster%20Management%20Department/RTI%20Manuals/Disaster_Management_Department_RTI_E04.pdf#page=3',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'portal_helpline',
    reviewIntervalDays: 30,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'flickering_or_dim',
      'accessibility_concern',
      'pole_or_wiring_hazard',
    ],
    feeDisclosure: 'No fee disclosed.',
    deadlineDisclosure: 'Confirm ward-level acknowledgement & repair window directly on BMC portal.',
    helpline: '1916',
    slaMinutes: null,
    officialRequirement:
      'BMC accepts civic complaints through helpline 1916 and the official municipal grievance portal, routed to the ward office.',
    explanatoryTip:
      'Ask for the ward electrical sub-engineer assignment and keep the receipt number and exact submission time privately.',
    communityObservationNote:
      'Call links are shown only when this record is fresh and approved.',
    maintainerNote:
      'Preserves baseline #4314 ID `mh-report`.',
    limitationNotice:
      'Does not verify which agency maintains suburban expressways, port roads, or railway overbridges.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'mh-status',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 2,
    legacyArea: 'MH',
    legacyTopic: 'Follow-up',
    legacyNext: null,
    title: 'MyBMC — Check Complaint Status & Ward Follow-Up',
    authorityLevel: 'municipal',
    category: 'follow_up_tracking',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation',
    },
    source: {
      title: 'MyBMC · Check status of complaint',
      issuingAuthority: 'Brihanmumbai Municipal Corporation',
      jurisdiction: 'Mumbai, Maharashtra',
      url: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'repeat_outage',
      'repair_verification',
      'escalation_or_rti',
    ],
    feeDisclosure: 'No fee disclosed.',
    deadlineDisclosure: 'Confirm escalation path directly with the BMC ward office.',
    helpline: '1916',
    slaMinutes: null,
    officialRequirement:
      'MyBMC describes checking a complaint status by complaint reference number or by ward and complaint date.',
    explanatoryTip:
      'Compare the official municipal update with your subsequent night-time observation. Request a fresh inspection if darkness returns.',
    communityObservationNote:
      'Repeat outages logged locally remain citizen observations until inspected by the ward electrical team.',
    maintainerNote:
      'Preserves baseline #4314 ID `mh-status`.',
    limitationNotice:
      'Civic Help Setu does not query MyBMC live.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'dl-mcd-portal',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Municipal Corporation of Delhi (MCD) — Civic & Lighting Portal (Multi-Agency Boundary)',
    authorityLevel: 'municipal',
    category: 'grievance_portal',
    jurisdiction: {
      scope: 'municipal',
      state: 'Delhi',
      district: 'Delhi',
      municipality: 'Municipal Corporation of Delhi (MCD)',
    },
    source: {
      title: 'Municipal Corporation of Delhi Portal',
      issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
      jurisdiction: 'Delhi (MCD Jurisdiction)',
      url: 'https://mcdonline.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-22',
    },
    verificationStatus: 'conflicting',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'repeat_outage',
      'accessibility_concern',
      'repair_verification',
    ],
    feeDisclosure: 'No filing fee confirmed; verify on portal.',
    deadlineDisclosure: 'SLA not verified here — road lighting in Delhi is split across MCD, PWD, NDMC, DDA, and NHAI.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'MCD handles streetlights on designated municipal roads, whereas PWD, NDMC, Delhi Cantonment Board, DDA, and NHAI maintain lights on their respective corridors.',
    explanatoryTip:
      'If a ticket is closed as outside MCD jurisdiction, ask for the written name of the road-owning agency before re-filing.',
    communityObservationNote:
      'Marked conflicting/overlapping because ward boundaries alone do not establish whether MCD or PWD/NDMC maintains a specific arterial stretch.',
    maintainerNote:
      'Verify exact road-ownership lists on official Delhi/MCD/PWD portals; never guess SLA timelines.',
    limitationNotice:
      'Arterial roads above specified widths often fall under PWD rather than MCD.',
    missingFields: ['publicationDate', 'slaMinutes', 'helpline'],
    conflictingNotes: 'Overlapping jurisdiction across MCD, PWD Delhi, NDMC, DDA, and NHAI.',
  },
  {
    id: 'ka-bbmp-portal',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Civic & Streetlight Portal',
    authorityLevel: 'municipal',
    category: 'grievance_portal',
    jurisdiction: {
      scope: 'municipal',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      municipality: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    },
    source: {
      title: 'BBMP Official Municipal Portal',
      issuingAuthority: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
      jurisdiction: 'Bengaluru, Karnataka',
      url: 'https://bbmp.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-22',
    },
    verificationStatus: 'partial',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'repeat_outage',
      'accessibility_concern',
    ],
    feeDisclosure: 'No filing fee confirmed; verify on portal.',
    deadlineDisclosure: 'Current repair SLA and ward electrical helpline are not verified in this catalog; check BBMP directly.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'BBMP is the municipal portal for local ward streetlight maintenance within Bengaluru city limits. Power supply distribution issues may involve BESCOM.',
    explanatoryTip:
      'Check whether the entire lane power supply is off (utility feeder) or only streetlight fixtures are dark before choosing the portal.',
    communityObservationNote:
      'Ward-level pole maps and contractor schedules are not imported here.',
    maintainerNote:
      'Marked partial pending verification of current BBMP electrical division SLA circular.',
    limitationNotice:
      'National highways, metro corridors, and gated/private layouts are outside standard BBMP streetlighting.',
    missingFields: ['publicationDate', 'slaMinutes', 'helpline'],
    conflictingNotes: null,
  },
  {
    id: 'wb-kmc-portal',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Kolkata Municipal Corporation (KMC) — Municipal Portal & Lighting Reference',
    authorityLevel: 'municipal',
    category: 'grievance_portal',
    jurisdiction: {
      scope: 'municipal',
      state: 'West Bengal',
      district: 'Kolkata',
      municipality: 'Kolkata Municipal Corporation',
    },
    source: {
      title: 'Kolkata Municipal Corporation Official Portal',
      issuingAuthority: 'Kolkata Municipal Corporation (KMC)',
      jurisdiction: 'Kolkata, West Bengal',
      url: 'https://www.kmcgov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-22',
    },
    verificationStatus: 'partial',
    dataCompleteness: 'partial',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'flickering_or_dim',
      'repeat_outage',
    ],
    feeDisclosure: 'No filing fee confirmed; verify on KMC portal.',
    deadlineDisclosure: 'Repair SLA and current ward electrical helpline unverified here; confirm on KMC portal.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'KMC administers municipal civic lighting services within Kolkata Municipal Corporation ward limits.',
    explanatoryTip:
      'Note your KMC borough/ward number and nearest landmark safely without sharing home addresses or phone numbers here.',
    communityObservationNote:
      'Resident observations logged locally do not notify KMC automatically.',
    maintainerNote:
      'Marked partial until a specific KMC Lighting Department citizen charter URL is verified.',
    limitationNotice:
      'Port Trust, railway bridges, and state/national highway stretches may belong to separate agencies.',
    missingFields: ['publicationDate', 'slaMinutes', 'helpline'],
    conflictingNotes: null,
  },
  {
    id: 'up-jansunwai-state',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Jan Sunwai UP — State Integrated Grievance Portal (State-Tier Escalation)',
    authorityLevel: 'state',
    category: 'state_escalation',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Jan Sunwai (IGRS) Uttar Pradesh Portal',
      issuingAuthority: 'Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh (State-wide)',
      url: 'https://jansunwai.up.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-22',
    },
    verificationStatus: 'partial',
    dataCompleteness: 'partial',
    freshnessTier: 'portal_helpline',
    reviewIntervalDays: 30,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'repeat_outage',
      'escalation_or_rti',
    ],
    feeDisclosure: 'No filing fee confirmed on state grievance portal.',
    deadlineDisclosure: 'Verify state portal resolution timelines directly on jansunwai.up.nic.in.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Official Uttar Pradesh integrated grievance portal routing unresolved civic and local body complaints to designated state/district/municipal officers.',
    explanatoryTip:
      'Use your local Nagar Nigam / Nagar Palika portal first when available, and keep your earlier complaint reference when escalating through state IGRS.',
    communityObservationNote:
      'Does not replace local ULB emergency lines for fallen poles or live wires.',
    maintainerNote:
      'Individual UP municipal corporation URLs are not enumerated in this catalog; marked partial.',
    limitationNotice:
      'Confirm the specific UP municipal body or PWD division on the portal before submitting.',
    missingFields: ['publicationDate', 'slaMinutes'],
    conflictingNotes: null,
  },
  {
    id: 'in-district-coordination',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'District Administration & Road Safety Coordination (Check Local District Portal)',
    authorityLevel: 'district',
    category: 'district_coordination',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'Jurisdiction-specific (not preloaded)',
      municipality: null,
    },
    source: {
      title: 'MoHUA — Urban Local Body & District Coordination Reference',
      issuingAuthority: 'District Collectorate / District Road Safety Committee (jurisdiction-specific)',
      jurisdiction: 'District-level (India)',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'missing',
    dataCompleteness: 'missing',
    freshnessTier: 'municipal_directory',
    reviewIntervalDays: 45,
    supportedIssueTypes: [
      'dark_stretch',
      'accessibility_concern',
      'repeat_outage',
      'escalation_or_rti',
    ],
    feeDisclosure: 'Not verified — check your district portal.',
    deadlineDisclosure: 'Not verified — district response rules vary by state.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'District authorities coordinate inter-municipal dark stretches, district highway junctions, and road safety blackspot audits across local bodies.',
    explanatoryTip:
      'Look up your specific District NIC portal to find the current District Collector / District Urban Development Agency contact.',
    communityObservationNote:
      'This entry is explicitly marked unavailable/missing for district-specific URLs so users never receive a guessed district contact.',
    maintainerNote:
      'Do not fabricate district emails, phone numbers, or NIC URLs.',
    limitationNotice:
      'Individual district portals and SLAs are unavailable in this dataset.',
    missingFields: ['district_portal_url', 'publicationDate', 'helpline'],
    conflictingNotes: null,
  },
  {
    id: 'in-nhai-highway',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'NHAI / MoRTH — National Highway & Arterial Corridor Lighting Responsibility',
    authorityLevel: 'central',
    category: 'highway_institutional',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Highways Authority of India (NHAI) Portal',
      issuingAuthority: 'National Highways Authority of India (NHAI) / MoRTH',
      jurisdiction: 'National Highways across India',
      url: 'https://nhai.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'partial',
    dataCompleteness: 'partial',
    freshnessTier: 'statutory_framework',
    reviewIntervalDays: 90,
    supportedIssueTypes: [
      'dark_stretch',
      'broken_streetlight',
      'accessibility_concern',
      'pole_or_wiring_hazard',
    ],
    feeDisclosure: 'Public highway reference portal.',
    deadlineDisclosure: 'Concessionaire / PIU repair SLAs vary by highway package and are not listed here.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Lighting on National Highways, toll plazas, and NHAI flyovers is typically maintained by the NHAI Project Implementation Unit (PIU) or concessionaire rather than the municipal ward office.',
    explanatoryTip:
      'Record the public highway milestone/kilometre marker and crossing name safely without stopping in traffic.',
    communityObservationNote:
      'Do not file National Highway lighting faults as municipal pole claims unless municipal ownership is confirmed.',
    maintainerNote:
      'Linked to verified NHAI domain already referenced in Civic Help Setu.',
    limitationNotice:
      'State highways fall under the respective State PWD / Road Development Corporation.',
    missingFields: ['publicationDate', 'slaMinutes'],
    conflictingNotes: null,
  },
  {
    id: 'in-mohua-urban',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Ministry of Housing and Urban Affairs (MoHUA) — Urban Streetlighting Policy',
    authorityLevel: 'central',
    category: 'statutory_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Housing and Urban Affairs (MoHUA)',
      issuingAuthority: 'Ministry of Housing and Urban Affairs, Government of India',
      jurisdiction: 'All India',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-24',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'statutory_framework',
    reviewIntervalDays: 90,
    supportedIssueTypes: [
      'dark_stretch',
      'accessibility_concern',
      'escalation_or_rti',
    ],
    feeDisclosure: 'No fee for public policy reference.',
    deadlineDisclosure: 'Policy framework only — local repair SLAs are governed by State/ULB rules.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'MoHUA sets national urban infrastructure and accessible public street guidelines; operational maintenance and ward repair SLAs remain the responsibility of State/UT governments and Urban Local Bodies.',
    explanatoryTip:
      'Cite MoHUA accessibility context alongside your municipality complaint when dark stretches affect crossings, tactile paths, or bus stops.',
    communityObservationNote:
      'Does not accept direct ward-level outage filings.',
    maintainerNote:
      'Preserves verified central MoHUA reference.',
    limitationNotice:
      'Individual municipal repair targets cannot be inferred from national policy portals.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'in-powermin-lighting',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Ministry of Power — Public Street Lighting & Energy Efficiency Framework',
    authorityLevel: 'central',
    category: 'highway_institutional',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Power, Government of India',
      issuingAuthority: 'Ministry of Power, Government of India',
      jurisdiction: 'All India',
      url: 'https://powermin.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-24',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'statutory_framework',
    reviewIntervalDays: 90,
    supportedIssueTypes: [
      'flickering_or_dim',
      'repeat_outage',
      'repair_verification',
    ],
    feeDisclosure: 'Public reference portal.',
    deadlineDisclosure: 'National framework only — contractor LED/ESCo repair SLAs must be verified locally.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Publishes national energy efficiency and public lighting guidance; actual ward luminaire contracts, feeder power, and fault restoration remain managed by the local body, ESCo, or electricity DISCOM.',
    explanatoryTip:
      'When multiple poles on one feeder fail simultaneously, ask whether the municipal streetlight section or local electricity distribution utility (DISCOM) owns the feeder fault.',
    communityObservationNote:
      'Cannot be used to look up local feeder outage status.',
    maintainerNote:
      'Verified central reference aligned with #5463.',
    limitationNotice:
      'Local DISCOM / ESCo repair terms vary by municipal contract.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'in-cpgrams-escalation',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS — Central Public Grievance Redress and Monitoring System',
    authorityLevel: 'central',
    category: 'state_escalation',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'CPGRAMS Official Portal',
      issuingAuthority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      jurisdiction: 'All India (Central & Linked Authorities)',
      url: 'https://pgportal.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'portal_helpline',
    reviewIntervalDays: 30,
    supportedIssueTypes: [
      'repeat_outage',
      'escalation_or_rti',
    ],
    feeDisclosure: 'No fee to lodge a grievance on pgportal.gov.in.',
    deadlineDisclosure: 'Verify current disposal timelines directly on pgportal.gov.in.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Official portal for central government grievances (such as NHAI, Railways, Central campuses) and linked state grievance transfers where eligible.',
    explanatoryTip:
      'Lodge routine municipal ward faults with your city ULB first; keep your municipal reference ID if escalating an unresolved multi-agency or central-road issue.',
    communityObservationNote:
      'Opening CPGRAMS leaves Civic Help Setu.',
    maintainerNote:
      'Verified central escalation destination.',
    limitationNotice:
      'Check agency eligibility on pgportal.gov.in before filing.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'in-rti-records',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'RTI Online — Public Streetlight Maintenance & Inspection Record Requests (Central)',
    authorityLevel: 'central',
    category: 'rti_records',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal (Central Public Authorities)',
      issuingAuthority: 'Department of Personnel and Training (DoPT)',
      jurisdiction: 'All India (Central Public Authorities)',
      url: 'https://rtionline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'verified',
    dataCompleteness: 'partial',
    freshnessTier: 'statutory_framework',
    reviewIntervalDays: 90,
    supportedIssueTypes: ['escalation_or_rti', 'repair_verification'],
    feeDisclosure: 'Confirm applicable statutory RTI fee and BPL exemption rules on rtionline.gov.in or State RTI rules.',
    deadlineDisclosure: 'Verify statutory RTI response rules directly on the official portal.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Accepts online RTI requests and first appeals only for listed Central Public Authorities. Municipal and state lighting maintenance records normally require the applicable State RTI portal or municipal Public Information Officer (PIO).',
    explanatoryTip:
      'Ask for objective records such as feeder maintenance contracts, SLA terms, or ward repair completion registers without exposing personal data.',
    communityObservationNote:
      'Do not use Central RTI Online for purely municipal corporations unless listed on the portal.',
    maintainerNote:
      'State RTI portal URLs differ across states and must be checked locally.',
    limitationNotice:
      'Covers Central Public Authorities only.',
    missingFields: ['publicationDate'],
    conflictingNotes: null,
  },
  {
    id: 'in-inst-facilities',
    schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Institutional, Campus, Railway & Private Layout Lighting (Facilities Operator)',
    authorityLevel: 'institutional',
    category: 'highway_institutional',
    jurisdiction: {
      scope: 'institutional',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'MoHUA Urban Infrastructure Reference (Jurisdiction Boundary)',
      issuingAuthority: 'Respective Institutional / Campus / Estate Facilities Operator',
      jurisdiction: 'Institutional / Non-Municipal Premises',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'unsupported',
    dataCompleteness: 'unsupported',
    freshnessTier: 'statutory_framework',
    reviewIntervalDays: 90,
    supportedIssueTypes: [
      'broken_streetlight',
      'dark_stretch',
      'accessibility_concern',
      'pole_or_wiring_hazard',
    ],
    feeDisclosure: 'Not applicable — depends on institutional operator.',
    deadlineDisclosure: 'No municipal SLA applies to private campuses, gated layouts, railway yards, or university grounds.',
    helpline: null,
    slaMinutes: null,
    officialRequirement:
      'Streetlights inside university campuses, railway stations, metro stations, industrial estates, ports, or private residential layouts are maintained by their facilities operator, not the municipal ward team.',
    explanatoryTip:
      'Confirm the building/estate engineering desk or railway/metro station manager before logging a municipal complaint.',
    communityObservationNote:
      'Marked unsupported for municipal portal filing so users are not misdirected to city portals.',
    maintainerNote:
      'Intentional unsupported boundary record per #4294 requirement.',
    limitationNotice:
      'No institutional contact directory is maintained here.',
    missingFields: ['institutional_operator_url', 'publicationDate'],
    conflictingNotes: null,
  },
]);
