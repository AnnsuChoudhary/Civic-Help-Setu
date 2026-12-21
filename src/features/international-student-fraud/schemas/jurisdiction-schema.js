/**
 * Jurisdiction Schema
 * Defines administrative jurisdictions (national, state/provincial, local)
 * for routing grievances to the correct authorities.
 *
 * Structure:
 * - level: 'national' | 'state' | 'local' | 'institutional'
 * - type: specific jurisdiction type (e.g., 'state', 'city', 'university')
 * - name: human-readable name
 * - authority: related authority ID or name
 */
export const jurisdictions = {
  // National-level jurisdictions
  national: {
    level: 'national',
    type: 'country',
    name: 'National Government',
  },
  // India-specific jurisdictions
  india: {
    level: 'national',
    type: 'country',
    name: 'Republic of India',
    bodies: {
      central: 'Ministry of Education, Government of India',
      consumer: 'Ministry of Consumer Affairs, Food and Public Distribution',
      externalAffairs: 'Ministry of External Affairs',
    },
  },
  // US states (representative examples)
  unitedStates: {
    level: 'national',
    type: 'federal',
    name: 'United States Federal',
    bodies: {
      departmentOfEducation: 'U.S. Department of Education',
      studentLoanOmbudsman: 'Federal Student Aid Ombudsman',
    },
  },
  // US state examples
  california: {
    level: 'state',
    type: 'state',
    name: 'California',
    consumerProtection: 'California Attorney General',
  },
  texas: {
    level: 'state',
    type: 'state',
    name: 'Texas',
    consumerProtection: 'Texas Attorney General',
  },
  // UK jurisdictions
  unitedKingdom: {
    level: 'national',
    type: 'country',
    name: 'United Kingdom',
    bodies: {
      officeForStudents: 'Office for Students (OfS)',
      independentAdjudicator: 'Office of the Independent Adjudicator (OIA)',
    },
  },
  // Australia jurisdictions
  australia: {
    level: 'national',
    type: 'country',
    name: 'Australia',
    bodies: {
      tess: 'Tertiary Education Quality and Standards Agency',
      accc: 'Australian Competition and Consumer Commission',
    },
  },
  // Canada jurisdictions
  canada: {
    level: 'national',
    type: 'country',
    name: 'Canada',
    bodies: {
      provincial: 'Provincial Ministry of Education',
      consumer: 'Provincial Consumer Protection agency',
    },
  },
  // UAE jurisdictions
  dubai: {
    level: 'national',
    type: 'country',
    name: 'United Arab Emirates',
    bodies: {
      kHDA: 'Knowledge and Human Development Authority',
      moe: 'Ministry of Education',
    },
  },
  // Institutional jurisdictions (universities, colleges)
  institutional: {
    level: 'institutional',
    type: 'university',
    name: 'Educational Institution',
  },
  // Unknown/unmapped
  unknown: {
    level: 'national',
    type: 'country',
    name: 'Unknown / Unmapped',
    note: 'Jurisdiction not mapped; provides general guidance only.',
  },
}

export default {
  jurisdictions,
  // Get jurisdiction by type and name
  getByType: (type, name) => {
    const all = Object.values(jurisdictions)
    return all.find(j => j.type === type && j.name === name) || all.find(j => j.type === type) || { level: 'unknown', type: 'unknown', name: 'Unknown', note: 'Jurisdiction not found' }
  },
  // Get all jurisdictions
  getAll: () => Object.values(jurisdictions),
}