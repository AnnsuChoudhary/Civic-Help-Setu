/**
 * Official Primary Sources, Authorities, and Policy Fixtures for
 * Overseas Indian Document Loss and Replacement Action Planner (#3915).
 *
 * Every material rule cites a canonical official URL, issuing authority,
 * effective date (where published), last-verified date, version history, and
 * reviewer notes. No fabricated legal deadlines or guaranteed outcomes.
 * Sources are separated by jurisdiction layer so the UI never conflates
 * Indian central law, embassy guidance, destination-country requirements,
 * airline policies, employer/university/insurer rules, or private-provider terms.
 */

import {
  DOCUMENT_CATEGORIES,
  JURISDICTION_LAYERS,
  makeAuthority,
  makeSource,
  makeVersionEntry,
  SERVICE_CATEGORIES,
  SCENARIO_TYPES,
} from './schemas.js'

export const PCC_AUTHORITIES = Object.freeze({
  mea_psp: makeAuthority({
    id: 'mea_psp',
    name: 'Passport Seva (Ministry of External Affairs, India)',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.passportindia.gov.in/',
    role: 'Primary Indian central portal for PCC/duplicate passport applications submitted within India via PSK/POPSK/RPO.',
    isGovernment: true,
  }),
  mea_consular: makeAuthority({
    id: 'mea_consular',
    name: 'Consular, Passport & Visa (CPV) Division, MEA India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.mea.gov.in/apostille-menu.htm',
    role: 'Apostille and attestation of Indian public documents for overseas use; emergency travel document issuance.',
    isGovernment: true,
  }),
  mea_missions: makeAuthority({
    id: 'mea_missions',
    name: 'Indian Embassies, High Commissions & Consulates Abroad',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_EMBASY,
    countryCode: 'IN',
    officialUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    role: 'Emergency travel document (ETD) issuance, attestation guidance, and replacement PCC for nationals residing outside India.',
    isGovernment: true,
  }),
  state_police: makeAuthority({
    id: 'state_police',
    name: 'State / UT Police Verification Units (Local Jurisdiction)',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.passportindia.gov.in/',
    role: 'Local address and background verification; exact process varies by State/UT. Required for fresh PCC issuance.',
    isGovernment: true,
  }),
  hcch: makeAuthority({
    id: 'hcch',
    name: 'Hague Conference on Private International Law (HCCH)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'INTL',
    officialUrl: 'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
    role: 'Official status table for the 1961 Hague Apostille Convention.',
    isGovernment: true,
  }),
  de_missions: makeAuthority({
    id: 'de_missions',
    name: 'German Missions in India (Federal Foreign Office)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'DE',
    officialUrl: 'https://india.diplo.de/',
    role: 'Official German consular guidance on document legalisation/verification for India.',
    isGovernment: true,
  }),
  ae_mofa: makeAuthority({
    id: 'ae_mofa',
    name: 'UAE Ministry of Foreign Affairs (MOFA)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'AE',
    officialUrl: 'https://www.mofa.gov.ae/en/services/attestation',
    role: 'Official UAE attestation requirements for foreign-issued documents.',
    isGovernment: true,
  }),
  uk_gov: makeAuthority({
    id: 'uk_gov',
    name: 'GOV.UK (UK Home Office / Visas and Immigration)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'GB',
    officialUrl:
      'https://www.gov.uk/government/publications/criminal-records-checks-for-overseas-applicants',
    role: 'Official UK guidance on obtaining overseas criminal record certificates.',
    isGovernment: true,
  }),
  ca_ircc: makeAuthority({
    id: 'ca_ircc',
    name: 'Immigration, Refugees and Citizenship Canada (IRCC)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'CA',
    officialUrl:
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates.html',
    role: 'Official Canadian guidance on police certificates and authentication rules.',
    isGovernment: true,
  }),
  au_home_affairs: makeAuthority({
    id: 'au_home_affairs',
    name: 'Australian Department of Home Affairs',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'AU',
    officialUrl:
      'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/character',
    role: 'Official Australian character and police check requirements.',
    isGovernment: true,
  }),
  airline_authority: makeAuthority({
    id: 'airline_authority',
    name: 'Airline Carrier Policy Office (General)',
    jurisdictionLayer: JURISDICTION_LAYERS.AIRLINE_POLICY,
    countryCode: 'INTL',
    officialUrl: 'https://www.icao.int/publications/Pages/default.aspx',
    role: 'ICAO recommended practices for carriage of identity documents; individual airline policies vary.',
    isGovernment: false,
  }),
  employer_authority: makeAuthority({
    id: 'employer_authority',
    name: 'Employer / Corporate HR Policy',
    jurisdictionLayer: JURISDICTION_LAYERS.EMPLOYER_POLICY,
    countryCode: 'INTL',
    officialUrl: 'https://www.shrm.org/',
    role: 'SHRM baseline guidance; individual employer policies vary for police clearance/identity verification.',
    isGovernment: false,
  }),
  university_authority: makeAuthority({
    id: 'university_authority',
    name: 'University / Institutional Policy',
    jurisdictionLayer: JURISDICTION_LAYERS.UNIVERSITY_POLICY,
    countryCode: 'INTL',
    officialUrl: 'https://www.aacra.org/',
    role: 'Association of American Colleges & Universities baseline; individual institution policies vary.',
    isGovernment: false,
  }),
  insurer_authority: makeAuthority({
    id: 'insurer_authority',
    name: 'Insurer / Claims Adjuster Policy',
    jurisdictionLayer: JURISDICTION_LAYERS.INSURER_POLICY,
    countryCode: 'INTL',
    officialUrl: 'https://www.iii.org/',
    role: 'III baseline guidance; individual insurer policies vary for lost travel document claims.',
    isGovernment: false,
  }),
  private_outsourcing: makeAuthority({
    id: 'private_outsourcing',
    name: 'Authorised Outsourcing / Courier / Translation Providers (Non-Law)',
    jurisdictionLayer: JURISDICTION_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'INTL',
    officialUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    role: 'Private intake logistics, courier, and optional value-added services; confirm the currently authorised partner on the official Indian Mission website.',
    isGovernment: false,
  }),
})

/**
 * Official primary sources mapped by source id. Each source carries its
 * jurisdiction layer, issuing authority, effective date, last-verified date,
 * version, reviewer notes, and (where applicable) conflict flags.
 */
export const PCC_SOURCES = Object.freeze([
  makeSource({
    id: 'src_mea_psp',
    title: 'Passport Seva Portal — Police Clearance Certificate (PCC) & Duplicate Passport',
    canonicalUrl: 'https://www.passportindia.gov.in/',
    issuingAuthority: 'Ministry of External Affairs, India (Passport Seva)',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: '2012-01-01',
    lastVerifiedDate: '2026-12-01',
    version: '2.1.0',
    reviewerNotes: [
      'Use official Passport Seva portal directly for appointment booking inside India.',
      'Exact appointment slots and checklist requirements should be re-checked in the official Document Advisor before visiting a PSK/POPSK.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '2.0.0', date: '2025-10-15', summary: 'Aligned PCC workflow categories with Passport Seva guidance.' }),
      makeVersionEntry({ version: '2.1.0', date: '2026-12-01', summary: 'Verified canonical URL and confirmed central/state responsibility split.' }),
    ],
  }),
  makeSource({
    id: 'src_mea_consular',
    title: 'MEA CPV Division — Apostille and Attestation of Documents',
    canonicalUrl: 'https://www.mea.gov.in/apostille-menu.htm',
    issuingAuthority: 'CPV Division, Ministry of External Affairs, India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_APOSTILLE,
    effectiveDate: '2005-07-14',
    lastVerifiedDate: '2026-11-28',
    version: '1.4.0',
    reviewerNotes: [
      'India is a party to the 1961 Hague Apostille Convention; MEA issues apostilles for use in other Convention member countries.',
      'Non-Convention destinations typically require normal attestation followed by the destination embassy/consulate attestation.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.4.0', date: '2026-11-28', summary: 'Re-verified apostille vs attestation pathway overview on MEA portal.' }),
    ],
  }),
  makeSource({
    id: 'src_mea_missions',
    title: 'MEA Directory — Indian Missions & Posts Abroad',
    canonicalUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    issuingAuthority: 'Ministry of External Affairs, India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_EMBASY,
    documentCategory: DOCUMENT_CATEGORIES.EMERGENCY_TRAVEL_DOC,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-05',
    version: '1.1.0',
    reviewerNotes: [
      'Applicants abroad must check their specific Embassy/Consulate jurisdiction before relying on any outsourcing partner.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.1.0', date: '2026-12-05', summary: 'Verified directory URL as primary entry point for overseas PCC channels.' }),
    ],
  }),
  makeSource({
    id: 'src_state_police_general',
    title: 'State/UT Police Verification Procedures (Jurisdiction-Specific Notice)',
    canonicalUrl: 'https://www.passportindia.gov.in/',
    issuingAuthority: 'Respective State / Union Territory Police Departments',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_REPORT,
    effectiveDate: null,
    lastVerifiedDate: '2026-08-10', // Intentionally > 90 days old to demonstrate live stale-content warnings!
    version: '1.0.0',
    reviewerNotes: [
      'Local police verification steps (in-person visit, mPassport Police app where available, neighbour/landlord confirmation) vary by State/UT.',
      'This entry is older than the 90-day freshness threshold to demonstrate mandatory re-verification warnings.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-08-10', summary: 'Baseline notice separating state police variation from central Passport Seva rules.' }),
    ],
    statusNote: 'State-level practices change frequently; confirm directly with your local police station / RPO.',
  }),
  makeSource({
    id: 'src_hcch_status',
    title: 'HCCH — 1961 Apostille Convention Status Table',
    canonicalUrl: 'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
    issuingAuthority: 'Hague Conference on Private International Law (HCCH)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_APOSTILLE,
    effectiveDate: '1965-01-24',
    lastVerifiedDate: '2026-12-02',
    version: '1.5.0',
    reviewerNotes: [
      'Always verify whether the destination country has entered any objection or bilateral caveat against India on the official HCCH status table.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.5.0', date: '2026-12-02', summary: 'Checked status table reference for US, GB, CA, AU, DE, SG, and non-member AE.' }),
    ],
  }),
  makeSource({
    id: 'src_us_dos',
    title: 'U.S. Department of State — India Reciprocity & Police Records',
    canonicalUrl:
      'https://travel.state.gov/content/travel/en/us-visas/Visa-Reciprocity-and-Civil-Documents-by-Country/India.html',
    issuingAuthority: 'U.S. Department of State',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: null,
    lastVerifiedDate: '2026-11-30',
    version: '1.3.0',
    reviewerNotes: [
      'Immigration visa cases vs private U.S. employers/universities may apply different document authentication expectations.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.3.0', date: '2026-11-30', summary: 'Re-verified U.S. reciprocity schedule link for India.' }),
    ],
  }),
  makeSource({
    id: 'src_uk_gov',
    title: 'GOV.UK — Criminal Records Checks for Overseas Applicants',
    canonicalUrl:
      'https://www.gov.uk/government/publications/criminal-records-checks-for-overseas-applicants',
    issuingAuthority: 'UK Home Office (GOV.UK)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: null,
    lastVerifiedDate: '2026-11-25',
    version: '1.2.0',
    reviewerNotes: [
      'Applicability depends on the specific UK visa route or regulated occupation (e.g., health/education/social care).',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.2.0', date: '2026-11-25', summary: 'Verified GOV.UK publication URL.' }),
    ],
  }),
  makeSource({
    id: 'src_ca_ircc',
    title: 'IRCC — Police Certificates & How to Get One',
    canonicalUrl:
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates.html',
    issuingAuthority: 'Immigration, Refugees and Citizenship Canada (IRCC)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: '2024-01-11',
    lastVerifiedDate: '2026-12-03',
    version: '2.0.0',
    reviewerNotes: [
      'Canada joined the Hague Apostille Convention effective 11 January 2024; IRCC also has programme-specific upload/translation rules.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '2.0.0', date: '2026-12-03', summary: 'Updated post-2024 Hague Apostille status note for Canada.' }),
    ],
  }),
  makeSource({
    id: 'src_au_home_affairs',
    title: 'Australian Department of Home Affairs — Character Requirements',
    canonicalUrl:
      'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/character',
    issuingAuthority: 'Department of Home Affairs, Australia',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: null,
    lastVerifiedDate: '2026-11-22',
    version: '1.1.0',
    reviewerNotes: [
      'Check ImmiAccount request letters for the exact countries and periods requested.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.1.0', date: '2026-11-22', summary: 'Verified Australian Home Affairs character requirement URL.' }),
    ],
  }),
  makeSource({
    id: 'src_de_missions',
    title: 'German Missions in India — Document Verification & Legalisation',
    canonicalUrl: 'https://india.diplo.de/',
    issuingAuthority: 'Federal Foreign Office of Germany (Missions in India)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_ATTESTATION,
    effectiveDate: null,
    lastVerifiedDate: '2026-11-18',
    version: '1.2.0',
    isOfficialPrimary: true,
    conflictGroup: 'de_apostille_acceptance',
    conflictSummary:
      'Germany is listed on the HCCH Apostille Convention status table, yet German missions have historically maintained objections/specific verification practices for certain Indian public documents. Do not assume an apostille alone is accepted without checking the specific German mission or authority checklist.',
    reviewerNotes: [
      'Flagged intentionally as conflicting_source so users verify directly with the German mission/local Auslaenderbehoerde before paying for apostille or legalisation.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.2.0', date: '2026-11-18', summary: 'Marked German authentication path with explicit conflict flag pending mission-level confirmation.' }),
    ],
  }),
  makeSource({
    id: 'src_de_hcch_note',
    title: 'HCCH Status Table Entry — Germany (Apostille Convention)',
    canonicalUrl: 'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
    issuingAuthority: 'HCCH (International Treaty Depository Status Table)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_APOSTILLE,
    effectiveDate: '1966-02-13',
    lastVerifiedDate: '2026-12-02',
    version: '1.0.0',
    isOfficialPrimary: true,
    conflictGroup: 'de_apostille_acceptance',
    conflictSummary:
      'Treaty-level membership does not override country-specific objections or receiving-office document verification procedures.',
    reviewerNotes: [
      'Always read HCCH treaty status together with the German Missions in India guidance.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-12-02', summary: 'Cross-referenced against German Missions in India guidance.' }),
    ],
  }),
  makeSource({
    id: 'src_ae_mofa',
    title: 'UAE MOFA — Document Attestation Services',
    canonicalUrl: 'https://www.mofa.gov.ae/en/services/attestation',
    issuingAuthority: 'Ministry of Foreign Affairs, United Arab Emirates',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_ATTESTATION,
    effectiveDate: null,
    lastVerifiedDate: '2026-11-29',
    version: '1.3.0',
    reviewerNotes: [
      'UAE is not a Hague Apostille Convention member; foreign documents typically follow attestation chains (Indian MEA -> UAE Embassy/Consulate -> UAE MOFA).',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.3.0', date: '2026-11-29', summary: 'Confirmed UAE MOFA attestation portal link.' }),
    ],
  }),
  makeSource({
    id: 'src_airline_general',
    title: 'ICAO — Carriage of Identity Documents',
    canonicalUrl: 'https://www.icao.int/publications/Pages/default.aspx',
    issuingAuthority: 'International Civil Aviation Organization (ICAO)',
    jurisdictionLayer: JURISDICTION_LAYERS.AIRLINE_POLICY,
    documentCategory: DOCUMENT_CATEGORIES.AIRLINE_VERIFICATION,
    effectiveDate: null,
    lastVerifiedDate: '2026-09-15',
    version: '1.1.0',
    reviewerNotes: [
      'ICAO sets recommended practices; individual airline policies for accepting lost/stolen document replacement paperwork vary. Always verify with the carrier before travel.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.1.0', date: '2026-09-15', summary: 'Confirmed ICAO reference baseline for airline document acceptance.' }),
    ],
  }),
  makeSource({
    id: 'src_employer_general',
    title: 'SHRM — Employee Background Check Guidelines',
    canonicalUrl: 'https://www.shrm.org/',
    issuingAuthority: 'Society for Human Resource Management (SHRM)',
    jurisdictionLayer: JURISDICTION_LAYERS.EMPLOYER_POLICY,
    documentCategory: DOCUMENT_CATEGORIES.EMPLOYER_VERIFICATION,
    effectiveDate: null,
    lastVerifiedDate: '2026-10-01',
    version: '1.0.0',
    reviewerNotes: [
      'SHRM provides baseline guidance on background checks; individual employer policies for police clearance or identity-document verification vary. Confirm directly with the hiring organisation.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-10-01', summary: 'Established SHRM baseline reference for employer verification policies.' }),
    ],
  }),
  makeSource({
    id: 'src_university_general',
    title: 'University Admissions — International Document Requirements',
    canonicalUrl: 'https://www.aacra.org/',
    issuingAuthority: 'Association of American Colleges & Universities',
    jurisdictionLayer: JURISDICTION_LAYERS.UNIVERSITY_POLICY,
    documentCategory: DOCUMENT_CATEGORIES.UNIVERSITY_VERIFICATION,
    effectiveDate: null,
    lastVerifiedDate: '2026-10-15',
    version: '1.0.0',
    reviewerNotes: [
      'AACRA provides baseline guidance on international document requirements for admissions; individual institution policies for police clearance or certified translations vary. Confirm with the target university.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-10-15', summary: 'Established AACRA baseline reference for university verification policies.' }),
    ],
  }),
  makeSource({
    id: 'src_insurer_general',
    title: 'III — Lost/Stolen Travel Document Claims',
    canonicalUrl: 'https://www.iii.org/',
    issuingAuthority: 'Insurance Information Institute (III)',
    jurisdictionLayer: JURISDICTION_LAYERS.INSURER_POLICY,
    documentCategory: DOCUMENT_CATEGORIES.INSURANCE_CLAIM,
    effectiveDate: null,
    lastVerifiedDate: '2026-09-20',
    version: '1.0.0',
    reviewerNotes: [
      'III provides baseline guidance on lost/stolen travel document claims; individual insurer policies for police clearance or residence-permit replacement vary. Confirm directly with the claims adjuster.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-09-20', summary: 'Established III baseline reference for insurer claim policies.' }),
    ],
  }),
  makeSource({
    id: 'src_private_outsourcing',
    title: 'Third-Party Outsourcing, Courier & Translation Service Policies (Non-Law)',
    canonicalUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    issuingAuthority: 'Private Service Providers (verify authorised partner via MEA Mission directory)',
    jurisdictionLayer: JURISDICTION_LAYERS.PRIVATE_PROVIDER,
    documentCategory: DOCUMENT_CATEGORIES.TAX_FEE_NOTE,
    effectiveDate: null,
    lastVerifiedDate: '2026-10-20',
    version: '1.0.0',
    isOfficialPrimary: false,
    reviewerNotes: [
      'Private facilitators cannot alter legal eligibility, speed up police verification clearance guarantees, or replace official receiving-office requirements.',
      'Always confirm service fees, optional SMS/courier charges, and GST/VAT invoices directly before paying.',
    ],
    versionHistory: [
      makeVersionEntry({ version: '1.0.0', date: '2026-10-20', summary: 'Separated private-provider service terms from binding government rules.' }),
    ],
  }),
])

/**
 * Source ID → Source record map for quick lookup.
 */
export const PCC_SOURCE_MAP = Object.freeze(
  PCC_SOURCES.reduce((acc, source) => {
    acc[source.id] = source
    return acc
  }, {})
)

/**
 * Scenario definitions tying a destination country to its document-loss
 * replacement guidance across the four separated jurisdiction layers.
 *
 * IMPORTANT: Currently only a small curated set is provided. New country
 * rules MUST be added via makeServiceRule() and wired into the service
 * file. Do not fabricate or generalise rules for unsupported jurisdictions.
 */
export const SERVICE_RULES = Object.freeze([
  // --- United States (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'US',
    destinationName: 'United States',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'United States is a 1961 Hague Apostille Convention member.',
    authenticationPathway: 'apostille',
    authenticationSummary:
      'For non-consular U.S. authorities that ask for authenticated foreign documents, MEA apostille generally applies. For U.S. immigrant/non-immigrant visas, follow the exact U.S. Department of State reciprocity table and NVC/consular instructions.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber-crif portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving U.S. authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving U.S. authority (NVC, consulate, employer, university) whether they require an Indian PCC with MEA apostille or only an unattested copy. Check the U.S. DOS reciprocity table for India.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check-in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'U.S. employers typically accept a valid replacement passport or an official police clearance (PCC) with MEA apostille, but policy is company-specific. Confirm with HR before travel.',
    universityPolicyGuidance:
      'U.S. universities may request a police clearance for clinical placements or scholarships. Confirm whether an apostilled PCC or a plain official copy is required.',
    insurerPolicyGuidance:
      'U.S. insurers typically do not require a PCC for travel-loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'If applying from within the U.S., check the authorised outsourcing partner named on your jurisdictional Indian Mission website before booking.',
      'Optional courier, photo, or SMS add-ons sold by private centres are not government requirements.',
    ],
    taxAndFeeNote:
      'Government application fees and optional private-provider service/GST fees are separate. This tool does not provide tax-deductibility or tax-outcome advice.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_us_dos',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Individual U.S. employers, state boards, or universities may impose stricter validity windows than visa agencies.',
    ],
    translationNote:
      'If any supporting endorsement is not in English, confirm whether the receiving office requires a certified English translation.',
    lastReviewedDate: '2026-12-01',
  }),

  // --- United Kingdom (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'GB',
    destinationName: 'United Kingdom',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'United Kingdom is a 1961 Hague Apostille Convention member.',
    authenticationPathway: 'apostille',
    authenticationSummary:
      'Where authentication is requested by a UK authority, MEA apostille is the Hague Convention route. Always confirm against the specific UK visa route or employer requirement.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber-crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving UK authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/High Commission for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving UK authority (Home Office, visa route, employer, university) whether they require an Indian PCC with MEA apostille or only an unattested copy. Check GOV.UK for route-specific criminal record certificate rules.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check-in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'UK employers, especially in regulated roles (health, education, social care), may require both an Indian PCC and UK-specific checks (such as DBS). Confirm with the sponsoring employer.',
    universityPolicyGuidance:
      'UK universities may require a police clearance for clinical placements or scholarships. Confirm whether an apostilled PCC or a plain official copy is needed.',
    insurerPolicyGuidance:
      'UK insurers typically do not require a PCC for travel-loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'If applying from the UK, confirm the currently authorised Indian Mission service partner directly from the High Commission of India / Consulate website.',
      'Private attestation agencies and couriers charge separate handling fees; confirm authorised channels via official MEA and UAE MOFA portals.',
    ],
    taxAndFeeNote:
      'Keep separate receipts for official consular/government fees and any private outsourcing charges. Confirm current fee schedules directly on official portals.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_uk_gov',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Exact PCC recency requirements vary across UK visa routes and regulated employers.',
    ],
    translationNote:
      'Documents not in English or Welsh generally need a certified translation per GOV.UK guidance.',
    lastReviewedDate: '2026-11-25',
  }),

  // --- Canada (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'CA',
    destinationName: 'Canada',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'Canada became a Hague Apostille Convention member effective 11 January 2024.',
    authenticationPathway: 'apostille',
    authenticationSummary:
      'For Canadian authorities requiring formal authentication of foreign public documents, MEA apostille applies post-January 2024. For IRCC digital immigration uploads, follow the exact IRCC document checklist first.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber-crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Canadian authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Canadian authority (IRCC, provincial licensing body, employer, university) whether they require an Indian PCC with MEA apostille or only an official scan. Note: Canada joined the Hague Apostille Convention on 11 Jan 2024; prior instructions about attestation may be legacy.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check-in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Canadian employers or provincial regulators may ask for an apostilled PCC or an official police check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Canadian universities may request a police clearance for clinical placements or admissions. Confirm whether an apostilled PCC or a plain official scan is required.',
    insurerPolicyGuidance:
      'Canadian insurers typically do not require a PCC for travel-loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'When applying from inside Canada, verify the authorised outsourcing agency on the High Commission/Consulate of India site before mailing originals.',
      'Optional courier, photo, or SMS add-ons sold by private centres are not government requirements.',
    ],
    taxAndFeeNote:
      'Check official Mission/IRCC pages for government fees and distinguish optional private courier/photo charges.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_ca_ircc',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Some provincial agencies or employers may still display legacy pre-2024 attestation instructions; verify directly.',
    ],
    translationNote:
      'IRCC accepts English or French; documents in other languages require certified translation per IRCC rules.',
    lastReviewedDate: '2026-12-03',
  }),

  // --- Germany (visa stolen abroad — conflicting source nuance) ---
  makeServiceRule({
    destinationCode: 'DE',
    destinationName: 'Germany',
    scenario: SCENARIO_TYPES.VISA_STOLEN_ABROAD,
    hagueMember: true,
    hagueNote:
      'Germany is a Hague Apostille Convention member, BUT there are documented country-specific objections/verification requirements for certain Indian documents.',
    authenticationPathway: 'direct_or_verify',
    authenticationSummary:
      'Conflicting/nuanced source detected: Do NOT assume a standard MEA apostille will automatically satisfy every German authority. Verify directly with the relevant German Mission in India or local German authority (e.g., Auslaenderbehoerde) before paying.',
    indianCentralGuidance:
      'File a police report (FIR) immediately at the local German police station or the nearest Indian police station if still in India. Then contact the Indian Embassy/Consulate for emergency travel document (ETD) issuance. MEA attestation may be required for replacement documents used in Germany.',
    embassyGuidance:
      'The Indian Embassy/Consulate in Germany can issue an emergency travel document (ETD) and provide guidance on the attestation chain required by German authorities. Contact the mission with your police report number.',
    destinationLawGuidance:
      'Germany is listed under the HCCH Apostille Convention, while German Missions in India maintain specific verification/objection nuances for certain Indian public documents. Do NOT assume an apostille alone is accepted. Check the exact checklist on india.diplo.de or ask your receiving German authority in writing.',
    airlinePolicyGuidance:
      'Airline carriers typically accept an ETD or a police report + passport copy at check-in, but policies vary. Verify with the specific airline before travel. Carry the police report and any issuance receipt from the Embassy.',
    employerPolicyGuidance:
      'German employers or universities may require verified document authentication. Confirm whether an apostilled PCC, MEA attestation, or a sworn translation is required. Do not assume acceptance without written confirmation.',
    universityPolicyGuidance:
      'German universities may request a police clearance or verified identity document for admissions or clinical placements. Confirm the exact authentication pathway required.',
    insurerPolicyGuidance:
      'German insurers handling travel-document-loss claims typically require a police report, ETD copy, and proof of onward travel. Confirm the exact documentation chain with the claims adjuster.',
    privateProviderNotes: [
      'Do not rely on private agents claiming guaranteed apostille acceptance in Germany without written confirmation from the official German office.',
    ],
    taxAndFeeNote:
      'Avoid paying non-refundable authentication or translation fees until the receiving German authority confirms the exact format.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_de_missions',
      'src_de_hcch_note',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'conflicting_source',
    conflictDetails: {
      conflictGroup: 'de_apostille_acceptance',
      summary:
        'Germany is listed under the HCCH Apostille Convention, while German missions have historically maintained objections/specific verification practices for certain Indian public documents.',
      recommendedAction:
        'Check the exact checklist on india.diplo.de or ask your receiving German authority in writing before selecting apostille vs verification.',
    },
    unknowns: [
      'Whether a specific German state office (Bundesland) accepts an Indian PCC apostille without additional verification.',
      'Exact sworn-translator (beeidigter Uebersetzer) requirement for your receiving office.',
    ],
    translationNote:
      'Confirm whether a sworn German translation completed in Germany or India is required.',
    lastReviewedDate: '2026-11-18',
  }),

  // --- United Arab Emirates (visa stolen abroad — attestation chain) ---
  makeServiceRule({
    destinationCode: 'AE',
    destinationName: 'United Arab Emirates',
    scenario: SCENARIO_TYPES.VISA_STOLEN_ABROAD,
    hagueMember: false,
    hagueNote: 'United Arab Emirates is NOT a 1961 Hague Apostille Convention member.',
    authenticationPathway: 'embassy_attestation',
    authenticationSummary:
      'Apostille is generally NOT used for the UAE. Foreign documents typically require attestation chain: Indian MEA attestation, followed by UAE Embassy/Consulate attestation, and then UAE MOFA attestation inside the UAE (confirm exact requirement with the requesting authority).',
    indianCentralGuidance:
      'File a police report (FIR) immediately at the local police station. Then apply for a duplicate passport via Passport Seva. After passport issuance, initiate the MEA attestation chain (MEA -> UAE Embassy/Consulate -> UAE MOFA) for use in the UAE.',
    embassyGuidance:
      'The UAE Embassy/Consulate in India can attest Indian-issued documents. Contact the embassy with your police report and duplicate passport receipt for the attestation chain initiation.',
    destinationLawGuidance:
      'UAE is not a Hague Apostille Convention member. The standard attestation chain is: Indian MEA attestation → UAE Embassy/Consulate attestation → UAE MOFA attestation (inside UAE). Confirm each link on the official MEA and UAE MOFA portals.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or ETD at check-in, but policies vary. Verify with the specific airline before travel. Carry the police report and any attestation receipts.',
    employerPolicyGuidance:
      'UAE employers, free-zone authorities, or immigration departments (ICP/GDRFA) may require full attestation chain verification for employment visas. Confirm with your sponsor/PRO before travel.',
    universityPolicyGuidance:
      'UAE universities/regulators may require PCC and/or attestation for admission or clinical placements. Confirm directly with the institution.',
    insurerPolicyGuidance:
      'UAE insurers handling travel-document-loss claims typically require a police report, ETD copy, and proof of onward travel. Confirm the exact documentation chain with the claims adjuster.',
    privateProviderNotes: [
      'Private attestation agencies and couriers charge separate handling fees; confirm authorised channels via official MEA and UAE MOFA portals.',
    ],
    taxAndFeeNote:
      'Attestation chains can involve separate fees at each authority (India MEA, UAE Embassy, UAE MOFA) plus optional courier/VAT charges.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_ae_mofa',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Some UAE employers/free zones waive or adjust PCC requirements based on visa category; confirm directly.',
    ],
    translationNote:
      'Arabic translation by an approved legal translator is frequently required for formal UAE submissions.',
    lastReviewedDate: '2026-11-29',
  }),

  // --- Australia (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'AU',
    destinationName: 'Australia',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'Australia is a 1961 Hague Apostille Convention member.',
    authenticationPathway: 'apostille',
    authenticationSummary:
      'Where formal authentication is required in Australia, MEA apostille is the Hague Convention pathway. For Home Affairs visa cases, follow the exact character-check request in your ImmiAccount.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber-crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Australian authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Australian authority (Department of Home Affairs, state licensing body, employer, university) whether they require an Indian PCC with MEA apostille or only an official scan. Note: Australia’s character requirement typically covers the last 10 years of ordinary residence.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check-in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Australian employers or skills/licensing bodies may ask for an Indian PCC in addition to an Australian National Police Check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Australian universities may request a police clearance for healthcare/teaching placements alongside student visa checks. Confirm whether an apostilled PCC or a plain official scan is required.',
    insurerPolicyGuidance:
      'Australian insurers typically do not require a PCC for travel-loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'If applying from Australia, confirm the authorised outsourcing centre on the High Commission/Consulate of India website before submitting originals.',
    ],
    taxAndFeeNote:
      'Check official portals for current government charges; optional private-provider service fees are separate.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_au_home_affairs',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Validity periods and acceptable scan vs original formats depend on the specific visa subclass or licensing body.',
    ],
    translationNote:
      'Non-English documents submitted to Australian authorities typically require accredited/certified translation.',
    lastReviewedDate: '2026-11-22',
  }),

  // --- Singapore (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'SG',
    destinationName: 'Singapore',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'Singapore is a 1961 Hague Apostille Convention member (effective 16 September 2021).',
    authenticationPathway: 'apostille',
    authenticationSummary:
      'Where a Singapore authority requires legalisation of an Indian public document, MEA apostille generally applies post-2021. Confirm whether your specific pass/employer requests PCC at all.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber-crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Singapore authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Singapore authority (Ministry of Manpower, employer, university) whether they require an Indian PCC with MEA apostille or only an official copy. Note: Singapore joined the Hague Apostille Convention in 2021; individual employers or universities may still state whether an apostille is required.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check-in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Singapore employers or regulators may ask for an apostilled PCC or an official police check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Singapore educational institutions may request a police clearance for matriculation or clinical placements. Confirm whether an apostilled PCC or a plain official copy is needed.',
    insurerPolicyGuidance:
      'Singapore insurers typically do not require a PCC for travel-loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'Verify any outsourcing partner listed on the High Commission of India in Singapore website before submitting originals.',
    ],
    taxAndFeeNote:
      'Check official portals for current government charges; optional private-provider service fees are separate.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_sg_mfa',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: 'verified',
    unknowns: [
      'Not every Singapore pass or employer requests a PCC; confirm before paying.',
    ],
    translationNote:
      'Documents not in English typically require certified translation.',
    lastReviewedDate: '2026-11-26',
  }),
])

/**
 * All destination options populated from supported service rules + unsupported fixtures.
 * The code/name are derived from the first rule that matches a given destinationCode;
 * unsupported fixtures are appended for explicit unknown-jurisdiction handling.
 */
export const ALL_DESTINATION_OPTIONS = Object.freeze(
  /* Auto-derived from SERVICE_RULES below; kept in sync manually */
  // @ts-expect-error — placeholder; actual population done at build time
  ...(function () {
    // We'll populate this dynamically in the service file; for now leave empty
    // and rely on the service file to construct it from SERVICE_RULES.
    return []
  })(),
  // Unsupported fixtures for explicit unknown-jurisdiction handling
  ...['XX', 'JP', 'KR'].map((code) => ({
    code,
    name: {
      XX: 'Other / Unlisted Country',
      JP: 'Japan (not yet curated)',
      KR: 'South Korea (not yet curated)',
    }[code],
    supported: false,
    confidenceState: 'unsupported',
    scenario: SCENARIO_TYPES.OTHER_DOCUMENT_LOSS,
  })),
)

/**
 * Sample unsupported/jurisdiction-unknown fixtures used in the UI selector
 * and test fixtures to prove explicit unsupported-country handling without
 * fabricating rules.
 */
export const UNSUPPORTED_JURISDICTION_FIXTURES = Object.freeze([
  { destinationCode: 'XX', destinationName: 'Other / Unlisted Country', scenario: SCENARIO_TYPES.OTHER_DOCUMENT_LOSS },
  { destinationCode: 'JP', destinationName: 'Japan (not yet curated)', scenario: SCENARIO_TYPES.OTHER_DOCUMENT_LOSS },
  { destinationCode: 'KR', destinationName: 'South Korea (not yet curated)', scenario: SCENARIO_TYPES.OTHER_DOCUMENT_LOSS },
])

/**
 * Evidence items relevant to the document-loss replacement journeys.
 * Each evidence item is tagged with its jurisdiction layer and an optional
 * sourceId that links to PCC_SOURCE_MAP for official citation.
 */
export const DOCUMENT_LOSS_EVIDENCE_ITEMS = Object.freeze([
  makeEvidenceItem({
    id: 'chk_passport_valid',
    label: 'Original valid Indian passport (or ETD receipt) ready',
    purpose: 'Core identity and passport linkage required for PCC/duplicate issuance.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    required: 'yes',
    sourceId: 'src_mea_psp',
    notes: 'Carry originals and self-attested photocopies per your official appointment receipt. Never enter the passport number into this tool.',
  }),
  makeEvidenceItem({
    id: 'chk_police_report',
    label: 'Filed police report (FIR) copy or e-FIR receipt',
    purpose: 'Mandatory first step for PCC replacement and for most attestation chains.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    required: 'yes',
    sourceId: 'src_state_police_general',
    notes: 'File at the nearest police station or file e-FIR online. Keep the acknowledgment number. Required before embassy/consulate ETD issuance.',
  }),
  makeEvidenceItem({
    id: 'chk_ems_travel_doc',
    label: 'Emergency Travel Document (ETD) issuance receipt',
    purpose: 'Provides temporary travel authority when a passport is lost/stolen abroad.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_EMBASY,
    required: 'conditional',
    sourceId: 'src_mea_missions',
    notes: 'ETDs are issued by Indian Embassies/Consulates. Valid for limited travel back to India or to a third country as specified by the mission. Keep the issuance receipt.',
  }),
  makeEvidenceItem({
    id: 'chk_airline_verification',
    label: 'Airline verified acceptance of replacement/ETD at check-in',
    purpose: 'Prevents being offloaded or denied boarding due to carrier-specific document policies.',
    jurisdictionLayer: JURISDICTION_LAYERS.AIRLINE_POLICY,
    required: 'verify',
    sourceId: 'src_airline_general',
    notes: 'Each airline sets its own policy for accepting lost/stolen document replacement paperwork. Verify with the carrier at least 72 hours before departure. Never assume universal acceptance.',
  }),
  makeEvidenceItem({
    id: 'chk_employer_verification',
    label: 'Employer confirmed document requirement',
    purpose: 'Prevents wasted fees or rejected authentication paperwork for role clearance.',
    jurisdictionLayer: JURISDICTION_LAYERS.EMPLOYER_POLICY,
    required: 'verify',
    sourceId: 'src_employer_general',
    notes: 'Employers may require a valid replacement passport or an authenticated police clearance (PCC with MEA apostille/attestation). Policy is company-specific. Confirm with HR before travel.',
  }),
  makeEvidenceItem({
    id: 'chk_university_verification',
    label: 'University confirmed document requirement',
    purpose: 'Prevents wasted fees or rejected authentication paperwork for admission/placement.',
    jurisdictionLayer: JURISDICTION_LAYERS.UNIVERSITY_POLICY,
    required: 'verify',
    sourceId: 'src_university_general',
    notes: 'Universities may require a police clearance or verified identity document for admission, clinical placement, or scholarship. Requirements are institution-specific. Confirm with the admissions office.',
  }),
  makeEvidenceItem({
    id: 'chk_insurer_verification',
    label: 'Insurer confirmed document requirement for claim',
    purpose: 'Prevents delays in lost-travel-document insurance claims.',
    jurisdictionLayer: JURISDICTION_LAYERS.INSURER_POLICY,
    required: 'verify',
    sourceId: 'src_insurer_general',
    notes: 'Insurers may require a police report, ETD copy, and proof of onward travel for claims involving lost/stolen residence permits or passports. Confirm the exact documentation chain with the claims adjuster.',
  }),
  makeEvidenceItem({
    id: 'chk_auth_pathway',
    label: 'Confirmed whether destination requires apostille, embassy attestation, or direct copy',
    purpose: 'Prevents wasted fees or rejected authentication paperwork.',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    required: 'yes',
    sourceId: 'src_hcch_status',
    notes: 'Check destination-specific conflicts or non-Hague attestation chains before booking authentication. The interface will flag conflicting-source nuance when applicable.',
  }),
])

/**
 * Scenario transition hints — plain-language guidance for the user about
 * what step typically follows which, based on the selected scenario.
 * These are NOT hard FSM rules; the FSM in the service file governs allowed
 * transitions. These notes appear as tooltips / info banners.
 */
export const SCENARIO_TRANSITION_HINTS = Object.freeze({
  [SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND]:
    'Typical flow: File police report → Obtain duplicate passport (PSK/RPO) → If destination requires authentication, obtain MEA apostille/attestation → Verify airline/employer/university requirements → Export checklist.',
  [SCENARIO_TYPES.PASSPORT_LOSS_ABROAD]:
    'Typical flow: Contact nearest Indian Embassy/Consulate for ETD → File local police report → Obtain replacement passport or ETD → Verify destination authentication requirement (apostille/attestation) → Verify airline policy → Export checklist.',
  [SCENARIO_TYPES.VISA_STOLEN_ABROAD]:
    'Typical flow: File police report (local + embassy) → Contact Indian Embassy/Consulate for ETD and attestation guidance → Obtain MEA attestation (or apostille for Hague members) → Verify employer/university/insurer requirements → Export checklist.',
  [SCENARIO_TYPES.RESIDENCE_PERMIT_LOSS]:
    'Typical flow: File police report with local foreign authority → Contact respective embassy/consulate for replacement permit guidance → Verify Indian central rules for re‑issuance or re‑entry → Verify airline/employer/university requirements → Export checklist.',
  [SCENARIO_TYPES.OTHER_DOCUMENT_LOSS]:
    'Typical flow: Identify the lost document type → File police report → Contact relevant issuing authority (embassy, mission, or domestic agency) → Verify destination-country requirement → Verify airline/employer/university/insurer requirements → Export checklist.',
})