/**
 * Versioned, multi-state catalog of authoritative public sources for the
 * Public Hospital Essential Medicine Stock-Out Reporting and Substitution
 * Guidance Directory (#4302).
 *
 * Provenance & no-fabrication policy:
 *  - Every non-null URL points strictly to an authoritative Indian government
 *    (.gov.in / .nic.in) portal already verified in Civic Help Setu.
 *  - `publicationDate` and `effectiveDate` remain `null` wherever not confirmed
 *    on an official header. No statutory deadlines, local-purchase monetary
 *    ceilings, or district officer phone numbers are fabricated.
 *  - Official requirements (`officialRequirement`), resident tips (`explanatoryTip`),
 *    unverified community patterns (`communityObservation`), maintainer notes
 *    (`maintainerNote`), and scope limits (`limitationNotice`) are kept strictly distinct.
 *  - Unavailable district/institutional contacts are flagged explicitly (`missing`
 *    or `conflicting`, `url: null`) rather than guessed.
 */

import { MEDICINE_STOCKOUT_SCHEMA_VERSION } from '../constants/medicineStockoutDirectory.js';

export const MEDICINE_STOCKOUT_CATALOG_VERSION = '2026.12.1';

export const MEDICINE_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Delhi',
  'Kerala',
  'Maharashtra',
  'Odisha',
  'Rajasthan',
  'Tamil Nadu',
  'Uttar Pradesh',
  'West Bengal',
]);

export const MEDICINE_STOCKOUT_SOURCE_CATALOG = Object.freeze([
  {
    id: 'HMS-IN-NLEM-001',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHFW / CDSCO National List of Essential Medicines (NLEM)',
    authorityLevel: 'central',
    category: 'essential_medicine_policy',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Central Drugs Standard Control Organisation (CDSCO) / MoHFW NLEM',
      issuingAuthority: 'Ministry of Health & Family Welfare / CDSCO, Govt. of India',
      jurisdiction: 'All India · National Essential Medicine Benchmark',
      url: 'https://cdsco.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_policy',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'outside_facility_tier_formulary',
      'offered_unprescribed_substitution',
    ],
    officialRequirement:
      'NLEM establishes the national priority benchmark of essential medicines categorized by Primary, Secondary, and Tertiary care levels, while state and institutional formularies define facility-level dispensing lists.',
    explanatoryTip:
      'Use NLEM and your State EDL to verify whether a prescribed generic salt is classified for primary care or requires secondary/tertiary hospital supply.',
    communityObservation:
      'Unverified patient feedback notes that counter staff sometimes cite "not in stock" when a drug is only indented at higher-tier hospitals; confirm the posted EDL board.',
    maintainerNote:
      'Verified HTTPS .gov.in portal; companion MoHFW landing is https://mohfw.gov.in. Publication date left null until direct header capture.',
    limitationNotice:
      'Appearance on NLEM does NOT guarantee stock at every clinic tier or allow non-clinicians to substitute medicines.',
    nextRecordId: 'HMS-IN-FDSI-002',
  },
  {
    id: 'HMS-IN-FDSI-002',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'NHM Free Drugs Service Initiative (FDSI) & JSSK Entitlement',
    authorityLevel: 'central',
    category: 'vertical_disease_programme',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Health Mission — Free Drugs Service Initiative & JSSK',
      issuingAuthority: 'National Health Mission (NHM), MoHFW, Govt. of India',
      jurisdiction: 'All India · Public Health Facilities participating under NHM',
      url: 'https://nhm.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_policy',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'vertical_programme_counter_redirect',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'NHM FDSI supports states in supplying free essential generic medicines across public health facilities, and JSSK establishes zero-out-of-pocket essential drugs and consumables for pregnant women (up to 42 days post-delivery) and sick infants up to 1 year at public health institutions.',
    explanatoryTip:
      'If visiting for antenatal, delivery, postnatal, or sick-infant care, ask specifically at the JSSK / maternity supply desk in addition to the general OPD pharmacy.',
    communityObservation: null,
    maintainerNote:
      'Verified HTTPS portal on nhm.gov.in. State implementation and local-purchase procedures vary by State Health Mission.',
    limitationNotice:
      'National NHM framework does not manage individual hospital pharmacy counters or guarantee immediate shelf availability.',
    nextRecordId: 'HMS-IN-DVDM-003',
  },
  {
    id: 'HMS-IN-DVDM-003',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHFW / CDAC Drugs & Vaccine Distribution Management System (DVDMS)',
    authorityLevel: 'central',
    category: 'supply_chain_procurement',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'MoHFW / CDAC DVDMS (e-Aushadhi Supply-Chain Platform)',
      issuingAuthority: 'Ministry of Health & Family Welfare / CDAC, Govt. of India',
      jurisdiction: 'All India · Participating State & District Drug Warehouses',
      url: 'https://dvdms.mohfw.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'supply_chain_or_batch_quarantine',
    ],
    officialRequirement:
      'DVDMS / e-Aushadhi tracks public procurement, quality testing, warehouse indents, and facility drug inventory for participating state medical corporations and public hospitals.',
    explanatoryTip:
      'When reporting recurring stock-outs, record the exact generic salt, strength, dosage form, and date so hospital store or district warehouse officers can verify indent and batch status.',
    communityObservation: null,
    maintainerNote:
      'Verified HTTPS .gov.in domain; individual hospital live shelf counts are not publicly exposed through Civic Help Setu.',
    limitationNotice:
      'Does not accept direct patient grievances; use Hospital GRO, State MSC/Health helpline, or CPGRAMS for complaints.',
  },
  {
    id: 'HMS-IN-VERT-004',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Vertical Disease Programme Counters (NTEP TB & NACO ART)',
    authorityLevel: 'central',
    category: 'vertical_disease_programme',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Central TB Division (NTEP) & National AIDS Control Organisation (NACO)',
      issuingAuthority: 'Ministry of Health & Family Welfare, Govt. of India',
      jurisdiction: 'All India · Designated DOTS / NTEP & ART / Link-ART Centres',
      url: 'https://tbcindia.mohfw.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'vertical_programme_counter_redirect',
      'formulary_counter_stockout',
      'offered_unprescribed_substitution',
    ],
    officialRequirement:
      'Free anti-TB regimens under NTEP (helpline 1800-11-6666) and antiretroviral medicines under NACO (https://naco.gov.in, helpline 1097) are stocked and dispensed through designated TB/DOTS and ART/Link-ART centres rather than general OPD counters.',
    explanatoryTip:
      'Never interrupt TB or ART therapy or swap regimens without consulting the designated programme Medical Officer; verify the dedicated clinic window first.',
    communityObservation: null,
    maintainerNote:
      'Verified central programme portals (tbcindia.mohfw.gov.in and naco.gov.in). AB-PMJAY inpatient packages (https://pmjay.gov.in, helpline 14555) apply to inpatient admissions only, not standalone OPD scripts.',
    limitationNotice:
      'Requires vertical programme registration (Nikshay / ART card) at designated centres; general OPD counter staff cannot override regimen protocols.',
  },
  {
    id: 'HMS-IN-JAN-005',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'PMBJP Jan Aushadhi Kendra Boundary vs Free Hospital Dispensary',
    authorityLevel: 'central',
    category: 'jan_aushadhi_interface',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Pharmaceuticals & Medical Devices Bureau of India (PMBJP Jan Aushadhi)',
      issuingAuthority: 'Department of Pharmaceuticals, Ministry of Chemicals & Fertilizers, Govt. of India',
      jurisdiction: 'All India · Subsidized Generic Retail Stores (including hospital campuses)',
      url: 'https://janaushadhi.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'directed_outside_purchase_without_na',
      'offered_unprescribed_substitution',
    ],
    officialRequirement:
      'Jan Aushadhi Kendras supply quality-tested generic medicines at notified subsidized prices under PMBJP; they are paid retail counters distinct from the free government-hospital dispensary unless a hospital issues an authorized local-purchase / replacement slip.',
    explanatoryTip:
      'If told to purchase at a campus Jan Aushadhi store because the free hospital counter is out of stock, ask for a dated "NA" endorsement first and verify with your doctor that the generic salt, strength, and release form match your prescription.',
    communityObservation:
      'Unverified reports occasionally mention patients mistaking paid hospital-campus Jan Aushadhi or Fair Price shops for the free State EDL dispensary.',
    maintainerNote:
      'Marked partial because hospital-to-Jan-Aushadhi local-purchase reimbursement rules vary by state and hospital.',
    limitationNotice:
      'Jan Aushadhi pricing does not replace free State EDL entitlement, and retail staff must not alter prescribed active ingredients or strengths.',
  },
  {
    id: 'HMS-IN-CPGR-006',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS Central & State Public Grievance Escalation Scope',
    authorityLevel: 'central',
    category: 'grievance_escalation_channel',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Centralised Public Grievance Redress and Monitoring System (CPGRAMS)',
      issuingAuthority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
      jurisdiction: 'All India · Central Hospitals directly; State forwarding where configured',
      url: 'https://pgportal.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
      'supply_chain_or_batch_quarantine',
    ],
    officialRequirement:
      'CPGRAMS handles grievances for Central Government ministries and autonomous central hospitals directly and routes state-subject matters to participating state grievance cells where linked.',
    explanatoryTip:
      'Use Hospital GRO and your State Health Helpline / State Grievance Portal first for state/district hospitals; keep any CPGRAMS docket number privately.',
    communityObservation: null,
    maintainerNote:
      'Marked partial because state hospital grievances routed to CPGRAMS are forwarded back to state health departments rather than resolved directly by DARPG.',
    limitationNotice:
      'Administrative escalation channel only; never use CPGRAMS as a substitute for urgent medical care or prescriber review.',
  },
  {
    id: 'HMS-IN-RTI-007',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Central RTI Online Scope Boundary for State & Municipal Hospitals',
    authorityLevel: 'central',
    category: 'grievance_escalation_channel',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal (Central Government Public Authorities Only)',
      issuingAuthority: 'Department of Personnel & Training (DoPT), Govt. of India',
      jurisdiction: 'All India · Central Ministries & Central Autonomous Hospitals Only',
      url: 'https://rtionline.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: ['supply_chain_or_batch_quarantine'],
    officialRequirement:
      'Central RTI Online covers Central Government public authorities (such as MoHFW and central autonomous institutions) and does NOT accept applications for state government hospitals, district CMOs, or municipal corporations.',
    explanatoryTip:
      'For state/district hospital indent or stock records, use your State Health Department or State RTI channel rather than Central RTI Online.',
    communityObservation: null,
    maintainerNote:
      'Intentionally flagged unsupported for state/municipal hospital queries so users are not misdirected.',
    limitationNotice:
      'Applies only to central public authorities; not an emergency or rapid stock-out replenishment route.',
  },
  {
    id: 'HMS-DL-DGHS-008',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi DGHS / CPA Free Essential Drugs & PGMS Grievance Channel',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Directorate General of Health Services (DGHS Delhi) & Delhi PGMS',
      issuingAuthority: 'Department of Health & Family Welfare / Central Procurement Agency, Govt. of NCT of Delhi',
      jurisdiction: 'Delhi · GNCTD Hospitals, Polyclinics & Mohalla Clinics',
      url: 'https://health.delhi.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
      'outside_facility_tier_formulary',
    ],
    officialRequirement:
      'Delhi Government hospitals, polyclinics, and Mohalla Clinics follow the Delhi Essential Drugs List managed through DGHS / Central Procurement Agency, with formal public grievances handled via Delhi PGMS (https://pgms.delhi.gov.in) and helpline 1031.',
    explanatoryTip:
      'Confirm whether the hospital is operated by GNCTD, MCD, or the Central Government (AIIMS/Safdarjung/RML) before submitting a state PGMS grievance.',
    communityObservation: null,
    maintainerNote:
      'Verified HTTPS .gov.in portal; central autonomous hospitals in Delhi follow their own institutional formularies.',
    limitationNotice:
      'Covers GNCTD public health institutions; excludes Central Government and MCD corporation facilities.',
  },
  {
    id: 'HMS-RJ-RMSC-009',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Rajasthan RMSCL Mukhyamantri Nishulk Dava Yojana (MNDY) & Sampark',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'Rajasthan',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Rajasthan Medical Services Corporation Ltd. (RMSCL) — MNDY & Sampark',
      issuingAuthority: 'RMSCL / Medical & Health Dept., Govt. of Rajasthan',
      jurisdiction: 'Rajasthan · Drug Distribution Centres (DDCs) across SC, PHC, CHC, DH, MCH',
      url: 'https://rmsc.health.rajasthan.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'supply_chain_or_batch_quarantine',
      'outside_facility_tier_formulary',
    ],
    officialRequirement:
      'RMSCL publishes tiered State Essential Drug Lists and supplies free medicines at hospital Drug Distribution Centres (DDCs); unresolved DDC stock-outs can be escalated via Rajasthan Sampark (https://sampark.rajasthan.gov.in) or helplines 104 / 181.',
    explanatoryTip:
      'Note the DDC counter number and verify whether the prescribed drug belongs to the PHC, CHC, or District/Medical College tier EDL schedule.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in portal.',
    limitationNotice:
      'Free DDC supply covers active RMSCL EDL items notified for that institution level.',
  },
  {
    id: 'HMS-TN-TNMS-010',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Tamil Nadu TNMSC Essential Drugs Procurement & CM Cell Channel',
    authorityLevel: 'state',
    category: 'supply_chain_procurement',
    jurisdiction: {
      scope: 'state',
      state: 'Tamil Nadu',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Tamil Nadu Medical Services Corporation Ltd. (TNMSC) & Health Dept.',
      issuingAuthority: 'TNMSC / Health & Family Welfare Dept., Govt. of Tamil Nadu',
      jurisdiction: 'Tamil Nadu · HSC, PHC, Taluk/District Hospitals & Government Medical Colleges',
      url: 'https://tnmsc.tn.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'supply_chain_or_batch_quarantine',
      'outside_facility_tier_formulary',
    ],
    officialRequirement:
      'TNMSC manages centralized warehouse procurement and passbook-based essential drug supply across public facilities, alongside state health information (https://www.tnhealth.tn.gov.in), helpline 104, and CM Cell grievance portal (https://cmcell.tn.gov.in).',
    explanatoryTip:
      'Verify whether specialist drugs are restricted to Taluk/District Headquarters Hospitals or Medical Colleges rather than primary health centres.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in portals.',
    limitationNotice:
      'Specialty/tertiary formulary lists apply only to designated secondary/tertiary institutions.',
  },
  {
    id: 'HMS-KL-KMSC-011',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Kerala KMSCL Essential Medicines Supply & DHS Portal',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'Kerala',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Kerala Medical Services Corporation Ltd. (KMSCL) & DHS Kerala',
      issuingAuthority: 'KMSCL & Directorate of Health Services, Govt. of Kerala',
      jurisdiction: 'Kerala · FHC/PHC, CHC, Taluk/District Hospitals & Medical Colleges',
      url: 'https://kmscl.kerala.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
      'supply_chain_or_batch_quarantine',
    ],
    officialRequirement:
      'KMSCL procures and distributes essential medicines across Kerala government health facilities (DHS reference https://dhs.kerala.gov.in; helplines 1056 / 104), separately from Karunya subsidized retail pharmacies.',
    explanatoryTip:
      'Distinguish the free hospital pharmacy counter from subsidized Karunya Community Pharmacy outlets before logging a free-supply stock-out.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in portal.',
    limitationNotice:
      'Karunya Community Pharmacy purchases are separate from free KMSCL dispensary supply.',
  },
  {
    id: 'HMS-OR-OSMC-012',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Odisha Niramaya Free Medicine Distribution (OSMCL)',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'Odisha',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Odisha State Medical Corporation Ltd. (OSMCL) — Niramaya & e-Niramaya',
      issuingAuthority: 'OSMCL & Health & Family Welfare Dept., Govt. of Odisha',
      jurisdiction: 'Odisha · SC, PHC, CHC, SDH, DHH & Government Medical Colleges',
      url: 'https://osmcl.nic.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'outside_facility_tier_formulary',
      'supply_chain_or_batch_quarantine',
    ],
    officialRequirement:
      'Under Niramaya, OSMCL supplies facility-tier EDL drugs through e-Niramaya counters (Health Odisha https://health.odisha.gov.in; helpline 104) with tiered formularies for PHC, DHH, and MCH levels.',
    explanatoryTip:
      'Check the e-Niramaya display board at the hospital counter for the tier-specific EDL schedule before escalating.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .nic.in / .gov.in portal.',
    limitationNotice:
      'Facility-tier EDL boundaries differ between primary and medical-college hospitals.',
  },
  {
    id: 'HMS-MH-PHD-013',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Maharashtra Public Health Free Medicines & Aaple Sarkar Grievance',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'Maharashtra',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Public Health Department Maharashtra & Aaple Sarkar Grievances',
      issuingAuthority: 'Public Health Department, Govt. of Maharashtra',
      jurisdiction: 'Maharashtra · Sub-Centres, PHCs, Rural Hospitals, Women & District Hospitals',
      url: 'https://arogya.maharashtra.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
      'outside_facility_tier_formulary',
    ],
    officialRequirement:
      'Public Health Department Maharashtra provides State EDL free medicines across state public facilities, with grievances routed via https://grievances.maharashtra.gov.in and health helpline 104.',
    explanatoryTip:
      'For hospitals operated by municipal corporations (such as BMC in Mumbai), check the municipal authority tier alongside state public health portals.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in portal.',
    limitationNotice:
      'Municipal corporation hospitals and autonomous medical colleges may maintain separate institutional formularies.',
  },
  {
    id: 'HMS-UP-UPMS-014',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Uttar Pradesh UPMSCL Essential Drugs & Jansunwai Grievance Channel',
    authorityLevel: 'state',
    category: 'supply_chain_procurement',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'UP Medical Supplies Corporation Ltd. (UPMSCL) & Jansunwai',
      issuingAuthority: 'UPMSCL & Dept. of Medical Health & Family Welfare, Govt. of UP',
      jurisdiction: 'Uttar Pradesh · Sub-Centres, PHCs, CHCs & District Hospitals',
      url: 'https://upmscl.up.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'supply_chain_or_batch_quarantine',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'UPMSCL coordinates DVDMS-linked essential drug supply across SC/PHC/CHC/District Hospitals (UP Health https://uphealth.up.gov.in), with unresolved stock-out grievances escalated on Jansunwai (https://jansunwai.up.nic.in) or helplines 104 / 1076.',
    explanatoryTip:
      'Keep your OPD visit date, facility name, and dated NA endorsement status ready before submitting a Jansunwai docket.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in / .nic.in portal.',
    limitationNotice:
      'State medical universities and autonomous tertiary institutions maintain separate procurement schedules.',
  },
  {
    id: 'HMS-WB-WBMS-015',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'West Bengal WBMSCL Essential Drugs & Fair Price Shop Boundary',
    authorityLevel: 'state',
    category: 'state_edl_programme',
    jurisdiction: {
      scope: 'state',
      state: 'West Bengal',
      district: null,
      municipality: null,
    },
    source: {
      title: 'West Bengal Medical Services Corporation Ltd. (WBMSCL) & WB Health',
      issuingAuthority: 'WBMSCL & Dept. of Health & Family Welfare, Govt. of West Bengal',
      jurisdiction: 'West Bengal · Public Health Facilities & Government Medical Colleges',
      url: 'https://wbmscl.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'procurement_supply_portal',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
      'offered_unprescribed_substitution',
    ],
    officialRequirement:
      'WBMSCL supplies State EDL free medicines at public hospital dispensaries (https://www.wbhealth.gov.in; helpline 1800-313-444222), separately from subsidized commercial Fair Price Medicine Shops (FPMS) located on hospital campuses.',
    explanatoryTip:
      'Confirm whether you were directed to an FPMS paid shop for a non-EDL item or because a free dispensary EDL item was out of stock.',
    communityObservation: null,
    maintainerNote: 'Verified HTTPS .gov.in portal.',
    limitationNotice:
      'FPMS outlets are subsidized commercial concessions and not the free hospital dispensary.',
  },
  {
    id: 'HMS-DIST-CMO-016',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'District Chief Medical Officer (CMO / CDMO) & District Drug Warehouse',
    authorityLevel: 'district',
    category: 'district_drug_warehouse',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'District-level health authority (varies by district)',
      municipality: null,
    },
    source: {
      title: 'District CMO / CDMO & District Drug Warehouse Office (Directory Unavailable)',
      issuingAuthority: 'District Health Administration / State Health Mission',
      jurisdiction: 'District · PHC, CHC, SDH & District Hospital oversight',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'missing',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'supply_chain_or_batch_quarantine',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'The District CMO / CDMO / CMHO supervises district drug warehouse replenishment and PHC/CHC/District Hospital pharmacy stock-outs; Civic Help Setu does not bundle unverified per-district phonebooks.',
    explanatoryTip:
      'Verify the current District CMO / District Drug Store contact on your verified State Health Department portal or the notice board inside the District Hospital.',
    communityObservation: null,
    maintainerNote:
      'Intentionally marked missing with url: null until district-specific .gov.in/.nic.in directories are verified.',
    limitationNotice:
      'Unavailable locally; never rely on unverified third-party phone numbers.',
  },
  {
    id: 'HMS-MH-BMC-017',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Municipal Health Dispensaries — BMC / GCC / MCD Scope',
    authorityLevel: 'municipal',
    category: 'municipal_dispensary_scope',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation (BMC)',
    },
    source: {
      title: 'Municipal Corporation Health & Grievance Portals (BMC / MCD / GCC)',
      issuingAuthority: 'Municipal Corporation Public Health Department',
      jurisdiction: 'Municipal Dispensaries & Corporation Hospitals (Mumbai BMC; Chennai GCC; Delhi MCD)',
      url: 'https://portal.mcgm.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grievance_channel',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'Municipal corporations (such as BMC at https://portal.mcgm.gov.in, GCC at https://erp.chennaicorporation.gov.in/pgr/, and MCD at https://mcdonline.nic.in) handle pharmacy supply complaints strictly for municipal-run dispensaries and corporation hospitals.',
    explanatoryTip:
      'Check the hospital signboard first: state-run medical colleges and district hospitals fall under State Health/Medical Education authorities rather than municipal corporations.',
    communityObservation: null,
    maintainerNote:
      'Marked partial because municipal portals apply only to ULB-operated clinics and hospitals, not state or central facilities.',
    limitationNotice:
      'Municipal grievance portals cannot override State MSC procurement or Central hospital formularies.',
  },
  {
    id: 'HMS-INST-GRO-018',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Hospital Pharmacy Counter, PTC Formulary & Institutional GRO SOP',
    authorityLevel: 'institutional',
    category: 'institutional_pharmacy_sop',
    jurisdiction: {
      scope: 'institutional',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Hospital Medical Superintendent / Grievance Redressal Officer & Pharmacy Store',
      issuingAuthority: 'Treating Public Hospital Administration & Pharmacy & Therapeutics Committee',
      jurisdiction: 'Institutional · Specific treating hospital pharmacy & clinical department',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'conflicting',
    freshnessTier: 'counter_stock_notice',
    supportedIssueTypes: [
      'formulary_counter_stockout',
      'offered_unprescribed_substitution',
      'directed_outside_purchase_without_na',
      'outside_facility_tier_formulary',
    ],
    officialRequirement:
      'Institutional Pharmacy & Therapeutics Committees (PTCs) and Medical Superintendents govern hospital-specific local-purchase slips, NA endorsement stamps, and counter escalations; procedures vary across institutions and are not uniformly published online.',
    explanatoryTip:
      'Ask the pharmacy window for a dated "NA" endorsement on your OPD slip and return to your prescribing doctor/Medical Officer before accepting any medicine change.',
    communityObservation:
      'Unverified patient notes indicate that NA endorsement stamps and local-purchase desk rules differ significantly between district hospitals and medical colleges.',
    maintainerNote:
      'Marked conflicting with url: null because local-purchase thresholds, NA stamp formats, and GRO desk hours depend on each hospital.',
    limitationNotice:
      'Hospital pharmacy staff cannot substitute different drugs, strengths, or therapies without a prescriber’s order.',
  },
  {
    id: 'HMS-IN-SUB-019',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Substitution Boundary: Administrative Stock Info vs Clinical Prescriber Authority',
    authorityLevel: 'central',
    category: 'substitution_boundary_guidance',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'CDSCO / MoHFW Generic Prescription & Clinical Safety Framework',
      issuingAuthority: 'Ministry of Health & Family Welfare / CDSCO, Govt. of India',
      jurisdiction: 'All India · Clinical vs Pharmacy Dispensing Boundary',
      url: 'https://mohfw.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'formulary_schedule',
    supportedIssueTypes: [
      'offered_unprescribed_substitution',
      'formulary_counter_stockout',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'Public hospital pharmacy counters dispense medicines matching the prescribed generic/INN active salt, strength, and dosage form; changing to an alternative drug, therapeutic substitute, or modified dose requires a qualified prescriber / Medical Officer decision.',
    explanatoryTip:
      'Never ask a non-clinical counter clerk or digital tool to pick an alternative drug. If the exact prescribed salt, strength, and release form is unavailable, ask for an NA stamp and return to the prescribing doctor.',
    communityObservation: null,
    maintainerNote:
      'Enforces the non-clinical substitution safety boundary across UI, engine, and API endpoints.',
    limitationNotice:
      'Civic Help Setu never evaluates clinical equivalence or recommends substitute medicines, dosages, or treatment plans.',
  },
  {
    id: 'HMS-IN-PMJY-020',
    schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'AB-PMJAY Inpatient Package Medicines Boundary (Outpatient Excluded)',
    authorityLevel: 'central',
    category: 'vertical_disease_programme',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Health Authority — AB-PMJAY Beneficiary & Grievance Scope',
      issuingAuthority: 'National Health Authority (NHA), MoHFW, Govt. of India',
      jurisdiction: 'All India · Empanelled Hospitals (Inpatient Packages Only)',
      url: 'https://pmjay.gov.in',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'formulary_schedule',
    supportedIssueTypes: [
      'vertical_programme_counter_redirect',
      'directed_outside_purchase_without_na',
    ],
    officialRequirement:
      'AB-PMJAY covers approved medicines and consumables inside inpatient hospitalization packages at empanelled hospitals (helpline 14555) and does NOT cover standalone OPD counter prescriptions.',
    explanatoryTip:
      'If admitted under an approved PM-JAY package and asked to buy ward medicines privately, contact the hospital Pradhan Mantri Arogya Mitra (PMAM) desk and helpline 14555.',
    communityObservation: null,
    maintainerNote:
      'Marked partial because standalone OPD visits fall under NHM FDSI / State EDL rather than PM-JAY.',
    limitationNotice:
      'Does not authorize outpatient pharmacy free supply outside inpatient package rules.',
  },
]);
