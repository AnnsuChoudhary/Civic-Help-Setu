/**
 * issue3387MuseumArchiveReproductionService.js
 *
 * Issue #3387: Government Museum and Archive Reproduction-Permission Request Guide.
 *
 * Helps students and researchers understand how to request permission for
 * reproducing images, manuscripts, maps, or archival material held by public
 * museums and archives, distinguishing personal research, publication, and
 * commercial use.
 *
 * Public access or reading-room viewing does NOT automatically grant reproduction rights.
 */

export const REPRODUCTION_DISCLAIMER =
  'Public access, online viewing, or reading-room inspection does NOT automatically grant reproduction, publication, or commercial-use rights. Always obtain written permission from the holding institution.';

export const USE_CATEGORIES = Object.freeze({
  PERSONAL_RESEARCH: 'personal_research',
  PUBLICATION: 'publication',
  COMMERCIAL_USE: 'commercial_use',
});

export const INSTITUTION_POLICIES = Object.freeze([
  {
    id: 'national-archives-india',
    institutionName: 'National Archives of India (NAI)',
    materialTypes: ['Archival files', 'Manuscripts', 'Maps', 'Microfilms'],
    policyUrl: 'https://nationalarchives.nic.in',
    lastVerified: '2026-03-01',
    note: 'Submit reprography/reproduction requests through the NAI research room or official portal with exact file/call numbers.',
  },
  {
    id: 'national-museum-delhi',
    institutionName: 'National Museum, New Delhi',
    materialTypes: ['Photographs of artifacts', 'Paintings', 'Manuscripts'],
    policyUrl: 'https://nationalmuseumindia.gov.in',
    lastVerified: '2026-03-01',
    note: 'Written permission and applicable reproduction/publication fees depend on academic vs. commercial use as per official museum policy.',
  },
]);

export const REPRODUCTION_USE_DISTINCTIONS = Object.freeze([
  {
    useType: USE_CATEGORIES.PERSONAL_RESEARCH,
    label: 'Personal Academic Research / Study',
    summary:
      'Low-resolution reference copies or reading-room notes for private study/thesis preparation; still subject to institution rules and no redistribution.',
  },
  {
    useType: USE_CATEGORIES.PUBLICATION,
    label: 'Academic / Editorial Publication',
    summary:
      'Printing or digital publishing in journals, books, or theses requires explicit written permission, mandatory credit line, and any notified fee.',
  },
  {
    useType: USE_CATEGORIES.COMMERCIAL_USE,
    label: 'Commercial / Merchandise / Media Licensing',
    summary:
      'Commercial use requires formal licensing approval, higher notified fee tiers, and strict adherence to copyright/heritage terms.',
  },
]);

/**
 * Generates a permission request checklist with item identifiers and intended use.
 */
export function generateReproductionChecklist({ institutionId, itemId, intendedUse }) {
  const institution = INSTITUTION_POLICIES.find((i) => i.id === institutionId);
  const useInfo = REPRODUCTION_USE_DISTINCTIONS.find((u) => u.useType === intendedUse);

  if (!institution || !useInfo || typeof itemId !== 'string' || !itemId.trim()) {
    return {
      isValid: false,
      publicAccessGrantsReproductionRights: false,
      checklist: [],
      disclaimer: REPRODUCTION_DISCLAIMER,
    };
  }

  return {
    isValid: true,
    publicAccessGrantsReproductionRights: false,
    institutionName: institution.institutionName,
    policyUrl: institution.policyUrl,
    itemId: itemId.trim(),
    intendedUse: useInfo.useType,
    useLabel: useInfo.label,
    checklist: [
      `Verify reproduction & copyright policy at ${institution.policyUrl}`,
      `Record exact item identifier / call number: ${itemId.trim()}`,
      `Specify intended use category: ${useInfo.label}`,
      'Prepare institutional affiliation / research bonafide letter (if academic)',
      'Obtain written permission and credit-line format before any reproduction or publication',
    ],
    disclaimer: REPRODUCTION_DISCLAIMER,
  };
}
