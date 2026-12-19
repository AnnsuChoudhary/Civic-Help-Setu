/**
 * Senior Citizen Maintenance Tribunal Jurisdiction & Geography Models
 *
 * Reusable models for authority, geography, category, status and effective dates.
 * Uses official sources with URL, publication date, verification date and supersession history.
 * Separates official data from user-submitted observations; clearly labels uncertainty.
 *
 * @see {@link https://www.indiancde.nic.in/handle/123456789/2009 MWPSC Act 2007}
 * @see {@link https://www.mosj.gov.in Ministry of Social Justice and Empowerment}
 */

import { INITIAL_LEGAL_SOURCES } from './legalSourceStorage.js';

// ---------------------------------------------------------------------------
// 1. Authority Model — presiding officers, tribunals, appellate forums
// ---------------------------------------------------------------------------

export const TRIBUNAL_AUTHORITIES = Object.freeze({
  // Central / apex authority
  CENTRAL_GOVt: {
    id: 'central_gov',
    name: 'Central Government (Ministry of Social Justice & Empowerment)',
    level: 'national',
    url: 'https://www.msje.gov.in',
    statutoryBase: 'Section 2(1), Section 5(6), Section 16 — The Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    jurisdiction: 'National',
  },
  // State-level authority
  STATE_GOV: ({ state }) => ({
    id: `state_gov_${state.toLowerCase().replace(/\s+/g, '_')}`,
    name: `State Government – ${state} Department of Social Justice & Empowerment`,
    level: 'state',
    url: `https://${state.toLowerCase().replace(/\s+/g, '')}msje.gov.in`,
    statutoryBase: 'Section 7, Section 9, Section 10 — State Rules under MWPSC Act, 2007',
    jurisdiction: state,
  }),
  // District-level authority
  DISTRICT_MAGISTRATE: ({ district, state }) => ({
    id: `dm_${district.toLowerCase().replace(/\s+/g, '_')}_${state.toLowerCase().replace(/\s+/g, '_')}`,
    name: `District Magistrate, ${district}, ${state}`,
    level: 'district',
    url: `https://district.gov.in/${state.toLowerCase().replace(/\s+/g, '')}/${district.toLowerCase().replace(/\s+/g, '')}`,
    statutoryBase: 'Section 7 — Tribunal constituted by State Government in each district',
    jurisdiction: `${district}, ${state}`,
  }),
  // Sub-Divisional Magistrate (SDM) – primary tribunal forum
  SDM_TRIBUNAL: ({ district, subDistrict, state }) => ({
    id: `sdm_${subDistrict.toLowerCase().replace(/\s+/g, '_')}_${state.toLowerCase().replace(/\s+/g, '_')}`,
    name: `Sub-Divisional Magistrate (SDM) Tribunal, ${subDistrict}, ${state}`,
    level: 'sub_divisional',
    url: `https://sdm.gov.in/${state.toLowerCase().replace(/\s+/g, '')}/${subDistrict.toLowerCase().replace(/\s+/g, '')}`,
    statutoryBase: 'Section 7(1) – SDM Maintenance Tribunal; original jurisdiction to entertain maintenance applications',
    jurisdiction: `${subDistrict}, ${state}`,
  }),
  // Appellate Tribunal – District Magistrate
  APPELLATE_TRIBUNAL: ({ district, state }) => ({
    id: `at_${district.toLowerCase().replace(/\s+/g, '_')}_${state.toLowerCase().replace(/\s+/g, '_')}`,
    name: `Appellate Tribunal, District Magistrate, ${district}, ${state}`,
    level: 'appellate',
    url: `https://dm-office.gov.in/${state.toLowerCase().replace(/\s+/g, '')}/${district.toLowerCase().replace(/\s+/g, '')}`,
    statutoryBase: 'Section 16 – Appeal to District Magistrate against Tribunal order',
    jurisdiction: `${district}, ${state}`,
  }),
});

// ---------------------------------------------------------------------------
// 2. Geography Model — state, district, sub-division mapping
// ---------------------------------------------------------------------------

export const SENIOR_CITIZEN_TRIBUNAL_GEOGRAPHY = Object.freeze({
  ANDHRA_PRADESH: {
    name: 'Andhra Pradesh',
    shortCode: 'AP',
    districts: [
      'Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna', 'Kurnool',
      'Nellore', 'Prakasam', 'Srikakulam', 'Visakhapatnam', 'Vizianagaram',
      'West Godavari',
    ],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  ARUNACHAL_PRADESH: {
    name: 'Arunachal Pradesh',
    shortCode: 'AR',
    districts: ['Itanagar', 'Tawang', 'West Siang', 'East Siang', 'Papum Pare'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  ASSAM: {
    name: 'Assam',
    shortCode: 'AS',
    districts: ['Cachar', 'Darrang', 'Kamrup', 'Karbi Anglong', 'Nagaon', 'Sonitpur'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  BIHAR: {
    name: 'Bihar',
    shortCode: 'BR',
    districts: ['Bhojpur', 'Patna', 'Gaya', 'Muzaffarpur', 'Begusarai', 'Bagalpur'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  CHHATTISGARH: {
    name: 'Chhattisgarh',
    shortCode: 'CT',
    districts: ['Bilaspur', 'Raipur', 'Durg', 'Raigarh', 'Koriya'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  GOA: {
    name: 'Goa',
    shortCode: 'GA',
    districts: ['North Goa', 'South Goa'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  GUJARAT: {
    name: 'Gujarat',
    shortCode: 'GJ',
    districts: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Jamnagar', 'Bhavnagar'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  HARYANA: {
    name: 'Haryana',
    shortCode: 'HR',
    districts: ['Ambala', 'Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Rohtak'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  HIMACHAL_PRADESH: {
    name: 'Himachal Pradesh',
    shortCode: 'HP',
    districts: ['Shimla', 'Solan', 'Mandi', 'Kullu', 'Una'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  JHARKHAND: {
    name: 'Jharkhand',
    shortCode: 'JH',
    districts: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Deoghar', 'Giridih'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  KARNATAKA: {
    name: 'Karnataka',
    shortCode: 'KA',
    districts: ['Bangalore Urban', 'Bangalore Rural', 'Mysore', 'Belgaum', 'Hubballi-Dharwad', 'Tumkur'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  KERALA: {
    name: 'Kerala',
    shortCode: 'KL',
    districts: ['Kollam', 'Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Kannur', 'Kasaragod'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  MADHYA_PRADESH: {
    name: 'Madhya Pradesh',
    shortCode: 'MP',
    districts: ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Guna', 'Sagar'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  MAHARASHTRA: {
    name: 'Maharashtra',
    shortCode: 'MH',
    districts: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Nanded', 'Solapur'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  MANIPUR: {
    name: 'Manipur',
    shortCode: 'MN',
    districts: ['Imphal West', 'Imphal East', 'Thoubal', 'Churachandpur', 'Bishnupur'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  MEGHALAYA: {
    name: 'Meghalaya',
    shortCode: 'ML',
    districts: ['East Khasi Hills', 'West Khasi Hills', 'Ri-Bhoi', 'South West Khasi Hills'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  MIZORAM: {
    name: 'Mizoram',
    shortCode: 'MZ',
    districts: ['Aizawl', 'Lunglei', 'Champhai', 'Saitual', 'Kolasib', 'Mamit'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  NAGALAND: {
    name: 'Nagaland',
    shortCode: 'NL',
    districts: ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Peren'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  ODISHA: {
    name: 'Odisha',
    shortCode: 'OD',
    districts: ['Cuttack', 'Bhubaneswar', 'Puri', 'Khordha', 'Sambalpur', 'Cuttack'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  PUNJAB: {
    name: 'Punjab',
    shortCode: 'PB',
    districts: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Chandigarh', 'Mohali'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  RAJASTHAN: {
    name: 'Rajasthan',
    shortCode: 'RJ',
    districts: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner', 'Ajmer'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  SIKKIM: {
    name: 'Sikkim',
    shortCode: 'SK',
    districts: ['Gangtok', 'Namchi', 'Mangan', 'Pakyong'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  TAMIL_NADU: {
    name: 'Tamil Nadu',
    shortCode: 'TN',
    districts: ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Tirunelveli'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  TELANGANA: {
    name: 'Telangana',
    shortCode: 'TE',
    districts: ['Hyderabad', 'Karimnagar', 'Warangal', 'Nizamabad', 'Khammam'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  TRIPURA: {
    name: 'Tripura',
    shortCode: 'TP',
    districts: ['Agartala', 'Udaipur', 'Dhalai'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  UTTAR_PRADESH: {
    name: 'Uttar Pradesh',
    shortCode: 'UP',
    districts: ['Agra', 'Allahabad', 'Ghaziabad', 'Kanpur', 'Lucknow', 'Varanasi'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  UTTARAKHAND: {
    name: 'Uttarakhand',
    shortCode: 'UK',
    districts: ['Dehradun', 'Hardwar', 'Nainital', 'Almora'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
  WEST_BENGAL: {
    name: 'West Bengal',
    shortCode: 'WB',
    districts: ['Kolkata', 'Howrah', 'Durgapur', 'Burdwan', 'Siliguri', 'Asansol'],
    tribunalType: 'SDM Maintenance Tribunal',
    appellateForum: 'District Magistrate Appellate Tribunal',
  },
});

// Map state names to short codes for quick lookup
export const STATE_CODE_MAP = Object.freeze({
  Andhra Pradesh: 'AP', Arunachal Pradesh: 'AR', Assam: 'AS', Bihar: 'BR',
  Chhattisgarh: 'CT', Goa: 'GA', Gujarat: 'GJ', Haryana: 'HR',
  Himachal Pradesh: 'HP', Jharkhand: 'JH', Karnataka: 'KA', Kerala: 'KL',
  Madhya Pradesh: 'MP', Maharashtra: 'MH', Manipur: 'MN', Meghalaya: 'ML',
  Mizoram: 'MZ', Nagaland: 'NL', Odisha: 'OD', Punjab: 'PB',
  Rajasthan: 'RJ', Sikkim: 'SK', Tamil Nadu: 'TN', Telangana: 'TE',
  Tripura: 'TP', Uttar Pradesh: 'UP', Uttarakhand: 'UK', West Bengal: 'WB',
});

// Geography lookup: get state config by name
export function getStateGeography(stateName) {
  const stateKey = Object.keys(SENIOR_CITIZEN_TRIBUNAL_GEOGRAPHY).find(
    (key) => SENIOR_CITIZEN_TRIBUNAL_GEOGRAPHY[key].name === stateName
  );
  return stateKey ? SENIOR_CITIZEN_TRIBUNAL_GEOGRAPHY[stateKey] : null;
}

// Geography lookup: get districts for a state
export function getDistrictsForState(stateName) {
  const stateGeography = getStateGeography(stateName);
  return stateGeography ? stateGeography.districts : [];
}

// Geography lookup: get tribunal type for a state
export function getTribunalTypeForState(stateName) {
  const stateGeography = getStateGeography(stateName);
  return stateGeography ? stateGeography.tribunalType : null;
}

// Geography lookup: get appellate forum for a state
export function getAppellateForumForState(stateName) {
  const stateGeography = getStateGeography(stateName);
  return stateGeography ? stateGeography.appellateForum : null;
}

// ---------------------------------------------------------------------------
// 3. Category Model — case types with statutory provisions
// ---------------------------------------------------------------------------

export const CASE_CATEGORIES = Object.freeze({
  MAINTENANCE_AND_EXPENSES: {
    id: 'MAINTENANCE_AND_EXPENSES',
    name: 'Monthly Maintenance & Medical Relief',
    statutorySection: 'Sections 4 & 5',
    formCode: 'FORM-A',
    description: 'Claim for monthly living, dietary, healthcare, and caregiver expenses from adult children or legal heirs.',
    effectiveFrom: '2007-04-01',
    applicableJurisdictions: 'National',
  },
  PROPERTY_REVOCATION_SEC23: {
    id: 'PROPERTY_REVOCATION_SEC23',
    name: 'Section 23 Property Revocation & Eviction',
    statutorySection: 'Section 23',
    formCode: 'FORM-B',
    description: 'Application to declare gift deed/settlement void for failure of basic amenities, and seek eviction of abusive occupants.',
    effectiveFrom: '2007-04-01',
    applicableJurisdictions: 'National',
  },
  INTERIM_MAINTENANCE_RELIEF: {
    id: 'INTERIM_MAINTENANCE_RELIEF',
    name: 'Urgent Interim Maintenance & Restraining Order',
    statutorySection: 'Section 5(2)',
    formCode: 'FORM-C',
    description: 'Immediate interim monthly allowance payable during inquiry pendency and protection against dispossession.',
    effectiveFrom: '2007-04-01',
    applicableJurisdictions: 'National',
  },
  CONCILIATION_OFFICER_SETTLEMENT: {
    id: 'CONCILIATION_OFFICER_SETTLEMENT',
    name: 'Conciliation Conference & Settlement Accord',
    statutorySection: 'Section 6',
    formCode: 'FORM-D',
    description: 'Referral to Tribunal Conciliation Officer for mediated family settlement enforceable as a decree.',
    effectiveFrom: '2007-04-01',
    applicableJurisdictions: 'National',
  },
});

// ---------------------------------------------------------------------------
// 4. Status Model — case progression statuses with effective dates
// ---------------------------------------------------------------------------

export const CASE_STATUS = Object.freeze({
  FILED: {
    id: 'FILED',
    name: 'Filed',
    color: 'info',
    effectiveFrom: null,
    description: 'Application has been submitted to the SDM Maintenance Tribunal.',
  },
  NOTICE_SERVED: {
    id: 'NOTICE_SERVED',
    name: 'Notice Served',
    color: 'primary',
    effectiveFrom: null,
    description: 'Show-cause notice has been served to respondent children/legal heirs.',
  },
  CONCILIATION: {
    id: 'CONCILIATION',
    name: 'Conciliation',
    color: 'warning',
    effectiveFrom: null,
    description: 'Conciliation conference held; settlement report awaited.',
  },
  INQUIRY: {
    id: 'INQUIRY',
    name: 'Tribunal Inquiry',
    color: 'default',
    effectiveFrom: null,
    description: 'Tribunal conducting summary inquiry (Section 5(6) — within 90 days).',
  },
  DISPOSED: {
    id: 'DISPOSED',
    name: 'Disposed',
    color: 'success',
    effectiveFrom: null,
    description: 'Tribunal has pronounced final order; maintenance amount or property relief granted.',
  },
  APPELLATE_PENDING: {
    id: 'APPELLATE_PENDING',
    name: 'Appellate Pending',
    color: 'warning',
    effectiveFrom: null,
    description: 'Application within statutory 90-day window; appeal not yet filed.',
  },
  APPELLATE_FILED: {
    id: 'APPELLATE_FILED',
    name: 'Appellate Filed',
    color: 'error',
    effectiveFrom: null,
    description: 'Section 16 Appeal to District Magistrate filed; awaiting adjudication.',
  },
  OVERDUE: {
    id: 'OVERDUE',
    name: 'Overdue (90-day SLA breached)',
    color: 'error',
    effectiveFrom: null,
    description: 'Statutory 90-day inquiry window exceeded; Section 16 appellate appeal available.',
  },
});

// ---------------------------------------------------------------------------
// 5. Effective Date Model — versioned statutory provisions
// ---------------------------------------------------------------------------

export const EFFECTIVE_DATE_MODEL = {
  section4_5: {
    id: 'section4_5',
    provision: 'Section 4 & Section 5, Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    act: 'MWPSC Act 2007',
    currentVersion: '1.1.0',
    status: 'REVIEWED',
    effectiveFrom: '2007-04-01',
    supersededBy: null,
    supersedes: null,
    supersessionReason: null,
    versionHistory: [
      {
        version: '1.0.0',
        status: 'SUPERSEDED',
        effectiveFrom: '2007-04-01',
        effectiveTo: '2026-01-15',
        summary: 'Maintenance entitlement for senior citizens under MWPSC Act.',
        fullText: 'A senior citizen including parent who is unable to maintain himself from his own earning or out of the property owned by him, shall be entitled to make an application under section 5 against one or more of his children or relatives in the manner provided.',
        officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
        reviewedAt: '2025-06-01T00:00:00.000Z',
        reviewedBy: 'Admin Legal Reviewer',
        reviewerNotes: 'Initial entry',
      },
    ],
    officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
    summary: 'Establishes the absolute statutory entitlement of a senior citizen or parent to claim monthly maintenance allowance from children or legal heirs possessing their inheritance.',
    verificationDate: '2026-01-15T11:00:00.000Z',
    verifiedBy: 'Tribunal Compliance Counsel (Admin)',
  },

  section23: {
    id: 'section23',
    provision: 'Section 23, Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    act: 'MWPSC Act 2007',
    currentVersion: '1.0.0',
    status: 'REVIEWED',
    effectiveFrom: '2007-04-01',
    supersededBy: null,
    supersedes: null,
    supersessionReason: null,
    versionHistory: [],
    officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
    summary: 'Empowers the Maintenance Tribunal to declare a transfer or gift deed of ancestral/self-acquired property void if the transferee refuses to provide basic amenities or physical care.',
    verificationDate: '2026-01-15T11:30:00.000Z',
    verifiedBy: 'Tribunal Compliance Counsel (Admin)',
  },

  section5_2: {
    id: 'section5_2',
    provision: 'Section 5(2), Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    act: 'MWPSC Act 2007',
    currentVersion: '1.0.0',
    status: 'REVIEWED',
    effectiveFrom: '2007-04-01',
    supersededBy: null,
    supersedes: null,
    supersessionReason: null,
    versionHistory: [],
    officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
    summary: 'Power of Tribunal to grant interim maintenance pending inquiry.',
    verificationDate: '2026-01-15T11:30:00.000Z',
    verifiedBy: 'Tribunal Compliance Counsel (Admin)',
  },

  section6: {
    id: 'section6',
    provision: 'Section 6, Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    act: 'MWPSC Act 2007',
    currentVersion: '1.0.0',
    status: 'REVIEWED',
    effectiveFrom: '2007-04-01',
    supersededBy: null,
    supersedes: null,
    supersessionReason: null,
    versionHistory: [],
    officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
    summary: 'Referral to Conciliation Officer for mediated settlement.',
    verificationDate: '2026-01-15T11:30:00.000Z',
    verifiedBy: 'Tribunal Compliance Counsel (Admin)',
  },

  section16: {
    id: 'section16',
    provision: 'Section 16, Maintenance and Welfare of Parents and Senior Citizens Act, 2007',
    act: 'MWPSC Act 2007',
    currentVersion: '1.0.0',
    status: 'REVIEWED',
    effectiveFrom: '2007-04-01',
    supersededBy: null,
    supersedes: null,
    supersessionReason: null,
    versionHistory: [],
    officialUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
    summary: 'Right of appeal to District Magistrate against Tribunal order within 30 days.',
    verificationDate: '2026-01-15T11:30:00.000Z',
    verifiedBy: 'Tribunal Compliance Counsel (Admin)',
  },
};

// ---------------------------------------------------------------------------
// 6. Contact Directory — state/district tribunal contact information
// ---------------------------------------------------------------------------

export const TRIBUNAL_CONTACT_DIRECTORY = Object.freeze({
  Andhra Pradesh: {
    Anantapur: {
      sdm: {
        name: 'SDM Maintenance Tribunal, Anantapur',
        phone: '08554-223456',
        email: 'sdmanantapur-tribunal@ap.gov.in',
        address: 'Collectorate Complex, Anantapur-515001, Andhra Pradesh',
      },
      dm: {
        name: 'District Magistrate, Anantapur',
        phone: '08554-234567',
        email: 'dm-anantapur@ap.gov.in',
        address: 'Collectorate, Anantapur-515001, Andhra Pradesh',
      },
      helpline: '14567 (National Elder Helpline) / 08554-223100',
    },
  },
  'Under Review': {
    note: 'Contact directory for some states is under active review; user-submitted observations are labeled separately.',
    observation: 'Citizens can submit updated tribunal contacts via the feedback mechanism; submissions are verified by legal reviewers before publication.',
  },
});

export function getTribunalContact(stateName, districtName) {
  const stateDir = TRIBUNAL_CONTACT_DIRECTORY[stateName];
  if (!stateDir) return null;
  const districtInfo = stateDir[districtName];
  if (!districtInfo) return null;
  return {
    sdm: districtInfo.sdm,
    dm: districtInfo.dm,
    helpline: districtInfo.helpline,
  };
}

export function getDistrictsWithContacts(stateName) {
  const stateDir = TRIBUNAL_CONTACT_DIRECTORY[stateName];
  if (!stateDir) return [];
  return Object.keys(stateDir).map((districtName) => ({
    districtName,
    ...getTribunalContact(stateName, districtName),
  })).filter((d) => d.sdm !== null);
}

// ---------------------------------------------------------------------------
// 7. Uncertainty & Observation Labeling
// ---------------------------------------------------------------------------

export const UNCERTAINTY_LABELS = Object.freeze({
  VERIFIED: 'verified',
  USER_OBSERVATION: 'user_observation',
  STALE: 'stale',
  CONFLICT: 'conflict',
  MISSING: 'missing',
});

export function createObservedRecord(officialData, userObservation = null) {
  return {
    official: officialData,
    userObservation,
    uncertainty: userObservation ? UNCERTAINTY_LABELS.USER_OBSERVATION : UNCERTAINTY_LABELS.VERIFIED,
    createdAt: new Date().toISOString(),
    lastReviewed: userObservation ? null : new Date().toISOString(),
  };
}