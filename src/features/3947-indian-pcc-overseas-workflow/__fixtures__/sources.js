/**
 * Official Primary Sources, Authorities, State-Procedure Notes, and
 * Private-Provider Policy Fixtures for Indian PCC Overseas Workflow (#3947).
 *
 * Every material rule cites a canonical official URL, issuing authority,
 * effective date (when known), last-verified date, version history, and
 * reviewer notes. No fabricated legal deadlines or guaranteed outcomes.
 */

import {
  DOCUMENT_CATEGORIES,
  JURISDICTION_LAYERS,
  makeAuthority,
  makeSource,
  makeVersionEntry,
} from './schemas.js'

export const PCC_AUTHORITIES = Object.freeze({
  mea_psp: makeAuthority({
    id: 'mea_psp',
    name: 'Passport Seva (Ministry of External Affairs, India)',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.passportindia.gov.in/',
    role: 'Primary Indian central portal for PCC applications submitted within India via PSK/POPSK/RPO.',
    isGovernment: true,
  }),
  mea_consular: makeAuthority({
    id: 'mea_consular',
    name: 'Consular, Passport & Visa (CPV) Division, MEA India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.mea.gov.in/apostille-menu.htm',
    role: 'Apostille and attestation of Indian public documents for overseas use.',
    isGovernment: true,
  }),
  mea_missions: makeAuthority({
    id: 'mea_missions',
    name: 'Indian Embassies, High Commissions & Consulates Abroad',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    countryCode: 'IN',
    officialUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    role: 'PCC issuance and consular guidance for Indian nationals residing outside India.',
    isGovernment: true,
  }),
  state_police: makeAuthority({
    id: 'state_police',
    name: 'State / UT Police Verification Units (Local Jurisdiction)',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_STATE,
    countryCode: 'IN',
    officialUrl: 'https://www.passportindia.gov.in/',
    role: 'Local address and background verification; exact process varies by State/UT.',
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
  us_dos: makeAuthority({
    id: 'us_dos',
    name: 'U.S. Department of State (Reciprocity & Civil Documents)',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'US',
    officialUrl:
      'https://travel.state.gov/content/travel/en/us-visas/Visa-Reciprocity-and-Civil-Documents-by-Country/India.html',
    role: 'Official U.S. guidance on police certificates issued by India for U.S. visa cases.',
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
  sg_mfa: makeAuthority({
    id: 'sg_mfa',
    name: 'Ministry of Foreign Affairs, Singapore',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    countryCode: 'SG',
    officialUrl:
      'https://www.mfa.gov.sg/Services/Singapore-Citizens/Notarial-Services/Legalisation-of-Documents',
    role: 'Official Singapore legalisation/apostille information for foreign documents.',
    isGovernment: true,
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

export const PCC_SOURCES = Object.freeze([
  makeSource({
    id: 'src_mea_psp',
    title: 'Passport Seva Portal — Police Clearance Certificate (PCC)',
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
      makeVersionEntry({
        version: '2.0.0',
        date: '2025-10-15',
        summary: 'Aligned PCC workflow categories with Passport Seva guidance.',
      }),
      makeVersionEntry({
        version: '2.1.0',
        date: '2026-12-01',
        summary: 'Verified canonical URL and confirmed central/state responsibility split.',
      }),
    ],
  }),
  makeSource({
    id: 'src_mea_apostille',
    title: 'MEA Consular — Apostille and Attestation of Documents',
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
      makeVersionEntry({
        version: '1.4.0',
        date: '2026-11-28',
        summary: 'Re-verified apostille vs attestation pathway overview on MEA portal.',
      }),
    ],
  }),
  makeSource({
    id: 'src_mea_esanad',
    title: 'MEA e-Sanad — Electronic Attestation / Apostille Platform',
    canonicalUrl: 'https://esanad.nic.in/',
    issuingAuthority: 'Ministry of External Affairs, India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_APOSTILLE,
    effectiveDate: '2017-01-01',
    lastVerifiedDate: '2026-11-20',
    version: '1.2.0',
    reviewerNotes: [
      'Availability of digital verification depends on whether the issuing document authority is integrated with e-Sanad.',
    ],
    versionHistory: [
      makeVersionEntry({
        version: '1.2.0',
        date: '2026-11-20',
        summary: 'Confirmed official e-Sanad portal link and integration caveat.',
      }),
    ],
  }),
  makeSource({
    id: 'src_mea_missions',
    title: 'MEA Directory — Indian Missions & Posts Abroad',
    canonicalUrl: 'https://www.mea.gov.in/indian-missions-abroad-new.htm',
    issuingAuthority: 'Ministry of External Affairs, India',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    documentCategory: DOCUMENT_CATEGORIES.POLICE_CLEARANCE,
    effectiveDate: null,
    lastVerifiedDate: '2026-12-05',
    version: '1.1.0',
    reviewerNotes: [
      'Applicants abroad must check their specific Embassy/Consulate jurisdiction before relying on any outsourcing partner.',
    ],
    versionHistory: [
      makeVersionEntry({
        version: '1.1.0',
        date: '2026-12-05',
        summary: 'Verified directory URL as primary entry point for overseas PCC channels.',
      }),
    ],
  }),
  makeSource({
    id: 'src_state_police_general',
    title: 'State/UT Police Verification Procedures (Jurisdiction-Specific Notice)',
    canonicalUrl: 'https://www.passportindia.gov.in/',
    issuingAuthority: 'Respective State / Union Territory Police Departments',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_STATE,
    documentCategory: DOCUMENT_CATEGORIES.ADDRESS_EVIDENCE,
    effectiveDate: null,
    lastVerifiedDate: '2026-08-10', // Intentionally > 90 days old to demonstrate live stale-content warnings!
    version: '1.0.0',
    reviewerNotes: [
      'Local police verification steps (in-person visit, mPassport Police app where available, neighbour/landlord confirmation) vary by State/UT.',
      'This entry is older than the 90-day freshness threshold to demonstrate mandatory re-verification warnings.',
    ],
    versionHistory: [
      makeVersionEntry({
        version: '1.0.0',
        date: '2026-08-10',
        summary: 'Baseline notice separating state police variation from central Passport Seva rules.',
      }),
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
      makeVersionEntry({
        version: '1.5.0',
        date: '2026-12-02',
        summary: 'Checked status table reference for US, GB, CA, AU, DE, SG, and non-member AE.',
      }),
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
      makeVersionEntry({
        version: '1.3.0',
        date: '2026-11-30',
        summary: 'Re-verified U.S. reciprocity schedule link for India.',
      }),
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
      makeVersionEntry({
        version: '1.2.0',
        date: '2026-11-25',
        summary: 'Verified GOV.UK publication URL.',
      }),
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
      makeVersionEntry({
        version: '2.0.0',
        date: '2026-12-03',
        summary: 'Updated post-2024 Hague Apostille status note for Canada.',
      }),
    ],
  }),
  makeSource({
    id: 'src_au_ha',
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
      makeVersionEntry({
        version: '1.1.0',
        date: '2026-11-22',
        summary: 'Verified Australian Home Affairs character requirement URL.',
      }),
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
      makeVersionEntry({
        version: '1.2.0',
        date: '2026-11-18',
        summary: 'Marked German authentication path with explicit conflict flag pending mission-level confirmation.',
      }),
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
      makeVersionEntry({
        version: '1.0.0',
        date: '2026-12-02',
        summary: 'Cross-referenced against German Missions in India guidance.',
      }),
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
      makeVersionEntry({
        version: '1.3.0',
        date: '2026-11-29',
        summary: 'Confirmed UAE MOFA attestation portal link.',
      }),
    ],
  }),
  makeSource({
    id: 'src_sg_mfa',
    title: 'MFA Singapore — Legalisation / Apostille of Documents',
    canonicalUrl:
      'https://www.mfa.gov.sg/Services/Singapore-Citizens/Notarial-Services/Legalisation-of-Documents',
    issuingAuthority: 'Ministry of Foreign Affairs, Singapore',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    documentCategory: DOCUMENT_CATEGORIES.AUTHENTICATION_APOSTILLE,
    effectiveDate: '2021-09-16',
    lastVerifiedDate: '2026-11-26',
    version: '1.1.0',
    reviewerNotes: [
      'Singapore joined the Hague Apostille Convention in 2021; individual employers or universities may still state whether an apostille is required.',
    ],
    versionHistory: [
      makeVersionEntry({
        version: '1.1.0',
        date: '2026-11-26',
        summary: 'Confirmed MFA Singapore legalisation page.',
      }),
    ],
  }),
  makeSource({
    id: 'src_private_outsourcing_policy',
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
      makeVersionEntry({
        version: '1.0.0',
        date: '2026-10-20',
        summary: 'Separated private-provider service terms from binding government rules.',
      }),
    ],
  }),
])

export const PCC_SOURCE_MAP = Object.freeze(
  PCC_SOURCES.reduce((acc, source) => {
    acc[source.id] = source
    return acc
  }, {})
)
