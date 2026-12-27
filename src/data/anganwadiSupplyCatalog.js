/**
 * Versioned, multi-state catalog of authoritative public sources for the
 * Anganwadi Service Delivery and Nutrition Supply Monitoring Navigator (#4288).
 *
 * Grounding & no-guess policy:
 *  - Every URL points strictly to an authoritative Government of India / State / UT
 *    domain already verified in Civic Help Setu.
 *  - `publicationDate` and `effectiveDate` are `null` wherever an exact gazette /
 *    circular date was not directly verified (never invented).
 *  - Official requirements (`officialRequirement`), plain-language tips
 *    (`explanatoryTip`), and maintainer provenance notes (`maintainerNote`) are stored
 *    separately so they are never conflated in the UI or exports.
 *  - Unsupported, missing, partial, and conflicting states are modelled explicitly.
 */

import { ANGANWADI_SUPPLY_SCHEMA_VERSION } from '../constants/anganwadiSupply.js';

export const ANGANWADI_CATALOG_VERSION = '2026.12.2';

export const ANGANWADI_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Delhi',
  'Himachal Pradesh',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'West Bengal',
]);

export const ANGANWADI_SOURCE_CATALOG = Object.freeze([
  {
    id: 'AWC-IN-MWCD-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 2,
    title: 'Mission Saksham Anganwadi and Poshan 2.0 Scheme Guidelines',
    authorityLevel: 'central',
    category: 'statutory_framework',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Mission Saksham Anganwadi and Poshan 2.0 Scheme Guidelines',
      issuingAuthority: 'Ministry of Women and Child Development (MWCD), Government of India',
      jurisdiction: 'All India',
      url: 'https://spniwcd.wcd.gov.in/uploads/pdf/Mission%20Saksham%20Anganwadi%20and%20Poshan%202.0%20scheme%20guidelines.pdf#page=18',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_rules',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'vhsnd_immunisation_referral_gap',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
    ],
    officialRequirement:
      'The 2021–26 Mission Saksham Anganwadi & Poshan 2.0 framework covers supplementary nutrition, early childhood care and education (ECCE), nutrition and health education, immunisation convergence, health check-ups, and referrals. State/UT departments manage operational schedules, procurement, and local staffing.',
    explanatoryTip:
      'Compare one service on one specific date against the schedule displayed at the Anganwadi centre before preparing a complaint. Keep individual child health metrics and family names out of your notes.',
    maintainerNote:
      'Guideline PDF URL preserved from verified baseline (#4308). Exact issue circular date intentionally omitted as null pending archive pinning.',
    limitationNotice:
      'National framework guidelines do not set local distribution days, district stock depots, or individual eligibility determinations.',
  },
  {
    id: 'AWC-IN-POSHAN-002',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Poshan Tracker Portal — Operational Monitoring Boundary',
    authorityLevel: 'central',
    category: 'growth_monitoring_poshan',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Poshan Tracker Portal',
      issuingAuthority: 'Ministry of Women and Child Development (MWCD), Government of India',
      jurisdiction: 'All India',
      url: 'https://www.poshantracker.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: [
      'growth_monitoring_scale_fault',
      'thr_shortfall_or_disruption',
      'centre_closure_or_staff_absence',
    ],
    officialRequirement:
      'Poshan Tracker is the Ministry’s digital service-delivery and growth-monitoring platform used by Anganwadi workers and supervisors. Public visibility of individual centre stock or beneficiary details is limited.',
    explanatoryTip:
      'Ask at the centre or supervisor office whether distribution or attendance was recorded locally, without pasting personal child identifiers or OTPs into Civic Help Setu.',
    maintainerNote:
      'Marked partial because public citizen lookup of specific centre stock registers varies across regions and cannot be confirmed automatically.',
    limitationNotice:
      'Civic Help Setu does not read from or submit data to Poshan Tracker.',
  },
  {
    id: 'AWC-IN-NFSA-003',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'National Food Security Portal (NFSA) — Nutritional Support & Grievance Framework',
    authorityLevel: 'central',
    category: 'supplementary_nutrition',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Food Security Portal',
      issuingAuthority: 'Department of Food & Public Distribution / NFSA Framework, Government of India',
      jurisdiction: 'All India',
      url: 'https://nfsa.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_rules',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'informal_fee_or_refusal',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Under the National Food Security Act, 2013 framework, nutritional support provisions for pregnant/lactating mothers and young children are implemented by States/UTs alongside State Grievance Redressal mechanisms (District Grievance Redressal Officer and State Food Commission where notified).',
    explanatoryTip:
      'If a block or district ICDS office does not respond, note the date of your prior representation when checking whether your State notifies DGRO escalation.',
    maintainerNote:
      'Verified portal landing URL; exact state notification rules and Food Security Allowance rules vary by State/UT.',
    limitationNotice:
      'Does not establish individual beneficiary entitlement or replace State WCD/ICDS office verification.',
  },
  {
    id: 'AWC-IN-NHM-004',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'National Health Mission — VHSND / Immunisation & Health Referral Convergence',
    authorityLevel: 'central',
    category: 'vhsnd_health_convergence',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Health Mission (NHM) Portal',
      issuingAuthority: 'Ministry of Health and Family Welfare, Government of India',
      jurisdiction: 'All India',
      url: 'https://nhm.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'vhsnd_convergence',
    supportedIssueTypes: [
      'vhsnd_immunisation_referral_gap',
      'growth_monitoring_scale_fault',
    ],
    officialRequirement:
      'Village Health, Sanitation and Nutrition Days (VHSND) and clinical immunisation/referral sessions involve joint coordination between the Anganwadi centre and the public health system (ANM, ASHA, and Primary Health Centre / Sub-centre).',
    explanatoryTip:
      'When immunisation or clinical check-ups are missed, confirm the session schedule with both the Anganwadi worker and the local public health sub-centre/ANM.',
    maintainerNote:
      'Marked partial because fixed VHSND days (e.g., specific Wednesdays or Saturdays) are set at district/block level and cannot be hard-coded.',
    limitationNotice:
      'Provides no clinical or medical advice; medical emergencies require immediate public health care.',
  },
  {
    id: 'AWC-IN-CPGR-005',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS Centralised Public Grievance Redress and Monitoring System',
    authorityLevel: 'central',
    category: 'public_grievance_portal',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'CPGRAMS Portal',
      issuingAuthority: 'Department of Administrative Reforms and Public Grievances (DARPG), Government of India',
      jurisdiction: 'All India',
      url: 'https://pgportal.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'CPGRAMS accepts online public grievances for Central Ministries/Departments and forwards state-subject matters to participating State portals. RTI matters, court cases, and personal service disputes are excluded per portal guidelines.',
    explanatoryTip:
      'Raise the issue at the block CDPO or State WCD/grievance portal first so you have a prior reference number if you later escalate centrally.',
    maintainerNote:
      'Verified official portal URL (`https://pgportal.gov.in/`). Turnaround SLAs are not hard-coded because state forwarding times vary.',
    limitationNotice:
      'Submitting via CPGRAMS requires visiting pgportal.gov.in externally; Civic Help Setu never submits on your behalf.',
  },
  {
    id: 'AWC-IN-RTI-006',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'RTI Online Portal — Central Records vs State/District ICDS Registers',
    authorityLevel: 'central',
    category: 'rti_records',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal',
      issuingAuthority: 'Department of Personnel and Training (DoPT), Government of India',
      jurisdiction: 'All India (Central Public Authorities)',
      url: 'https://rtionline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_rules',
    supportedIssueTypes: [
      'request_stock_or_attendance_records',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Central RTI Online covers Central Government Ministries/Departments (such as MWCD). Centre-level THR stock registers, inspection memos, and worker attendance logs are typically maintained under State/District WCD or ICDS Public Information Officers (PIOs) under State RTI processes.',
    explanatoryTip:
      'Use RTI Online only for Central policy or aggregate records; for an individual Anganwadi centre’s stock or inspection register, check your State RTI portal or block CDPO office PIO.',
    maintainerNote:
      'Do not fabricate State RTI fees or postal order amounts across states; users must confirm applicable State RTI rules.',
    limitationNotice:
      'State/UT PIO addresses and fee exemptions are outside Central RTI Online.',
  },
  {
    id: 'AWC-IN-NCPCR-007',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'NCPCR & Statutory Child-Rights Boundary (e-Baal Nidan)',
    authorityLevel: 'central',
    category: 'child_rights_boundary',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'National Commission for Protection of Child Rights (NCPCR)',
      issuingAuthority: 'National Commission for Protection of Child Rights, Government of India',
      jurisdiction: 'All India',
      url: 'https://ncpcr.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'statutory_rules',
    supportedIssueTypes: [
      'informal_fee_or_refusal',
      'centre_closure_or_staff_absence',
    ],
    officialRequirement:
      'NCPCR handles statutory child-rights violations and protection matters; routine daily stock replenishment, minor schedule queries, or facility repairs belong first with the Sector Supervisor, CDPO, District Programme Officer, or State WCD grievance portal.',
    explanatoryTip:
      'Included to clarify scope boundaries: use emergency helpline 1098 (Childline) or NCPCR/SCPCR only for child-safety or statutory rights violations, not routine ration scheduling.',
    maintainerNote:
      'Intentionally marked `unsupported` for routine supply monitoring so users are not routed to the wrong statutory body.',
    limitationNotice:
      'Outside routine nutrition-supply restocking scope; urgent child-safety emergencies must go directly to emergency services or 1098.',
  },
  {
    id: 'AWC-IN-INST-008',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Anganwadi Centre (AWC) Notice Board, Menu & Stock Register Verification',
    authorityLevel: 'institutional',
    category: 'awc_centre_duty',
    jurisdiction: {
      scope: 'institutional',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Women and Child Development — ICDS / Saksham Anganwadi Portal',
      issuingAuthority: 'Ministry of Women and Child Development, Government of India',
      jurisdiction: 'Centre / Institutional level (confirmed locally)',
      url: 'https://wcd.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'vhsnd_convergence',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
    ],
    officialRequirement:
      'At the institutional level, the Anganwadi Worker (AWW) and Helper (AWH) operate local centre sessions and maintain local notices, attendance, and distribution records under CDPO/Supervisor oversight. All ICDS nutrition and preschool services are public welfare entitlements; verify any local closure or schedule change at the centre.',
    explanatoryTip:
      'Check the posted recipe/distribution board and ask neutrally when the next distribution or session is scheduled. Never publish personal phone numbers of workers.',
    maintainerNote:
      'Marked `partial` because individual centre opening hours and menu boards vary by State/district and are not published nationally.',
    limitationNotice:
      'Centre workers do not decide state policy or district supply allocations.',
  },
  {
    id: 'AWC-IN-MUN-009',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Gram Panchayat / Urban Ward Health, Sanitation & Nutrition Committee (VHSNC / MAS)',
    authorityLevel: 'municipal',
    category: 'panchayat_ward_vigilance',
    jurisdiction: {
      scope: 'municipal',
      state: 'All-India / Central',
      district: null,
      municipality: 'Local Panchayat / Urban Ward',
    },
    source: {
      title: 'National Health Mission — Village Health Sanitation & Nutrition Committee (VHSNC) Framework',
      issuingAuthority: 'Ministry of Health & Family Welfare / Local Self-Government Convergence',
      jurisdiction: 'Municipal Ward / Gram Panchayat',
      url: 'https://nhm.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'missing',
    freshnessTier: 'vhsnd_convergence',
    supportedIssueTypes: [
      'drinking_water_or_toilet_deficit',
      'vhsnd_immunisation_referral_gap',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
    ],
    officialRequirement:
      'Local Village Health, Sanitation and Nutrition Committees (VHSNC) in rural Panchayats and Mahila Arogya Samitis (MAS) / urban ward committees support local WASH, potable water, and community nutrition convergence.',
    explanatoryTip:
      'Share only anonymized infrastructure or schedule observations (such as broken water tap or locked toilet) with your Gram Panchayat ward member or urban municipal health office.',
    maintainerNote:
      'Intentionally marked `missing` because individual Panchayat/ward committee member rosters are not centrally published.',
    limitationNotice:
      'Local municipal/panchayat contact rosters must be confirmed at the ward or Panchayat office.',
  },
  {
    id: 'AWC-IN-DIST-010',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Sector Supervisor (Mukhya Sevika), Block CDPO & District Programme Officer (DPO)',
    authorityLevel: 'district',
    category: 'cdpo_dpo_redressal',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'Block / District ICDS Office',
      municipality: null,
    },
    source: {
      title: 'Ministry of Women and Child Development — State & District ICDS Oversight',
      issuingAuthority: 'Ministry of Women and Child Development / State WCD Departments',
      jurisdiction: 'Sector / Block (CDPO) / District (DPO)',
      url: 'https://wcd.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'missing',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
      'request_stock_or_attendance_records',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Operational supervision of Anganwadi Centres runs from the Sector Supervisor (Mukhya Sevika) to the Block Child Development Project Officer (CDPO) and District Programme Officer (DPO).',
    explanatoryTip:
      'Obtain the official block CDPO or District Programme Officer office contact from your State WCD website or district NIC directory rather than unverified phone numbers.',
    maintainerNote:
      'Marked `missing` because block-wise CDPO and DPO office addresses/emails are maintained separately by each State/district and are never fabricated here.',
    limitationNotice:
      'Always verify the current block/district officer designation on the official State WCD or district portal.',
  },
  {
    id: 'AWC-IN-HELP-011',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Multi-Channel Helpline Routing Notice (1098 Childline / 181 Women / State CM Helplines)',
    authorityLevel: 'central',
    category: 'helpline_directory',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Women and Child Development — Helpline & Portal Overview',
      issuingAuthority: 'Ministry of Women and Child Development, Government of India',
      jurisdiction: 'All India (State routing varies)',
      url: 'https://wcd.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'conflicting',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: [
      'centre_closure_or_staff_absence',
      'informal_fee_or_refusal',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Different States route ICDS supply grievances either through State CM Helplines (such as 1100 in HP or 1076/Jansunwai in UP) or State WCD helplines, whereas 1098 (Childline) and 181 (Women Helpline) handle protection and emergency distress.',
    explanatoryTip:
      'Do not rely on an emergency distress line for routine THR inventory checks unless a child or caregiver faces immediate safety risk; confirm the administrative grievance helpline for your State.',
    maintainerNote:
      'Marked `conflicting` intentionally to warn users when state administrative helplines vs emergency protection helplines overlap.',
    limitationNotice:
      'Helpline availability and departmental forwarding vary by State/UT and telecom operator.',
  },
  // ── State-Specific Official Portals (Verified URLs in Repository) ────────
  {
    id: 'AWC-HP-HELPLINE-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 2,
    title: 'Himachal Pradesh — Mukhyamantri Seva Sankalp Helpline (1100)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Himachal Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Mukhyamantri Seva Sankalp Helpline (1100)',
      issuingAuthority: 'Department of Digital Technologies and Governance, Government of Himachal Pradesh',
      jurisdiction: 'Himachal Pradesh',
      url: 'https://dit.hp.gov.in/cm-helpline/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Himachal Pradesh lists Mukhyamantri Seva Sankalp Helpline 1100 for registering public service grievances and tracking departmental status.',
    explanatoryTip:
      'Ask the operator or portal form to route the grievance specifically to the District / Block Social Justice & Empowerment / WCD (ICDS) office handling the Anganwadi centre, and keep your ticket number private.',
    maintainerNote:
      'URL preserved from verified baseline (`https://dit.hp.gov.in/cm-helpline/`). Live portal availability should be confirmed by the user when opening.',
    limitationNotice:
      'General state grievance channel; departmental routing to the CDPO/DPO must be confirmed at intake.',
  },
  {
    id: 'AWC-UP-BALVIKAS-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Uttar Pradesh — Directorate of Bal Vikas Seva Evam Pushtahar (ICDS UP)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Bal Vikas Seva Evam Pushtahar Portal, Uttar Pradesh',
      issuingAuthority: 'Department of Women and Child Development, Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh',
      url: 'https://balvikasup.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'vhsnd_immunisation_referral_gap',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
    ],
    officialRequirement:
      'Official state portal of the Directorate of Bal Vikas Seva Evam Pushtahar administering ICDS Anganwadi Centres and nutrition schemes across Uttar Pradesh.',
    explanatoryTip:
      'Use this portal to confirm UP-specific ICDS scheme notices and district/block office references before submitting a complaint on Jansunwai.',
    maintainerNote:
      'Verified URL present in `upAnganwadiService.js` and `publicChildcareFixtures.js`.',
    limitationNotice:
      'Formal complaint registration and tracking in UP uses Jansunwai / IGRS (`jansunwai.up.nic.in`).',
  },
  {
    id: 'AWC-UP-JANSUNWAI-002',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 2,
    title: 'Uttar Pradesh — Jansunwai / IGRS Samadhan Grievance Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Jansunwai — Integrated Grievance Redressal System (IGRS)',
      issuingAuthority: 'Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh',
      url: 'https://jansunwai.up.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'drinking_water_or_toilet_deficit',
      'informal_fee_or_refusal',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Jansunwai provides online grievance registration, department routing, status tracking, and reminders for Uttar Pradesh public services.',
    explanatoryTip:
      'Confirm the Women & Child Development / Bal Vikas department selection and review Jansunwai portal exclusions before registering externally.',
    maintainerNote:
      'URL preserved from verified baseline (`https://jansunwai.up.nic.in/`).',
    limitationNotice:
      'Keep your Jansunwai acknowledgement number on the official portal and out of public views.',
  },
  {
    id: 'AWC-DL-WCD-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi — Department of Women and Child Development (GNCTD)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Department of Women and Child Development, Govt. of NCT of Delhi',
      issuingAuthority: 'Department of Women and Child Development, GNCTD',
      jurisdiction: 'Delhi',
      url: 'https://wcd.delhi.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Administers ICDS projects, Anganwadi centres, and district WCD offices across Delhi.',
    explanatoryTip:
      'Check the ICDS / Anganwadi project directory on `wcd.delhi.gov.in` to confirm the district CDPO office covering your ward.',
    maintainerNote:
      'Verified URL present in `publicChildcareFixtures.js`.',
    limitationNotice:
      'Verify district/ward CDPO postings directly on the GNCTD portal.',
  },
  {
    id: 'AWC-MH-WCD-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Maharashtra — Women and Child Development Department (ICDS Maharashtra)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Maharashtra',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Women and Child Development Department, Government of Maharashtra',
      issuingAuthority: 'Women and Child Development Department, Government of Maharashtra',
      jurisdiction: 'Maharashtra',
      url: 'https://womenchild.maharashtra.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'State-level Women and Child Development portal overseeing ICDS Commissionerate, district child development projects, and state circulars in Maharashtra.',
    explanatoryTip:
      'Confirm whether your centre falls under a Rural Zilla Parishad CDPO or Urban ICDS project before filing a district grievance.',
    maintainerNote:
      'Verified URL present in `publicChildcareFixtures.js`.',
    limitationNotice:
      'District/block contact details must be verified via the state portal.',
  },
  {
    id: 'AWC-TN-ICDS-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Tamil Nadu — Integrated Child Development Services (ICDS Tamil Nadu)',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Tamil Nadu',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Directorate of Integrated Child Development Services, Tamil Nadu',
      issuingAuthority: 'Social Welfare & Women Empowerment Department, Government of Tamil Nadu',
      jurisdiction: 'Tamil Nadu',
      url: 'https://icds.tn.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'growth_monitoring_scale_fault',
      'vhsnd_immunisation_referral_gap',
      'ecce_preschool_disruption',
      'drinking_water_or_toilet_deficit',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'State ICDS portal publishing Anganwadi nutrition services, district project offices, and programme information for Tamil Nadu.',
    explanatoryTip:
      'Confirm the Child Development Project Officer (CDPO) block/district unit listed on `icds.tn.nic.in` when documenting a gap.',
    maintainerNote:
      'Verified URL present in `publicChildcareFixtures.js`.',
    limitationNotice:
      'Live availability and district grievance escalation details should be confirmed directly with the authority.',
  },
  {
    id: 'AWC-WB-GOV-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'West Bengal — State Government WCD & Social Welfare Gateway',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'West Bengal',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Government of West Bengal Official Portal',
      issuingAuthority: 'Government of West Bengal',
      jurisdiction: 'West Bengal',
      url: 'https://wb.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-25',
    },
    verificationStatus: 'partial',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: [
      'thr_shortfall_or_disruption',
      'hot_cooked_meal_gap',
      'centre_closure_or_staff_absence',
      'drinking_water_or_toilet_deficit',
      'grievance_acknowledgement_or_response',
    ],
    officialRequirement:
      'Official Government of West Bengal portal providing gateway links to Women & Child Development and Social Welfare departmental directories and grievance channels.',
    explanatoryTip:
      'Navigate to the Women & Child Development and Social Welfare / District ICDS section from `wb.gov.in` to confirm the block CDPO office.',
    maintainerNote:
      'Marked `partial` because this is the state gateway rather than a dedicated single-page ICDS grievance intake form.',
    limitationNotice:
      'Confirm the exact sub-departmental grievance form before submitting externally.',
  },
]);
