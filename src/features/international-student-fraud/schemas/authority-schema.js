/**
 * Authority Schema
 * Official authorities and bodies that handle student grievances,
 * agent fraud complaints, and tuition refund disputes.
 *
 * Each authority has:
 * - Type (government, regulator, consular, etc.)
 * - Jurisdiction (country/state)
 * - Contact information (general, not personal)
 * - Verification metadata
 */
export const authorities = {
  // Indian Government Authorities
  indianMinistryOfEducation: {
    id: 'indian-ministry-education',
    name: 'Ministry of Education',
    type: 'government',
    jurisdiction: 'India',
    level: 'national',
    description: 'Overall education policy and student grievances in India',
    contact: {
      phone: 'Emergency: 1800-11-1616 (Student Helpline)',
      email: 'student.helpline@education.gov.in',
      website: 'https://www.education.gov.in',
    },
    officialSources: [
      {
        name: 'Ministry of Education, Government of India',
        url: 'https://www.education.gov.in',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Government of India',
      },
    ],
    scope: [
      'Handles institutional grievances',
      'Coordinates with UGC and AICTE',
      'Student welfare schemes',
    ],
  },
  indianMinistryOfConsumerAffairs: {
    id: 'indian-ministry-consumer',
    name: 'Ministry of Consumer Affairs, Food and Public Distribution',
    type: 'government',
    jurisdiction: 'India',
    level: 'national',
    description: 'Consumer protection and redressal for consumer complaints',
    contact: {
      phone: '1800-11-4000 (Consumer Helpline)',
      email: 'consumer@nic.in',
      website: 'https://www.consumerforum.gov.in',
    },
    officialSources: [
      {
        name: 'Consumer Protection Act, 2019',
        url: 'https://www.consumerforum.gov.in',
        effectiveDate: '2019-07-20',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Government of India',
      },
    ],
    scope: [
      'Handles fraud and misrepresentation complaints',
      'District Consumer Commission',
      'State Consumer Commission',
      'National Consumer Commission',
    ],
  },
  ugc: {
    id: 'ugc',
    name: 'University Grants Commission',
    type: 'regulatory',
    jurisdiction: 'India',
    level: 'national',
    description: 'Regulates and standards higher education institutions',
    contact: {
      phone: '+91-11-23232560',
      email: 'ugc@ugc.ac.in',
      website: 'https://www.ugc.ac.in',
    },
    officialSources: [
      {
        name: 'UGC Regulations 2023',
        url: 'https://www.ugc.ac.in',
        effectiveDate: '2023-07-11',
        lastVerified: '2025-12-21',
        issuingAuthority: 'University Grants Commission',
      },
    ],
    scope: [
      'Institutional grievances',
      'Quality assurance',
      'Refund policy monitoring',
    ],
  },
  aiCTE: {
    id: 'aicte',
    name: 'All India Council for Technical Education',
    type: 'regulatory',
    jurisdiction: 'India',
    level: 'national',
    description: 'Regulates technical education institutions',
    contact: {
      phone: '+91-11-23234069',
      email: 'contact@aicte-india.org',
      website: 'https://www.aicte-india.org',
    },
    officialSources: [
      {
        name: 'AICTE Regulations',
        url: 'https://www.aicte-india.org',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'All India Council for Technical Education',
      },
    ],
    scope: [
      'Technical education complaints',
      'Agent malpractice in technical courses',
    ],
  },
  stateConsumerForum: {
    id: 'state-consumer-forum',
    name: 'State Consumer Dispute Redressal Commission',
    type: 'judicial',
    jurisdiction: 'India (state-level)',
    level: 'state',
    description: 'State-level consumer dispute resolution',
    contact: {
      website: 'https://www.consumerforum.gov.in/state-commissions',
    },
    officialSources: [
      {
        name: 'Consumer Protection Act, 2019',
        url: 'https://www.consumerforum.gov.in',
        effectiveDate: '2019-07-20',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Government of India',
      },
    ],
    scope: [
      'Claims up to specified monetary limits',
      'Refund disputes',
      'Agent fraud complaints',
    ],
  },
  nationalConsumerCommission: {
    id: 'national-consumer-commission',
    name: 'National Consumer Disputes Redressal Commission',
    type: 'judicial',
    jurisdiction: 'India (national)',
    level: 'national',
    description: 'National-level consumer dispute resolution',
    contact: {
      website: 'https://www.consumerforum.gov.in/national-commission',
    },
    officialSources: [
      {
        name: 'Consumer Protection Act, 2019',
        url: 'https://www.consumerforum.gov.in',
        effectiveDate: '2019-07-20',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Government of India',
      },
    ],
    scope: [
      'Claims above state-level limits',
      'Major fraud cases',
      'Cross-state disputes',
    ],
  },

  // Destination Country Authorities
  unitedStatesDeptOfEducation: {
    id: 'us-dept-education',
    name: 'U.S. Department of Education',
    type: 'government',
    jurisdiction: 'United States',
    level: 'national',
    description: 'Federal education department',
    contact: {
      website: 'https://studentaid.ed.gov',
    },
    officialSources: [
      {
        name: 'Federal Student Aid',
        url: 'https://studentaid.ed.gov/sa',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'U.S. Department of Education',
      },
    ],
    scope: [
      'Federal student aid complaints',
      'Title IV institution issues',
    ],
  },
  usStudentLoanOmbudsman: {
    id: 'us-ombudsman',
    name: 'Federal Student Aid Ombudsman',
    type: 'regulatory',
    jurisdiction: 'United States',
    level: 'national',
    description: 'Resolves student loan and aid disputes',
    contact: {
      website: 'https://studentaid.ed.gov/about/ombudsman',
    },
    officialSources: [
      {
        name: 'Federal Student Aid Ombudsman',
        url: 'https://studentaid.ed.gov/about/ombudsman',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'U.S. Department of Education',
      },
    ],
    scope: [
      'Loan and aid dispute resolution',
    ],
  },
  ukOfficeForStudents: {
    id: 'uk-ofs',
    name: 'Office for Students (OfS)',
    type: 'regulatory',
    jurisdiction: 'United Kingdom',
    level: 'national',
    description: 'Independent regulator for higher education in England',
    contact: {
      website: 'https://www.officeforstudents.org.uk',
    },
    officialSources: [
      {
        name: 'Office for Students',
        url: 'https://www.officeforstudents.org.uk',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'UK Government',
      },
    ],
    scope: [
      'Student protection',
      'Tuition fee disputes',
      'Course quality issues',
    ],
  },
  ukOia: {
    id: 'uk-oia',
    name: 'Office of the Independent Adjudicator (OIA)',
    type: 'judicial',
    jurisdiction: 'United Kingdom',
    level: 'national',
    description: 'Independent review of student complaints',
    contact: {
      website: 'https://www.oia.uk.com',
    },
    officialSources: [
      {
        name: 'OIA',
        url: 'https://www.oia.uk.com',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'UK Government',
      },
    ],
    scope: [
      'Student complaint reviews',
      'Recommendations on refunds',
    ],
  },
  australiaTess: {
    id: 'au-tess',
    name: 'Tertiary Education Quality and Standards Agency (TESS)',
    type: 'regulatory',
    jurisdiction: 'Australia',
    level: 'national',
    description: 'Regulates higher education quality in Australia',
    contact: {
      website: 'https://www.tess.gov.au',
    },
    officialSources: [
      {
        name: 'TESS',
        url: 'https://www.tess.gov.au',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Australian Government',
      },
    ],
    scope: [
      'Course quality',
      'Student protection',
      'Refund handling',
    ],
  },
  australiaAcccc: {
    id: 'au-accc',
    name: 'Australian Competition and Consumer Commission (ACCC)',
    type: 'regulatory',
    jurisdiction: 'Australia',
    level: 'national',
    description: 'Australian consumer competition authority',
    contact: {
      website: 'https://www.accc.gov.au',
    },
    officialSources: [
      {
        name: 'ACCC',
        url: 'https://www.accc.gov.au',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Australian Government',
      },
    ],
    scope: [
      'Consumer fraud',
      'Misleading conduct',
      'Unconscionable conduct',
    ],
  },
  // UAE Authorities
  uaeKhda: {
    id: 'ae-khda',
    name: 'Knowledge and Human Development Authority (KHDA)',
    type: 'regulatory',
    jurisdiction: 'UAE (Dubai)',
    level: 'national',
    description: 'Education regulator for private schools and higher education in Dubai',
    contact: {
      website: 'https://www.khda.gov.ae',
    },
    officialSources: [
      {
        name: 'KHDA',
        url: 'https://www.khda.gov.ae',
        effectiveDate: '2024-01-01',
        lastVerified: '2025-12-21',
        issuingAuthority: 'Government of Dubai',
      },
    ],
    scope: [
      'Private education complaints',
      'Agent licensing',
    ],
  },
  // Unknown/Unsupported
  unknownAuthority: {
    id: 'unknown-authority',
    name: 'Unknown / Unsupported Authority',
    type: 'unknown',
    jurisdiction: 'Unknown',
    level: 'unknown',
    description: 'Authority not in supported database',
    note: 'Provides general consumer protection guidance only.',
  },
}

export default {
  authorities,
  // Get authority by ID
  getById: (id) => {
    return Object.values(authorities).find(a => a.id === id) || authorities.unknownAuthority
  },
  // Get all authorities
  getAll: () => Object.values(authorities),
  // Get authorities by jurisdiction
  getByJurisdiction: (jurisdiction) => {
    return Object.values(authorities).filter(a => a.jurisdiction === jurisdiction)
  },
  // Get Indian authorities
  getIndianAuthorities: () => {
    return Object.values(authorities).filter(a => a.jurisdiction === 'India')
  },
  // Get destination country authorities
  getDestinationAuthorities: (countryCode) => {
    return Object.values(authorities).filter(a => a.jurisdiction === countryCode && a.type !== 'unknown')
  },
}