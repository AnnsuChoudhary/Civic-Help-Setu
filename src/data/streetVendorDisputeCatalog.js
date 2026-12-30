/**
 * Versioned, multi-state catalog of authoritative public sources and local
 * rule variations for the Street Vendor Certificate, Vending Zone and Survey
 * Record Dispute Planner (#4334).
 *
 * Provenance & non-fabrication policy:
 *  - Every non-null URL points strictly to an authoritative Indian government
 *    or municipal (.gov.in / .nic.in) resource verified inside Civic Help Setu.
 *  - Unverified `publicationDate` / `effectiveDate` fields remain `null` with an
 *    explicit `publicationDateNote` instead of inventing dates or deadlines.
 *  - `officialRequirement`, `explanatoryGuidance`, `maintainerNote`, and
 *    `limitationNotice` are strictly separated on every record.
 *  - Unavailable district GRC directories, incomplete portals, uncertain local
 *    reconstitutions, conflicting land-owning boundaries, and stale circulars
 *    are explicitly tagged so they cannot appear as confirmed current facts.
 */

import { VENDOR_DISPUTE_SCHEMA_VERSION } from '../constants/streetVendorDispute.js';

export const VENDOR_DISPUTE_CATALOG_VERSION = '2026.12.1';

export const VENDOR_DISPUTE_SUPPORTED_STATES = Object.freeze([
  'All-India / Central',
  'Delhi',
  'Maharashtra',
  'Tamil Nadu',
  'Karnataka',
  'Uttar Pradesh',
]);

/**
 * Versioned state and local variation matrix separating central Act baseline
 * from notified State/UT schemes and ULB mechanisms.
 */
export const STATE_LOCAL_VARIATIONS = Object.freeze({
  'All-India / Central': {
    variationVersion: '2026.12.1',
    governingFramework: 'Street Vendors (Protection of Livelihood and Regulation of Street Vending) Act, 2014 (Act No. 7 of 2014)',
    surveyIntervalRule: 'Statutory baseline: TVC survey at least once every 5 years (Section 3(1)).',
    relocationNoticeRule: 'Statutory baseline: 30 days written notice before relocation under Section 18(2), subject to State scheme.',
    seizureRule: 'Statutory baseline: Signed inventory list & perishable release norms under Section 19.',
    grcRoute: 'State-constituted Grievance Redressal Committee (Section 20) + Municipal/Local appellate forum.',
    uncertaintyNote: 'Actual forms, fees, renewal cycles, and GRC office locations depend on State/UT rules and ULB bye-laws.',
    verificationStatus: 'verified',
  },
  Delhi: {
    variationVersion: '2026.12.1',
    governingFramework: 'Delhi Street Vendors (Protection of Livelihood and Regulation of Street Vending) Scheme, 2019 (Clauses 1.1.17 & 3.3.3)',
    surveyIntervalRule: 'MCD and NDMC maintain separate survey workflows and published lists; MCD portal covers missed-survey citizen intake.',
    relocationNoticeRule: 'Must verify whether the site falls under MCD, NDMC, or Delhi Cantonment Board before responding.',
    seizureRule: 'Confirm active municipal holding-fee schedule directly with the respective MCD Zone / NDMC Enforcement Cell.',
    grcRoute: 'Delhi TVC hearing routes + GNCTD Public Grievance Monitoring System (PGMS) + GRC.',
    uncertaintyNote: 'Jurisdiction splits across MCD, NDMC, and Delhi Cantonment; NDMC historical TVC minutes (2020-07-08) must be cross-checked against current zone lists.',
    verificationStatus: 'conflicting',
  },
  Maharashtra: {
    variationVersion: '2026.12.1',
    governingFramework: 'Maharashtra Street Vendors Rules & Municipal Corporation (BMC/PMC) Vending Schemes',
    surveyIntervalRule: 'Municipal Corporations publish ward-wise eligible/objection lists locally; check active BMC/ULB ward office notices.',
    relocationNoticeRule: 'Written TVC/Ward notice and alternative site check under Section 18 and State rules.',
    seizureRule: 'Ward encroachment / licence department detention memos; verify fee schedule at ward office.',
    grcRoute: 'Local Municipal TVC / Ward Officer + Maharashtra Aaple Sarkar Grievance Portal.',
    uncertaintyNote: 'Ward-level TVC survey rolls and fee circulars vary across BMC, PMC, TMC, and Nagpur; direct municipal TVC portal URLs are partial.',
    verificationStatus: 'partial',
  },
  'Tamil Nadu': {
    variationVersion: '2026.12.1',
    governingFramework: 'Tamil Nadu Street Vendors (Protection of Livelihood and Regulation of Street Vending) Rules & Scheme',
    surveyIntervalRule: 'Greater Chennai Corporation (GCC) and state ULBs administer zonal TVC lists and CoV renewals.',
    relocationNoticeRule: 'Zonal TVC and GCC Commissioner/Grievance routes review zone reclassification and relocation notices.',
    seizureRule: 'Request signed detention memo and confirm municipal release route at the zonal office.',
    grcRoute: 'GCC Public Grievance Redressal (PGR) + Tamil Nadu CM Special Cell.',
    uncertaintyNote: 'Zonal TVC reconstitution notices and ward vending-zone maps change locally; confirm active zone map with GCC/ULB.',
    verificationStatus: 'partial',
  },
  Karnataka: {
    variationVersion: '2026.12.1',
    governingFramework: 'Karnataka Street Vendors Rules & BBMP Vending Management Framework',
    surveyIntervalRule: 'BBMP and Karnataka ULBs maintain zonal vendor survey lists and CoV issuance records.',
    relocationNoticeRule: 'Check zonal TVC resolution and BBMP Commissioner / State Urban Development notices.',
    seizureRule: 'Confirm official ward receipt & inventory memo before paying holding charges.',
    grcRoute: 'BBMP civic portal + Karnataka iPGRS (Integrated Public Grievance Redressal System).',
    uncertaintyNote: 'Recent municipal restructuring and ward delimitation require confirming the current zonal TVC office directly.',
    verificationStatus: 'uncertain',
  },
  'Uttar Pradesh': {
    variationVersion: '2026.12.1',
    governingFramework: 'Uttar Pradesh Street Vendors (Protection of Livelihood and Regulation of Street Vending) Rules',
    surveyIntervalRule: 'Nagar Nigams, Nagar Palika Parishads, and Nagar Panchayats conduct surveys under State Urban Development supervision.',
    relocationNoticeRule: 'Verify Town Vending Committee resolution and written notice period with the local Nagar Nigam / DUDA office.',
    seizureRule: 'Demand signed inventory receipt from the enforcement squad and verify Nagar Nigam schedule.',
    grcRoute: 'Local Nagar Nigam / DUDA + UP Jan Sunwai (IGRS) Portal.',
    uncertaintyNote: 'Individual city Nagar Nigam TVC contact sheets and draft survey PDFs vary widely by district.',
    verificationStatus: 'partial',
  },
});

export const VENDOR_DISPUTE_SOURCE_CATALOG = Object.freeze([
  {
    id: 'SVD-IN-SVA-001',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Street Vendors (Protection of Livelihood and Regulation of Street Vending) Act, 2014',
    authorityLevel: 'central',
    category: 'certificate_of_vending',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Act No. 7 of 2014 — Street Vendors Act, 2014 (India Code PDF)',
      issuingAuthority: 'Parliament of India / Ministry of Law and Justice (India Code)',
      jurisdiction: 'All India (Central Statutory Framework)',
      url: 'https://www.indiacode.nic.in/bitstream/123456789/19057/1/sv_act_2014.pdf',
      publicationDate: '2014-03-04',
      effectiveDate: '2014-05-01',
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'central_statutory_framework',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'cov_renewal_or_fee',
      'vending_zone_reclassification',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Establishes Town Vending Committees (Section 22), periodic vendor surveys and Section 3(3) non-eviction safeguard pending survey & CoV, Certificate of Vending categories (Sections 4–6), 30-day written relocation notice norms (Section 18), seizure inventory rules (Section 19), and Grievance Redressal Committees (Section 20).',
    explanatoryGuidance:
      'Use this central Act to identify which procedural step applies (survey, CoV, relocation notice, seizure memo, or GRC appeal), then verify local timelines and forms under your State rules.',
    maintainerNote:
      'Verified official India Code statutory bitstream PDF; central baseline only.',
    limitationNotice:
      'Does not publish municipal fee amounts, local vending-zone maps, or individual vendor survey status.',
    relatedRecordIds: ['SVD-IN-MOH-002', 'SVD-IN-MOH-003'],
    nextRecordId: 'SVD-IN-MOH-002',
  },
  {
    id: 'SVD-IN-MOH-002',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHUA Urban Livelihoods & DAY-NULM Support to Urban Street Vendors (SUSV)',
    authorityLevel: 'central',
    category: 'tvc_committee_process',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Housing and Urban Affairs & DAY-NULM SUSV Portal',
      issuingAuthority: 'Ministry of Housing and Urban Affairs (MoHUA), Govt. of India',
      jurisdiction: 'All India (Central Policy & Mission Guidelines)',
      url: 'https://nulm.gov.in/',
      publicationDate: '2014-11-20',
      effectiveDate: '2014-11-20',
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'central_statutory_framework',
    supportedIssueTypes: ['survey_omission_or_error', 'cov_issuance_or_category'],
    officialRequirement:
      'Sets out national mission guidance for Urban Local Bodies and Town Vending Committees conducting vendor surveys, issuing vendor ID/certificates, and preparing city vending plans.',
    explanatoryGuidance:
      'Reference DAY-NULM guidance when asking your municipal NULM / Urban Livelihood cell how survey verification or ID issuance is scheduled.',
    maintainerNote:
      'Verified HTTPS portal on nulm.gov.in; also cross-check mohua.gov.in for national notifications.',
    limitationNotice:
      'Central mission portal does not accept individual vendor appeals or publish municipal ward rosters.',
    relatedRecordIds: ['SVD-IN-SVA-001', 'SVD-IN-SVN-004'],
    nextRecordId: 'SVD-IN-SVN-004',
  },
  {
    id: 'SVD-IN-MOH-003',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MoHUA Main Portal & National Government Services Directory',
    authorityLevel: 'central',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Ministry of Housing and Urban Affairs (MoHUA)',
      issuingAuthority: 'Ministry of Housing and Urban Affairs, Govt. of India',
      jurisdiction: 'India (Central Ministry)',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'central_statutory_framework',
    supportedIssueTypes: ['cov_renewal_or_fee', 'vending_zone_reclassification'],
    officialRequirement:
      'Publishes central urban affairs policy circulars and links to state urban development ministries responsible for notifying state street-vending rules.',
    explanatoryGuidance:
      'Use MoHUA to check central policy advisories, while directing site-specific objections to your ULB and TVC.',
    maintainerNote:
      'Publication date omitted on portal landing header; marked null per no-fabrication rule.',
    limitationNotice:
      'Not an application or grievance-filing desk for local street vendor certificates.',
    relatedRecordIds: ['SVD-IN-SVA-001'],
    nextRecordId: 'SVD-IN-CPG-005',
  },
  {
    id: 'SVD-IN-SVN-004',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'PM SVANidhi Portal — Working-Capital Loan Scope Boundary (Not a CoV Portal)',
    authorityLevel: 'central',
    category: 'scheme_scope_boundary',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'PM Street Vendor AtmaNirbhar Nidhi (PM SVANidhi) Official Portal',
      issuingAuthority: 'Ministry of Housing and Urban Affairs (MoHUA)',
      jurisdiction: 'All India (Central Credit Scheme)',
      url: 'https://pmsvanidhi.mohua.gov.in/',
      publicationDate: '2020-06-01',
      effectiveDate: '2020-06-01',
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'state_vending_scheme',
    supportedIssueTypes: ['svanidhi_vs_cov_confusion', 'cov_issuance_or_category'],
    officialRequirement:
      'PM SVANidhi provides collateral-free working-capital micro-loans via banks based on an existing CoV/ID or Letter of Recommendation (LoR). It does NOT issue statutory Certificates of Vending, allocate pitches, or adjudicate TVC survey/eviction disputes.',
    explanatoryGuidance:
      'Do not submit a PM SVANidhi loan passbook as proof of a fixed vending zone allotment during an inspection. Keep your LoR/loan record separate from your TVC Certificate of Vending.',
    maintainerNote:
      'Intentionally tagged `unsupported` for statutory CoV/zone adjudication to prevent vendors from routing CoV appeals to a credit portal.',
    limitationNotice:
      'Credit scheme only; cannot override no-vending notifications or TVC survey omissions.',
    relatedRecordIds: ['SVD-IN-SVA-001'],
    nextRecordId: null,
  },
  {
    id: 'SVD-IN-CPG-005',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'CPGRAMS & Central RTI Online Scope Boundary for Municipal TVC Matters',
    authorityLevel: 'central',
    category: 'scheme_scope_boundary',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Centralized Public Grievance Redress and Monitoring System (CPGRAMS)',
      issuingAuthority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
      jurisdiction: 'Central Ministries & Participating State Portals',
      url: 'https://pgportal.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: ['relocation_or_eviction_notice', 'survey_omission_or_error'],
    officialRequirement:
      'CPGRAMS routes grievances to central ministries and participating state departments, whereas Central RTI Online (rtionline.gov.in) covers central public authorities only and is unsupported for municipal corporation PIO requests unless a State RTI portal applies.',
    explanatoryGuidance:
      'Use CPGRAMS only if a central agency (such as Railways or MoHUA) is involved or after checking whether your State connects to CPGRAMS. For municipal survey extracts, check your State RTI portal or ULB PIO desk.',
    maintainerNote:
      'Marked `partial` because municipal TVC grievances belong primarily at the ULB / GRC / State grievance portal.',
    limitationNotice:
      'Does not substitute for filing a timely objection with the local TVC or statutory GRC.',
    relatedRecordIds: ['SVD-IN-RTI-006'],
    nextRecordId: 'SVD-IN-RTI-006',
  },
  {
    id: 'SVD-IN-RTI-006',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Central RTI Online Portal — Out of Scope for State / Municipal ULB Survey Records',
    authorityLevel: 'central',
    category: 'scheme_scope_boundary',
    jurisdiction: {
      scope: 'central',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'RTI Online Portal (Central Government Public Authorities)',
      issuingAuthority: 'Department of Personnel and Training (DoPT)',
      jurisdiction: 'Central Public Authorities Only (Excludes Municipal ULBs)',
      url: 'https://rtionline.gov.in/',
      publicationDate: '2013-01-01',
      effectiveDate: '2013-01-01',
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'unsupported',
    freshnessTier: 'central_statutory_framework',
    supportedIssueTypes: ['survey_omission_or_error', 'vending_zone_reclassification'],
    officialRequirement:
      'Central RTI Online accepts information requests only for Central Government ministries/departments and Union Territory central bodies; municipal corporations and state TVCs require State RTI portals or municipal PIO counters.',
    explanatoryGuidance:
      'Never file a municipal TVC survey-extract RTI on the central portal unless your target authority is a central agency (e.g., Railways or Cantonment Board under MoD).',
    maintainerNote:
      'Explicitly tagged `unsupported` for state/ULB requests to prevent misrouted RTI filings.',
    limitationNotice:
      'Out of scope for state municipal corporations and local TVCs.',
    relatedRecordIds: ['SVD-IN-CPG-005'],
    nextRecordId: null,
  },
  {
    id: 'SVD-DL-SCH-007',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi Street Vendors Scheme, 2019 — Hearing & Allotment Tie-Break Clauses',
    authorityLevel: 'state',
    category: 'vending_zone_demarcation',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Delhi Street Vendors Scheme 2019 (Clauses 1.1.17 & 3.3.3)',
      issuingAuthority: 'Government of the National Capital Territory of Delhi',
      jurisdiction: 'NCT of Delhi (MCD / NDMC / Delhi Cantt. boundaries differ)',
      url: 'https://mcdonline.nic.in/stvendor/web/citizen/common/documents/stvscheme#page=27',
      publicationDate: '2019-10-04',
      effectiveDate: '2019-10-04',
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_vending_scheme',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'vending_zone_reclassification',
    ],
    officialRequirement:
      'Provides written hearing procedures for survey corrections and objections, and describes seniority, reservation, and draw mechanisms when demand exceeds notified vending-zone capacity.',
    explanatoryGuidance:
      'Check the current municipal invitation and ward-level TVC notices alongside the 2019 Scheme clauses; publication date is not a filing deadline.',
    maintainerNote:
      'Verified official MCD-hosted scheme PDF (#page=27); verify subsequent amendments locally.',
    limitationNotice:
      'Does not establish individual stall allotment; confirm active ward round with MCD/NDMC.',
    relatedRecordIds: ['SVD-DL-MCD-008', 'SVD-DL-NDMC-009', 'SVD-DL-PGM-011'],
    nextRecordId: 'SVD-DL-MCD-008',
  },
  {
    id: 'SVD-DL-MCD-008',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'MCD Street Vendor Citizen Portal & Help Desk (Missed Survey & Citizen Info)',
    authorityLevel: 'municipal',
    category: 'survey_record_access',
    jurisdiction: {
      scope: 'municipal',
      state: 'Delhi',
      district: 'Delhi ULB Zones',
      municipality: 'Municipal Corporation of Delhi (MCD)',
    },
    source: {
      title: 'MCD Street Vendor Citizen Portal',
      issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
      jurisdiction: 'MCD Wards Only (Excludes NDMC & Delhi Cantt.)',
      url: 'https://mcdonline.nic.in/stvendor/web/citizen/info',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'municipal_portal_and_helpline',
    supportedIssueTypes: ['survey_omission_or_error', 'cov_issuance_or_category', 'cov_renewal_or_fee'],
    officialRequirement:
      'MCD publishes citizen street-vendor registration/missed-survey intake guidance and lists Citizen Response Centre help-desk 155305 (support-mcd@mcd.nic.in) for portal support.',
    explanatoryGuidance:
      'Note that 155305 is portal help-desk support, not a direct ward TVC member contact. Confirm the active ward/zone TVC office and survey round before submitting records.',
    maintainerNote:
      'Verified HTTPS portal URL; portal page omits publication date (`null`).',
    limitationNotice:
      'Covers MCD jurisdiction only; does not cover NDMC or Delhi Cantonment areas.',
    relatedRecordIds: ['SVD-DL-SCH-007', 'SVD-DL-NDMC-009'],
    nextRecordId: 'SVD-DL-PGM-011',
  },
  {
    id: 'SVD-DL-NDMC-009',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'NDMC Street Vendor Survey Lists & Historical TVC Boundary Split',
    authorityLevel: 'tvc',
    category: 'survey_record_access',
    jurisdiction: {
      scope: 'tvc',
      state: 'Delhi',
      district: 'New Delhi',
      municipality: 'New Delhi Municipal Council (NDMC)',
    },
    source: {
      title: 'NDMC Street Vendor Survey — Published Eligible / Non-Eligible Lists',
      issuingAuthority: 'New Delhi Municipal Council (NDMC) Town Vending Committee',
      jurisdiction: 'NDMC Area Only (Distinct from MCD)',
      url: 'https://ndmc.gov.in/svs.aspx',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'conflicting',
    freshnessTier: 'tvc_notice_and_survey_roll',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'vending_zone_reclassification',
      'relocation_or_eviction_notice',
    ],
    officialRequirement:
      'NDMC indexes survey lists under eligible and not-eligible categories separately from MCD. Earlier NDMC TVC minutes (08-07-2020) recorded questions around pre-scheme 2018 survey continuity.',
    explanatoryGuidance:
      'Verify whether your stall site lies in NDMC or MCD before checking lists, and confirm with NDMC Enforcement/TVC whether a revised survey list supersedes older lists.',
    maintainerNote:
      'Marked `conflicting` so vendors check municipal boundary splits (MCD vs NDMC vs Cantonment) and confirm the latest revised list.',
    limitationNotice:
      'Survey category listing on svs.aspx does not confer a specific fixed stall number.',
    relatedRecordIds: ['SVD-DL-MCD-008', 'SVD-DL-NDMC-010'],
    nextRecordId: 'SVD-DL-PGM-011',
  },
  {
    id: 'SVD-DL-NDMC-010',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'NDMC Town Vending Committee Historical Minutes (08 July 2020 — Stale Archive Check)',
    authorityLevel: 'tvc',
    category: 'tvc_committee_process',
    jurisdiction: {
      scope: 'tvc',
      state: 'Delhi',
      district: 'New Delhi',
      municipality: 'New Delhi Municipal Council (NDMC)',
    },
    source: {
      title: 'NDMC TVC Meeting Minutes (08.07.2020)',
      issuingAuthority: 'NDMC Town Vending Committee (Enforcement Department)',
      jurisdiction: 'NDMC Area',
      url: 'https://www.ndmc.gov.in/departments/Departments/Enforcement/others/minutes-of-tvc-meeting-08.07.2020.pdf#page=2',
      publicationDate: '2020-07-08',
      effectiveDate: '2020-07-08',
      lastVerifiedDate: '2026-04-15',
    },
    verificationStatus: 'verified',
    freshnessTier: 'tvc_notice_and_survey_roll',
    supportedIssueTypes: ['survey_omission_or_error'],
    officialRequirement:
      'Historical committee minutes documenting discussions on the September 2018 survey status prior to the notified scheme.',
    explanatoryGuidance:
      'Historical archive only — ask NDMC for the latest TVC resolution and active survey list covering your zone.',
    maintainerNote:
      'Deliberately retains `2026-04-15` verification date (>30d threshold) so stale warnings block treating historical minutes as current rules.',
    limitationNotice:
      'Historical record only; must not be cited as current TVC zone or survey status.',
    relatedRecordIds: ['SVD-DL-NDMC-009'],
    nextRecordId: null,
  },
  {
    id: 'SVD-DL-PGM-011',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Delhi Public Grievance Monitoring System (PGMS)',
    authorityLevel: 'state',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'state',
      state: 'Delhi',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Delhi Public Grievance Monitoring System (PGMS)',
      issuingAuthority: 'Government of NCT of Delhi',
      jurisdiction: 'NCT of Delhi Departments & Local Bodies',
      url: 'https://pgms.delhi.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_renewal_or_fee',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Official GNCTD grievance monitoring portal routing complaints to Delhi municipal and urban development authorities.',
    explanatoryGuidance:
      'Retain your MCD/NDMC representation inward receipt first and cite it if escalating delay through PGMS.',
    maintainerNote:
      'Verified HTTPS portal on pgms.delhi.gov.in.',
    limitationNotice:
      'Does not replace statutory GRC hearings under Section 20 of the Street Vendors Act.',
    relatedRecordIds: ['SVD-DL-MCD-008'],
    nextRecordId: null,
  },
  {
    id: 'SVD-MH-BMC-012',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Brihanmumbai Municipal Corporation (BMC) Portal — Ward Vending & Licence Desks',
    authorityLevel: 'municipal',
    category: 'certificate_of_vending',
    jurisdiction: {
      scope: 'municipal',
      state: 'Maharashtra',
      district: 'Mumbai',
      municipality: 'Brihanmumbai Municipal Corporation (BMC)',
    },
    source: {
      title: 'MCGM / BMC Official Citizen Portal',
      issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
      jurisdiction: 'Greater Mumbai Municipal Area',
      url: 'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'municipal_portal_and_helpline',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'vending_zone_reclassification',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'BMC ward offices and TVC cells handle hawker survey rolls, CoV renewals, and detention receipts within Mumbai municipal limits.',
    explanatoryGuidance:
      'Always confirm the ward-level Licence / Removal of Encroachment receipt and verify whether a new municipal hawker zone notice was issued for your ward.',
    maintainerNote:
      'Marked `partial` because ward-wise Mumbai TVC rosters are published per municipal ward circular.',
    limitationNotice:
      'Covers BMC Mumbai only; Thane, Pune (PMC), and Nagpur ULBs use separate municipal portals.',
    relatedRecordIds: ['SVD-MH-APS-013'],
    nextRecordId: 'SVD-MH-APS-013',
  },
  {
    id: 'SVD-MH-APS-013',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Maharashtra Aaple Sarkar Grievance & Citizen Portal',
    authorityLevel: 'state',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'state',
      state: 'Maharashtra',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Aaple Sarkar Citizen Portal — Government of Maharashtra',
      issuingAuthority: 'Government of Maharashtra',
      jurisdiction: 'Maharashtra State & Urban Development Bodies',
      url: 'https://aaplesarkar.mahaonline.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_renewal_or_fee',
      'relocation_or_eviction_notice',
    ],
    officialRequirement:
      'Official Maharashtra state citizen portal for routing urban local body complaints and Urban Development Department representations.',
    explanatoryGuidance:
      'File ward-level TVC objections directly at your ULB first and attach the municipal inward number when using state portals.',
    maintainerNote:
      'Marked `partial` because individual municipal TVCs maintain local statutory hearing registers.',
    limitationNotice:
      'Cannot bypass statutory GRC jurisdiction under Maharashtra Street Vendors Rules.',
    relatedRecordIds: ['SVD-MH-BMC-012'],
    nextRecordId: null,
  },
  {
    id: 'SVD-TN-GCC-014',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Greater Chennai Corporation (GCC) Public Grievance Redressal (PGR)',
    authorityLevel: 'municipal',
    category: 'vending_zone_demarcation',
    jurisdiction: {
      scope: 'municipal',
      state: 'Tamil Nadu',
      district: 'Chennai',
      municipality: 'Greater Chennai Corporation (GCC)',
    },
    source: {
      title: 'GCC Public Grievance Redressal Portal',
      issuingAuthority: 'Greater Chennai Corporation (GCC)',
      jurisdiction: 'Chennai Corporation Zonal TVC Areas',
      url: 'https://erp.chennaicorporation.gov.in/pgr/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'municipal_portal_and_helpline',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'vending_zone_reclassification',
      'relocation_or_eviction_notice',
    ],
    officialRequirement:
      'Greater Chennai Corporation manages zonal Town Vending Committees, vending-zone notifications, and citizen grievance tickets for Chennai.',
    explanatoryGuidance:
      'Check your GCC Zone number and confirm whether a zonal TVC order reclassified the street before lodging a representation.',
    maintainerNote:
      'Verified HTTPS endpoint on erp.chennaicorporation.gov.in.',
    limitationNotice:
      'Covers Chennai Corporation limits only; other Tamil Nadu corporations/municipalities maintain separate desks.',
    relatedRecordIds: ['SVD-TN-CMC-015'],
    nextRecordId: 'SVD-TN-CMC-015',
  },
  {
    id: 'SVD-TN-CMC-015',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Tamil Nadu CM Special Cell Grievance Portal',
    authorityLevel: 'state',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'state',
      state: 'Tamil Nadu',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Chief Minister Special Cell Portal (Tamil Nadu)',
      issuingAuthority: 'Government of Tamil Nadu',
      jurisdiction: 'Tamil Nadu State & Municipal Administration',
      url: 'https://cmcell.tn.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: ['cov_renewal_or_fee', 'relocation_or_eviction_notice'],
    officialRequirement:
      'Routes state-level municipal administration complaints to the Commissioner of Municipal Administration or concerned District Collector.',
    explanatoryGuidance:
      'Always lodge written representations with the zonal TVC / Municipal Commissioner first and keep the acknowledgement slip.',
    maintainerNote:
      'Marked `partial` because municipal zonal TVCs hold primary survey/CoV files.',
    limitationNotice:
      'Not a substitute for statutory GRC filing.',
    relatedRecordIds: ['SVD-TN-GCC-014'],
    nextRecordId: null,
  },
  {
    id: 'SVD-KA-BBMP-016',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'BBMP Bengaluru — Zonal Vending & Ward Restructuring Uncertainty Notice',
    authorityLevel: 'municipal',
    category: 'tvc_committee_process',
    jurisdiction: {
      scope: 'municipal',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      municipality: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    },
    source: {
      title: 'BBMP Official Portal',
      issuingAuthority: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
      jurisdiction: 'Bengaluru Municipal Zones',
      url: 'https://bbmp.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'uncertain',
    freshnessTier: 'municipal_portal_and_helpline',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'vending_zone_reclassification',
    ],
    officialRequirement:
      'BBMP zones administer street vendor survey verification and CoV renewals in Bengaluru under Karnataka Street Vendors Rules.',
    explanatoryGuidance:
      'Verify your current Bengaluru ward and zonal office directly on bbmp.gov.in, as ward delimitation and TVC committee transitions can affect which zonal desk holds your file.',
    maintainerNote:
      'Tagged `uncertain` intentionally because direct per-zone TVC schedule links require live municipal confirmation.',
    limitationNotice:
      'Does not cover Mysuru, Hubballi-Dharwad, or other Karnataka ULBs.',
    relatedRecordIds: ['SVD-KA-IPG-017'],
    nextRecordId: 'SVD-KA-IPG-017',
  },
  {
    id: 'SVD-KA-IPG-017',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Karnataka iPGRS (Integrated Public Grievance Redressal System)',
    authorityLevel: 'state',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'state',
      state: 'Karnataka',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Karnataka iPGRS Portal',
      issuingAuthority: 'Government of Karnataka',
      jurisdiction: 'Karnataka State Urban Development & Municipal Bodies',
      url: 'https://ipgrs.karnataka.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'verified',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_renewal_or_fee',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Official Karnataka state grievance portal routing complaints to BBMP and Urban Development Department offices.',
    explanatoryGuidance:
      'Cite your zonal TVC acknowledgement or CoV number when escalating delays via iPGRS.',
    maintainerNote:
      'Verified HTTPS endpoint on ipgrs.karnataka.gov.in.',
    limitationNotice:
      'Escalation channel only; statutory appeals remain with the designated GRC/authority.',
    relatedRecordIds: ['SVD-KA-BBMP-016'],
    nextRecordId: null,
  },
  {
    id: 'SVD-UP-JAN-018',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Uttar Pradesh Jan Sunwai (IGRS) — Municipal & DUDA Escalation Route',
    authorityLevel: 'state',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'state',
      state: 'Uttar Pradesh',
      district: null,
      municipality: null,
    },
    source: {
      title: 'UP Jan Sunwai Samadhan Portal (IGRS)',
      issuingAuthority: 'Government of Uttar Pradesh',
      jurisdiction: 'Uttar Pradesh Districts, Nagar Nigams & DUDA',
      url: 'https://jansunwai.up.nic.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'partial',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'cov_renewal_or_fee',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Official Uttar Pradesh public grievance portal routing urban vending complaints to District Urban Development Agencies (DUDA), Nagar Nigams, and District Magistrates.',
    explanatoryGuidance:
      'Use Jan Sunwai alongside a written representation to your Nagar Nigam / DUDA TVC cell, keeping dated inward receipts.',
    maintainerNote:
      'Marked `partial` because individual UP Nagar Nigam TVC survey lists are published locally.',
    limitationNotice:
      'Does not publish live city-wise CoV lists or ward vending-zone maps.',
    relatedRecordIds: ['SVD-IN-SVA-001'],
    nextRecordId: null,
  },
  {
    id: 'SVD-DIST-GRC-019',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'District Grievance Redressal Committee (GRC) & District Legal Aid Registry (Unavailable Locally)',
    authorityLevel: 'district',
    category: 'grc_and_appeal_route',
    jurisdiction: {
      scope: 'district',
      state: 'All-India / Central',
      district: 'District-level (local registry unavailable)',
      municipality: null,
    },
    source: {
      title: 'District GRC Sitting Schedule & Contact Directory (Unverified Locally)',
      issuingAuthority: 'District Grievance Redressal Committee / Municipal Appellate Authority / DLSA',
      jurisdiction: 'Respective District / Municipal Area',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: null,
    },
    verificationStatus: 'missing',
    freshnessTier: 'grc_and_appeal_channel',
    supportedIssueTypes: [
      'survey_omission_or_error',
      'cov_issuance_or_category',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Section 20 of the Street Vendors Act, 2014 provides for a Grievance Redressal Committee constituted by the State Government to hear vendor disputes, with further appeal to the local authority.',
    explanatoryGuidance:
      'District GRC hearing dates, clerk counters, and free legal-aid clinic desks (DLSA) are not published in a unified national portal. Confirm the active GRC counter from your ULB notice board or District Legal Services Authority.',
    maintainerNote:
      'Intentionally keeps `url: null` and `verificationStatus: missing` rather than fabricating unverified district addresses or phonebooks.',
    limitationNotice:
      'Live district GRC hearing schedules and local phone directories are unavailable here.',
    relatedRecordIds: ['SVD-IN-SVA-001'],
    nextRecordId: null,
  },
  {
    id: 'SVD-TVC-INST-020',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Special Land-Owning Authority Boundary (Railways, Cantonment, Metro, Port & Private Campus)',
    authorityLevel: 'tvc',
    category: 'land_owning_jurisdiction_boundary',
    jurisdiction: {
      scope: 'tvc',
      state: 'All-India / Central',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Special Premises & Statutory Exclusion Boundary Check',
      issuingAuthority: 'Railway / Cantonment / Metro / Port / Estate Authority vs Municipal TVC',
      jurisdiction: 'Special Land-Owning Premises Across India',
      url: null,
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-27',
    },
    verificationStatus: 'conflicting',
    freshnessTier: 'tvc_notice_and_survey_roll',
    supportedIssueTypes: [
      'vending_zone_reclassification',
      'relocation_or_eviction_notice',
      'goods_seizure_receipt',
    ],
    officialRequirement:
      'Section 1(4) of the Street Vendors Act, 2014 excludes any land, premises, or trains owned and controlled by the Railways from the Act; Cantonment Boards and Metro/Airport/Port estates follow distinct central/statutory land regimes.',
    explanatoryGuidance:
      'If your vending site borders a railway station approach road, metro gate, or cantonment boundary, confirm on the municipal site plan whether the pavement belongs to the ULB or the special land-owning agency before filing a TVC objection.',
    maintainerNote:
      'Marked `conflicting` with `url: null` because municipal vs railway/cantonment parcel boundaries must be confirmed from official site records.',
    limitationNotice:
      'Municipal TVCs cannot allot pitches on land excluded under Section 1(4) or controlled by non-municipal statutory agencies.',
    relatedRecordIds: ['SVD-IN-SVA-001', 'SVD-IN-CPG-005'],
    nextRecordId: null,
  },
]);
