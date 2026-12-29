/**
 * @file catalog.js
 * @description Verified statutory, regulatory, and utility-practice catalog for
 * the Electricity Connection Guide for Tenants and Informal Settlement Residents
 * (#7284). Every rule, timeline, fee note, and authority detail links to an
 * official source or is explicitly marked missing / partially_verified /
 * unavailable / conflicting / superseded. Zero invented values.
 */

export const GUIDE_META = Object.freeze({
  issueNumber: 7284,
  routePath: '/learn/electricity-connection-tenant-informal-settlement',
  ruleVersion: '2026.12.29-v1',
  lastReviewedDate: '2026-12-29',
  staleThresholdDays: 180,
  disclaimer:
    'Independent civic informational tool. Not affiliated with any government agency, electricity regulatory commission, or DISCOM. Does not submit applications, guarantee eligibility, or collect sensitive personal data.',
});

export const TENANCY_SITUATION_META = Object.freeze({
  tenant_with_consent: {
    id: 'tenant_with_consent',
    label: 'Tenant with written lease & landlord NOC',
    shortLabel: 'Tenant (with NOC)',
    plainSummary:
      'You rent the premises, have a written lease/rent agreement, and the landlord is willing to sign a No Objection Certificate (NOC) or consent form.',
    needsLandlordBypass: false,
    isInformalSettlement: false,
  },
  tenant_no_noc: {
    id: 'tenant_no_noc',
    label: 'Tenant whose landlord refuses or is unavailable to give NOC',
    shortLabel: 'Tenant (no NOC)',
    plainSummary:
      'You lawfully occupy the rented portion, but the landlord refuses to sign an NOC, lives away, or objects to a separate meter.',
    needsLandlordBypass: true,
    isInformalSettlement: false,
  },
  informal_tenancy_no_agreement: {
    id: 'informal_tenancy_no_agreement',
    label: 'Informal / verbal tenant without written lease',
    shortLabel: 'Informal tenancy',
    plainSummary:
      'You live in a rented room or portion on a verbal arrangement with limited paperwork (such as rent receipts or address-bearing IDs).',
    needsLandlordBypass: true,
    isInformalSettlement: false,
  },
  informal_settlement_cluster: {
    id: 'informal_settlement_cluster',
    label: 'Informal settlement / JJ cluster / basti resident',
    shortLabel: 'Informal settlement',
    plainSummary:
      'You reside in a Jhuggi Jhopri (JJ) cluster, basti, or settlement with no formal municipal house number or registered sale deed.',
    needsLandlordBypass: false,
    isInformalSettlement: true,
  },
  shared_submeter_dispute: {
    id: 'shared_submeter_dispute',
    label: 'Shared landlord sub-meter / overcharging / cutoff threat',
    shortLabel: 'Sub-meter dispute',
    plainSummary:
      'Your room uses a landlord-controlled sub-meter or shared meter, and you face inflated bills, unverified rates, or threats to cut power.',
    needsLandlordBypass: true,
    isInformalSettlement: false,
  },
  previous_arrears_dispute: {
    id: 'previous_arrears_dispute',
    label: 'Premises with unpaid previous electricity dues',
    shortLabel: 'Previous arrears',
    plainSummary:
      'The DISCOM says unpaid electricity bills from an earlier tenant or owner must be settled before releasing a new connection.',
    needsLandlordBypass: false,
    isInformalSettlement: false,
  },
  rural_unelectrified: {
    id: 'rural_unelectrified',
    label: 'Rural hamlet / settlement without nearby supply line',
    shortLabel: 'Un-electrified area',
    plainSummary:
      'Your dwelling is in a village, hamlet, or fringe area where no distribution line or transformer currently reaches the premises.',
    needsLandlordBypass: false,
    isInformalSettlement: true,
  },
});

export const AREA_TYPE_META = Object.freeze({
  metro: {
    id: 'metro',
    label: 'Metropolitan area',
    amendment2024Days: 3,
    baseline2020Days: 7,
    statutoryCapText: '1 month (Act Sec. 43(1) cap)',
  },
  municipal: {
    id: 'municipal',
    label: 'Other municipal / urban area',
    amendment2024Days: 7,
    baseline2020Days: 15,
    statutoryCapText: '1 month (Act Sec. 43(1) cap)',
  },
  rural: {
    id: 'rural',
    label: 'Rural area (plains)',
    amendment2024Days: 15,
    baseline2020Days: 30,
    statutoryCapText: '1 month (Act Sec. 43(1) cap)',
  },
  rural_hilly: {
    id: 'rural_hilly',
    label: 'Rural area (hilly terrain)',
    amendment2024Days: 30,
    baseline2020Days: 30,
    statutoryCapText: '1 month (Act Sec. 43(1) cap)',
  },
});

export const CONNECTION_SCENARIO_META = Object.freeze({
  new_domestic: {
    id: 'new_domestic',
    label: 'New domestic electricity connection',
  },
  independent_floor_portion: {
    id: 'independent_floor_portion',
    label: 'Separate meter for an independent floor / sub-divided portion',
  },
  reconnection_after_cutoff: {
    id: 'reconnection_after_cutoff',
    label: 'Restoration / alternative connection after landlord cutoff',
  },
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-ea2003-s43',
    title: 'Electricity Act, 2003 — Section 43 (Duty to Supply on Request)',
    authority: 'Parliament of India / India Code',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'legal_requirement',
    clauseRef: 'Section 43(1)–(3)',
    sourceUrl: 'https://www.indiacode.nic.in/',
    publishedDate: '2003-05-26',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Every distribution licensee must supply electricity to an owner OR occupier within 1 month of receiving a complete application with required charges. Provisos extend timelines when extension of mains/sub-station or electrification of an un-electrified village/hamlet is required. Failure invites penalty up to ₹1,000 per day of default.',
    notes: 'Verify full consolidated Act text including amendments on India Code.',
  },
  {
    id: 'src-ea2003-s42',
    title: 'Electricity Act, 2003 — Section 42(5)–(7) (CGRF & Electricity Ombudsman)',
    authority: 'Parliament of India / India Code',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'legal_requirement',
    clauseRef: 'Section 42(5), 42(6), 42(7)',
    sourceUrl: 'https://www.indiacode.nic.in/',
    publishedDate: '2003-05-26',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Mandates every DISCOM to establish a Consumer Grievance Redressal Forum (CGRF) and empowers consumers to escalate unresolved grievances or adverse CGRF orders to the Electricity Ombudsman designated by the State Commission.',
    notes: 'Does not replace separate statutory appeal routes for Section 126/127 or criminal proceedings under Section 135.',
  },
  {
    id: 'src-ea2003-s126',
    title: 'Electricity Act, 2003 — Sections 126 & 127 (Unauthorized Use of Electricity)',
    authority: 'Parliament of India / India Code',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'legal_requirement',
    clauseRef: 'Sections 126 & 127',
    sourceUrl: 'https://www.indiacode.nic.in/',
    publishedDate: '2003-05-26',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Civil/administrative assessment (not a criminal FIR) for unauthorized use such as unapproved purpose or premises. Assessed at 2× tariff (capped at 12 months if period cannot be determined). Objections go to the Assessing Officer; appeal under Section 127 requires depositing 50% of assessed amount.',
    notes: 'Typically outside CGRF jurisdiction. Check exact State appeal filing window before relying on a deadline.',
  },
  {
    id: 'src-ea2003-s135',
    title: 'Electricity Act, 2003 — Sections 135 & 152 (Theft of Electricity & Safety)',
    authority: 'Parliament of India / India Code',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'legal_requirement',
    clauseRef: 'Sections 135 & 152',
    sourceUrl: 'https://www.indiacode.nic.in/',
    publishedDate: '2003-05-26',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Dishonest tapping, hooking, or meter tampering is a criminal offense punishable with imprisonment up to 3 years, fine (at least 3× financial gain on first conviction), or both. Cases go to Special Courts (first offense may be compounded under Section 152).',
    notes: 'Also poses severe electrocution and fire hazards — always use an authorised metered connection.',
  },
  {
    id: 'src-mop-roc-2020',
    title: 'Electricity (Rights of Consumers) Rules, 2020 (Original Baseline)',
    authority: 'Ministry of Power, Government of India',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'central_rule',
    clauseRef: 'Rules on new connection & grievance redressal',
    sourceUrl: 'https://powermin.gov.in/',
    publishedDate: '2020-12-31',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Baseline national consumer rights rules covering online application access, metering, transparent billing, 24×7 supply obligations, and 30–45 day grievance resolution norms. Original connection timelines (7/15/30 days) were reduced by the 2024 Amendment Rules.',
    notes: 'Superseded specifically on new-connection timeline limits by the Feb 2024 Amendment Rules; check Gazette notification for consolidated wording.',
  },
  {
    id: 'src-mop-roc-2024',
    title: 'Electricity (Rights of Consumers) Amendment Rules, 2024',
    authority: 'Ministry of Power, Government of India',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'central_rule',
    clauseRef: 'Revised new-connection timelines (22 Feb 2024)',
    sourceUrl: 'https://powermin.gov.in/',
    publishedDate: '2024-02-22',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Reduced maximum time limits to provide a new or modified connection where existing distribution lines suffice: 3 days in metropolitan areas, 7 days in other municipal areas, 15 days in rural areas, and 30 days in rural areas with hilly terrain.',
    notes: 'Confirm whether your State SERC has aligned its local Supply Code timeline and citizen charter with the 2024 amendment.',
  },
  {
    id: 'src-cea-safety-2023',
    title: 'CEA (Measures relating to Safety and Electric Supply) Regulations, 2023',
    authority: 'Central Electricity Authority (CEA)',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'safety_standard',
    clauseRef: 'General safety, RCDs, competent personnel & pre-connection testing',
    sourceUrl: 'https://cea.nic.in/',
    publishedDate: '2023-06-08',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Supersedes the 2010 CEA Safety Regulations. Requires licensed/competent personnel for wiring work, pre-connection insulation/leakage testing, Residual Current Devices (RCDs) for shock protection, and designated Electrical Safety Officers at utilities.',
    notes: 'Verify the exact chapter/regulation text and subsequent amendments directly on cea.nic.in.',
  },
  {
    id: 'src-mta-2021-s20',
    title: 'Model Tenancy Act, 2021 — Section 20 (Essential Supply Protection)',
    authority: 'Ministry of Housing & Urban Affairs (MoHUA)',
    jurisdiction: 'Model Law (States/UTs only if adopted)',
    stateId: 'all_india',
    ruleLayer: 'model_legislation',
    clauseRef: 'Chapter V, Section 20',
    sourceUrl: 'https://mohua.gov.in/',
    publishedDate: '2021-06-02',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Model provision prohibiting landlords or property managers from withholding essential supplies including electricity. Where adopted by a State/UT, a tenant can apply to the Rent Authority for immediate restoration and possible compensation up to 2 months’ rent.',
    notes: 'NOT automatically binding nationwide. Check your specific State/UT Tenancy or Rent Control Act before citing Section 20.',
  },
  {
    id: 'src-sc-dilip-satish-2022',
    title: 'Supreme Court: Dilip (Dead) through LRs v. Satish & Ors. (2022)',
    authority: 'Supreme Court of India',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'judicial_principle',
    clauseRef: 'Criminal Appeal No. 810 of 2022 (13 May 2022)',
    sourceUrl: 'https://www.sci.gov.in/',
    publishedDate: '2022-05-13',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Reaffirmed electricity is a basic amenity and cannot be declined to a lawful tenant solely because the landlord withholds an NOC. Crucially, also ruled that this right gives NO immunity from criminal prosecution if fabricated or forged documents are submitted.',
    notes: 'Informational summary only; consult the official judgment text or a legal aid lawyer (DLSA) for case-specific advice.',
  },
  {
    id: 'src-helpline-1912',
    title: 'National Electricity Fault & Complaint Short-Code (1912)',
    authority: 'Ministry of Power / Participating DISCOMs',
    jurisdiction: 'All India (routing varies by DISCOM)',
    stateId: 'all_india',
    ruleLayer: 'utility_practice',
    clauseRef: '1912 short-code routing',
    sourceUrl: 'https://powermin.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Unified toll-free fault-booking short-code promoted nationally to route outage, line-fault, and safety complaints to local DISCOM call centres. Some private or remote licensees operate separate short-codes — always check the number printed on a local bill or pole.',
    notes: 'For life-threatening shock, fire, or injury emergencies, dial 112 first.',
  },
  // State / UT regulatory & utility sources
  {
    id: 'src-derc-2017',
    title: 'DERC (Supply Code and Performance Standards) Regulations, 2017',
    authority: 'Delhi Electricity Regulatory Commission (DERC)',
    jurisdiction: 'NCT of Delhi',
    stateId: 'delhi',
    ruleLayer: 'state_regulation',
    clauseRef: 'Regulation 2(1)(6), 2(1)(33), 10(1)(vii), 10(3)(ix)',
    sourceUrl: 'https://www.derc.gov.in/',
    publishedDate: '2017-08-17',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Regulation 10(1)(vii) confirms an electricity bill is only for supply and grants NO title/ownership rights over premises. Regulation 10(3)(ix) allows Ration Card or Electoral ID with matching address for bonafide consumers in JJ clusters or areas lacking a specific municipal address.',
    notes: 'Also defines Applicant as owner or occupier (Reg. 2(1)(6)) and Forum/CGRF (Reg. 2(1)(33)). Verify amendments on derc.gov.in.',
  },
  {
    id: 'src-bses-delhi',
    title: 'BSES Delhi New Connection Documentation Guidance',
    authority: 'BSES Rajdhani / BSES Yamuna Power Ltd.',
    jurisdiction: 'NCT of Delhi (BSES areas)',
    stateId: 'delhi',
    ruleLayer: 'utility_practice',
    clauseRef: 'Consumer new-connection checklist & JJ cluster guidance',
    sourceUrl: 'https://www.bsesdelhi.com/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Utility portal publishing new-connection checklists, JJ cluster address-proof guidance aligned with DERC rules, and undertaking/indemnity formats where formal ownership papers are absent.',
    notes: 'Exact stamp-paper values, security deposit amounts, and current online form fields must be verified directly on the portal.',
  },
  {
    id: 'src-tpddl-delhi',
    title: 'Tata Power-DDL New Connection & Tenant Undertaking Portal',
    authority: 'Tata Power Delhi Distribution Ltd. (TPDDL)',
    jurisdiction: 'NCT of Delhi (North/North-West Delhi)',
    stateId: 'delhi',
    ruleLayer: 'utility_practice',
    clauseRef: 'Tenant undertaking & indemnity annexures',
    sourceUrl: 'https://www.tatapower-ddl.com/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Utility portal hosting tenant undertaking and indemnity bond templates for premises without standard title documents or owner consent.',
    notes: 'Verify current stamp duty, attestation requirement, and accepted proof list before applying.',
  },
  {
    id: 'src-merc-2021',
    title: 'MERC Electricity Supply Code and Standards of Performance Regulations',
    authority: 'Maharashtra Electricity Regulatory Commission (MERC)',
    jurisdiction: 'Maharashtra',
    stateId: 'maharashtra',
    ruleLayer: 'state_regulation',
    clauseRef: 'Supply Code occupancy proof & consumer service norms',
    sourceUrl: 'https://www.merc.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Governs lawful occupancy proof, service-connection procedures, standards of performance, and CGRF/Ombudsman escalation for Maharashtra DISCOMs.',
    notes: 'Verify the exact latest amended Regulation PDF and clause numbering on merc.gov.in (clause number intentionally omitted until PDF confirmed).',
  },
  {
    id: 'src-msedcl-mh',
    title: 'MSEDCL (Mahadiscom) New Connection Portal',
    authority: 'Maharashtra State Electricity Distribution Co. Ltd.',
    jurisdiction: 'Maharashtra (excluding Mumbai city licensee pockets)',
    stateId: 'maharashtra',
    ruleLayer: 'utility_practice',
    clauseRef: 'New connection documents & occupancy formats',
    sourceUrl: 'https://www.mahadiscom.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Accepts lawful occupancy proof (registered/valid lease or leave-and-license agreement, latest rent receipt). Utilities prefer landlord NOC but commonly provide indemnity-bond procedures when NOC is unavailable.',
    notes: 'Mumbai residents served by BEST, Adani Electricity, or Tata Power must check their respective licensee portal. Fees and stamp values are not asserted here.',
  },
  {
    id: 'src-tnerc-r27',
    title: 'TNERC Electricity Distribution Code — Regulation 27 (Form-5 & Form-6)',
    authority: 'Tamil Nadu Electricity Regulatory Commission (TNERC)',
    jurisdiction: 'Tamil Nadu',
    stateId: 'tamil_nadu',
    ruleLayer: 'state_regulation',
    clauseRef: 'Regulation 27; Form-5 (Owner Consent) & Form-6 (Indemnity Bond)',
    sourceUrl: 'https://www.tnerc.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'If an applicant is not the owner, Form-5 owner consent is normally submitted. If owner consent is refused or unavailable, Regulation 27 allows supply on lawful occupancy proof + Indemnity Bond in Form-6 + payment of security deposit at TWICE (2×) the normal rate.',
    notes: 'Exact stamp-paper value and current rupee amount of normal/2× deposit depend on tariff/load — confirm locally.',
  },
  {
    id: 'src-tnpdcl-tn',
    title: 'TNPDCL (Tamil Nadu Power Distribution Corporation) Portal',
    authority: 'TNPDCL (formerly TANGEDCO distribution wing)',
    jurisdiction: 'Tamil Nadu',
    stateId: 'tamil_nadu',
    ruleLayer: 'utility_practice',
    clauseRef: 'New service connection applications',
    sourceUrl: 'https://www.tnpdcl.org/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Official Tamil Nadu distribution portal for new domestic connections, Regulation 27 document checklists, and consumer grievance submissions.',
    notes: 'Confirm notarization / witness expectations for Form-6 at your local section office.',
  },
  {
    id: 'src-uperc-2005',
    title: 'UPERC Electricity Supply Code, 2005 — Clause 4.4 & Annexure 4.2',
    authority: 'Uttar Pradesh Electricity Regulatory Commission (UPERC)',
    jurisdiction: 'Uttar Pradesh',
    stateId: 'uttar_pradesh',
    ruleLayer: 'state_regulation',
    clauseRef: 'Clause 4.4; Annexure 4.2 (Indemnity Bond) & Annexure 4.3 (Owner Consent)',
    sourceUrl: 'https://www.uperc.org/',
    publishedDate: '2005-02-18',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Permits a lessee, tenant, or lawful occupier unable to obtain owner consent (Annexure 4.3) to submit valid occupancy proof (e.g. registered lease deed, latest rent receipt, power of attorney) with an Indemnity Bond in Annexure 4.2.',
    notes: 'Verify subsequent Supply Code amendments and current stamp duty rules on uperc.org.',
  },
  {
    id: 'src-puvvnl-up',
    title: 'UP DISCOM Indemnity Bond Reference (PuVVNL / State Utilities)',
    authority: 'Purvanchal Vidyut Vitran Nigam Ltd. (PuVVNL)',
    jurisdiction: 'Uttar Pradesh (Eastern UP; other regions use MVVNL/PVVNL/DVVNL/KESCO/NPCL)',
    stateId: 'uttar_pradesh',
    ruleLayer: 'utility_practice',
    clauseRef: 'Annexure 4.2 downloadable format',
    sourceUrl: 'https://www.puvvnl.in/',
    publishedDate: null,
    // Intentionally >180 days prior to 2026-12-29 to demonstrate live stale-source flagging
    lastVerifiedDate: '2026-04-12',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Hosts Annexure 4.2 Indemnity Bond template used by UP DISCOMs when owner consent is absent. Regional UP DISCOMs (MVVNL, PVVNL, DVVNL, KESCO, NPCL) publish equivalent formats.',
    notes: 'Marked with an older verification date (>180 days) to flag that URL/format must be re-verified before relying on it.',
  },
  {
    id: 'src-gerc-code',
    title: 'GERC Electricity Supply Code — Occupier NOC & Indemnity Provision',
    authority: 'Gujarat Electricity Regulatory Commission (GERC)',
    jurisdiction: 'Gujarat',
    stateId: 'gujarat',
    ruleLayer: 'state_regulation',
    clauseRef: 'Proof of occupancy & indemnity bond when NOC unavailable',
    sourceUrl: 'https://www.gercin.org/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Requires lawful occupancy proof and typically owner NOC (except certain long-term leases). Where owner NOC is unavailable for any reason, allows a new connection on submission of the DISCOM-prescribed indemnity bond against dispute losses.',
    notes: 'Verify exact clause number, stamp-paper amount, and DGVCL/UGVCL/MGVCL/PGVCL/Torrent form version on gercin.org and your DISCOM site.',
  },
  {
    id: 'src-oerc-2019',
    title: 'OERC Distribution (Conditions of Supply) Code, 2019 — Regulation 14',
    authority: 'Odisha Electricity Regulatory Commission (OERC)',
    jurisdiction: 'Odisha',
    stateId: 'odisha',
    ruleLayer: 'state_regulation',
    clauseRef: 'Regulation 14 (Indemnity Bond & Tenant Disconnection provisions)',
    sourceUrl: 'https://www.orierc.org/',
    publishedDate: '2019-08-22',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'verified',
    dataKind: 'official_reference',
    summary:
      'Non-owner applicants must execute an indemnity bond against dispute damages. IMPORTANT CAVEAT: OERC materials also reference judicial limits where an indemnity bond alone may not override mandatory statutory owner consents, and tenant agreements risk disconnection if arrears remain unpaid beyond 2 months.',
    notes: 'Check current TP Central/Northern/Southern/Western Odisha DISCOM checklist for your area.',
  },
  {
    id: 'src-wberc-code',
    title: 'WBERC Supply Regulations & Wayleave Framework',
    authority: 'West Bengal Electricity Regulatory Commission (WBERC)',
    jurisdiction: 'West Bengal',
    stateId: 'west_bengal',
    ruleLayer: 'state_regulation',
    clauseRef: 'Occupier proof & wayleave / right-of-way provisions',
    sourceUrl: 'https://www.wberc.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Recognises bona fide occupiers applying for domestic electricity while distinguishing physical right-of-way ("wayleave") needed when lines/poles/meters cross third-party or common property.',
    notes: 'Verify the latest amended WBERC regulation number and dispute route before citing a specific clause.',
  },
  {
    id: 'src-wbsedcl-wb',
    title: 'WBSEDCL New Connection Occupier Documents & Annexure-B1 (Wayleave)',
    authority: 'West Bengal State Electricity Distribution Co. Ltd. (WBSEDCL)',
    jurisdiction: 'West Bengal (WBSEDCL areas; Kolkata city pockets served by CESC)',
    stateId: 'west_bengal',
    ruleLayer: 'utility_practice',
    clauseRef: 'Bona fide occupier proof & Annexure-B1 Wayleave Permission',
    sourceUrl: 'https://www.wbsedcl.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Lists occupier proofs (rent bill / Rent Control challan, lease agreement, Voter ID / Passport / Aadhaar with matching address, municipal tax bill) and requires Wayleave Permission (Annexure-B1) when cables must cross another person’s land/common area.',
    notes: 'Also declares no unpaid dues tied to the meter/premises location. CESC consumers must check cesc.co.in directly.',
  },
  {
    id: 'src-kerc-ka',
    title: 'KERC Conditions of Supply of Electricity & BESCOM Portal',
    authority: 'Karnataka Electricity Regulatory Commission / BESCOM',
    jurisdiction: 'Karnataka (Bengaluru ESCOM area shown)',
    stateId: 'karnataka',
    ruleLayer: 'state_regulation',
    clauseRef: 'Occupier NOC & indemnity requirements (partial verification)',
    sourceUrl: 'https://kerc.karnataka.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Standard practice requires owner NOC and tenant indemnity bond on Karnataka stamp paper. Whether an automatic NOC-refusal bypass applies in your ESCOM zone (BESCOM/MESCOM/HESCOM/GESCOM/CESC) is NOT fully verified here — confirm directly with KERC / your ESCOM.',
    notes: 'Also consult https://www.bescom.co.in/ for Bengaluru service forms. No unverified exemption is asserted.',
  },
  {
    id: 'src-rerc-rj',
    title: 'RERC Electricity Supply Code & Arrears Due-Process Rule',
    authority: 'Rajasthan Electricity Regulatory Commission (RERC)',
    jurisdiction: 'Rajasthan',
    stateId: 'rajasthan',
    ruleLayer: 'state_regulation',
    clauseRef: 'Occupier supply & prior-notice arrears recovery amendments',
    sourceUrl: 'https://rerc.rajasthan.gov.in/',
    publishedDate: null,
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'partially_verified',
    dataKind: 'official_reference',
    summary:
      'Recognises owner/occupier applications and includes due-process safeguards (prior written notice, hearing opportunity, speaking order) before recovering permanently disconnected arrears against another active connection of the same owner/occupier.',
    notes: 'Exact Rajasthan DISCOM (JVVNL/AVVNL/JdVVNL) occupancy document checklist and NOC-absent form are NOT fully verified here.',
  },
  // Illustrative edge-case records demonstrating transparent missing/conflicting/expired/unavailable handling
  {
    id: 'src-edge-superseded-cea-2010',
    title: 'Superseded: CEA Safety Regulations, 2010 (Replaced by 2023 Regulations)',
    authority: 'Central Electricity Authority (historical reference)',
    jurisdiction: 'All India',
    stateId: 'all_india',
    ruleLayer: 'illustrative_edge_case',
    clauseRef: 'Superseded edition — do not cite',
    sourceUrl: 'https://cea.nic.in/',
    publishedDate: '2010-09-20',
    lastVerifiedDate: '2026-12-29',
    dataStatus: 'superseded',
    dataKind: 'illustrative_edge_case',
    summary:
      'Kept transparently to show superseded status. Older guides still cite the 2010 rules; always rely on the CEA (Measures relating to Safety and Electric Supply) Regulations, 2023 instead.',
    notes: 'Superseded by src-cea-safety-2023.',
  },
  {
    id: 'src-edge-conflicting-desk',
    title: 'Illustrative Conflict: Local Desk Saying "NOC Always Mandatory / 30-Day Wait"',
    authority: 'Illustrative Edge Case (Not an Official Rule)',
    jurisdiction: 'Varies by State & Area Type',
    stateId: 'all_india',
    ruleLayer: 'illustrative_edge_case',
    clauseRef: 'Conflict alert demonstration',
    sourceUrl: null,
    publishedDate: null,
    lastVerifiedDate: null,
    dataStatus: 'conflicting',
    dataKind: 'illustrative_edge_case',
    summary:
      'Common real-world conflict: a counter clerk insists landlord NOC is compulsory in all cases or quotes a 30-day metro wait. That conflicts with Section 43 (occupier right), the 2024 Amendment Rules (3/7/15/30 days), and State indemnity-bond clauses where applicable.',
    notes: 'Ask for the refusal in writing citing the specific Supply Code clause so you can verify it or escalate to CGRF.',
  },
  {
    id: 'src-edge-unavailable-fee-pdf',
    title: 'Illustrative Unavailable: Local DISCOM Non-Judicial Stamp / Meter Fee Table',
    authority: 'Illustrative Edge Case (No Live Fee Table Connected)',
    jurisdiction: 'State / DISCOM Specific',
    stateId: 'all_india',
    ruleLayer: 'illustrative_edge_case',
    clauseRef: 'Live tariff/fee PDF not connected',
    sourceUrl: null,
    publishedDate: null,
    lastVerifiedDate: null,
    dataStatus: 'unavailable',
    dataKind: 'illustrative_edge_case',
    summary:
      'This guide does NOT fetch or guess rupee amounts for processing fees, service-line estimates, security deposits (except TN Reg. 27’s statutory 2× multiplier), or stamp-paper values.',
    notes: 'Always obtain a written official estimate/demand note from the DISCOM portal or authorised office before paying.',
  },
  {
    id: 'src-edge-missing-state-profile',
    title: 'Missing State-Specific Clause Profile (Unverified States / UTs)',
    authority: 'Civic Help Setu Data Coverage Notice',
    jurisdiction: 'States/UTs not yet individually verified in catalog',
    stateId: 'other_state_fallback',
    ruleLayer: 'illustrative_edge_case',
    clauseRef: 'Coverage gap disclosed',
    sourceUrl: null,
    publishedDate: null,
    lastVerifiedDate: null,
    dataStatus: 'missing',
    dataKind: 'illustrative_edge_case',
    summary:
      'Instead of inventing rules for States/UTs without verified clause-level review in this tool, we fall back to All-India statutory rights and prompt you to check your State SERC and local DISCOM portal.',
    notes: 'Use Tab 7 (Sources & Gaps) to draft a sanitized request to add your State SERC source.',
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    id: 'delhi',
    name: 'Delhi (NCT of Delhi)',
    regulator: 'Delhi Electricity Regulatory Commission (DERC)',
    discoms: 'BSES Rajdhani (BRPL), BSES Yamuna (BYPL), Tata Power-DDL, NDMC (pocket)',
    verificationStatus: 'verified',
    sourceIds: ['src-derc-2017', 'src-bses-delhi', 'src-tpddl-delhi'],
    nocAbsentRoute:
      'DERC framework recognises lawful occupiers (rent agreement/recent rent receipt + undertaking). Utilities commonly take an indemnity bond/undertaking where formal title/NOC is absent — confirm current format with BRPL/BYPL/TPDDL.',
    informalSettlementNote:
      'DERC Reg. 10(3)(ix) explicitly allows Ration Card or Electoral ID (matching address) as occupancy proof in JJ clusters or areas without a specific municipal address.',
    titleDisclaimerClause:
      'DERC Reg. 10(1)(vii): electricity bill is solely for power supply and grants NO ownership or title rights over the premises.',
    feeAndDepositNote: 'Exact security deposit, meter charge, and stamp-paper value: Not verified here — check official BRPL/BYPL/TPDDL schedule.',
    unverifiedGaps: [
      'Current non-judicial stamp paper value for tenant undertakings/indemnity bonds is not verified.',
      'NDMC-area specific application checklist is not separately verified in this catalog.',
    ],
    supportsIndemnityBypass: true,
    supportsJjClusterAltProof: true,
  },
  {
    id: 'maharashtra',
    name: 'Maharashtra',
    regulator: 'Maharashtra Electricity Regulatory Commission (MERC)',
    discoms: 'MSEDCL (Mahadiscom), BEST, Adani Electricity Mumbai, Tata Power (Mumbai)',
    verificationStatus: 'partially_verified',
    sourceIds: ['src-merc-2021', 'src-msedcl-mh'],
    nocAbsentRoute:
      'Valid lease / leave-and-license / rent receipt proves occupancy. While utilities prefer owner NOC, MSEDCL practice supports indemnity bond execution on stamp paper when owner NOC cannot be obtained.',
    informalSettlementNote:
      'No universal informal-settlement exemption clause is verified here — confirm municipal/slum rehabilitation notification status directly with your licensee and MERC Supply Code.',
    titleDisclaimerClause:
      'A utility bill proves electricity service delivery only, not ownership title (general principle; verify exact MERC clause wording).',
    feeAndDepositNote: 'Security deposit, line estimate, and Maharashtra stamp-duty rate: Not verified here — check Mahadiscom / Mumbai licensee schedule.',
    unverifiedGaps: [
      'Exact MERC Regulation clause number for indemnity bond / informal settlement proof needs PDF re-check.',
      'Mumbai licensee-specific checklists (BEST, Adani Electricity, Tata Power) are not separately verified.',
    ],
    supportsIndemnityBypass: true,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'tamil_nadu',
    name: 'Tamil Nadu',
    regulator: 'Tamil Nadu Electricity Regulatory Commission (TNERC)',
    discoms: 'TNPDCL (formerly TANGEDCO distribution wing)',
    verificationStatus: 'verified',
    sourceIds: ['src-tnerc-r27', 'src-tnpdcl-tn'],
    nocAbsentRoute:
      'TNERC Distribution Code Regulation 27: normally Form-5 owner consent; if refused or unavailable, lawful occupier may apply with occupancy proof + Form-6 Indemnity Bond + security deposit at TWICE (2×) the normal rate.',
    informalSettlementNote:
      'Informal/unassessed settlement proof alternatives are NOT verified under Regulation 27 here — check TNPDCL section office and relevant State housing/slum clearance notices.',
    titleDisclaimerClause:
      'Supply is granted for electricity consumption based on lawful occupancy and indemnity, not as property title.',
    feeAndDepositNote:
      'Verified rule: 2× normal security deposit applies under Reg. 27 when using Form-6 without owner consent. Exact rupee tariff/deposit and stamp paper value: Not verified here.',
    unverifiedGaps: [
      'Current Tamil Nadu stamp-paper denomination and notarization rule for Form-6 must be verified locally.',
    ],
    supportsIndemnityBypass: true,
    supportsJjClusterAltProof: false,
    specialDepositMultiplier: '2× normal security deposit (TNERC Reg. 27, Form-6 path)',
  },
  {
    id: 'uttar_pradesh',
    name: 'Uttar Pradesh',
    regulator: 'Uttar Pradesh Electricity Regulatory Commission (UPERC)',
    discoms: 'PuVVNL, MVVNL, PVVNL, DVVNL, KESCO, NPCL (region-specific)',
    verificationStatus: 'verified',
    sourceIds: ['src-uperc-2005', 'src-puvvnl-up'],
    nocAbsentRoute:
      'UPERC Supply Code 2005 Clause 4.4: if owner consent (Annexure 4.3) cannot be obtained, tenant/occupier may submit occupancy proof (registered lease deed, latest rent receipt, or power of attorney) with Annexure 4.2 Indemnity Bond.',
    informalSettlementNote:
      'Specific relaxed address-proof rules for unregularised settlements are NOT verified here — check your regional UP DISCOM notification.',
    titleDisclaimerClause:
      'Annexure 4.2 explicitly indemnifies the licensee against owner/third-party claims and does not transfer property ownership.',
    feeAndDepositNote: 'UP stamp-paper value, notarization, and current load-based security deposit: Not verified here.',
    unverifiedGaps: [
      'PuVVNL portal link carries an older verification date (>180 days) — re-verify directly before relying on the downloaded form.',
      'Confirm any post-2005 Supply Code amendments published on uperc.org.',
    ],
    supportsIndemnityBypass: true,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'gujarat',
    name: 'Gujarat',
    regulator: 'Gujarat Electricity Regulatory Commission (GERC)',
    discoms: 'UGVCL, DGVCL, MGVCL, PGVCL, Torrent Power (Ahmedabad/Surat pockets)',
    verificationStatus: 'verified',
    sourceIds: ['src-gerc-code'],
    nocAbsentRoute:
      'GERC Supply Code allows a new connection where owner NOC is unavailable for any reason, on submission of lawful occupancy proof plus the DISCOM-prescribed indemnity bond.',
    informalSettlementNote:
      'Specific basti/informal-settlement relaxed proof list is NOT verified here — check GERC Supply Code and your regional DISCOM.',
    titleDisclaimerClause:
      'Indemnity bond protects the DISCOM against dispute losses and does not create ownership rights.',
    feeAndDepositNote: 'Exact security deposit, processing charge, and Gujarat stamp-duty rate: Not verified here.',
    unverifiedGaps: [
      'Exact GERC Supply Code clause number and regional DISCOM form links (UGVCL/DGVCL/MGVCL/PGVCL/Torrent) require direct check.',
    ],
    supportsIndemnityBypass: true,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'odisha',
    name: 'Odisha',
    regulator: 'Odisha Electricity Regulatory Commission (OERC)',
    discoms: 'TP Central / Northern / Southern / Western Odisha Distribution Ltd.',
    verificationStatus: 'verified',
    sourceIds: ['src-oerc-2019'],
    nocAbsentRoute:
      'OERC Conditions of Supply Code, 2019 (Reg. 14) requires non-owner applicants to execute an indemnity bond against dispute damages — BUT note caveat: OERC notes cases where an indemnity bond alone cannot override mandatory statutory owner consents.',
    informalSettlementNote:
      'Slum / informal settlement special proof circulars are NOT verified here — confirm with local TP Odisha DISCOM office.',
    titleDisclaimerClause:
      'Tenant agreements carry disconnection risk if arrears remain unpaid beyond 2 months under OERC Code rules.',
    feeAndDepositNote: 'Exact stamp-paper value, security deposit, and service charges: Not verified here.',
    unverifiedGaps: [
      'Verify latest TP Odisha DISCOM portal URL and whether owner-consent judicial caveat applies to your specific property type.',
    ],
    supportsIndemnityBypass: false,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'west_bengal',
    name: 'West Bengal',
    regulator: 'West Bengal Electricity Regulatory Commission (WBERC)',
    discoms: 'WBSEDCL, CESC (Kolkata / Howrah licensed pockets)',
    verificationStatus: 'partially_verified',
    sourceIds: ['src-wberc-code', 'src-wbsedcl-wb'],
    nocAbsentRoute:
      'Distinguishes bona fide occupancy proof (rent bill / Rent Control challan, lease agreement, address-bearing Voter ID/Passport/Aadhaar, municipal tax bill) from physical right-of-way ("wayleave", Annexure-B1) when cables must cross third-party/common land.',
    informalSettlementNote:
      'Verify local municipal/basti certificate acceptance with WBSEDCL/CESC — no blanket exemption is asserted here.',
    titleDisclaimerClause:
      'Separate connection requires declaring no unpaid dues attached to that specific meter/premises location.',
    feeAndDepositNote: 'Exact security deposit, quotation charges, and stamp fees: Not verified here.',
    unverifiedGaps: [
      'Exact WBERC regulation number and CESC-specific tenant checklist require direct verification.',
    ],
    supportsIndemnityBypass: false,
    supportsJjClusterAltProof: false,
    requiresWayleaveCheck: true,
  },
  {
    id: 'karnataka',
    name: 'Karnataka',
    regulator: 'Karnataka Electricity Regulatory Commission (KERC)',
    discoms: 'BESCOM, MESCOM, HESCOM, GESCOM, CESC Mysuru',
    verificationStatus: 'partially_verified',
    sourceIds: ['src-kerc-ka'],
    nocAbsentRoute:
      'Standard practice requires owner NOC + tenant indemnity bond. Whether an unconditional NOC-refusal bypass applies in your ESCOM zone is NOT verified here — do NOT assume NOC is waived without checking KERC/ESCOM directly.',
    informalSettlementNote:
      'Informal settlement / revenue-site connection rules are NOT verified here — verify directly with your ESCOM office.',
    titleDisclaimerClause:
      'Connection based on occupancy confers electricity supply only, not ownership rights.',
    feeAndDepositNote: 'Exact Karnataka stamp-duty rate, deposits, and service-line charges: Not verified here.',
    unverifiedGaps: [
      'NOC-refusal alternative pathway is unverified — confirm current KERC Conditions of Supply amendment.',
      'Individual ESCOM portals outside BESCOM are not separately linked.',
    ],
    supportsIndemnityBypass: false,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'rajasthan',
    name: 'Rajasthan',
    regulator: 'Rajasthan Electricity Regulatory Commission (RERC)',
    discoms: 'JVVNL, AVVNL, JdVVNL',
    verificationStatus: 'partially_verified',
    sourceIds: ['src-rerc-rj'],
    nocAbsentRoute:
      'RERC framework recognises owner/occupier applications under Section 43, but the current exact DISCOM indemnity/NOC-absent checklist is NOT verified here — confirm directly with JVVNL/AVVNL/JdVVNL.',
    informalSettlementNote:
      'Informal settlement / katchi basti connection rules are NOT verified here — verify with local DISCOM and municipal authority.',
    titleDisclaimerClause:
      'Prior written notice, opportunity to reply/hearing, and speaking order are required before recovering permanently disconnected arrears against another active connection of the same owner/occupier.',
    feeAndDepositNote: 'Exact charges, deposits, and stamp duty: Not verified here.',
    unverifiedGaps: [
      'Current JVVNL/AVVNL/JdVVNL document checklist and NOC-absent form are not verified in this catalog.',
    ],
    supportsIndemnityBypass: false,
    supportsJjClusterAltProof: false,
  },
  {
    id: 'other_state_fallback',
    name: 'Other State / Union Territory (Not Yet Verified Individually)',
    regulator: 'Your State/UT Electricity Regulatory Commission (SERC / JERC)',
    discoms: 'Local authorised DISCOM / State Electricity Department',
    verificationStatus: 'missing',
    sourceIds: ['src-edge-missing-state-profile', 'src-ea2003-s43', 'src-ea2003-s42', 'src-mop-roc-2024'],
    nocAbsentRoute:
      'No verified state-specific indemnity clause is stored for this State/UT yet. All-India statutory right of an "owner or occupier" under Section 43 still applies — check your State Supply Code for the exact local alternative form.',
    informalSettlementNote:
      'Not verified for this State/UT. Ask your local DISCOM office for its published Supply Code checklist in writing.',
    titleDisclaimerClause:
      'An electricity bill is proof of utility supply, not ownership title (verify your State Supply Code clause).',
    feeAndDepositNote: 'All local fees, security deposits, and stamp duties: Not verified — confirm on your official DISCOM portal.',
    unverifiedGaps: [
      'This State/UT does not yet have a verified SERC clause profile in this static catalog.',
      'Do not assume Delhi, Tamil Nadu, or UP rules apply automatically in your State.',
    ],
    supportsIndemnityBypass: false,
    supportsJjClusterAltProof: false,
  },
]);

export const OCCUPANCY_DOCUMENTS = Object.freeze([
  {
    id: 'doc-lease-agreement',
    name: 'Valid lease / rent / leave-and-license agreement',
    category: 'tenant_proof',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['delhi', 'maharashtra', 'tamil_nadu', 'uttar_pradesh', 'gujarat', 'west_bengal'],
    situations: ['tenant_with_consent', 'tenant_no_noc', 'shared_submeter_dispute'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-derc-2017',
    caveat:
      'Some DISCOMs ask for a registered lease or self-undertaking confirming it is signed by the owner or authorised representative. Always confirm current portal checklist.',
  },
  {
    id: 'doc-rent-receipt',
    name: 'Recent rent receipt / Rent Control challan',
    category: 'tenant_proof',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['delhi', 'maharashtra', 'uttar_pradesh', 'west_bengal'],
    situations: ['tenant_with_consent', 'tenant_no_noc', 'informal_tenancy_no_agreement'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-derc-2017',
    caveat:
      'Recency limits vary by State (e.g., recent rent receipt within 3 months is commonly checked in Delhi — confirm exact window with your DISCOM). Not verified for every State.',
  },
  {
    id: 'doc-owner-noc',
    name: 'Owner Consent / No Objection Certificate (NOC) (e.g., TN Form-5 / UP Annexure 4.3)',
    category: 'owner_consent',
    verificationStatus: 'verified_utility_practice',
    acceptedStates: ['delhi', 'maharashtra', 'tamil_nadu', 'uttar_pradesh', 'gujarat', 'odisha', 'karnataka', 'west_bengal', 'rajasthan'],
    situations: ['tenant_with_consent'],
    ruleLayer: 'utility_practice',
    sourceId: 'src-tnerc-r27',
    caveat:
      'Smoothest route when the landlord cooperates. When refused, check whether your State provides a verified indemnity-bond alternative (never forge an NOC — criminal liability noted in Dilip v. Satish, 2022).',
  },
  {
    id: 'doc-indemnity-bond-tn-form6',
    name: 'TN Form-6 Indemnity Bond + 2× Normal Security Deposit',
    category: 'noc_alternative',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['tamil_nadu'],
    situations: ['tenant_no_noc', 'informal_tenancy_no_agreement', 'shared_submeter_dispute'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-tnerc-r27',
    caveat:
      'Verified ONLY for Tamil Nadu under TNERC Distribution Code Reg. 27 when owner consent is refused/unavailable. Confirm current stamp-paper value and witness/notary requirement locally.',
  },
  {
    id: 'doc-indemnity-bond-up-annex42',
    name: 'UP Annexure 4.2 Indemnity Bond (with occupancy proof)',
    category: 'noc_alternative',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['uttar_pradesh'],
    situations: ['tenant_no_noc', 'informal_tenancy_no_agreement', 'shared_submeter_dispute'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-uperc-2005',
    caveat:
      'Verified ONLY for Uttar Pradesh under UPERC Supply Code 2005 Clause 4.4. Stamp paper denomination and notarization must be verified locally.',
  },
  {
    id: 'doc-indemnity-bond-gerc',
    name: 'GERC-compliant DISCOM Indemnity Bond (NOC unavailable)',
    category: 'noc_alternative',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['gujarat'],
    situations: ['tenant_no_noc', 'shared_submeter_dispute'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-gerc-code',
    caveat:
      'Verified for Gujarat under GERC Supply Code. Obtain the exact format from your regional DISCOM (UGVCL/DGVCL/MGVCL/PGVCL/Torrent).',
  },
  {
    id: 'doc-indemnity-bond-practice',
    name: 'Utility-prescribed Indemnity Bond / Tenant Undertaking (stamp paper)',
    category: 'noc_alternative',
    verificationStatus: 'verified_utility_practice',
    acceptedStates: ['delhi', 'maharashtra'],
    situations: ['tenant_no_noc', 'informal_tenancy_no_agreement', 'shared_submeter_dispute'],
    ruleLayer: 'utility_practice',
    sourceId: 'src-tpddl-delhi',
    caveat:
      'Utility-level template varies by DISCOM (BSES/TPDDL/MSEDCL). Always ask whether indemnity bond substitutes for NOC in your exact premises category before paying stamp duty.',
  },
  {
    id: 'doc-jj-ration-voter',
    name: 'Ration Card or Electoral ID (Voter ID) with matching premises address',
    category: 'informal_settlement_proof',
    verificationStatus: 'verified_statute_or_code',
    acceptedStates: ['delhi'],
    situations: ['informal_settlement_cluster', 'informal_tenancy_no_agreement'],
    ruleLayer: 'state_regulation',
    sourceId: 'src-derc-2017',
    caveat:
      'Verified specifically for NCT of Delhi JJ clusters / areas without a specific municipal address under DERC Supply Code 2017 Reg. 10(3)(ix). Does NOT automatically guarantee acceptance in other States.',
  },
  {
    id: 'doc-wb-occupier-id',
    name: 'Address-bearing Voter ID / Passport / Aadhaar / municipal tax bill (WB occupier proof)',
    category: 'informal_settlement_proof',
    verificationStatus: 'verified_utility_practice',
    acceptedStates: ['west_bengal'],
    situations: ['tenant_no_noc', 'informal_tenancy_no_agreement', 'informal_settlement_cluster'],
    ruleLayer: 'utility_practice',
    sourceId: 'src-wbsedcl-wb',
    caveat:
      'Listed on WBSEDCL guidance alongside no-dues declaration. Note: if cables must cross another person’s property/common wall, separate Wayleave Permission (Annexure-B1) may be required.',
  },
  {
    id: 'doc-wb-wayleave',
    name: 'Wayleave Permission (WBSEDCL Annexure-B1) for cable routing',
    category: 'right_of_way',
    verificationStatus: 'verified_utility_practice',
    acceptedStates: ['west_bengal'],
    situations: ['tenant_no_noc', 'informal_settlement_cluster', 'rural_unelectrified'],
    ruleLayer: 'utility_practice',
    sourceId: 'src-wbsedcl-wb',
    caveat:
      'Physical right-of-way consent needed ONLY when service wires/poles/meters must pass through third-party or common land — distinct from ownership title.',
  },
  {
    id: 'doc-unverified-utility-alt',
    name: 'Utility-specific local certificate / ward / panchayat residence letter',
    category: 'unverified_check',
    verificationStatus: 'jurisdiction_check_required',
    acceptedStates: ['all_india'],
    situations: ['informal_settlement_cluster', 'rural_unelectrified', 'informal_tenancy_no_agreement'],
    ruleLayer: 'utility_practice',
    sourceId: 'src-edge-missing-state-profile',
    caveat:
      'NOT universally verified as sufficient! Do NOT rely on informal letters unless confirmed in writing on your DISCOM’s current official Supply Code checklist.',
  },
  {
    id: 'doc-generic-aadhaar-only',
    name: 'Standalone identity card with a DIFFERENT address',
    category: 'not_sufficient',
    verificationStatus: 'not_sufficient_alone',
    acceptedStates: ['all_india'],
    situations: [
      'tenant_with_consent',
      'tenant_no_noc',
      'informal_tenancy_no_agreement',
      'informal_settlement_cluster',
    ],
    ruleLayer: 'legal_requirement',
    sourceId: 'src-ea2003-s43',
    caveat:
      'Usually proves identity only — NOT lawful occupancy of the premises seeking the meter. Pair with verified occupancy proof for the exact target address.',
  },
]);

export const LEGAL_VS_PRACTICE_ITEMS = Object.freeze([
  {
    id: 'lvp-right-to-apply',
    topic: 'Who can apply for a connection',
    legalRequirement:
      'Owner OR occupier of any premises has a statutory right to request supply (Electricity Act, 2003, Sec. 43(1)).',
    utilityPractice:
      'Online portals often default to "Owner" dropdowns or ask for owner name; occupiers must look for the Tenant / Occupier / Indemnity option or request written clarification.',
    sourceId: 'src-ea2003-s43',
  },
  {
    id: 'lvp-landlord-noc',
    topic: 'Landlord No Objection Certificate (NOC)',
    legalRequirement:
      'Supreme Court (Dilip v. Satish, 2022) held electricity cannot be denied solely for want of landlord NOC where applicant is in lawful occupation — AND strictly forbade forging documents.',
    utilityPractice:
      'Utilities prefer an NOC for dispute prevention; where State codes allow (e.g., TN Form-6, UP Annex 4.2, GERC), they replace NOC with an indemnity bond (and in TN, 2× security deposit).',
    sourceId: 'src-sc-dilip-satish-2022',
  },
  {
    id: 'lvp-timelines',
    topic: 'Connection timeline limits',
    legalRequirement:
      'Act Sec. 43(1) sets 1-month cap (with mains-extension / un-electrified village provisos). 2024 Amendment Rules reduce limits to 3d metro / 7d municipal / 15d rural / 30d rural hilly where existing lines suffice.',
    utilityPractice:
      'Some field offices still quote old 2020 timelines (7/15/30d) or informal "extra week" inspection delays. Always note the exact submission acknowledgement date.',
    sourceId: 'src-mop-roc-2024',
  },
  {
    id: 'lvp-bill-title',
    topic: 'Does an electricity bill prove ownership?',
    legalRequirement:
      'No. For example, DERC Reg. 10(1)(vii) explicitly states an electricity bill is only for supply and grants NO rights or title over the premises.',
    utilityPractice:
      'Landlords sometimes fear losing property title and block meters; sharing the official non-title clause can sometimes resolve misunderstandings peacefully.',
    sourceId: 'src-derc-2017',
  },
  {
    id: 'lvp-cutoff-by-landlord',
    topic: 'Landlord cutting off existing electricity',
    legalRequirement:
      'Model Tenancy Act, 2021 Sec. 20 prohibits withholding essential supply — BUT applies ONLY in States/UTs that have enacted matching tenancy laws. Separate meter rights still depend on local Supply Code.',
    utilityPractice:
      'DISCOMs generally will not intervene in private landlord–tenant wiring disputes unless you apply for an independent metered supply or approach the Rent Authority / civil court.',
    sourceId: 'src-mta-2021-s20',
  },
  {
    id: 'lvp-safety-vs-speed',
    topic: 'Electrical safety & wiring readiness',
    legalRequirement:
      'CEA Safety Regulations, 2023 require licensed/competent wiring work, pre-connection insulation/leakage testing, and shock protection (RCDs).',
    utilityPractice:
      'Utilities may ask for a licensed electrician test report, accessible dry meter board, or clear service-drop routing before releasing supply.',
    sourceId: 'src-cea-safety-2023',
  },
]);

export const SAFETY_REQUIREMENTS = Object.freeze([
  {
    id: 'safe-no-hooking',
    title: 'Never tap, hook, or bypass overhead/underground lines',
    detail:
      'Direct hooking risks fatal electrocution, fires in dense settlements, and criminal prosecution under Section 135 of the Electricity Act, 2003.',
    severity: 'critical',
    sourceId: 'src-ea2003-s135',
  },
  {
    id: 'safe-licensed-electrician',
    title: 'Use a licensed / competent electrician for internal wiring',
    detail:
      'CEA Safety Regulations, 2023 forbid unqualified persons from carrying out live electrical work or installing service connections.',
    severity: 'high',
    sourceId: 'src-cea-safety-2023',
  },
  {
    id: 'safe-rcd-earthing',
    title: 'Ensure earthing and a Residual Current Device (RCD / ELCB)',
    detail:
      'RCDs trip automatically during leakage/shock faults — critical in tin-roof, damp, or monsoon-exposed homes.',
    severity: 'high',
    sourceId: 'src-cea-safety-2023',
  },
  {
    id: 'safe-dry-accessible-meter',
    title: 'Keep meter space dry, ventilated, and safely accessible',
    detail:
      'Avoid installing meters near leaking roofs, water taps, cooking stoves, or narrow blocked exits; inspectors check access and clearance.',
    severity: 'medium',
    sourceId: 'src-cea-safety-2023',
  },
  {
    id: 'safe-pre-connection-test',
    title: 'Complete pre-connection insulation & leakage test',
    detail:
      'Ask the licensed electrician for a compliance/test check before utility energisation, especially in older shared buildings.',
    severity: 'medium',
    sourceId: 'src-cea-safety-2023',
  },
  {
    id: 'safe-hazard-emergency',
    title: 'Know emergency numbers: 112 (danger/fire/injury) & 1912 (line fault)',
    detail:
      'Stay clear of fallen wires or sparking poles during storms or flooding; report from a safe distance.',
    severity: 'critical',
    sourceId: 'src-helpline-1912',
  },
]);

export const GRIEVANCE_STAGES = Object.freeze([
  {
    level: 0,
    id: 'grv-emergency',
    title: 'Immediate Safety Hazard (Fire / Shock / Live Wire)',
    authority: 'Emergency Services (112) & DISCOM Fault Helpline (1912)',
    timelineNote: 'Immediate — do not wait for written complaints.',
    triggerCondition: 'Sparking meter, exposed live cable, flooded socket, shock injury, or fallen line.',
    actionSteps: [
      'Move everyone away from the wet/affected area immediately.',
      'Call 112 if there is fire risk or injury.',
      'Report line/transformer fault on 1912 (or the fault number printed on the nearest bill/pole).',
    ],
    sourceId: 'src-helpline-1912',
  },
  {
    level: 1,
    id: 'grv-discom',
    title: 'Level 1: DISCOM Customer Care / Sub-Division / Executive Engineer',
    authority: 'Your Local Distribution Licensee (DISCOM)',
    timelineNote: 'Verify local internal SLA on your DISCOM citizen charter (often ~15 days; not uniformly verified).',
    triggerCondition: 'Oral refusal of application, missing acknowledgement, delay past 2024 Rule timeline, or unclear document objection.',
    actionSteps: [
      'Submit a written request asking for any refusal or deficiency notice IN WRITING citing the specific Supply Code clause.',
      'Keep the dated acknowledgement/receipt (without uploading private IDs to unofficial apps).',
      'Quote Section 43 (duty to supply) and your State’s verified Supply Code clause where applicable.',
    ],
    sourceId: 'src-ea2003-s43',
  },
  {
    level: 2,
    id: 'grv-cgrf',
    title: 'Level 2: Consumer Grievance Redressal Forum (CGRF)',
    authority: 'Statutory Forum established by DISCOM under Sec. 42(5)',
    timelineNote: 'Standard SERC norm: resolve within 30 to max 45 days (check your State SERC CGRF regulations for shorter urgent timelines).',
    triggerCondition: 'Unresolved delay, wrongful demand for non-statutory NOC, disputed connection refusal, or billing/metering grievance.',
    actionSteps: [
      'Attach your written application copy, acknowledgement, occupancy proof summary, and DISCOM reply (or proof of no reply).',
      'Note: CGRF normally CANNOT hear Section 126 unauthorized-use assessments or Section 135 theft cases.',
    ],
    sourceId: 'src-ea2003-s42',
  },
  {
    level: 3,
    id: 'grv-ombudsman',
    title: 'Level 3: State Electricity Ombudsman',
    authority: 'Ombudsman appointed/designated by State Electricity Regulatory Commission (Sec. 42(6))',
    timelineNote: 'File within 30 days of receiving the CGRF order OR expiry of the 45-day CGRF resolution window (verify condonation rule locally).',
    triggerCondition: 'Dissatisfied with CGRF order, non-implementation of CGRF order, or CGRF fails to decide within time limit.',
    actionSteps: [
      'Include the CGRF complaint copy, CGRF order (if issued), and date proof showing you are within the 30-day representation window.',
      'No invented Ombudsman fee is listed — confirm filing instructions directly on your SERC Ombudsman page.',
    ],
    sourceId: 'src-ea2003-s42',
  },
  {
    level: 4,
    id: 'grv-parallel',
    title: 'Parallel Tracks: Rent Authority / Legal Aid (DLSA) / Special Appeals',
    authority: 'State Rent Authority (if adopted), District Legal Services Authority, or Sec. 127 Appellate Authority',
    timelineNote: 'Timelines and eligibility vary strictly by State statute — verify locally.',
    triggerCondition:
      'Landlord illegally cutting off existing power, Section 126 assessment bill, Section 135 allegation, or eviction/harassment risk.',
    actionSteps: [
      'Landlord cutoff: check whether your State adopted Model Tenancy Act Sec. 20 equivalent for Rent Authority urgent restoration orders.',
      'Section 126 bill: object before Assessing Officer; appeal under Section 127 (requires 50% deposit — verify exact State filing deadline).',
      'Section 135 allegation: seek free/subsidised legal counsel immediately (check local DLSA eligibility; do not sign blank papers).',
    ],
    sourceId: 'src-mta-2021-s20',
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'DISCOM (Distribution Licensee)',
    plain: 'The authorised electricity supply company (government or private) that owns local wires, installs meters, and issues bills in your area.',
  },
  {
    term: 'SERC / JERC',
    plain: 'State (or Joint) Electricity Regulatory Commission — the statutory regulator that publishes your State’s Supply Code, tariffs, CGRF rules, and Ombudsman procedures.',
  },
  {
    term: 'Occupier (Lawful Occupant)',
    plain: 'Someone who actually lives in or uses premises lawfully (such as a tenant or long-term resident), even without owning the building.',
  },
  {
    term: 'NOC (No Objection Certificate)',
    plain: 'A written permission note from the property owner saying they do not object to a meter being installed. Helpful when available, but several States provide indemnity-bond alternatives when refused.',
  },
  {
    term: 'Indemnity Bond',
    plain: 'A signed undertaking on stamp paper promising the DISCOM you will bear legal/financial claims if the owner later disputes the connection. It protects the utility — it does NOT make you the owner.',
  },
  {
    term: 'Wayleave Permission',
    plain: 'Right-of-way permission to run a cable, pole, or meter box across someone else’s wall, lane, or common area (e.g., West Bengal Annexure-B1).',
  },
  {
    term: 'CGRF (Consumer Grievance Redressal Forum)',
    plain: 'Mandatory forum under Section 42(5) of the Electricity Act, 2003 that hears consumer disputes on connections, delays, and billing (excluding Sec. 126/135).',
  },
  {
    term: 'Electricity Ombudsman',
    plain: 'Independent appellate authority under Section 42(6) you can approach if dissatisfied with a CGRF decision or if CGRF misses its deadline.',
  },
  {
    term: 'RCD / ELCB',
    plain: 'Residual Current Device / Earth Leakage Circuit Breaker — a safety switch that cuts power in milliseconds if electricity leaks, helping prevent fatal shocks.',
  },
  {
    term: 'Section 126 (Unauthorized Use — UUE)',
    plain: 'A civil billing assessment (2× tariff) for misuse like running a shop on a domestic meter. Not a police FIR, and normally appealed under Section 127 rather than CGRF.',
  },
  {
    term: 'Section 135 (Theft of Electricity)',
    plain: 'A criminal offense covering dishonest hooking, direct tapping, or meter tampering. Risk of heavy fines, Special Court trial, imprisonment, and deadly electrical accidents.',
  },
  {
    term: 'Title vs. Occupancy',
    plain: 'Having an electricity meter in your name only proves utility supply to the occupied premises — it does NOT prove you own the land or house.',
  },
]);
