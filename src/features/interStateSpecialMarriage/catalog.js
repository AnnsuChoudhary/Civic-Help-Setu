/**
 * @file catalog.js
 * @description Structured statutory, jurisdictional, official-source, document,
 * process-stage, status, and escalation catalog for Issue #6929:
 * Marriage Registration Across State and Special Marriage Procedures.
 *
 * PROVENANCE & TRANSPARENCY POLICY:
 * - Official links point ONLY to HTTPS Indian government / statutory domains
 *   listed in `ALLOWED_OFFICIAL_HOSTS`.
 * - No unverified fee amounts, private phone numbers, appointment slots, or
 *   live submission endpoints are fabricated.
 * - Sources explicitly model `verified`, `stale`, `incomplete`, `conflicting`,
 *   and `unavailable` states with `lastVerifiedDate`, `geography`, `authority`,
 *   `ruleVersion`, and offline office fallbacks.
 * - Sample tracker entries carry `isIllustrativeSample: true` and
 *   `officiallyConfirmed: false`.
 */

import { CATALOG_RULE_VERSION, DEFAULT_REFERENCE_DATE } from './schema.js';

export const CATALOG_METADATA = Object.freeze({
  ruleVersion: CATALOG_RULE_VERSION,
  defaultReferenceDate: DEFAULT_REFERENCE_DATE,
  scopeStatement:
    'Information and navigation aid only — NOT a government service, legal determination, emergency dispatch system, or guarantee of outcome.',
  nonImpersonationNotice:
    'Civic Help Setu does NOT submit marriage notices, publish statutory notices, process objections, condone delays, determine legal eligibility or marital validity, dispatch emergency help, or guarantee registration outcomes. Always confirm current rules, forms, fees, and appointment slots directly with the designated official government authority.',
  privacyNotice:
    'Do NOT enter names, Aadhaar/PAN/passport numbers, dates of birth, phone numbers, email addresses, street addresses, or upload identity document images. Local tracker notes stay strictly in your browser and common sensitive patterns are auto-redacted.',
});

export const PROCEDURES = Object.freeze([
  {
    id: 'sma_chapter_2',
    shortLabel: 'SMA Ch. II — Civil Solemnisation',
    label: 'Special Marriage Act, 1954 — Chapter II (Civil Solemnisation)',
    tier: 'central',
    statutoryBasis: 'Special Marriage Act, 1954 (Sections 4–14)',
    summary:
      'Secular civil marriage solemnised before a district Marriage Officer regardless of religion. Applies when parties want a civil ceremony and registration under central statute.',
    noticeRule:
      'Section 5 requires written notice to the Marriage Officer of a district where at least one party has resided for not less than 30 days immediately before the notice. Section 6–7 provide a 30-day statutory publication/objection window.',
    otherDistrictRule:
      'Under Section 6(3), if either party does not permanently reside in the district where notice is given, a copy of the notice is transmitted to the Marriage Officer of the district of permanent residence for affixation/record. Confirm current state handling of publication and privacy directly with the officer.',
    witnessRule: '3 adult witnesses must sign the declaration and certificate entry (Sections 11 and 13).',
    appealRule:
      'Under Section 8(2), if the Marriage Officer refuses to solemnise after an objection inquiry, either party may appeal to the District Court within 30 days of the refusal order.',
    alreadySolemnised: false,
    requires30DayResidence: true,
    noticeDays: 30,
  },
  {
    id: 'sma_chapter_3',
    shortLabel: 'SMA Ch. III — Register Existing Marriage',
    label: 'Special Marriage Act, 1954 — Chapter III (Register Already Celebrated Marriage)',
    tier: 'central',
    statutoryBasis: 'Special Marriage Act, 1954 (Sections 15–18)',
    summary:
      'Permits registration under the Special Marriage Act of a marriage already celebrated in another form, subject to statutory conditions (Section 15) and joint application.',
    noticeRule:
      'Section 16 requires a joint application to the Marriage Officer of the district where both parties resided for at least 30 days immediately preceding the application (confirm exact officer interpretation locally), followed by a 30-day public notice and objection window.',
    otherDistrictRule:
      'Confirm with the Marriage Officer whether notice copies or residence verification are sent to either party’s permanent-residence district in another state.',
    witnessRule: '3 adult witnesses are required to sign the registration entry.',
    appealRule:
      'Under Section 17, any person aggrieved by a Marriage Officer’s refusal to register under Chapter III may appeal to the District Court within 30 days of the order.',
    alreadySolemnised: true,
    requires30DayResidence: true,
    noticeDays: 30,
  },
  {
    id: 'hma_section_8',
    shortLabel: 'HMA Sec. 8 — Post-Solemnisation Registration',
    label: 'Hindu Marriage Act, 1955 — Section 8 (State Registration Rules)',
    tier: 'state',
    statutoryBasis: 'Hindu Marriage Act, 1955 (Section 8) + State/UT Registration Rules',
    summary:
      'Applies to already solemnised marriages covered by the Act. Registration procedure, registrar tier (SDM / Sub-Registrar / Municipal / Gram Panchayat), forms, fees, and delayed-registration rules are set by the State/UT government.',
    noticeRule:
      'There is NO universal central 30-day pre-marriage notice period under Section 8. Appointment queues and document verification timelines vary by state and local office.',
    otherDistrictRule:
      'State rules specify whether you apply where the marriage was solemnised or where either party resides. Check whether inter-state residence requires additional address proof or affidavits.',
    witnessRule: 'Typically 2 or 3 adult witnesses with original photo ID (varies by state rule schedule).',
    appealRule:
      'Follow the written order for administrative review/appeal to the District Registrar, Registrar General, or designated court under the applicable state rule.',
    alreadySolemnised: true,
    requires30DayResidence: false,
    noticeDays: 0,
  },
  {
    id: 'other_state_act',
    shortLabel: 'State Compulsory / Other Personal Law Route',
    label: 'State Compulsory Marriage Registration Rules / Other Personal Law Statutes',
    tier: 'state',
    statutoryBasis: 'State Compulsory Marriage Registration Acts/Rules or Applicable Personal Law',
    summary:
      'Includes state compulsory registration orders (following Supreme Court directions in Seema v. Ashwani Kumar, 2006) and routes under statutes such as the Indian Christian Marriage Act, 1872 or Parsi Marriage and Divorce Act, 1936.',
    noticeRule:
      'No nationwide waiting period is assumed here. Notice, publication, licensing, or church/community register verification rules depend on the exact statute and State/UT notification.',
    otherDistrictRule:
      'When parties belong to different states, confirm directly with the registrar whether place-of-solemnisation registration or residence-district registration is permitted and how out-of-state records are verified.',
    witnessRule: 'Depends on the governing state rule or personal-law statute (commonly 2–3 witnesses).',
    appealRule:
      'Verify the specific statutory appeal forum and deadline from the official refusal letter or state rules.',
    alreadySolemnised: true,
    requires30DayResidence: false,
    noticeDays: null,
  },
  {
    id: 'foreign_marriage_awareness',
    shortLabel: 'Cross-Border / NRI Spouse Awareness',
    label: 'Foreign Marriage Act, 1969 — Consular Awareness Note',
    tier: 'central',
    statutoryBasis: 'Foreign Marriage Act, 1969 (Outside India) / SMA with Non-Resident Party',
    summary:
      'High-level routing note when one party resides outside India or the marriage takes place abroad. Civic Help Setu cannot evaluate foreign-law recognition, apostille validity, or visa sponsorship rules.',
    noticeRule:
      'For solemnisation outside India before a consular Marriage Officer, statutory notice periods apply under the Foreign Marriage Act, 1969. Verify exact embassy/consulate requirements directly.',
    otherDistrictRule:
      'Cross-border cases may require no-impediment/single-status certificates, legalization or apostille, certified English translation, and advance verification with the Indian Mission or domestic Marriage Officer.',
    witnessRule: 'Confirm witness requirements directly with the Indian Mission/Consulate or district Marriage Officer.',
    appealRule: 'Consult the statutory order or qualified legal aid (NALSA/SLSA/DLSA) for cross-border remedies.',
    alreadySolemnised: false,
    requires30DayResidence: false,
    noticeDays: null,
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    code: 'DL',
    name: 'Delhi (NCT)',
    stateRuleName: 'Delhi (Compulsory Registration of Marriage) Order, 2014 & SMA Rules',
    primaryAuthority: 'Revenue Department — SDM / Marriage Officer (e-District Delhi)',
    portalName: 'e-District Delhi',
    localBodyHandling:
      'Registrations are generally routed via the Sub-Divisional Magistrate (SDM) / Marriage Officer rather than municipal ward offices.',
    interStateNote:
      'For Special Marriage Act notices, check the current Revenue Department instruction on whether out-of-state residence notices are transmitted by post or verified through local police/SDM records, and confirm current notice-privacy instructions before submitting.',
    localOverrideNote:
      'Notice display, objection privacy, and appointment slot policies in NCT Delhi have been subject to administrative circulars and court directions — confirm the latest office notice directly.',
    dataStatus: 'verified',
    ruleVersion: 'DL-REV-2026.08',
    primarySourceIds: ['src-dl-edistrict', 'src-dl-revenue'],
    offlineFallback: 'District SDM / Marriage Officer facilitation counter on working days with hard-copy application set.',
  },
  {
    code: 'MH',
    name: 'Maharashtra',
    stateRuleName: 'Maharashtra Regulation of Marriage Bureaus and Registration of Marriages Act, 1998 & SMA Rules',
    primaryAuthority: 'IGR Maharashtra (Sub-Registrar / Marriage Officer) & Municipal Registrars',
    portalName: 'Aaple Sarkar / IGR Maharashtra / MCGM Portal',
    localBodyHandling:
      'Strong split between tiers: Municipal Corporations (e.g., BMC/MCGM, PMC, NMC) register many HMA/State-Act marriages inside city limits, while District Sub-Registrars / Marriage Officers handle Special Marriage Act proceedings.',
    interStateNote:
      'Out-of-state parties filing under SMA in Maharashtra should confirm how Section 6(3) notice copies are sent to the other state’s district Marriage Officer and carry address proof matching the filing district.',
    localOverrideNote:
      'Municipal corporations run separate booking portals from IGR Maharashtra; verify which portal matches your exact ward boundary.',
    dataStatus: 'verified',
    ruleVersion: 'MH-IGR-2026.09',
    primarySourceIds: ['src-mh-igr', 'src-mh-aaple', 'src-mh-mcgm'],
    offlineFallback: 'Concerned Ward Marriage Registrar office (for State Act) or District Sub-Registrar Marriage Officer office (for SMA).',
  },
  {
    code: 'KA',
    name: 'Karnataka',
    stateRuleName: 'Karnataka Marriages (Registration and Miscellaneous Provisions) Act, 1976 & Rules',
    primaryAuthority: 'Department of Stamps and Registration — Sub-Registrar (Marriage Officer)',
    portalName: 'Kaveri 2.0 Online Services',
    localBodyHandling:
      'Sub-Registrars act as Marriage Officers across urban and taluk offices; rural facilitation may route document enquiries via taluk offices or citizen centres.',
    interStateNote:
      'Verify whether Kaveri 2.0 supports your exact district’s SMA notice filing or requires in-person appearance with original residence proofs for both states.',
    localOverrideNote:
      'Online slot availability and payment gateways differ across urban Bengaluru and other districts.',
    dataStatus: 'verified',
    ruleVersion: 'KA-KAVERI-2026.07',
    primarySourceIds: ['src-ka-kaveri'],
    offlineFallback: 'Jurisdictional Sub-Registrar (Marriage Officer) office; ask for printed checklist and current fee notification.',
  },
  {
    code: 'TN',
    name: 'Tamil Nadu',
    stateRuleName: 'Tamil Nadu Registration of Marriages Act, 2009 & SMA Rules',
    primaryAuthority: 'Registration Department — Sub-Registrar (Marriage Officer)',
    portalName: 'TNREGINET',
    localBodyHandling:
      'Sub-Registrar offices handle both Tamil Nadu Registration of Marriages Act and Special Marriage Act filings. Municipal bodies do not replace the Sub-Registrar for SMA.',
    interStateNote:
      'For inter-state parties, confirm TNREGINET’s accepted residence proof list for the non-Tamil Nadu spouse and expected transit time for other-district SMA notice confirmation.',
    localOverrideNote:
      'Check the state rule timeline for late registration under the 2009 Act vs. SMA Chapter III.',
    dataStatus: 'verified',
    ruleVersion: 'TN-REG-2026.08',
    primarySourceIds: ['src-tn-reginet'],
    offlineFallback: 'Jurisdictional Sub-Registrar Office (SRO) during published office hours.',
  },
  {
    code: 'KL',
    name: 'Kerala',
    stateRuleName: 'Kerala Registration of Marriages (Common) Rules, 2008 & SMA Rules',
    primaryAuthority: 'LSGD Local Registrar (Common Rules) / Registration Dept (SMA)',
    portalName: 'K-Smart (LSGD) & PEARL (Registration Department)',
    localBodyHandling:
      'Distinct two-track system: Gram Panchayats, Municipalities, and Corporations register already solemnised marriages under Common Rules (K-Smart), while Special Marriage Act solemnisation/registration goes through Sub-Registrar Marriage Officers (PEARL).',
    interStateNote:
      'Do not mix up K-Smart (Common Rules) and PEARL (SMA). Inter-state couples seeking civil solemnisation must apply on the Registration Department track.',
    localOverrideNote:
      'Local body cutovers to K-Smart may still have ward-level transition instructions; confirm directly with the Local Registrar.',
    dataStatus: 'verified',
    ruleVersion: 'KL-LSGD-2026.10',
    primarySourceIds: ['src-kl-ksmart', 'src-kl-pearl'],
    offlineFallback: 'LSGD Secretary / Local Registrar office (Common Rules) or Sub-Registrar Marriage Officer (SMA).',
  },
  {
    code: 'UP',
    name: 'Uttar Pradesh',
    stateRuleName: 'Uttar Pradesh Marriage Registration Rules, 2017 & SMA Rules',
    primaryAuthority: 'Stamp and Registration Department (IGRS UP) — Marriage Officer / Sub-Registrar',
    portalName: 'IGRS UP Portal',
    localBodyHandling:
      'Sub-Registrar / Marriage Registration Officers handle registrations at tehsil/district level under IGRS UP.',
    interStateNote:
      'CRITICAL CAUTION: Administrative circulars and judicial orders regarding notice publication and privacy under SMA in UP have changed over time. Confirm the current official district rule in writing before submitting.',
    localOverrideNote:
      'Conflicting district-level practices have been reported between online-notice display and privacy exemptions; treat secondary blogs as unverified.',
    dataStatus: 'conflicting',
    ruleVersion: 'UP-IGRS-CONFLICT-CHECK',
    primarySourceIds: ['src-up-igrs'],
    offlineFallback: 'District Marriage Officer / ADM office; request a written copy of the current operative notification.',
  },
  {
    code: 'GJ',
    name: 'Gujarat',
    stateRuleName: 'Gujarat Registration of Marriages Act, 2006 & SMA Rules',
    primaryAuthority: 'e-Nagar / Talati-cum-Mantri / Municipal Registrar (2006 Act) & District Registrar (SMA)',
    portalName: 'e-Nagar Gujarat',
    localBodyHandling:
      'Urban areas use Municipal Corporations / Municipalities via e-Nagar; rural areas route compulsory registration through the Gram Panchayat Talati. SMA civil marriages go to the District Marriage Officer.',
    interStateNote:
      'Verify whether the Marriage Officer accepts digital residence records from other states or requires certified hard copies and notarised affidavits.',
    localOverrideNote:
      'Rules for rural Talati filings differ from municipal corporation workflows.',
    dataStatus: 'verified',
    ruleVersion: 'GJ-ENAGAR-2026.07',
    primarySourceIds: ['src-gj-enagar'],
    offlineFallback: 'Municipal Ward Office / Gram Panchayat Talati (2006 Act) or District Marriage Officer (SMA).',
  },
  {
    code: 'WB',
    name: 'West Bengal',
    stateRuleName: 'West Bengal Hindu Marriage Registration Rules & Special Marriage Rules',
    primaryAuthority: 'Registrar General of Marriages, West Bengal & Licensed Marriage Officers',
    portalName: 'RGMWB Portal',
    localBodyHandling:
      'West Bengal maintains a dedicated Registrar General of Marriages framework with appointed Marriage Officers across districts and subdivisions.',
    interStateNote:
      'Verify directly through RGMWB whether the appointed Marriage Officer’s territorial jurisdiction covers your current ward/block and how out-of-state notices are dispatched.',
    localOverrideNote:
      'Separate sub-portals/rules apply to Hindu Marriage vs. Special Marriage filings; confirm the exact rule version on RGMWB.',
    dataStatus: 'verified',
    ruleVersion: 'WB-RGMWB-2026.08',
    primarySourceIds: ['src-wb-rgmwb'],
    offlineFallback: 'Office of the Registrar General of Marriages / jurisdictional Marriage Officer office.',
  },
  {
    code: 'TG',
    name: 'Telangana',
    stateRuleName: 'Telangana Compulsory Registration of Marriages Rules & SMA Rules',
    primaryAuthority: 'Registration and Stamps Department — Sub-Registrar (Marriage Officer)',
    portalName: 'IGRS Telangana',
    localBodyHandling:
      'Sub-Registrar offices serve as Marriage Officers for HMA, SMA, and compulsory registrations.',
    interStateNote:
      'Source metadata for Telangana is currently marked STALE (>180 days since last verification). Confirm current portal steps, notice rules, and fees directly with the Sub-Registrar.',
    localOverrideNote:
      'Do not rely on outdated third-party checklists for slot timing or late-fee slabs.',
    dataStatus: 'stale',
    ruleVersion: 'TG-IGRS-2026.02',
    primarySourceIds: ['src-tg-igrs'],
    offlineFallback: 'Jurisdictional Sub-Registrar Office / District Registrar office during working hours.',
  },
  {
    code: 'RJ',
    name: 'Rajasthan',
    stateRuleName: 'Rajasthan Compulsory Registration of Marriages Act, 2009 & SMA Rules',
    primaryAuthority: 'Directorate of Economics & Statistics (Pehchan) / District Marriage Officer',
    portalName: 'Pehchan Portal (Intermittent Availability Notice)',
    localBodyHandling:
      'Local urban bodies and Gram Panchayats process compulsory marriage registrations under Pehchan; District Marriage Officers / ADMs handle Special Marriage Act filings.',
    interStateNote:
      'This entry demonstrates incomplete/intermittent online-portal coverage. Always check directly with the local registrar or District Marriage Officer if the portal is down.',
    localOverrideNote:
      'Official rule-version citation and current SMA digital workflow status await fresh verification.',
    dataStatus: 'incomplete',
    ruleVersion: 'RJ-PENDING-VERIFY',
    primarySourceIds: ['src-rj-pehchan'],
    offlineFallback: 'Municipal body / Gram Panchayat Registrar (2009 Act) or ADM / District Marriage Officer (SMA).',
  },
  {
    code: 'OTHER',
    name: 'Other State / Union Territory (Central Baseline)',
    stateRuleName: 'Use Central Statutory Baseline + Verify State/UT Rules',
    primaryAuthority: 'Locate designated Registrar / Marriage Officer via IGOD & National Services Portal',
    portalName: 'services.india.gov.in / igod.gov.in',
    localBodyHandling:
      'Whether your State/UT routes registration through the SDM, Sub-Registrar, Municipal Corporation, or Gram Panchayat varies significantly. Verify directly before booking travel.',
    interStateNote:
      'Apply central Special Marriage Act statutory timelines (30-day residence before notice, 30-day notice window, 3 witnesses) only as a baseline, and confirm state-specific forms, fees, and notice-forwarding practice with the official office.',
    localOverrideNote:
      'State-specific rule data is not preloaded for this selection. Check the linked national directories.',
    dataStatus: 'incomplete',
    ruleVersion: 'CENTRAL-BASELINE-2026.12',
    primarySourceIds: ['src-in-services', 'src-in-igod'],
    offlineFallback: 'District Collector / District Magistrate office or District Sub-Registrar enquiry counter.',
  },
]);

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-central-sma',
    title: 'Special Marriage Act, 1954 (Act No. 43 of 1954)',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'India Code — Legislative Department, Ministry of Law and Justice',
    geography: 'All India (Central Statute)',
    sourceUrl: 'https://www.indiacode.nic.in/bitstream/123456789/1387/1/195430.pdf',
    lastVerifiedDate: '2026-11-18',
    ruleVersion: 'ACT-1954-43',
    reportedStatus: 'verified',
    caveat: 'Verify any subsequent state-level rules, amendments, or High Court/Supreme Court directions affecting notice procedures.',
    fallbackChannel: 'Obtain the latest Gazette / Act copy at the District Court library or District Magistrate office.',
  },
  {
    id: 'src-central-hma',
    title: 'Hindu Marriage Act, 1955 (Section 8 Registration Framework)',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'India Code — Legislative Department, Ministry of Law and Justice',
    geography: 'All India (Central Statute; registration rules by State/UT)',
    sourceUrl: 'https://www.indiacode.nic.in/bitstream/123456789/1560/1/A1955-25.pdf',
    lastVerifiedDate: '2026-11-18',
    ruleVersion: 'ACT-1955-25',
    reportedStatus: 'verified',
    caveat: 'Central statute delegates registration procedures, fees, and late-registration rules to State/UT governments.',
    fallbackChannel: 'Inspect the applicable State Registration Rules at the local Sub-Registrar or SDM office.',
  },
  {
    id: 'src-in-services',
    title: 'National Government Services Portal — Marriage Registration Discovery',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'National Informatics Centre (NIC), Government of India',
    geography: 'All States & Union Territories',
    sourceUrl: 'https://services.india.gov.in/',
    lastVerifiedDate: '2026-11-25',
    ruleVersion: 'NGSP-2026.11',
    reportedStatus: 'verified',
    caveat: 'Aggregator directory; always follow through to the actual state/district authority notice for exact eligibility and fees.',
    fallbackChannel: 'District e-Seva / Common Service Centre (CSC) enquiry desk or District Collectorate helpdesk.',
  },
  {
    id: 'src-in-igod',
    title: 'Integrated Government Online Directory (IGOD)',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'National Informatics Centre (NIC), Government of India',
    geography: 'All India — Central, State, District & Local Bodies',
    sourceUrl: 'https://igod.gov.in/',
    lastVerifiedDate: '2026-10-30',
    ruleVersion: 'IGOD-2026.10',
    reportedStatus: 'verified',
    caveat: 'Directory of official government domains; helps verify you are not on a look-alike commercial site.',
    fallbackChannel: 'Confirm official office URL and phone number on the District Administration noticeboard.',
  },
  {
    id: 'src-dl-edistrict',
    title: 'e-District Delhi — Marriage Registration Portal',
    tier: 'state',
    stateCode: 'DL',
    authority: 'Department of Revenue, Government of NCT of Delhi',
    geography: 'National Capital Territory of Delhi (District SDM / Marriage Officers)',
    sourceUrl: 'https://edistrict.delhigovt.nic.in/',
    lastVerifiedDate: '2026-11-10',
    ruleVersion: 'DL-EDIST-2026.11',
    reportedStatus: 'verified',
    caveat: 'Appointment availability and accepted address proof combinations may change via departmental circulars.',
    fallbackChannel: 'Concerned SDM / Marriage Officer facilitation counter in the district complex.',
  },
  {
    id: 'src-dl-revenue',
    title: 'Revenue Department Delhi — Statutory Notices & Circulars',
    tier: 'district',
    stateCode: 'DL',
    authority: 'Office of the Divisional Commissioner / District Magistrates, Delhi',
    geography: 'All 11 Revenue Districts, NCT Delhi',
    sourceUrl: 'https://revenue.delhi.gov.in/',
    lastVerifiedDate: '2026-09-12',
    ruleVersion: 'DL-REV-2026.09',
    reportedStatus: 'verified',
    caveat: 'Review latest circulars before filing; note aging metadata if older than 90 days.',
    fallbackChannel: 'District Magistrate public grievance & RTI counter.',
  },
  {
    id: 'src-mh-igr',
    title: 'IGR Maharashtra — Registration & Special Marriage Guidance',
    tier: 'state',
    stateCode: 'MH',
    authority: 'Department of Registration and Stamps, Government of Maharashtra',
    geography: 'Maharashtra (Sub-Registrar / Marriage Officers)',
    sourceUrl: 'https://igrmaharashtra.gov.in/',
    lastVerifiedDate: '2026-10-20',
    ruleVersion: 'MH-IGR-2026.10',
    reportedStatus: 'verified',
    caveat: 'Confirm whether your area falls under a Municipal Registrar (State Act) or Sub-Registrar (SMA).',
    fallbackChannel: 'District Sub-Registrar / Joint District Registrar office.',
  },
  {
    id: 'src-mh-aaple',
    title: 'Aaple Sarkar — Maharashtra Citizen Services Portal',
    tier: 'state',
    stateCode: 'MH',
    authority: 'Government of Maharashtra (RTS / Citizen Services)',
    geography: 'Maharashtra (State & Local Body Service Routing)',
    sourceUrl: 'https://aaplesarkar.mahaonline.gov.in/',
    lastVerifiedDate: '2026-10-05',
    ruleVersion: 'MH-AS-2026.10',
    reportedStatus: 'verified',
    caveat: 'Portal workflows vary by municipal corporation and rural taluka.',
    fallbackChannel: 'Setu Kendra / Aaple Sarkar Seva Kendra in your district.',
  },
  {
    id: 'src-mh-mcgm',
    title: 'MCGM / BMC Portal — Municipal Marriage Registration (Mumbai Limits)',
    tier: 'local_body',
    stateCode: 'MH',
    authority: 'Brihanmumbai Municipal Corporation (BMC / MCGM)',
    geography: 'Greater Mumbai Municipal Ward Limits, Maharashtra',
    sourceUrl: 'https://portal.mcgm.gov.in/',
    lastVerifiedDate: '2026-11-01',
    ruleVersion: 'MH-BMC-2026.11',
    reportedStatus: 'verified',
    caveat: 'Applies only to marriages within municipal ward jurisdiction — not Special Marriage Act civil solemnisation.',
    fallbackChannel: 'Concerned BMC Ward Marriage Registrar Office.',
  },
  {
    id: 'src-ka-kaveri',
    title: 'Kaveri 2.0 — Karnataka Marriage Registration Services',
    tier: 'state',
    stateCode: 'KA',
    authority: 'Department of Stamps and Registration, Government of Karnataka',
    geography: 'Karnataka (District Sub-Registrars / Marriage Officers)',
    sourceUrl: 'https://kaveri.karnataka.gov.in/',
    lastVerifiedDate: '2026-10-18',
    ruleVersion: 'KA-K2-2026.10',
    reportedStatus: 'verified',
    caveat: 'Verify online slot and fee receipt rules for your specific Sub-Registrar office.',
    fallbackChannel: 'Jurisdictional Sub-Registrar Office (SRO).',
  },
  {
    id: 'src-tn-reginet',
    title: 'TNREGINET — Tamil Nadu Marriage Registration & SMA Guide',
    tier: 'state',
    stateCode: 'TN',
    authority: 'Registration Department, Government of Tamil Nadu',
    geography: 'Tamil Nadu (All Registration Districts)',
    sourceUrl: 'https://tnreginet.gov.in/',
    lastVerifiedDate: '2026-11-04',
    ruleVersion: 'TN-REG-2026.11',
    reportedStatus: 'verified',
    caveat: 'Check the separate menu options for Tamil Nadu Marriage Act vs. Special Marriage Act.',
    fallbackChannel: 'Local Sub-Registrar Office during public enquiry hours.',
  },
  {
    id: 'src-kl-ksmart',
    title: 'K-Smart — Kerala LSGD Common Marriage Registration Rules',
    tier: 'local_body',
    stateCode: 'KL',
    authority: 'Local Self Government Department (LSGD), Government of Kerala',
    geography: 'Kerala (Gram Panchayats, Municipalities & Corporations)',
    sourceUrl: 'https://ksmart.lsgkerala.gov.in/',
    lastVerifiedDate: '2026-11-12',
    ruleVersion: 'KL-KSMART-2026.11',
    reportedStatus: 'verified',
    caveat: 'Covers Common Marriage Registration Rules for already solemnised marriages, not SMA civil solemnisation.',
    fallbackChannel: 'Gram Panchayat / Municipality / Corporation Local Registrar desk.',
  },
  {
    id: 'src-kl-pearl',
    title: 'PEARL — Kerala Registration Dept (Special Marriage Act)',
    tier: 'district',
    stateCode: 'KL',
    authority: 'Registration Department, Government of Kerala',
    geography: 'Kerala (Sub-Registrar / Marriage Officers)',
    sourceUrl: 'https://pearl.registration.kerala.gov.in/',
    lastVerifiedDate: '2026-10-28',
    ruleVersion: 'KL-PEARL-2026.10',
    reportedStatus: 'verified',
    caveat: 'Verify physical appearance dates and 30-day notice acknowledgement at the Sub-Registrar office.',
    fallbackChannel: 'Jurisdictional Sub-Registrar (Marriage Officer) office.',
  },
  {
    id: 'src-up-igrs',
    title: 'IGRS UP — Marriage Registration & Notice Procedure (Conflicting Practices Flagged)',
    tier: 'state',
    stateCode: 'UP',
    authority: 'Stamp and Registration Department, Government of Uttar Pradesh',
    geography: 'Uttar Pradesh (District Marriage Officers / Sub-Registrars)',
    sourceUrl: 'https://igrsup.gov.in/',
    lastVerifiedDate: '2026-10-14',
    ruleVersion: 'UP-IGRS-CONFLICT-2026',
    reportedStatus: 'conflicting',
    caveat: 'Conflicting reports exist between district practices regarding public notice display, privacy requests, and portal requirements. Verify the operative circular directly with the District Marriage Officer.',
    fallbackChannel: 'District Marriage Officer / ADM office; request a written procedural checklist.',
  },
  {
    id: 'src-gj-enagar',
    title: 'e-Nagar Gujarat — Urban Local Body Marriage Registration',
    tier: 'local_body',
    stateCode: 'GJ',
    authority: 'Urban Development & Urban Housing Dept, Government of Gujarat',
    geography: 'Gujarat (Municipal Corporations & Municipalities)',
    sourceUrl: 'https://enagar.gujarat.gov.in/',
    lastVerifiedDate: '2026-10-08',
    ruleVersion: 'GJ-ENAGAR-2026.10',
    reportedStatus: 'verified',
    caveat: 'Rural areas apply through the Gram Panchayat Talati; SMA civil marriages require the District Marriage Officer.',
    fallbackChannel: 'Municipal Ward Office / Civic Centre (urban) or Gram Panchayat Talati (rural).',
  },
  {
    id: 'src-wb-rgmwb',
    title: 'Registrar General of Marriages, West Bengal (RGMWB)',
    tier: 'state',
    stateCode: 'WB',
    authority: 'Law Department / Registrar General of Marriages, West Bengal',
    geography: 'West Bengal (All Districts & Subdivisions)',
    sourceUrl: 'https://rgmwb.gov.in/',
    lastVerifiedDate: '2026-10-22',
    ruleVersion: 'WB-RGMWB-2026.10',
    reportedStatus: 'verified',
    caveat: 'Ensure you select the correct statutory track (Special Marriage Act vs. Hindu Marriage Act).',
    fallbackChannel: 'Office of the Registrar General of Marriages or designated Marriage Officer.',
  },
  {
    id: 'src-tg-igrs',
    title: 'IGRS Telangana — Marriage Registration Portal (Stale Verification Example)',
    tier: 'state',
    stateCode: 'TG',
    authority: 'Registration and Stamps Department, Government of Telangana',
    geography: 'Telangana (Sub-Registrar Offices)',
    sourceUrl: 'https://registration.telangana.gov.in/',
    lastVerifiedDate: '2026-04-10',
    ruleVersion: 'TG-IGRS-2026.04',
    reportedStatus: 'verified',
    caveat: 'Last verified more than 180 days ago. Treat portal steps and fee notices as stale until re-verified with the official Sub-Registrar.',
    fallbackChannel: 'District Registrar / Sub-Registrar enquiry counter.',
  },
  {
    id: 'src-rj-pehchan',
    title: 'Pehchan Rajasthan — Civil & Marriage Registration (Incomplete Metadata)',
    tier: 'local_body',
    stateCode: 'RJ',
    authority: 'Directorate of Economics and Statistics, Government of Rajasthan',
    geography: 'Rajasthan (Urban Local Bodies & Gram Panchayats)',
    sourceUrl: 'https://pehchan.raj.nic.in/',
    lastVerifiedDate: '',
    ruleVersion: 'RJ-PENDING',
    reportedStatus: 'incomplete',
    caveat: 'Verification date and updated SMA digital rule citation are pending maintainer review. Confirm directly before applying.',
    fallbackChannel: 'Local Municipal Registrar, Gram Panchayat, or ADM (Marriage Officer) office.',
  },
  {
    id: 'src-portal-outage-example',
    title: 'District Notice Board & Physical Filing Register (Offline Fallback Record)',
    tier: 'district',
    stateCode: 'ALL',
    authority: 'District Marriage Officer / Sub-Registrar Offices (State-Specific)',
    geography: 'All Districts — When Online Portal Is Unavailable',
    sourceUrl: 'https://services.india.gov.in/',
    lastVerifiedDate: '2026-11-20',
    ruleVersion: 'OFFLINE-FALLBACK-2026',
    reportedStatus: 'unavailable',
    caveat: 'Online appointment or e-notice modules experience periodic maintenance/outages. Keep physical originals and obtain a stamped receipt when filing at the counter.',
    fallbackChannel: 'Visit the District Magistrate / SDM / Sub-Registrar counter in person and request an acknowledged paper receipt.',
  },
  {
    id: 'src-escalation-cpgrams',
    title: 'CPGRAMS — Centralised Public Grievance Redress & Monitoring System',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'DARPG, Ministry of Personnel, Public Grievances and Pensions',
    geography: 'All India (Central escalation / forwarding to State portals)',
    sourceUrl: 'https://pgportal.gov.in/',
    lastVerifiedDate: '2026-11-26',
    ruleVersion: 'CPGRAMS-2026.11',
    reportedStatus: 'verified',
    caveat: 'Administrative grievance portal only — cannot overturn a judicial refusal order under SMA Sections 8(2) or 17.',
    fallbackChannel: 'Written representation to District Registrar / State Inspector General of Registration.',
  },
  {
    id: 'src-escalation-rti',
    title: 'RTI Online Portal (Central Bodies & Reference)',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'DoPT, Government of India (State offices use respective State RTI rules)',
    geography: 'Central Public Authorities (States have separate RTI filing rules)',
    sourceUrl: 'https://rtionline.gov.in/',
    lastVerifiedDate: '2026-11-15',
    ruleVersion: 'RTI-2005-CENTRAL',
    reportedStatus: 'verified',
    caveat: 'For state/district Marriage Officers, file RTI with the State Public Information Officer (PIO) under state rules rather than the central portal.',
    fallbackChannel: 'Submit a physical RTI application by registered post to the district PIO with prescribed state fee.',
  },
  {
    id: 'src-escalation-nalsa',
    title: 'NALSA — Free Legal Aid Services Directory',
    tier: 'central',
    stateCode: 'ALL',
    authority: 'National Legal Services Authority (NALSA)',
    geography: 'All India (Links to SLSA / DLSA / TLSC)',
    sourceUrl: 'https://nalsa.gov.in/',
    lastVerifiedDate: '2026-11-28',
    ruleVersion: 'NALSA-2026.11',
    reportedStatus: 'verified',
    caveat: 'Helps residents locate free legal aid for statutory appeals, protection orders, or wrongful refusals.',
    fallbackChannel: 'Visit the District Legal Services Authority (DLSA) at the District Court complex.',
  },
  {
    id: 'src-escalation-ecourts',
    title: 'eCourts India — District Court Cause Lists & Case Status',
    tier: 'district',
    stateCode: 'ALL',
    authority: 'e-Committee, Supreme Court of India / High Courts',
    geography: 'All District Courts in India',
    sourceUrl: 'https://ecourts.gov.in/',
    lastVerifiedDate: '2026-11-24',
    ruleVersion: 'ECOURTS-2026.11',
    reportedStatus: 'verified',
    caveat: 'Statutory refusal appeals under SMA Sections 8(2) and 17 are filed before the District Court within 30 days — verify exact filing procedure with counsel or DLSA.',
    fallbackChannel: 'District Court Filing Counter / e-Seva Kendra.',
  },
]);

export const DOCUMENT_CHECKLIST = Object.freeze([
  {
    id: 'doc-age-proof',
    title: 'Age Proof for Both Parties (Originals + Self-Attested Copies)',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateOnly: false,
    note: 'Commonly accepted: Birth Certificate, Secondary School (Class 10) Certificate, or Passport. Check the exact accepted list on your district registrar notice.',
    privacyReminder: 'Carry originals only to the official registrar counter; do NOT upload here.',
  },
  {
    id: 'doc-photo-id',
    title: 'Government Photo Identity Proof for Both Parties',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateOnly: false,
    note: 'Confirm exact accepted photo IDs (e.g., Passport, Voter ID, Driving Licence, or other notified IDs) with the Marriage Officer.',
    privacyReminder: 'Never paste ID numbers into Civic Help Setu notes.',
  },
  {
    id: 'doc-filing-district-residence',
    title: 'Filing-District Residence Proof (Date-Clear for 30-Day Check)',
    procedures: ['sma_chapter_2', 'sma_chapter_3'],
    interStateOnly: false,
    note: 'Under SMA Sections 5 & 16, proof should clearly establish 30+ days of immediate prior residence in the district where notice is filed.',
    privacyReminder: 'Check whether temporary stay proofs (rent agreement/employer letter/utility bill) are accepted locally before applying.',
  },
  {
    id: 'doc-other-state-residence',
    title: 'Permanent-Residence Proof for Each Party’s Home State / District',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act'],
    interStateOnly: true,
    note: 'When parties reside in different states, the Marriage Officer may transmit a Section 6(3) notice copy to the other party’s permanent-residence district. Carry clear district/PIN details only for the official form.',
    privacyReminder: 'Do not enter full home street addresses in local browser notes.',
  },
  {
    id: 'doc-marital-status',
    title: 'Marital Status / Prior-Marriage Dissolution Documents (If Applicable)',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateOnly: false,
    note: 'Single-status affidavit if requested by state rules, or certified final Divorce Decree / Death Certificate if previously married.',
    privacyReminder: 'Keep certified court copies safely offline.',
  },
  {
    id: 'doc-solemnisation-evidence',
    title: 'Proof of Earlier Marriage Ceremony / Celebration',
    procedures: ['sma_chapter_3', 'hma_section_8', 'other_state_act'],
    interStateOnly: false,
    note: 'Examples requested by registrars: invitation card, ceremony photographs, priest/officiant statement, or temple/church/community register extract.',
    privacyReminder: 'Verify the exact number of photographs and format required.',
  },
  {
    id: 'doc-witness-ids',
    title: 'Witness Details & Original Photo IDs (3 for SMA; Typically 2–3 for State Acts)',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateOnly: false,
    note: 'SMA explicitly requires 3 adult witnesses to appear physically and sign. Confirm whether witnesses must bring PAN/photo ID and residence proof.',
    privacyReminder: 'Never store witness names or ID numbers in this tool.',
  },
  {
    id: 'doc-photos-forms',
    title: 'Prescribed Statutory Notice / Registration Form & Passport-Size Photos',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act'],
    interStateOnly: false,
    note: 'Download the latest form only from the official state/district portal or obtain it at the Marriage Officer counter. Avoid unverified third-party templates.',
    privacyReminder: 'Verify the current notified fee slab directly before making any payment.',
  },
  {
    id: 'doc-translation-affidavit',
    title: 'Certified Translation / Cross-State Affidavit Check',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateOnly: true,
    note: 'If supporting certificates from another state are in a regional language not read by the filing office, confirm whether a certified English/state-language translation is needed.',
    privacyReminder: 'Ask the Marriage Officer before paying for notarisation or translation.',
  },
  {
    id: 'doc-foreign-no-impediment',
    title: 'Consular / Apostille / Single-Status Clearance Check (Cross-Border Only)',
    procedures: ['foreign_marriage_awareness'],
    interStateOnly: false,
    note: 'For marriages involving a foreign national or residence abroad, confirm apostille/legalisation and No-Impediment Certificate rules with the Indian Mission or Marriage Officer.',
    privacyReminder: 'This tool does not determine foreign-law recognition or visa eligibility.',
  },
]);

export const PROCESS_STAGES = Object.freeze([
  {
    id: 'stage-jurisdiction',
    order: 1,
    title: 'Confirm Jurisdiction & Statutory Route',
    description:
      'Decide between Special Marriage Act (civil solemnisation vs. registering an already celebrated marriage), Hindu Marriage Act Section 8, or State Compulsory Rules — and identify whether a Municipal Registrar, Sub-Registrar, or SDM Marriage Officer handles your area.',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateNote: 'Check both parties’ states and confirm which district meets any 30-day residence requirement before booking travel.',
  },
  {
    id: 'stage-prep',
    order: 2,
    title: 'Prepare Originals, Witnesses & Current Forms',
    description:
      'Gather age, identity, residence, marital-status, and witness IDs; verify the official form version and notified fee directly from the government portal or counter.',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateNote: 'Arrange home-state address proofs and check whether certified translations are requested for out-of-state certificates.',
  },
  {
    id: 'stage-notice',
    order: 3,
    title: 'Submit Notice / Application & Save Acknowledgement',
    description:
      'File online (where active) or in person at the designated office. Keep the stamped acknowledgement number or fee receipt as proof of submission date.',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateNote: 'If portal services are unavailable, use the counter/offline fallback and obtain a dated physical receipt.',
  },
  {
    id: 'stage-notice-window',
    order: 4,
    title: '30-Day Notice & Other-District Forwarding (SMA Only)',
    description:
      'For SMA Chapters II & III, allow the statutory 30-day window after notice submission. Under Section 6(3), a copy may be transmitted to the other party’s permanent-residence district.',
    procedures: ['sma_chapter_2', 'sma_chapter_3'],
    interStateNote: 'Cross-state forwarding can take extra postal/administrative time — follow up directly with the issuing Marriage Officer if confirmation is delayed.',
  },
  {
    id: 'stage-inquiry',
    order: 5,
    title: 'Objection Inquiry or Deficiency Resolution (If Triggered)',
    description:
      'If an objection is received under SMA Section 7, the Marriage Officer must inquire and issue a reasoned decision. If a document deficiency is raised, obtain the exact written list of missing items.',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateNote: 'Only statutory grounds listed in the Act are valid objections; ask for a written order if registration is delayed or refused.',
  },
  {
    id: 'stage-completion',
    order: 6,
    title: 'Solemnisation / Signing & Certificate Collection',
    description:
      'Both parties and the required witnesses (3 for SMA) appear on the scheduled date to sign the register/declaration. Verify every spelling immediately upon receiving the Marriage Certificate.',
    procedures: ['sma_chapter_2', 'sma_chapter_3', 'hma_section_8', 'other_state_act', 'foreign_marriage_awareness'],
    interStateNote: 'If a clerical typo appears later, refer to the District Registrar correction workflow before requesting apostille or passport updates.',
  },
]);

export const STATUS_EXPLANATIONS = Object.freeze([
  {
    id: 'preparing_docs',
    meaning: 'You are still collecting proofs and confirming which office has jurisdiction.',
    nextStep: 'Do not pay third-party agents; verify the official form and fee directly on the government portal or counter.',
  },
  {
    id: 'notice_submitted',
    meaning: 'Your notice or application was handed in, awaiting official entry/acknowledgement.',
    nextStep: 'Keep your dated receipt or portal acknowledgement number safely offline.',
  },
  {
    id: 'waiting_30_day_window',
    meaning: 'Applicable to SMA Chapters II & III: the statutory 30-day period before solemnisation/registration is running.',
    nextStep: 'Track the completion date locally; note that SMA Ch. II notices expire if not solemnised within 3 months (verify exact date with the officer).',
  },
  {
    id: 'other_district_pending',
    meaning: 'Cross-state SMA notice forwarding (Section 6(3)) is awaiting record/acknowledgement from the other party’s home district.',
    nextStep: 'Request the dispatch reference number from your filing Marriage Officer so you can politely check status.',
  },
  {
    id: 'objection_or_inquiry',
    meaning: 'An objection or verification query was flagged on the file.',
    nextStep: 'Ask for written particulars of the objection and consider consulting DLSA/free legal aid (15100) if unlawful grounds are alleged.',
  },
  {
    id: 'deficiency_returned',
    meaning: 'File was returned for missing/mismatched documents, translation, or illegible copies.',
    nextStep: 'Obtain a written deficiency memo rather than verbal instructions before re-submitting.',
  },
  {
    id: 'appointment_scheduled',
    meaning: 'Officer has set a date for solemnisation or register signing.',
    nextStep: 'Ensure both parties and required witnesses carry original photo IDs matching the application.',
  },
  {
    id: 'certificate_issued',
    meaning: 'You have received the Marriage Certificate (noted locally only — not verified by Civic Help Setu).',
    nextStep: 'Inspect names, dates, and addresses carefully; store a certified copy safely and check DigiLocker availability if supported in your state.',
  },
  {
    id: 'refusal_appeal_window',
    meaning: 'Written refusal order received under SMA Chapter II/III or state rules.',
    nextStep: 'Note the 30-day statutory appeal window to the District Court under SMA Sections 8(2) / 17. Contact DLSA or a lawyer immediately.',
  },
]);

export const ESCALATION_LADDER = Object.freeze([
  {
    step: 1,
    level: 'Officer / Counter',
    authority: 'Sub-Registrar / Marriage Officer / Local Registrar',
    whenToUse: 'Missing receipt, unclear document list, slot issue, or status of Section 6(3) inter-district notice dispatch.',
    action: 'Submit a brief dated request referencing your acknowledgement number; ask for a written deficiency memo or dispatch reference.',
  },
  {
    step: 2,
    level: 'District Oversight',
    authority: 'District Registrar / District Magistrate (Collector) / ADM',
    whenToUse: 'Unexplained delay beyond statutory window, conflicting local instructions, or refusal to accept a valid notice without written grounds.',
    action: 'Escalate with copy of your filing receipt and ask for written confirmation of the applicable rule/circular.',
  },
  {
    step: 3,
    level: 'State Administration',
    authority: 'Inspector General of Registration (IGR) / Registrar General of Marriages / State Grievance Portal',
    whenToUse: 'Systemic portal outage, inter-district non-coordination, or state-vs-local-body jurisdiction deadlock.',
    action: 'File a grievance on the official state portal or CPGRAMS (pgportal.gov.in) referencing official office details only.',
  },
  {
    step: 4,
    level: 'Transparency & Information',
    authority: 'State Public Information Officer (PIO) — RTI Act, 2005',
    whenToUse: 'When you need official status of notice dispatch, copy of operative office circular, or recorded reasons for delay.',
    action: 'File with the concerned State PIO under state RTI rules (avoid putting personal safety details in public records).',
  },
  {
    step: 5,
    level: 'Judicial Appeal / Writ Remedy',
    authority: 'District Court (SMA Ss. 8(2) & 17) / High Court (Constitutional Protection)',
    whenToUse: 'Written refusal order under SMA (30-day appeal window to District Court), or urgent unlawful interference/coercion.',
    action: 'Contact free legal aid (NALSA/SLSA/DLSA) or independent counsel immediately — administrative portals cannot override court orders.',
  },
]);

export const SAFETY_SUPPORT_RESOURCES = Object.freeze([
  {
    id: 'safe-emergency',
    title: 'Immediate Physical Danger / Threat of Violence',
    channel: 'National Emergency Response Support System: 112',
    description:
      'If either party faces immediate threat, coercion, forced confinement, or retaliation, prioritize physical safety and call 112 or reach the nearest police station. Civic Help Setu is NOT an emergency dispatch system.',
    isHelplineOnly: true,
  },
  {
    id: 'safe-women-helpline',
    title: 'Women in Distress / Family Pressure / Coercion',
    channel: 'Women Helpline: 181 (or One Stop Centre / Sakhi)',
    description:
      '24×7 toll-free support connecting callers to emergency shelter, medical help, police coordination, and legal counselling.',
    isHelplineOnly: true,
  },
  {
    id: 'safe-sp-protection',
    title: 'Inter-Caste / Inter-Faith Protection Request',
    channel: 'District Superintendent of Police (SP) / Police Protection Desk / High Court Protection',
    description:
      'Consenting adults facing credible threats from families or third parties can seek police protection or consult DLSA / counsel regarding High Court protection petitions. Confirm district safe-house availability directly.',
    isHelplineOnly: true,
  },
  {
    id: 'safe-legal-aid',
    title: 'Free Legal Aid & Statutory Appeal Support',
    channel: 'NALSA / SLSA / DLSA Helpline: 15100',
    description:
      'Check eligibility for free legal representation (e.g., women, SC/ST, low-income, or other Section 12 categories) for SMA refusal appeals, unlawful notice demands, or protection orders.',
    sourceUrl: 'https://nalsa.gov.in/',
    isHelplineOnly: false,
  },
]);

export const RELATED_INTERNAL_LINKS = Object.freeze([
  {
    to: '/learn/district-registrar-marriage-workflow',
    label: 'District Registrar Marriage Certificate Correction & Delayed Registration Workflow',
    note: 'Use after registration if you need clerical error correction or delayed registration guidance.',
  },
  {
    to: '/learn/marriage-registration-jurisdiction-navigator',
    label: 'Marriage Registration Jurisdiction & Appointment Navigator',
    note: 'Quick printable appointment-preparation view for statutory routes.',
  },
  {
    to: '/learn/public-legal-aid-eligibility-lawyer-assignment-tracker',
    label: 'Public Legal Aid Eligibility & Lawyer Assignment Tracker',
    note: 'Check central, state, and district legal aid (NALSA/SLSA/DLSA) pathways.',
  },
  {
    to: '/learn/rti-application-transfer-first-appeal-checklist',
    label: 'RTI Application Transfer & First Appeal Checklist',
    note: 'Prepare an RTI request for official notice-dispatch status or circular copies.',
  },
  {
    to: '/learn/government-service-delivery-guarantee-deadline-compensation-guide',
    label: 'Service Delivery Guarantee Deadline & Compensation Guide',
    note: 'Check state Right-to-Services timelines where marriage registration is notified.',
  },
  {
    to: '/learn/district-women-help-desk-referral-directory',
    label: 'District Women Help Desk Referral Directory',
    note: 'Explore support and safe-referral directory information.',
  },
]);

export const ILLUSTRATIVE_SAMPLE_ENTRIES = Object.freeze([
  {
    id: 'sample-issm-01',
    maskedRef: 'SAMPLE-SMA-DL-KA-01',
    label: 'Illustrative: Inter-state SMA Ch. II notice (DL filing, KA home district)',
    notes: 'Synthetic example only. Not an active filing. Verify Section 6(3) notice dispatch confirmation.',
    procedureId: 'sma_chapter_2',
    filingStateCode: 'DL',
    isInterState: true,
    status: 'other_district_pending',
    targetDate: '2027-01-20',
    updatedAt: '2026-12-28',
    isIllustrativeSample: true,
    isUserEntered: false,
    officiallyConfirmed: false,
    transmitted: false,
    redactedKinds: [],
  },
  {
    id: 'sample-issm-02',
    maskedRef: 'SAMPLE-HMA-MH-02',
    label: 'Illustrative: Municipal vs Sub-Registrar tier check (MH)',
    notes: 'Synthetic example only. Confirmed State Act registration routes via municipal ward office.',
    procedureId: 'hma_section_8',
    filingStateCode: 'MH',
    isInterState: false,
    status: 'preparing_docs',
    targetDate: '2027-01-12',
    updatedAt: '2026-12-26',
    isIllustrativeSample: true,
    isUserEntered: false,
    officiallyConfirmed: false,
    transmitted: false,
    redactedKinds: [],
  },
]);
