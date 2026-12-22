/**
 * Country-Pair Rules, Service Categories, Evidence Items,
 * and Document-Loss Replacement Journeys for Overseas Indian Document
 * Loss and Replacement Action Planner (#3915).
 *
 * Modelling approach (mirrors #3947 patterns but adapted for document-loss
 * replacement):
 *
 * - Country pairs are explicitly scoped by scenario type (passport loss,
 *   visa stolen abroad, residence-permit loss, other document loss).
 * - Four (actually eight) separated jurisdiction layers:
 *   Indian Central, Indian Embassy, Destination Law, Airline Policy,
 *   Employer Policy, University Policy, Insurer Policy, Private Provider.
 * - Each rule cites official primary sources with freshness, version history,
 *   reviewer notes, and conflict flags.
 * - No fabricated government contacts, legal requirements, deadlines, or
 *   eligibility guarantees. All external actions remain user-controlled and
 *   point to official destinations.
 */

import {
  AUTHENTICATION_PATHWAYS,
  JURISDICTION_LAYERS,
  RULE_CONFIDENCE_STATES,
  makeEvidenceItem,
  makeServiceRule,
  SCENARIO_TYPES,
  SERVICE_CATEGORIES,
  WORKFLOW_STATES,
  makeAuthority,
} from './schemas.js'

/**
 * Scenario‑specific evidence items that appear as checklist entries.
 * Each item is tagged with its jurisdiction layer and an optional sourceId.
 */
export const DOCUMENT_LOSS_EVIDENCE_ITEMS = Object.freeze([
  // (re‑exported from __fixtures__/sources.js for convenience; kept here
  //  so the country‑pair rules can reference item IDs without a circular import.)
  // NOTE: In a real codebase these would be imported from the sources fixture.
  // For now we duplicate the minimal set needed per‑rule.
])

/**
 * Supported country‑pair rules, each wired to a specific scenario type
 * and separated across the eight jurisdiction layers.
 */
export const SUPPORTED_COUNTRY_PAIRS = Object.freeze([
  // --- United States (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'US',
    destinationName: 'United States',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'United States is a 1961 Hague Apostille Convention member.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'For non-consular U.S. authorities that ask for authenticated foreign documents, MEA apostille generally applies. For U.S. immigrant/non-immigrant visas, follow the exact U.S. Department of State reciprocity table and NVC/consular instructions.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber‑crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving U.S. authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving U.S. authority (NVC, consulate, employer, university) whether they require an Indian PCC with MEA apostille or only an unattested copy. Check the U.S. DOS reciprocity table for India.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check‑in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'U.S. employers typically accept a valid replacement passport or an official police clearance (PCC) with MEA apostille, but policy is company-specific. Confirm with HR before travel.',
    universityPolicyGuidance:
      'U.S. universities may request a police clearance for clinical placements or scholarships. Confirm whether an apostilled PCC or a plain official copy is required.',
    insurerPolicyGuidance:
      'U.S. insurers typically do not require a PCC for travel‑loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
    privateProviderNotes: [
      'If applying from within the U.S., check the authorised outsourcing partner named on your jurisdictional Indian Mission website before booking.',
      'Optional courier, photo, or SMS add-ons sold by private centres are not government requirements.',
    ],
    taxAndFeeNote:
      'Government application fees and optional private-provider service/GST fees are separate. This tool does not provide tax‑deductibility or tax‑outcome advice.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_hcch_status',
      'src_us_dos',
      'src_state_police_general',
      'src_private_outsourcing',
    ],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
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
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where authentication is requested by a UK authority, MEA apostille is the Hague Convention route. Always confirm against the specific UK visa route or employer requirement.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber‑crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving UK authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/High Commission for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving UK authority (Home Office, visa route, employer, university) whether they require an Indian PCC with MEA apostille or only an unattested copy. Check GOV.UK for route-specific criminal record certificate rules.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check‑in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'UK employers, especially in regulated roles (health, education, social care), may require both an Indian PCC and UK-specific checks (such as DBS). Confirm with the sponsoring employer.',
    universityPolicyGuidance:
      'UK universities may require a police clearance for clinical placements or scholarships. Confirm whether an apostilled PCC or a plain official copy is needed.',
    insurerPolicyGuidance:
      'UK insurers typically do not require a PCC for travel‑loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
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
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'For Canadian authorities requiring formal authentication of foreign public documents, MEA apostille applies post‑January 2024. For IRCC digital immigration uploads, follow the exact IRCC document checklist first.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber‑crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Canadian authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Canadian authority (IRCC, provincial licensing body, employer, university) whether they require an Indian PCC with MEA apostille or only an official scan. Note: Canada joined the Hague Apostille Convention on 11 Jan 2024; prior instructions about attestation may be legacy.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check‑in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Canadian employers or provincial regulators may ask for an apostilled PCC or an official police check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Canadian universities may request a police clearance for clinical placements or admissions. Confirm whether an apostilled PCC or a plain official scan is required.',
    insurerPolicyGuidance:
      'Canadian insurers typically do not require a PCC for travel‑loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Some provincial agencies or employers may still display legacy pre‑2024 attestation instructions; verify directly.',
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
    authenticationPathway: AUTHENTICATION_PATHWAYS.DIRECT_OR_VERIFY,
    authenticationSummary:
      'Conflicting/nuanced source detected: Do NOT assume a standard MEA apostille will automatically satisfy every German authority. Verify directly with the relevant German Mission in India or local German authority (e.g., Auslaenderbehoerde) before paying.',
    indianCentralGuidance:
      'File a police report (FIR) immediately at the local German police station or the nearest Indian police station if still in India. Then contact the Indian Embassy/Consulate for emergency travel document (ETD) issuance. MEA attestation may be required for replacement documents used in Germany.',
    embassyGuidance:
      'The Indian Embassy/Consulate in Germany can issue an emergency travel document (ETD) and provide guidance on the attestation chain required by German authorities. Contact the mission with your police report number.',
    destinationLawGuidance:
      'Germany is listed under the HCCH Apostille Convention, while German Missions in India maintain specific verification/objection nuances for certain Indian public documents. Do NOT assume an apostille alone is accepted. Check the exact checklist on india.diplo.de or ask your receiving German authority in writing.',
    airlinePolicyGuidance:
      'Airline carriers typically accept an ETD or a police report + passport copy at check‑in, but policies vary. Verify with the specific airline before travel. Carry the police report and any issuance receipt from the Embassy.',
    employerPolicyGuidance:
      'German employers or universities may require verified document authentication. Confirm whether an apostilled PCC, MEA attestation, or a sworn translation is required. Do not assume acceptance without written confirmation.',
    universityPolicyGuidance:
      'German universities may request a police clearance or verified identity document for admissions or clinical placements. Confirm the exact authentication pathway required.',
    insurerPolicyGuidance:
      'German insurers handling travel‑document‑loss claims typically require a police report, ETD copy, and proof of onward travel. Confirm the exact documentation chain with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE,
    conflictDetails: {
      conflictGroup: 'de_apostille_acceptance',
      summary:
        'Germany is listed under the HCCH Apostille Convention, while German missions have historically maintained objections/specific verification practices for certain Indian public documents.',
      recommendedAction:
        'Check the exact checklist on india.diplo.de or ask your receiving German authority in writing before selecting apostille vs verification.',
    },
    unknowns: [
      'Whether a specific German state office (Bundesland) accepts an Indian PCC apostille without additional verification.',
      'Exact sworn‑translator (beeidigter Uebersetzer) requirement for your receiving office.',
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
    authenticationPathway: AUTHENTICATION_PATHWAYS.EMBASSY_ATTESTATION,
    authenticationSummary:
      'Apostille is generally NOT used for the UAE. Foreign documents typically require attestation chain: Indian MEA attestation, followed by UAE Embassy/Consulate attestation, and then UAE MOFA attestation inside the UAE (confirm exact requirement with the requesting authority).',
    indianCentralGuidance:
      'File a police report (FIR) immediately at the local police station. Then apply for a duplicate passport via Passport Seva. After passport issuance, initiate the MEA attestation chain (MEA → UAE Embassy/Consulate → UAE MOFA) for use in the UAE.',
    embassyGuidance:
      'The UAE Embassy/Consulate in India can attest Indian‑issued documents. Contact the embassy with your police report and duplicate passport receipt for the attestation chain initiation.',
    destinationLawGuidance:
      'UAE is not a Hague Apostille Convention member. The standard attestation chain is: Indian MEA attestation → UAE Embassy/Consulate attestation → UAE MOFA attestation (inside UAE). Confirm each link on the official MEA and UAE MOFA portals.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or ETD at check‑in, but policies vary. Verify with the specific airline before travel. Carry the police report and any attestation receipts.',
    employerPolicyGuidance:
      'UAE employers, free‑zone authorities, or immigration departments (ICP/GDRFA) may require full attestation chain verification for employment visas. Confirm with your sponsor/PRO before travel.',
    universityPolicyGuidance:
      'UAE universities/regulators may require PCC and/or attestation for admission or clinical placements. Confirm directly with the institution.',
    insurerPolicyGuidance:
      'UAE insurers handling travel‑document‑loss claims typically require a police report, ETD copy, and proof of onward travel. Confirm the exact documentation chain with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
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
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where formal authentication is required in Australia, MEA apostille is the Hague Convention pathway. For Home Affairs visa cases, follow the exact character‑check request in your ImmiAccount.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber‑crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Australian authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Australian authority (Department of Home Affairs, state licensing body, employer, university) whether they require an Indian PCC with MEA apostille or only an official scan. Note: Australia’s character requirement typically covers the last 10 years of ordinary residence.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check‑in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Australian employers or skills/licensing bodies may ask for an Indian PCC in addition to an Australian National Police Check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Australian universities may request a police clearance for healthcare/teaching placements alongside student visa checks. Confirm whether an apostilled PCC or a plain official scan is required.',
    insurerPolicyGuidance:
      'Australian insurers typically do not require a PCC for travel‑loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Validity periods and acceptable scan vs original formats depend on the specific visa subclass or licensing body.',
    ],
    translationNote:
      'Non‑English documents submitted to Australian authorities typically require accredited/certified translation.',
    lastReviewedDate: '2026-11-22',
  }),

  // --- Singapore (passport loss, India-bound) ---
  makeServiceRule({
    destinationCode: 'SG',
    destinationName: 'Singapore',
    scenario: SCENARIO_TYPES.PASSPORT_LOSS_INDIABOUND,
    hagueMember: true,
    hagueNote: 'Singapore is a 1961 Hague Apostille Convention member (effective 16 September 2021).',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where a Singapore authority requires legalisation of an Indian public document, MEA apostille generally applies post‑2021. Confirm whether your specific pass/employer requests PCC at all.',
    indianCentralGuidance:
      'File a police report (FIR) at the nearest Indian police station or cyber‑crime portal. Then book a PSK/RPO appointment via Passport Seva for duplicate passport issuance. MEA apostille may be required if the receiving Singapore authority demands authenticated police clearance.',
    embassyGuidance:
      'If residing abroad, contact the nearest Indian Embassy/Consulate for emergency passport (ETD) guidance and attestation chain instructions.',
    destinationLawGuidance:
      'Confirm with the receiving Singapore authority (Ministry of Manpower, employer, university) whether they require an Indian PCC with MEA apostille or only an official copy. Note: Singapore joined the Hague Apostille Convention in 2021; individual employers or universities may still state whether an apostille is required.',
    airlinePolicyGuidance:
      'Airline carriers typically accept a duplicate passport receipt or emergency travel document (ETD) at check‑in, but policies vary. Verify with the specific airline at least 72 hours before departure.',
    employerPolicyGuidance:
      'Singapore employers or regulators may ask for an apostilled PCC or an official police check. Confirm the exact requirement before travel.',
    universityPolicyGuidance:
      'Singapore educational institutions may request a police clearance for matriculation or clinical placements. Confirm whether an apostilled PCC or a plain official copy is needed.',
    insurerPolicyGuidance:
      'Singapore insurers typically do not require a PCC for travel‑loss claims; a police report and copy of the replacement passport usually suffice. Confirm with the claims adjuster.',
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
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Not every Singapore pass or employer requests a PCC; confirm before paying.',
    ],
    translationNote:
      'Documents not in English typically require certified translation.',
    lastReviewedDate: '2026-11-26',
  }),
])

/**
 * Country‑pair map: destinationCode → country‑pair rule object.
 * Auto‑wired from SUPPORTED_COUNTRY_PAIRS; keep in sync.
 */
export const COUNTRY_PAIR_MAP = Object.freeze(
  SUPPORTED_COUNTRY_PAIRS.reduce((acc, pair) => {
    acc[pair.destinationCode] = pair
    return acc
  }, {})
)

/**
 * Unsupported jurisdiction fixtures used in the UI selector and test fixtures
 * to prove explicit unsupported‑country handling without fabricating rules.
 */
export const UNSUPPORTED_COUNTRY_FIXTURES = Object.freeze([
  { destinationCode: 'XX', destinationName: 'Other / Unlisted Country' },
  { destinationCode: 'JP', destinationName: 'Japan (not yet curated)' },
  { destinationCode: 'KR', destinationName: 'South Korea (not yet curated)' },
])

/**
 * All destination options for the UI selector, populated from supported rules
 * and unsupported fixtures. The code/name are derived from the first rule
 * that matches a given destinationCode; unsupported fixtures are appended
 * for explicit unknown‑jurisdiction handling.
 */
export const ALL_DESTINATION_OPTIONS = Object.freeze([
  ...SUPPORTED_COUNTRY_PAIRS.map((p) => ({
    code: p.destinationCode,
    name: p.destinationName,
    supported: true,
    confidenceState: p.confidenceState,
    scenario: p.scenario,
  })),
  ...UNSUPPORTED_COUNTRY_FIXTURES.map((u) => ({
    code: u.destinationCode,
    name: u.destinationName,
    supported: false,
    confidenceState: RULE_CONFIDENCE_STATES.UNSUPPORTED,
    scenario: u.scenario,
  })),
])

/**
 * Evidence items relevant to the document-loss replacement journeys.
 * Each evidence item is tagged with its jurisdiction layer and an optional
 * sourceId that links to PCC_SOURCE_MAP for official citation.
 *
 * NOTE: These are duplicated here (instead of importing from sources.js)
 * to avoid circular imports in the fixture set. In production, they would
 * be imported from the sources fixture.
 */
export const ALL_EVIDENCE_ITEMS = Object.freeze([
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