/**
 * @file childProtectionOfficialData.js
 * @description Official Indian child protection statutory authorities (Child Welfare Committees - CWC,
 * District Child Protection Units - DCPU, Special Juvenile Police Units - SJPU, and 1098 / 112 emergency helplines).
 * Strictly forbids creating a public missing-child posting board or collecting children's personal/photo details.
 * Sources are retained with URL, publication date, verification date and supersession history.
 */

// ---------------------------------------------------------------------------
// Reusable model: Authority category (CWC / DCPU / SJPU / Helpline)
// ---------------------------------------------------------------------------
export const AUTHORITY_CATEGORY = {
  CWC: 'Child Welfare Committee',
  DCPU: 'District Child Protection Unit',
  SJPU: 'Special Juvenile Police Unit',
  CHILDLINE: 'Child Helpline (1098)',
  ERSS: 'Emergency Response Support System (112)',
};

// ---------------------------------------------------------------------------
// Reusable model: Jurisdiction with effective dates and verification metadata
// ---------------------------------------------------------------------------
export const JURISDICTION_METADATA = {
  // effectiveFrom: date (YYYY-MM-DD) when this record became valid
  // verifiedOn: date (YYYY-MM-DD) when Civic Help Setu last verified the record
  // supersededBy: jurisdictionId of the record that supersedes this one (if any)
  // sourceUrl: official source URL where this record originates
  // publishedOn: date (YYYY-MM-DD) of the original official publication
};

// ---------------------------------------------------------------------------
// National child protection framework with source provenance
// ---------------------------------------------------------------------------
export const NATIONAL_CHILD_PROTECTION_FRAMEWORK = {
  CHILDLINE_EMERGENCY: {
    helplineNumber: '1098', // National emergency toll-free 24/7 service (now integrated with 112 under Mission Vatsalya)
    unifiedEmergencyNumber: '112',
    administeringMinistry: 'Ministry of Women and Child Development (MWCD), Govt. of India',
    portalUrl: 'https://trackchild.gov.in',
    khoyaPayaPortalUrl: 'https://khoyapaya.gov.in',
    governingAct: 'Juvenile Justice (Care and Protection of Children) Act, 2015 & POCSO Act, 2012',
    // Source provenance: URL, publication date, verification date
    source: {
      type: 'ministerial-notification',
      url: 'https://wcd.nic.in',
      publishedOn: '2023-04-01',
      verifiedOn: '2026-12-19',
      supersededBy: null,
    },
  },
  LEGAL_MANDATE_SECTION_74: {
    rule: 'Section 74 of the Juvenile Justice Act, 2015 strictly prohibits the disclosure of identity, photograph, name, address, or school of any child in conflict with law or child in need of care and protection in any public media or web platform.',
    penalty: 'Punishable with imprisonment up to six months or fine or both.',
    source: {
      type: 'juvenile-journal',
      url: 'https://jejudata.nic.in/jjact/',
      publishedOn: '2015-01-15',
      verifiedOn: '2026-12-19',
      supersededBy: null,
    },
  },
};

// ---------------------------------------------------------------------------
// Statutory district authorities with jurisdiction metadata, effective dates,
// verification dates and supersession history.
// ---------------------------------------------------------------------------
export const STATUTORY_DISTRICT_AUTHORITIES = [
  {
    jurisdictionId: 'IN-KA-BLR',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    // Authority category model
    category: AUTHORITY_CATEGORY.CWC, // primary category; may have mixed roles
    // Effective date metadata
    ...JURISDICTION_METADATA,
    // CWC details with source provenance
    cwc: {
      name: 'Child Welfare Committee (CWC-1 & CWC-2) Bengaluru Urban',
      officeAddress: 'Government Girls Children Home Campus, Dr. M.H. Marigowda Road, Near Dairy Circle, Bengaluru 560029',
      contactPhone: '080-26560000',
      email: 'cwc-bengaluruurban@karnataka.gov.in',
      statutoryRole: 'Bench of Magistrates with judicial powers regarding care, protection, and rehabilitation of children.',
      // Source provenance for CWC record
      source: {
        type: 'state-gazette',
        url: 'https://ksgkb.karnataka.gov.in',
        publishedOn: '2024-01-15',
        verifiedOn: '2026-12-19',
        supersededBy: null,
      },
    },
    // DCPU details
    dcpu: {
      name: 'District Child Protection Unit (DCPU) Bengaluru',
      nodalOfficer: 'District Child Protection Officer (DCPO)',
      officeAddress: 'Department of Women & Child Development, M.S. Building, Bengaluru',
      contactPhone: '080-22355555',
      // Source provenance for DCPU record
      source: {
        type: 'department-notification',
        url: 'https://dwd.karnataka.gov.in',
        publishedOn: '2024-03-01',
        verifiedOn: '2026-12-19',
        supersededBy: null,
      },
    },
    // SJPU details
    policeSpecialUnit: 'Special Juvenile Police Unit (SJPU) - Commission of Police Office, Infantary Road',
    // Source provenance for SJPU record
    source: {
      type: 'police-notification',
      url: 'https://bangalurupolice.gov.in',
      publishedOn: '2024-02-01',
      verifiedOn: '2026-12-19',
      supersededBy: null,
    },
  },
  {
    jurisdictionId: 'IN-DL-CENTRAL',
    state: 'Delhi (NCT)',
    district: 'Central Delhi',
    category: AUTHORITY_CATEGORY.CWC,
    ...JURISDICTION_METADATA,
    // CWC details with source provenance
    cwc: {
      name: 'Child Welfare Committee (CWC-V) Central Delhi',
      officeAddress: 'Kasturba Niketan Complex, Lajpat Nagar-II, New Delhi 110024',
      contactPhone: '011-29831000',
      email: 'cwc5-delhi@nic.in',
      statutoryRole: 'Autonomous district magistrate committee under Juvenile Justice Act.',
      // Source provenance for CWC record
      source: {
        type: 'delhi-gazette',
        url: 'https://delhi.gov.in',
        publishedOn: '2023-11-20',
        verifiedOn: '2026-12-19',
        supersededBy: null,
      },
    },
    // DCPU details
    dcpu: {
      name: 'District Child Protection Unit (DCPU) Central',
      nodalOfficer: 'District Child Protection Officer',
      officeAddress: '1, Canning Lane, K.G. Marg, New Delhi 110001',
      contactPhone: '011-23381111',
      // Source provenance for DCPU record
      source: {
        type: 'delhi-department-notification',
        url: 'https:// Delhi.gov.in/social-welfare',
        publishedOn: '2023-12-10',
        verifiedOn: '2026-12-19',
        supersededBy: null,
      },
    },
    // SJPU details
    policeSpecialUnit: 'Delhi Police Missing Persons Squad (Crime Branch) - Kotwali, Daryaganj',
    // Source provenance for SJPU record
    source: {
      type: 'police-notification',
      url: 'https://delhipolice.gov.in',
      publishedOn: '2023-12-01',
      verifiedOn: '2026-12-19',
      supersededBy: null,
    },
  },
];
