/**
 * issue3385FraClaimPreparationService.js
 *
 * Issue #3385: Forest Rights Act Individual and Community Claim Status Preparation Guide.
 *
 * Separates Individual Forest Rights (IFR), Community Rights (CR), and Community
 * Forest Resource (CFR) claims, explains Gram Sabha / FRC / SDLC / DLC stages,
 * links Ministry of Tribal Affairs guidelines, and provides a local-only evidence
 * checklist and meeting-preparation notes.
 *
 * Does NOT infer eligibility or publish sensitive claimant/community locations.
 */

export const FRA_OFFICIAL_SOURCE = Object.freeze({
  actName: 'Scheduled Tribes and Other Traditional Forest Dwellers (Recognition of Forest Rights) Act, 2006',
  ministry: 'Ministry of Tribal Affairs (MoTA), Government of India',
  officialGuidelinesUrl: 'https://tribal.nic.in',
  lastVerified: '2026-03-01',
});

export const FRA_DISCLAIMER =
  'This guide is informational only and does not infer eligibility. Final recognition of rights rests with the Gram Sabha, Sub-Divisional Level Committee (SDLC), and District Level Committee (DLC). Do not publish sensitive claimant names or exact community GPS/location details.';

export const FRA_CLAIM_TYPES = Object.freeze({
  IFR: 'individual_forest_rights',
  CR: 'community_rights',
  CFR: 'community_forest_resource',
});

export const FRA_CLAIM_GUIDES = Object.freeze([
  {
    claimType: FRA_CLAIM_TYPES.IFR,
    formReference: 'Form A',
    title: 'Individual Forest Rights (IFR)',
    summary:
      'Claim for individual/family occupation and cultivation of forest land under Section 3(1)(a) of the FRA.',
    evidenceCategories: [
      'Public documents (government records, census/gazetteers, forest settlement reports)',
      'Physical/oral evidence (statement of elders, traditional landmarks)',
      'Land/occupancy records or prior patta/lease receipts (where available)',
    ],
  },
  {
    claimType: FRA_CLAIM_TYPES.CR,
    formReference: 'Form B',
    title: 'Community Rights (CR)',
    summary:
      'Claim for community rights such as nistar, grazing, minor forest produce (MFP), and traditional water bodies.',
    evidenceCategories: [
      'Gram Sabha resolution and community elder statements',
      'Traditional boundary / customary use records and maps',
      'Government/forest records noting community usage',
    ],
  },
  {
    claimType: FRA_CLAIM_TYPES.CFR,
    formReference: 'Form C',
    title: 'Community Forest Resource (CFR) Rights',
    summary:
      'Claim under Section 3(1)(i) to protect, regenerate, conserve, or manage traditional community forest resources.',
    evidenceCategories: [
      'Community-prepared boundary map of the traditional CFR area',
      'Gram Sabha resolution constituting/endorsing the CFR management committee',
      'Historical/customary conservation and use evidence',
    ],
  },
]);

export const APPEAL_AND_COMMITTEE_STAGES = Object.freeze([
  {
    stage: 1,
    body: 'Gram Sabha & Forest Rights Committee (FRC)',
    role: 'Receives claims, conducts field verification with notice, and passes resolution.',
  },
  {
    stage: 2,
    body: 'Sub-Divisional Level Committee (SDLC)',
    role: 'Examines Gram Sabha resolutions and forwards recommendations to DLC; hears petitions/appeals against Gram Sabha resolutions.',
  },
  {
    stage: 3,
    body: 'District Level Committee (DLC)',
    role: 'Final authority to approve/reject claims and issue titles; hears appeals against SDLC decisions.',
  },
]);

export const MEETING_PREPARATION_NOTES = Object.freeze([
  'Confirm the date and venue of the Gram Sabha / FRC verification meeting in advance.',
  'Carry copies (not originals) of supporting evidence and request a dated acknowledgement receipt.',
  'Keep exact claimant/community location details private; share only with authorized FRC/SDLC/DLC officials.',
]);

/**
 * Returns the FRA claim guide for a given claimType, or all three if omitted.
 */
export function getFraClaimGuides(claimType = null) {
  const list = claimType
    ? FRA_CLAIM_GUIDES.filter((g) => g.claimType === claimType)
    : FRA_CLAIM_GUIDES;

  return list.map((guide) => ({
    ...guide,
    infersEligibility: false,
    officialSource: FRA_OFFICIAL_SOURCE,
    appealStages: APPEAL_AND_COMMITTEE_STAGES,
    disclaimer: FRA_DISCLAIMER,
  }));
}

/**
 * Builds a local-only evidence checklist for a selected claim type without storing
 * sensitive claimant or location data.
 */
export function createLocalEvidenceChecklist(claimType) {
  const guide = FRA_CLAIM_GUIDES.find((g) => g.claimType === claimType);
  if (!guide) {
    return {
      isValid: false,
      infersEligibility: false,
      items: [],
      disclaimer: FRA_DISCLAIMER,
    };
  }
  return {
    isValid: true,
    infersEligibility: false,
    claimType: guide.claimType,
    formReference: guide.formReference,
    items: guide.evidenceCategories.map((label, idx) => ({
      id: `${guide.claimType}-ev-${idx + 1}`,
      label,
      checked: false,
    })),
    meetingNotes: MEETING_PREPARATION_NOTES,
    disclaimer: FRA_DISCLAIMER,
  };
}
