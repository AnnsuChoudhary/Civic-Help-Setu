/**
 * Edge-case test and QA fixtures for the Anganwadi Service Delivery and Nutrition
 * Supply Monitoring Navigator (#4288):
 *  - missing fields
 *  - conflicting records
 *  - stale sources
 *  - invalid & future dates
 *  - duplicate record IDs (identical vs conflicting)
 *  - unsafe URLs
 *  - unavailable authorities
 *  - PII / child-health contaminated text
 */

import { ANGANWADI_SUPPLY_SCHEMA_VERSION } from '../constants/anganwadiSupply.js';

export const ANGANWADI_EDGE_FIXTURES = Object.freeze({
  validMinimal: {
    id: 'AWC-TEST-VALID-001',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Fixture Valid State WCD Portal',
    authorityLevel: 'state',
    category: 'state_grievance_portal',
    jurisdiction: {
      scope: 'state',
      state: 'Kerala',
      district: null,
      municipality: null,
    },
    source: {
      title: 'Test State WCD Portal',
      issuingAuthority: 'Test Women and Child Development Dept',
      jurisdiction: 'Kerala',
      url: 'https://wcd.gov.in/',
      publicationDate: '2026-01-15',
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: ['thr_shortfall_or_disruption'],
    officialRequirement: 'State department portal indexes district ICDS contacts.',
    explanatoryTip: 'Confirm block CDPO office locally without adding child names.',
    maintainerNote: 'Fixture for unit tests.',
    limitationNotice: 'External portal only.',
  },

  missingFields: {
    id: 'AWC-TEST-MISS-002',
    title: '',
    authorityLevel: 'state',
    // missing schemaVersion, recordVersion, category, jurisdiction, source, verificationStatus, freshnessTier
  },

  staleSource: {
    id: 'AWC-TEST-STALE-003',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Stale Helpline Directory Fixture',
    authorityLevel: 'state',
    category: 'helpline_directory',
    jurisdiction: { scope: 'state', state: 'Rajasthan', district: null, municipality: null },
    source: {
      title: 'Old Helpline Notice',
      issuingAuthority: 'Test Dept',
      jurisdiction: 'Rajasthan',
      url: 'https://wcd.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2025-01-01', // well beyond 30-day portal_helpline window
    },
    verificationStatus: 'verified',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: ['centre_closure_or_staff_absence'],
    officialRequirement: 'Historic helpline notice.',
    explanatoryTip: 'Confirm live helpline on state portal.',
    maintainerNote: 'Stale fixture.',
    limitationNotice: 'Outdated.',
  },

  invalidDate: {
    id: 'AWC-TEST-BADDATE-004',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Invalid Calendar Date Fixture',
    authorityLevel: 'central',
    category: 'statutory_framework',
    jurisdiction: { scope: 'central', state: 'All-India / Central', district: null, municipality: null },
    source: {
      title: 'Impossible Date Source',
      issuingAuthority: 'Test Authority',
      jurisdiction: 'All India',
      url: 'https://wcd.gov.in/',
      publicationDate: '2026-02-30',
      effectiveDate: null,
      lastVerifiedDate: '2026-13-45',
    },
    verificationStatus: 'verified',
    freshnessTier: 'statutory_rules',
    supportedIssueTypes: ['thr_shortfall_or_disruption'],
    officialRequirement: 'Bad date test.',
    explanatoryTip: 'Tip.',
    maintainerNote: 'Note.',
    limitationNotice: 'None.',
  },

  futureVerifiedDate: {
    id: 'AWC-TEST-FUTURE-005',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Future Verified Date Fixture',
    authorityLevel: 'central',
    category: 'helpline_directory',
    jurisdiction: { scope: 'central', state: 'All-India / Central', district: null, municipality: null },
    source: {
      title: 'Future Date Helpline',
      issuingAuthority: 'Test Authority',
      jurisdiction: 'All India',
      url: 'https://wcd.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2099-01-01',
    },
    verificationStatus: 'verified',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: ['centre_closure_or_staff_absence'],
    officialRequirement: 'Future verification test.',
    explanatoryTip: 'Tip.',
    maintainerNote: 'Note.',
    limitationNotice: 'None.',
  },

  unsafeUrl: {
    id: 'AWC-TEST-URL-006',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Unsafe URL Fixture',
    authorityLevel: 'central',
    category: 'state_grievance_portal',
    jurisdiction: { scope: 'central', state: 'All-India / Central', district: null, municipality: null },
    source: {
      title: 'Bad Scheme',
      issuingAuthority: 'Test Authority',
      jurisdiction: 'All India',
      url: ['java', 'script:alert(1)'].join(''),
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'verified',
    freshnessTier: 'state_grievance_portal',
    supportedIssueTypes: ['thr_shortfall_or_disruption'],
    officialRequirement: 'Should be rejected at ingestion.',
    explanatoryTip: 'Tip.',
    maintainerNote: 'Note.',
    limitationNotice: 'None.',
  },

  conflictingRecord: {
    id: 'AWC-TEST-CONF-007',
    schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
    recordVersion: 1,
    title: 'Conflicting State Portal Transition Notice',
    authorityLevel: 'state',
    category: 'helpline_directory',
    jurisdiction: { scope: 'state', state: 'Odisha', district: null, municipality: null },
    source: {
      title: 'State Helpline Transition Notice',
      issuingAuthority: 'Test Authority',
      jurisdiction: 'Odisha',
      url: 'https://wcd.gov.in/',
      publicationDate: '2026-11-01',
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
    verificationStatus: 'conflicting',
    freshnessTier: 'portal_helpline',
    supportedIssueTypes: ['grievance_acknowledgement_or_response'],
    officialRequirement: 'Two grievance channels are cited during portal migration.',
    explanatoryTip: 'Verify which portal accepts new tickets before filing.',
    maintainerNote: 'Deliberate conflicting fixture.',
    limitationNotice: 'Do not present as unambiguous current fact.',
  },

  duplicateIds: [
    {
      id: 'AWC-TEST-DUP-008',
      schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
      recordVersion: 1,
      title: 'Duplicate Record ID',
      authorityLevel: 'state',
      category: 'state_grievance_portal',
      jurisdiction: { scope: 'state', state: 'Assam', district: null, municipality: null },
      source: {
        title: 'First Source',
        issuingAuthority: 'Assam WCD Dept',
        jurisdiction: 'Assam',
        url: 'https://wcd.gov.in/',
        publicationDate: null,
        effectiveDate: null,
        lastVerifiedDate: '2026-12-20',
      },
      verificationStatus: 'verified',
      freshnessTier: 'state_grievance_portal',
      supportedIssueTypes: ['thr_shortfall_or_disruption'],
      officialRequirement: 'First requirement.',
      explanatoryTip: 'Tip.',
      maintainerNote: 'Note.',
      limitationNotice: 'None.',
    },
    {
      id: 'AWC-TEST-DUP-008',
      schemaVersion: ANGANWADI_SUPPLY_SCHEMA_VERSION,
      recordVersion: 2,
      title: 'Duplicate Record ID',
      authorityLevel: 'state',
      category: 'state_grievance_portal',
      jurisdiction: { scope: 'state', state: 'Assam', district: null, municipality: null },
      source: {
        title: 'Second Source',
        issuingAuthority: 'Assam WCD Dept',
        jurisdiction: 'Assam',
        url: 'https://nfsa.gov.in/',
        publicationDate: null,
        effectiveDate: null,
        lastVerifiedDate: '2026-12-21',
      },
      verificationStatus: 'verified',
      freshnessTier: 'state_grievance_portal',
      supportedIssueTypes: ['thr_shortfall_or_disruption'],
      officialRequirement: 'Conflicting duplicate should be rejected.',
      explanatoryTip: 'Tip.',
      maintainerNote: 'Note.',
      limitationNotice: 'None.',
    },
  ],

  unavailableAuthorityState: 'Lakshadweep',

  piiContaminatedText:
    'Mother Sunita phone 9876543210 Aadhaar 1234 5678 9012 OTP 445566 email test@example.com PAN ABCDE1234F SAM child MUAC 10.5',
});
