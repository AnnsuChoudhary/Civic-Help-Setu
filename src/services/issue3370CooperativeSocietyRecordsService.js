/**
 * issue3370CooperativeSocietyRecordsService.js
 *
 * Issue #3370: Cooperative Housing Society Member Register and Record-Inspection Rights Guide.
 *
 * Explains how members of registered cooperative housing societies can request
 * inspection/copies of statutory records and identify the competent Registrar
 * when access is refused, while separating state cooperative-society law from
 * apartment ownership association (AOA) rules.
 *
 * Never exposes other members' personal or financial information.
 */

export const PRIVACY_NOTICE =
  'Do not request, store, or publish other members’ personal contact details, Aadhaar numbers, or individual financial/bank records.';

export const GOVERNANCE_DISTINCTION = Object.freeze({
  cooperativeSociety:
    'Registered Cooperative Housing Societies are governed by the respective State Cooperative Societies Act/Rules and the Registrar of Cooperative Societies.',
  apartmentOwnershipAssociation:
    'Apartment Ownership Associations (AOAs) / RWAs registered under Apartment Ownership Acts or Societies Registration Acts follow their own bylaws and competent authority—not the Cooperative Registrar.',
});

export const STATE_COOPERATIVE_PROFILES = Object.freeze([
  {
    id: 'maharashtra-mcs',
    state: 'Maharashtra',
    statute: 'Maharashtra Co-operative Societies Act, 1960 & Rules, 1961',
    inspectionRightNote:
      'Members may inspect statutory society books, bye-laws, minutes of general/managing committee meetings, and audited accounts during office hours and request certified copies on payment of notified copying charges.',
    officialPortalUrl: 'https://sahakarayukta.maharashtra.gov.in',
    lastVerified: '2026-03-01',
  },
  {
    id: 'delhi-dcs',
    state: 'Delhi (NCT)',
    statute: 'Delhi Co-operative Societies Act, 2003 & Rules, 2007',
    inspectionRightNote:
      'Members have statutory rights to inspect society records, bye-laws, and audit/meeting minutes as provided under the DCS Act/Rules and seek Registrar intervention if refused.',
    officialPortalUrl: 'https://rcs.delhi.gov.in',
    lastVerified: '2026-03-01',
  },
]);

export const REGISTRAR_DIRECTORY = Object.freeze([
  {
    state: 'Maharashtra',
    authority: 'Commissioner for Cooperation & Registrar of Cooperative Societies (Deputy/Assistant Registrar at Ward/Taluka level)',
    portalUrl: 'https://sahakarayukta.maharashtra.gov.in',
  },
  {
    state: 'Delhi (NCT)',
    authority: 'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi',
    portalUrl: 'https://rcs.delhi.gov.in',
  },
]);

export const WRITTEN_REQUEST_CHECKLIST = Object.freeze([
  'Confirm whether your building is a registered Cooperative Housing Society or an Apartment Ownership Association (AOA).',
  'Address a written/dated inspection or copy request to the Society Secretary/Managing Committee.',
  'List only the specific statutory record categories needed (e.g., bye-laws, AGM/committee minutes, audited balance sheet, or your own member ledger).',
  'Retain a stamped/signed acknowledgement or email/speed-post receipt.',
  'If access is refused or ignored, escalate with your written request copy to the competent Registrar of Cooperative Societies.',
]);

/**
 * Returns state cooperative society record-inspection guidance, optionally filtered by state.
 */
export function getCooperativeRecordGuidance(stateQuery = '') {
  const normalized = typeof stateQuery === 'string' ? stateQuery.trim().toLowerCase() : '';
  const profiles = normalized
    ? STATE_COOPERATIVE_PROFILES.filter((p) => p.state.toLowerCase().includes(normalized))
    : STATE_COOPERATIVE_PROFILES;

  return {
    exposesOtherMemberPii: false,
    governanceDistinction: GOVERNANCE_DISTINCTION,
    profiles,
    registrarDirectory: REGISTRAR_DIRECTORY,
    writtenRequestChecklist: WRITTEN_REQUEST_CHECKLIST,
    privacyNotice: PRIVACY_NOTICE,
  };
}
