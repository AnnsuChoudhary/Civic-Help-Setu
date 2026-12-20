/**
 * issue3386LibraryIllDirectoryService.js
 *
 * Issue #3386: Public Library Membership, Accessible Collection and Inter-Library Loan Directory.
 *
 * Extends library guidance with service-standard and inter-library loan (ILL)
 * availability, accessible collection details, and membership/accessibility
 * enquiry checklists, while distinguishing confirmed official authority records
 * from citizen-reported facility observations.
 */

export const RECORD_PROVENANCE = Object.freeze({
  CONFIRMED_OFFICIAL: 'confirmed_official_service',
  CITIZEN_OBSERVATION: 'citizen_reported_observation',
});

export const OFFICIAL_LIBRARY_RECORDS = Object.freeze([
  {
    id: 'delnet-national-ill',
    libraryName: 'DELNET (Developing Library Network) Inter-Library Loan Network',
    jurisdiction: 'All India (Participating State/District & Academic Libraries)',
    authority: 'DELNET / Participating Public & Institutional Libraries',
    provenance: RECORD_PROVENANCE.CONFIRMED_OFFICIAL,
    sourceUrl: 'https://delnet.in',
    lastVerified: '2026-03-01',
    membershipRequirements: 'Individual access is routed through a member/participating library.',
    accessibleCollections: 'Supports bibliographic lookup; accessibility formats depend on the holding member library.',
    readingRoomAccess: 'Governed by the host participating library.',
    interLibraryLoanAvailable: true,
    illNote: 'Inter-library loan and document delivery requests are placed via your home member library.',
  },
  {
    id: 'national-library-kolkata',
    libraryName: 'National Library of India, Kolkata',
    jurisdiction: 'West Bengal (National Deposit Library)',
    authority: 'Ministry of Culture, Government of India',
    provenance: RECORD_PROVENANCE.CONFIRMED_OFFICIAL,
    sourceUrl: 'https://www.nationallibrary.gov.in',
    lastVerified: '2026-03-01',
    membershipRequirements: 'Reader ticket / membership registration as per official National Library rules.',
    accessibleCollections: 'Includes Braille / accessible reading support; verify current assistive-tech availability on official portal.',
    readingRoomAccess: 'Open to registered readers during notified reading-room hours.',
    interLibraryLoanAvailable: true,
    illNote: 'Institutional inter-library loan is governed by official National Library lending rules.',
  },
  {
    id: 'delhi-public-library',
    libraryName: 'Delhi Public Library (DPL)',
    jurisdiction: 'Delhi (NCT)',
    authority: 'Ministry of Culture, Government of India',
    provenance: RECORD_PROVENANCE.CONFIRMED_OFFICIAL,
    sourceUrl: 'https://dpl.gov.in',
    lastVerified: '2026-03-01',
    membershipRequirements: 'Membership form with local address/identity proof and notified refundable security/fee (if applicable).',
    accessibleCollections: 'Braille library services available for visually impaired readers as notified by DPL.',
    readingRoomAccess: 'Available across main and branch libraries.',
    interLibraryLoanAvailable: false,
    illNote: 'Inter-library loan availability across external networks is not confirmed on public notice.',
  },
]);

export const MEMBERSHIP_CHECKLIST = Object.freeze([
  'Confirm whether you are applying for a reading-room pass or borrowing membership.',
  'Check official identity and local address proof requirements on the library authority portal.',
  'Verify any notified membership fee or refundable deposit directly at the library counter/portal.',
  'Ask whether your home library participates in DELNET or state inter-library loan.',
]);

export const ACCESSIBILITY_ENQUIRY_CHECKLIST = Object.freeze([
  'Ask the librarian about Braille, large-print, audio-book, or screen-reader workstation availability.',
  'Confirm step-free/ramp access to the reading room and accessible washrooms.',
  'Request extended loan or assisted retrieval support if needed.',
]);

/**
 * Returns library records filtered by jurisdiction or ILL availability,
 * with explicit provenance labels distinguishing official records from citizen observations.
 */
export function queryLibraryIllDirectory({ jurisdiction = '', illOnly = false } = {}) {
  const normalized = typeof jurisdiction === 'string' ? jurisdiction.trim().toLowerCase() : '';
  return OFFICIAL_LIBRARY_RECORDS.filter((record) => {
    if (illOnly && !record.interLibraryLoanAvailable) {
      return false;
    }
    if (normalized) {
      return (
        record.jurisdiction.toLowerCase().includes(normalized) ||
        record.libraryName.toLowerCase().includes(normalized)
      );
    }
    return true;
  });
}
