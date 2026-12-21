/**
 * Evidence Schema
 * Types of evidence collected for student fraud and tuition refund cases.
 *
 * Each evidence type has:
 * - Description of what it is
 * - How it should be sourced/originated
 * - Validation requirements
 * - Sensitivity classification
 * - Retention guidelines
 */
export const evidenceTypes = {
  // Documentary evidence
  advertisement: {
    id: 'advertisement',
    name: 'Advertisement / Brochure',
    description: 'Education agent advertisement, brochure, or promotional material',
    sensitivity: 'medium',
    requiredFor: ['agent-fraud', 'misrepresentation'],
    storageGuidelines: 'Store as PDF or image; ensure text is OCR-readable',
    validation: 'Verify logo/brand matches official institution records',
  },
  agentCredentials: {
    id: 'agent-credentials',
    name: 'Agent Credentials',
    description: 'Agent license, registration certificate, or accreditation',
    sensitivity: 'high',
    requiredFor: ['agent-fraud'],
    storageGuidelines: 'Store scanned copy; verify with issuing authority',
    validation: 'Cross-reference with regulator registry',
  },
  offerLetter: {
    id: 'offer-letter',
    name: 'Offer Letter',
    description: 'Official offer letter from the receiving institution',
    sensitivity: 'medium',
    requiredFor: ['tuition-refund', 'visa-rejection'],
    storageGuidelines: 'Store as PDF; keep original timestamp visible',
    validation: 'Check institution letterhead and validity dates',
  },
  paymentReceipt: {
    id: 'payment-receipt',
    name: 'Payment Receipt',
    description: 'Bank transfer, receipt, or payment confirmation',
    sensitivity: 'high',
    requiredFor: ['all'],
    storageGuidelines: 'Store encrypted; mask account numbers except last 4 digits',
    validation: 'Verify amount, date, and beneficiary match other evidence',
  },
  universityCorrespondence: {
    id: 'university-correspondence',
    name: 'University Correspondence',
    description: 'Emails, letters, or official communication from the institution',
    sensitivity: 'medium',
    requiredFor: ['tuition-refund', 'visa-rejection'],
    storageGuidelines: 'Store as PDF preserving full headers and dates',
    validation: 'Verify sender domain matches institution',
  },
  refundClause: {
    id: 'refund-clause',
    name: 'Refund Clause / Contract',
    description: 'Extract from enrollment contract showing refund policy',
    sensitivity: 'medium',
    requiredFor: ['tuition-refund'],
    storageGuidelines: 'Store as PDF; highlight relevant clause',
    validation: 'Check effective date and signatory',
  },
  visaRejectionLetter: {
    id: 'visa-rejection',
    name: 'Visa Rejection Letter',
    description: 'Official visa rejection from embassy/consulate',
    sensitivity: 'high',
    requiredFor: ['visa-rejection'],
    storageGuidelines: 'Store as PDF; preserve official stamp and date',
    validation: 'Verify embassy seal and applicant name match',
  },
  medicalCertificate: {
    id: 'medical-certificate',
    name: 'Medical Certificate',
    description: 'Medical grounds for withdrawal or delayed enrollment',
    sensitivity: 'high',
    requiredFor: ['tuition-refund'],
    storageGuidelines: 'Store as PDF; ensure patient confidentiality',
    validation: 'Verify issuing medical authority and date',
  },
  // Communication evidence
  agentCommunication: {
    id: 'agent-communication',
    name: 'Agent Communication',
    description: 'Emails, messages, or calls with the education agent',
    sensitivity: 'medium',
    requiredFor: ['agent-fraud', 'misrepresentation'],
    storageGuidelines: 'Export message threads; preserve timestamps',
    validation: 'Check sender matches agent contact',
  },
  institutionCommunication: {
    id: 'institution-communication',
    name: 'Institution Communication',
    description: 'Communication from the receiving institution',
    sensitivity: 'medium',
    requiredFor: ['all'],
    storageGuidelines: 'Preserve full email headers and dates',
    validation: 'Verify sender email domain',
  },
  // Chronology/timeline
  complaintChronology: {
    id: 'complaint-chronology',
    name: 'Complaint Chronology',
    description: 'Chronological timeline of events and communications',
    sensitivity: 'medium',
    requiredFor: ['all'],
    storageGuidelines: 'Plain text or structured format; include dates and sources',
    validation: 'All dates must be valid and in chronological order',
  },
  // Official sources
  officialSource: {
    id: 'official-source',
    name: 'Official Source Citation',
    description: 'Cited official source with URL, authority, and dates',
    sensitivity: 'low',
    requiredFor: ['all'],
    storageGuidelines: 'Store reference metadata only; no raw data',
    validation: 'URL must be reachable; dates must be valid',
  },
}

export default {
  evidenceTypes,
  // Get evidence type by ID
  getById: (id) => {
    return Object.values(evidenceTypes).find(e => e.id === id) || evidenceTypes.unknown
  },
  // Get all evidence types
  getAll: () => Object.values(evidenceTypes),
  // Get evidence types required for a category
  getRequiredFor: (categoryId) => {
    const category = Object.values(incidentCategories).find(c => c.id === categoryId) || {}
    return category.typicalEvidence || []
      .map(ev => evidenceTypes.getById(ev))
      .filter(e => e !== undefined)
  },
  // Check if evidence type is required for a category
  isRequiredFor: (evidenceId, categoryId) => {
    const required = this.getRequiredFor(categoryId)
    return required.some(e => e.id === evidenceId)
  },
}