/**
 * Incident / Grievance Category Schema
 * Categories of student grievances related to overseas education agents
 * and tuition refund disputes.
 *
 * Each category maps to:
 * - Typical evidence needed
 * - Primary authorities to contact
 * - Urgency level
 * - Whether financial loss is involved
 */
export const incidentCategories = {
  // Agent fraud categories
  agentFraud: {
    id: 'agent-fraud',
    name: 'Education Agent Fraud',
    description: 'Suspected fraud or misrepresentation by an overseas education agent',
    urgency: 'high',
    financialLoss: true,
    typicalEvidence: [
      'Agent advertisement or brochure',
      'Agent credentials and license copies',
      'Communication records (emails, messages)',
      'Offer letter from the institution',
      'Payment receipts and bank transfers',
    ],
    primaryAuthorities: ['destination-country education regulator', 'Indian consumer forum', 'embassy'],
    // Indian government channels
    indianChannels: [
      'Ministry of Education, Government of India',
      'State Consumer Protection Courts',
      'University Grants Commission (UGC)',
    ],
    // Destination country channels
    destinationChannels: [
      'Education regulator (e.g., OFS in UK, TESS in Australia)',
      'Consumer protection agency',
      'State Attorney General',
    ],
  },
  // Tuition refund dispute categories
  tuitionRefund: {
    id: 'tuition-refund',
    name: 'Tuition Refund Dispute',
    description: 'Dispute over tuition refund for a withdrawn or failed course',
    urgency: 'medium',
    financialLoss: true,
    typicalEvidence: [
      'Offer letter and enrollment contract',
      'Refund clause from the contract',
      'Payment receipts',
      'University correspondence regarding withdrawal',
      'Medical certificates (if applicable)',
    ],
    primaryAuthorities: ['institution', 'student union', 'consumer protection'],
    indianChannels: [
      'Consumer Forum / District Commission',
      'University Grievance Redressal Cell',
      'Ministry of Education',
    ],
    destinationChannels: [
      'Institution financial office',
      'Student advocacy body',
      'State Attorney General',
    ],
  },
  // Visa rejection related
  visaRejection: {
    id: 'visa-rejection',
    name: 'Visa Rejection-Related Financial Loss',
    description: 'Financial loss due to visa rejection after agent assured success',
    urgency: 'high',
    financialLoss: true,
    typicalEvidence: [
      'Visa rejection letter',
      'Agent communication about visa success chances',
      'Payment receipts',
      'Travel booking records',
    ],
    primaryAuthorities: ['embassy', 'consumer forum', 'education regulator'],
    indianChannels: [
      'Indian Embassy/Consulate',
      'Ministry of External Affairs',
      'Consumer Protection Commission',
    ],
    destinationChannels: [
      'Destination country embassy/consulate',
      'Immigration authority',
      'Consumer forum',
    ],
  },
  // Misrepresentation of course/fees
  misrepresentation: {
    id: 'misrepresentation',
    name: 'Course/Fees Misrepresentation',
    description: 'Agent or institution misrepresented course details, fees, or outcomes',
    urgency: 'medium',
    financialLoss: true,
    typicalEvidence: [
      'Advertisement and promotional material',
      'Actual course curriculum',
      'Fee breakdown and payment records',
      'Correspondence correcting earlier claims',
    ],
    primaryAuthorities: ['education regulator', 'consumer forum', 'institution'],
    indianChannels: [
      'Consumer Protection Commission',
      'University Grievance Redressal',
      'All India Council for Technical Education (AICTE)',
    ],
    destinationChannels: [
      'Education regulator',
      'Consumer protection agency',
      'Quality assurance body',
    ],
  },
  // Scholarship fraud
  scholarshipFraud: {
    id: 'scholarship-fraud',
    name: 'Scholarship Fraud',
    description: 'Fraudulent scholarship promises or fake scholarship scams',
    urgency: 'high',
    financialLoss: true,
    typicalEvidence: [
      'Scholarship award letter',
      'Application records',
      'Payment receipts',
      'Communication about scholarship terms',
    ],
    primaryAuthorities: ['scholarship provider', 'consumer forum', 'education regulator'],
    indianChannels: [
      'Ministry of Education',
      'University Financial Aid Office',
      'State Education Department',
    ],
    destinationChannels: [
      'Scholarship granting organization',
      'Education regulator',
      'Consumer forum',
    ],
  },
  // Unknown category
  unknown: {
    id: 'unknown',
    name: 'Unknown Category',
    description: 'Category not matched; provides general guidance.',
    urgency: 'low',
    financialLoss: false,
    typicalEvidence: [],
    primaryAuthorities: ['general consumer protection'],
    indianChannels: ['Consumer Protection Commission'],
    destinationChannels: ['General consumer protection'],
  },
}

export default {
  incidentCategories,
  // Get category by ID
  getById: (id) => {
    return Object.values(incidentCategories).find(c => c.id === id) || incidentCategories.unknown
  },
  // Get all categories
  getAll: () => Object.values(incidentCategories),
  // Check if category involves financial loss
  hasFinancialLoss: (id) => {
    const cat = this.getById(id)
    return cat.financialLoss
  },
  // Get urgency level
  getUrgency: (id) => {
    const cat = this.getById(id)
    return cat.urgency
  },
}