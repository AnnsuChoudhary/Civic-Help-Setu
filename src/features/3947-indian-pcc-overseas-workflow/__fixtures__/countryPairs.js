/**
 * Country-Pair Rules, Unsupported-Jurisdiction Fallback, Evidence Items,
 * and Appointment Readiness Checklists for Indian PCC Overseas Workflow (#3947).
 */

import {
  AUTHENTICATION_PATHWAYS,
  JURISDICTION_LAYERS,
  RULE_CONFIDENCE_STATES,
  makeCountryPairRule,
  makeEvidenceItem,
} from './schemas.js'

export const SUPPORTED_COUNTRY_PAIRS = Object.freeze([
  makeCountryPairRule({
    destinationCode: 'US',
    destinationName: 'United States',
    hagueMember: true,
    hagueNote: 'United States is a 1961 Hague Apostille Convention member.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'For non-consular U.S. authorities that ask for authenticated foreign documents, MEA apostille generally applies. For U.S. immigrant/non-immigrant visas, follow the exact U.S. Department of State reciprocity table and NVC/consular instructions.',
    receivingAuthorities: [
      'U.S. Department of State / NVC (visa cases)',
      'USCIS (when specifically requested)',
      'State licensing boards, employers, or universities',
    ],
    purposeGuidance: {
      immigration:
        'Check NVC/consular instructions for whether PCC must cover all periods of residence and the exact validity window accepted by the consulate.',
      employment:
        'Confirm with the U.S. employer or licensing board whether they require an Indian PCC with MEA apostille or only an unattested copy.',
      study:
        'Most U.S. universities do not require PCC for admission, though some regulated clinical/education placements may ask for background checks.',
      other:
        'Request written guidance from the receiving U.S. office specifying whether apostille and/or certified English translation is required.',
    },
    stateProcedureNote:
      'Inside India, local address verification is handled by your State/UT police unit. Procedures and verification modes vary by jurisdiction.',
    privateProviderNotes: [
      'If applying from within the U.S., check the authorised outsourcing partner named on your jurisdictional Indian Mission website before booking.',
      'Optional courier, photo, or SMS add-ons sold by private centres are not government requirements.',
    ],
    taxAndFeeNote:
      'Government application fees and optional private-provider service/GST fees are separate. This tool does not provide tax-deductibility or tax-outcome advice.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_us_dos', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Individual U.S. employers, state boards, or universities may impose stricter validity windows than visa agencies.',
    ],
    translationNote: 'If any supporting endorsement is not in English, confirm whether the receiving office requires a certified English translation.',
    lastReviewedDate: '2026-12-01',
  }),
  makeCountryPairRule({
    destinationCode: 'GB',
    destinationName: 'United Kingdom',
    hagueMember: true,
    hagueNote: 'United Kingdom is a 1961 Hague Apostille Convention member.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where authentication is requested by a UK authority, MEA apostille is the Hague Convention route. Always confirm against the specific UK visa route or employer requirement.',
    receivingAuthorities: [
      'UK Home Office / UKVI (route-specific criminal record certificate rules)',
      'UK professional regulators & healthcare/education employers',
      'UK universities (placement-specific)',
    ],
    purposeGuidance: {
      immigration:
        'Check GOV.UK for whether your specific visa route requires an overseas criminal record certificate.',
      employment:
        'Regulated roles (e.g., health, education, social care) may require both an Indian PCC and UK-specific checks (such as DBS). Confirm with the sponsoring employer.',
      study:
        'Confirm with the UK university or placement provider whether an Indian PCC is needed for your course or clinical placement.',
      other:
        'Ask the UK receiving organisation to confirm in writing if apostille or certified translation is needed.',
    },
    stateProcedureNote:
      'Police verification in India depends on your State/UT police station matching the address history entered on Passport Seva.',
    privateProviderNotes: [
      'If applying from the UK, confirm the currently authorised Indian Mission service partner directly from the High Commission of India / Consulate website.',
    ],
    taxAndFeeNote:
      'Keep separate receipts for official consular/government fees and any private outsourcing charges. Confirm current fee schedules directly on official portals.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_uk_gov', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Exact PCC recency requirements vary across UK visa routes and regulated employers.',
    ],
    translationNote: 'Documents not in English or Welsh generally need a certified translation per GOV.UK guidance.',
    lastReviewedDate: '2026-11-25',
  }),
  makeCountryPairRule({
    destinationCode: 'CA',
    destinationName: 'Canada',
    hagueMember: true,
    hagueNote: 'Canada became a Hague Apostille Convention member effective 11 January 2024.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'For Canadian authorities requiring formal authentication of foreign public documents, MEA apostille applies post-January 2024. For IRCC digital immigration uploads, follow the exact IRCC document checklist first.',
    receivingAuthorities: [
      'Immigration, Refugees and Citizenship Canada (IRCC)',
      'Provincial licensing bodies or employers',
      'Canadian universities / colleges',
    ],
    purposeGuidance: {
      immigration:
        'Follow IRCC programme-specific instructions for issuing date, country coverage, and digital upload format.',
      employment:
        'Ask the Canadian employer or provincial regulator whether an apostilled PCC or plain official scan is requested.',
      study:
        'Confirm whether your study permit or specific placement requires a police certificate before initiating the application.',
      other:
        'Verify exact authentication and language requirements directly with the requesting Canadian authority.',
    },
    stateProcedureNote:
      'Indian State/UT police verification rules differ locally; ensure address dates align accurately with passport and residence records.',
    privateProviderNotes: [
      'When applying from inside Canada, verify the authorised outsourcing agency on the High Commission/Consulate of India site before mailing originals.',
    ],
    taxAndFeeNote:
      'Check official Mission/IRCC pages for government fees and distinguish optional private courier/photo charges.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_ca_ircc', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Some provincial agencies or employers may still display legacy pre-2024 attestation instructions; verify directly.',
    ],
    translationNote: 'IRCC accepts English or French; documents in other languages require certified translation per IRCC rules.',
    lastReviewedDate: '2026-12-03',
  }),
  makeCountryPairRule({
    destinationCode: 'AU',
    destinationName: 'Australia',
    hagueMember: true,
    hagueNote: 'Australia is a 1961 Hague Apostille Convention member.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where formal authentication is required in Australia, MEA apostille is the Hague Convention pathway. For Home Affairs visa cases, follow the exact character-check request in your ImmiAccount.',
    receivingAuthorities: [
      'Australian Department of Home Affairs',
      'State/Territory licensing & registration bodies',
      'Australian employers or universities',
    ],
    purposeGuidance: {
      immigration:
        'Check your ImmiAccount or visa checklist for which countries and date ranges must be covered under character requirements.',
      employment:
        'Confirm whether your employer or skills/licensing body asks for an Indian PCC in addition to an Australian National Police Check.',
      study:
        'Some healthcare/teaching placements may request overseas police clearance alongside student visa checks.',
      other:
        'Verify whether the requesting Australian office needs an apostille or only an official colour scan.',
    },
    stateProcedureNote:
      'Indian State/UT police units handle local verification; keep non-sensitive supporting address proof ready for inspection.',
    privateProviderNotes: [
      'If applying from Australia, confirm the authorised outsourcing centre on the High Commission/Consulate of India website.',
    ],
    taxAndFeeNote:
      'Separate official government charges from optional third-party courier/handling fees. No tax outcome advice is provided here.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_au_home_affairs', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Validity periods and acceptable scan vs original formats depend on the specific visa subclass or licensing body.',
    ],
    translationNote: 'Non-English documents submitted to Australian authorities typically require accredited/certified translation.',
    lastReviewedDate: '2026-11-22',
  }),
  makeCountryPairRule({
    destinationCode: 'DE',
    destinationName: 'Germany',
    hagueMember: true,
    hagueNote:
      'Germany is a Hague Apostille Convention member, BUT there are documented country-specific objections/verification requirements for certain Indian documents.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.DIRECT_OR_VERIFY,
    authenticationSummary:
      'Conflicting/nuanced source detected: Do NOT assume a standard MEA apostille will automatically satisfy every German authority. Verify directly with the relevant German Mission in India or local German authority (e.g., Auslaenderbehoerde) before paying.',
    receivingAuthorities: [
      'German Missions in India (visa/consular section)',
      'Local German Aliens Office (Auslaenderbehoerde) or municipality',
      'German employers / universities / recognition bodies',
    ],
    purposeGuidance: {
      immigration:
        'Check the exact checklist of your jurisdictional German Mission in India before obtaining apostille or legalisation.',
      employment:
        'Ask the German employer or recognition authority whether they accept an MEA apostille, require separate verification, or require a sworn translation.',
      study:
        'Confirm directly with the German university and visa checklist; requirements vary by federal state (Bundesland) and institution.',
      other:
        'Treat the authentication step as unconfirmed until the receiving German office responds in writing.',
    },
    stateProcedureNote:
      'Indian State/UT police verification procedures vary locally and are separate from German document authentication rules.',
    privateProviderNotes: [
      'Do not rely on private agents claiming guaranteed apostille acceptance in Germany without written confirmation from the official German office.',
    ],
    taxAndFeeNote:
      'Avoid paying non-refundable authentication or translation fees until the receiving German authority confirms the exact format.',
    sourceIds: [
      'src_mea_psp',
      'src_mea_apostille',
      'src_de_missions',
      'src_de_hcch_note',
      'src_state_police_general',
      'src_private_outsourcing_policy',
    ],
    confidenceState: RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE,
    conflictDetails: {
      conflictGroup: 'de_apostille_acceptance',
      summary:
        'Germany is listed under the HCCH Apostille Convention, while German Missions in India maintain specific verification/objection nuances for certain Indian public documents.',
      recommendedAction:
        'Check the exact checklist on india.diplo.de or ask your receiving German authority in writing before selecting apostille vs verification.',
    },
    unknowns: [
      'Whether a specific German state office (Bundesland) accepts an Indian PCC apostille without additional verification.',
      'Exact sworn-translator (beeidigter Uebersetzer) requirement for your receiving office.',
    ],
    translationNote: 'Confirm whether a sworn German translation completed in Germany or India is required.',
    lastReviewedDate: '2026-11-18',
  }),
  makeCountryPairRule({
    destinationCode: 'AE',
    destinationName: 'United Arab Emirates',
    hagueMember: false,
    hagueNote: 'United Arab Emirates is NOT a 1961 Hague Apostille Convention member.',
    authenticationPathway: AUTHENTICATION_PATHWAYS.EMBASSY_ATTESTATION,
    authenticationSummary:
      'Apostille is generally NOT used for the UAE. Foreign documents typically require attestation chain: Indian MEA attestation, followed by UAE Embassy/Consulate attestation, and then UAE MOFA attestation inside the UAE (confirm exact requirement with the requesting authority).',
    receivingAuthorities: [
      'UAE Ministry of Foreign Affairs (MOFA)',
      'UAE Embassy / Consulate in India',
      'UAE employer, free-zone authority, or immigration department (ICP / GDRFA)',
    ],
    purposeGuidance: {
      immigration:
        'Check the exact UAE authority request (ICP, GDRFA, or sponsor) on whether Indian PCC requires full MEA + Embassy + MOFA attestation.',
      employment:
        'Confirm with your UAE sponsor/PRO whether attestation is required before travel and who covers attestation costs.',
      study:
        'Confirm directly with the UAE university/regulator whether PCC and/or attestation is required.',
      other:
        'Verify each link in the attestation chain directly on the official MEA and UAE MOFA portals.',
    },
    stateProcedureNote:
      'Indian State/UT police verification must complete before PCC issuance; only after issuance can MEA/embassy attestation begin.',
    privateProviderNotes: [
      'Private attestation agencies and couriers charge separate handling fees; confirm authorised channels via official MEA and UAE MOFA portals.',
    ],
    taxAndFeeNote:
      'Attestation chains can involve separate fees at each authority (India MEA, UAE Embassy, UAE MOFA) plus optional courier/VAT charges.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_ae_mofa', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Some UAE employers/free zones waive or adjust PCC requirements based on visa category; confirm directly.',
    ],
    translationNote: 'Arabic translation by an approved legal translator is frequently required for formal UAE submissions.',
    lastReviewedDate: '2026-11-29',
  }),
  makeCountryPairRule({
    destinationCode: 'SG',
    destinationName: 'Singapore',
    hagueMember: true,
    hagueNote: 'Singapore is a 1961 Hague Apostille Convention member (effective 16 September 2021).',
    authenticationPathway: AUTHENTICATION_PATHWAYS.APOSTILLE,
    authenticationSummary:
      'Where a Singapore authority requires legalisation of an Indian public document, MEA apostille generally applies post-2021. Confirm whether your specific pass/employer requests PCC at all.',
    receivingAuthorities: [
      'Singapore Ministry of Manpower (MOM) / ICA (case-specific)',
      'Singapore employers, licensing bodies, or universities',
    ],
    purposeGuidance: {
      immigration:
        'Verify directly on official ICA/MOM checklists whether an Indian PCC is needed for your pass or residency application.',
      employment:
        'Confirm with the Singapore employer or regulator whether an apostilled PCC is required or only an official copy.',
      study:
        'Confirm with the educational institution if PCC is required for matriculation or clinical placements.',
      other:
        'Ask the Singapore receiving body to confirm authentication requirements in writing.',
    },
    stateProcedureNote:
      'State/UT police verification rules in India remain separate from Singapore receiving requirements.',
    privateProviderNotes: [
      'Verify any outsourcing partner listed on the High Commission of India in Singapore website before submitting originals.',
    ],
    taxAndFeeNote:
      'Check official portals for current government charges; optional private-provider service fees are separate.',
    sourceIds: ['src_mea_psp', 'src_mea_apostille', 'src_hcch_status', 'src_sg_mfa', 'src_state_police_general', 'src_private_outsourcing_policy'],
    confidenceState: RULE_CONFIDENCE_STATES.VERIFIED,
    unknowns: [
      'Not every Singapore pass or employer requests a PCC; confirm before paying.',
    ],
    translationNote: 'Documents not in English typically require certified translation.',
    lastReviewedDate: '2026-11-26',
  }),
])

export const COUNTRY_PAIR_MAP = Object.freeze(
  SUPPORTED_COUNTRY_PAIRS.reduce((acc, pair) => {
    acc[pair.destinationCode] = pair
    return acc
  }, {})
)

/**
 * Sample unsupported jurisdictions used in the UI selector and test fixtures
 * to prove explicit unsupported-country handling without fabricating rules.
 */
export const UNSUPPORTED_COUNTRY_FIXTURES = Object.freeze([
  { destinationCode: 'XX', destinationName: 'Other / Unlisted Country' },
  { destinationCode: 'JP', destinationName: 'Japan (not yet curated)' },
  { destinationCode: 'BR', destinationName: 'Brazil (not yet curated)' },
])

export const ALL_DESTINATION_OPTIONS = Object.freeze([
  ...SUPPORTED_COUNTRY_PAIRS.map((p) => ({
    code: p.destinationCode,
    name: p.destinationName,
    supported: true,
    confidenceState: p.confidenceState,
  })),
  ...UNSUPPORTED_COUNTRY_FIXTURES.map((u) => ({
    code: u.destinationCode,
    name: u.destinationName,
    supported: false,
    confidenceState: RULE_CONFIDENCE_STATES.UNSUPPORTED,
  })),
])

export const APPOINTMENT_READINESS_ITEMS = Object.freeze([
  makeEvidenceItem({
    id: 'chk_passport_valid',
    label: 'Original valid Indian passport ready (do NOT enter passport number here)',
    purpose: 'Core identity and passport linkage required for PCC issuance.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    required: 'yes',
    sourceId: 'src_mea_psp',
    notes: 'Carry originals and self-attested photocopies per your official appointment receipt.',
  }),
  makeEvidenceItem({
    id: 'chk_address_proof',
    label: 'Current address proof ready if current address differs from passport',
    purpose: 'Supports Indian State/UT police address verification.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_STATE,
    required: 'conditional',
    sourceId: 'src_state_police_general',
    notes: 'Accepted proof documents must be verified on Passport Seva Document Advisor for your jurisdiction.',
  }),
  makeEvidenceItem({
    id: 'chk_purpose_letter',
    label: 'Official request/purpose reference ready (e.g., visa checklist, job offer, university letter)',
    purpose: 'Helps specify the correct receiving country and purpose category.',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    required: 'conditional',
    sourceId: 'src_mea_psp',
    notes: 'Some missions/RPOs ask for supporting evidence of the foreign purpose.',
  }),
  makeEvidenceItem({
    id: 'chk_arn_receipt',
    label: 'Official appointment receipt / ARN printed or saved locally',
    purpose: 'Required for entry and verification at PSK/POPSK/RPO or Mission centre.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_CENTRAL,
    required: 'yes',
    sourceId: 'src_mea_psp',
    notes: 'Download directly from the official Passport Seva or Mission portal. Never paste login credentials here.',
  }),
  makeEvidenceItem({
    id: 'chk_state_police_prep',
    label: 'Checked local State/UT police verification procedure',
    purpose: 'Avoids missed calls/visits during local address verification.',
    jurisdictionLayer: JURISDICTION_LAYERS.INDIAN_STATE,
    required: 'verify',
    sourceId: 'src_state_police_general',
    notes: 'Confirm with your local police station whether physical presence or digital verification applies.',
  }),
  makeEvidenceItem({
    id: 'chk_provider_fees',
    label: 'Verified official government fee vs optional private-provider add-ons',
    purpose: 'Prevents paying for optional courier, SMS, or photo services unintentionally.',
    jurisdictionLayer: JURISDICTION_LAYERS.PRIVATE_PROVIDER,
    required: 'verify',
    sourceId: 'src_private_outsourcing_policy',
    notes: 'Private providers cannot guarantee faster police clearance or visa approval.',
  }),
  makeEvidenceItem({
    id: 'chk_auth_pathway',
    label: 'Confirmed whether destination requires apostille, embassy attestation, or direct copy',
    purpose: 'Prevents wasted fees or rejected authentication paperwork.',
    jurisdictionLayer: JURISDICTION_LAYERS.DESTINATION_LAW,
    required: 'yes',
    sourceId: 'src_hcch_status',
    notes: 'Check destination-specific conflicts or non-Hague attestation chains before booking authentication.',
  }),
])

export const STATUS_INTERPRETATION_GUIDE = Object.freeze([
  {
    id: 'status_submitted',
    portalLabel: 'PCC Application Submitted / Pending Review',
    plainMeaning:
      'Your application has been recorded by the PSK/RPO or Indian Mission. Processing has not yet completed.',
    recommendedNextStep:
      'Check only the official Passport Seva or Indian Mission tracking portal. Keep your address history records handy in case follow-up is requested.',
    uncertaintyNote:
      'This tool does not estimate processing duration because timelines vary widely by RPO, mission, and police unit.',
    sourceId: 'src_mea_psp',
  },
  {
    id: 'status_police_initiated',
    portalLabel: 'Police Verification Request Initiated',
    plainMeaning:
      'The RPO or Mission has sent a verification request to the local State/UT police unit for your listed Indian address.',
    recommendedNextStep:
      'Ensure you or a reachable household contact is available per your State/UT police procedure. Verify directly with your local police station if needed.',
    uncertaintyNote:
      'Verification workflows differ significantly across Indian States and Union Territories.',
    sourceId: 'src_state_police_general',
  },
  {
    id: 'status_adverse_or_incomplete',
    portalLabel: 'Clarification Needed / Adverse / Incomplete Address Report',
    plainMeaning:
      'The verifying officer could not confirm the address, noted missing details, or flagged a discrepancy requiring clarification.',
    recommendedNextStep:
      'Read the official notice from the RPO/Mission carefully and respond through the official portal or appointment desk. For complex adverse reports, consult a qualified legal professional.',
    uncertaintyNote:
      'Do not rely on unofficial agents promising to clear adverse reports.',
    sourceId: 'src_mea_psp',
  },
  {
    id: 'status_clear_granted',
    portalLabel: 'PCC Granted / Ready for Collection or Dispatch',
    plainMeaning:
      'Clearance has been approved and the certificate is scheduled for printing, pickup, or courier dispatch according to your selected channel.',
    recommendedNextStep:
      'Before sending the certificate abroad, verify the exact name spelling, passport details (offline on the physical copy), and destination authentication requirement (apostille/attestation/translation).',
    uncertaintyNote:
      'PCC issuance by India does not guarantee visa approval, employment clearance, or foreign acceptance.',
    sourceId: 'src_mea_apostille',
  },
  {
    id: 'status_unknown',
    portalLabel: 'Other / Unrecognised Status Text',
    plainMeaning:
      'The exact portal wording is not covered by this general guide.',
    recommendedNextStep:
      'Check the official Passport Seva Helpdesk or jurisdictional Indian Mission contact page directly. Do not paste sensitive ARN/passport numbers into untrusted tools.',
    uncertaintyNote:
      'Explicitly treated as unknown rather than guessed.',
    sourceId: 'src_mea_missions',
  },
])
