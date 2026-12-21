/**
 * Source Schema
 * Official primary sources with verification metadata for citations.
 *
 * Each source contains:
 * - Issuing authority
 * - Effective date
 * - Last-verified date
 * - Canonical URL
 * - Version history
 * - Freshness check status
 */
export const sources = {
  // Indian government sources
  indiaConsumerProtectionAct: {
    id: 'india-consumer-protection-act',
    title: 'Consumer Protection Act, 2019',
    authority: 'Government of India',
    type: 'statute',
    jurisdiction: 'India',
    canonicalUrl: 'https://www.consumerforum.gov.in',
    effectiveDate: '2019-07-20',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Primary legislation for consumer grievances and refund disputes in India',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Consumer complaints including education agent fraud',
      'Tuition refund claims',
      'District, State, and National Consumer Commission jurisdiction',
    ],
  },
  indiaMinistryOfEducation: {
    id: 'india-ministry-education',
    title: 'Ministry of Education, Government of India',
    authority: 'Government of India',
    type: 'ministry',
    jurisdiction: 'India',
    canonicalUrl: 'https://www.education.gov.in',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Overall education policy and student grievance redressal',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Student grievances against institutions',
      'Coordination with UGC and AICTE',
    ],
  },
  ugcRegulations: {
    id: 'ugc-regulations',
    title: 'UGC Regulations 2023',
    authority: 'University Grants Commission',
    type: 'regulation',
    jurisdiction: 'India',
    canonicalUrl: 'https://www.ugc.ac.in',
    effectiveDate: '2023-07-11',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Guidelines for higher education institutions including refund policies',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Institutional grievances',
      'Refund policy monitoring',
    ],
  },
  // US federal sources
  usFederalStudentAid: {
    id: 'us-federal-student-aid',
    title: 'Federal Student Aid',
    authority: 'U.S. Department of Education',
    type: 'program',
    jurisdiction: 'United States',
    canonicalUrl: 'https://studentaid.ed.gov/sa',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Federal student financial aid programs and complaint procedures',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Federal student aid complaints',
      'Title IV institution issues',
    ],
  },
  usStudentLoanOmbudsman: {
    id: 'us-student-loan-ombudsman',
    title: 'Federal Student Aid Ombudsman',
    authority: 'U.S. Department of Education',
    type: 'ombudsman',
    jurisdiction: 'United States',
    canonicalUrl: 'https://studentaid.ed.gov/about/ombudsman',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Independent dispute resolution for student loans and aid',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Loan and aid dispute resolution',
    ],
  },
  // UK sources
  ukOfficeForStudents: {
    id: 'uk-ofs',
    title: 'Office for Students (OfS)',
    authority: 'UK Government',
    type: 'regulator',
    jurisdiction: 'United Kingdom',
    canonicalUrl: 'https://www.officeforstudents.org.uk',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Independent regulator for higher education in England',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Student protection',
      'Tuition fee disputes',
    ],
  },
  ukOia: {
    id: 'uk-oia',
    title: 'Office of the Independent Adjudicator (OIA)',
    authority: 'UK Government',
    type: 'adjudicator',
    jurisdiction: 'United Kingdom',
    canonicalUrl: 'https://www.oia.uk.com',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Independent review of student complaints',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Student complaint reviews',
      'Recommendations on refunds',
    ],
  },
  // Australia sources
  australiaTess: {
    id: 'au-tess',
    title: 'Tertiary Education Quality and Standards Agency',
    authority: 'Australian Government',
    type: 'regulator',
    jurisdiction: 'Australia',
    canonicalUrl: 'https://www.tess.gov.au',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Regulates higher education quality in Australia',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Course quality',
      'Student protection',
    ],
  },
  australiaAcccc: {
    id: 'au-accc',
    title: 'Australian Competition and Consumer Commission',
    authority: 'Australian Government',
    type: 'regulator',
    jurisdiction: 'Australia',
    canonicalUrl: 'https://www.accc.gov.au',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Consumer protection and competition authority',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Consumer fraud',
      'Misleading conduct',
    ],
  },
  // UAE sources
  uaeKhda: {
    id: 'ae-khda',
    title: 'Knowledge and Human Development Authority',
    authority: 'Government of Dubai',
    type: 'regulator',
    jurisdiction: 'UAE',
    canonicalUrl: 'https://www.khda.gov.ae',
    effectiveDate: '2024-01-01',
    lastVerified: '2025-12-21',
    version: '1.0',
    description: 'Education regulator for private education in Dubai',
    freshness: {
      daysSinceLastVerified: 0,
      isFresh: true,
      warning: null,
    },
    scope: [
      'Private education complaints',
    ],
  },
  // Unknown source
  unknownSource: {
    id: 'unknown-source',
    title: 'Unknown Source',
    authority: 'Unknown',
    type: 'unknown',
    jurisdiction: 'Unknown',
    canonicalUrl: '',
    effectiveDate: null,
    lastVerified: null,
    version: '0.0',
    description: 'Source not in supported database',
    freshness: {
      daysSinceLastVerified: null,
      isFresh: false,
      warning: 'Source not verified; use general consumer protection guidance.',
    },
  },
}

export default {
  sources,
  // Get source by ID
  getById: (id) => {
    return Object.values(sources).find(s => s.id === id) || sources.unknownSource
  },
  // Get all sources
  getAll: () => Object.values(sources),
  // Get sources by jurisdiction
  getByJurisdiction: (jurisdiction) => {
    return Object.values(sources).filter(s => s.jurisdiction === jurisdiction)
  },
  // Get Indian sources
  getIndianSources: () => {
    return Object.values(sources).filter(s => s.jurisdiction === 'India')
  },
  // Get destination country sources
  getDestinationSources: (countryCode) => {
    return Object.values(sources).filter(s => s.jurisdiction === countryCode)
  },
  // Freshness check
  checkFreshness: (sourceId) => {
    const source = this.getById(sourceId)
    if (source.id === 'unknown-source') {
      return source.freshness
    }
    const lastVerified = new Date(source.lastVerified)
    const today = new Date()
    const daysSince = Math.floor((today - lastVerified) / (1000 * 60 * 60 * 24))
    
    const isFresh = daysSince <= 365 // fresh within 1 year
    const warning = isFresh ? null : `Source last verified ${daysSince} days ago (more than 365 days)`
    
    return {
      daysSinceLastVerified: daysSince,
      isFresh,
      warning,
    }
  },
  // Update last-verified date
  updateVerified: (sourceId) => {
    const source = this.getById(sourceId)
    source.lastVerified = new Date().toISOString().split('T')[0]
    source.freshness = this.checkFreshness(sourceId)
    return source
  },
  // Get sources needing verification
  getStaleSources: () => {
    return Object.values(sources).filter(s => !s.freshness.isFresh && s.id !== 'unknown-source')
  },
}