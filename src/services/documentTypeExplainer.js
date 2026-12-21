const DOCUMENT_TYPES = [
  { id: 'identity', label: 'Identity proof', terms: ['identity proof', 'identity document', 'aadhaar', 'pan card', 'voter id', 'passport'], explanation: 'A document used to establish identity. Different authorities accept different documents and may require additional checks.', caution: 'Do not assume one identity document is accepted for every service.' },
  { id: 'residence', label: 'Residence proof', terms: ['residence proof', 'address proof', 'domicile', 'residence certificate', 'utility bill'], explanation: 'Evidence of a current or qualifying address, depending on the service rule.', caution: 'Current address evidence is not always equivalent to domicile or long-term residence.' },
  { id: 'income', label: 'Income proof', terms: ['income proof', 'income certificate', 'salary slip', 'income statement'], explanation: 'Evidence used to assess income under a scheme or service threshold.', caution: 'The accepted period, household definition and issuing authority vary.' },
  { id: 'disability', label: 'Disability proof', terms: ['disability certificate', 'udid', 'disability identity'], explanation: 'A certificate or record issued after an authorised assessment of disability.', caution: 'The required format, assessment and threshold must be confirmed for the service.' },
  { id: 'education', label: 'Education proof', terms: ['education certificate', 'marksheet', 'degree certificate', 'school certificate'], explanation: 'A record of educational attainment or enrolment relevant to a particular application.', caution: 'The required class, board, year or verification method may differ.' },
  { id: 'category', label: 'Category proof', terms: ['caste certificate', 'community certificate', 'ews certificate'], explanation: 'A record issued by a competent authority for a legally recognised category or status.', caution: 'Validity, issuing authority and state-specific recognition must be checked.' },
  { id: 'birth', label: 'Date-of-birth proof', terms: ['birth certificate', 'date of birth proof', 'age proof'], explanation: 'A record used to establish a person’s date of birth or age.', caution: 'A receiving authority may specify which records and issue dates it accepts.' },
];
const normalize = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function explainDocumentRequirement(requirement) {
  const value = normalize(requirement);
  if (!value) return { type: null, status: 'unknown', message: 'No document requirement was supplied.' };
  const match = DOCUMENT_TYPES.find((item) => item.terms.some((term) => value.includes(normalize(term))));
  return match ? { ...match, status: 'general-guidance' } : { type: null, status: 'unclassified',
    label: 'Service-specific document', explanation: 'This requirement is described in the service record. Its exact document type needs editorial review.',
    caution: 'Confirm the current checklist with the official authority; no universal acceptance is implied.' };
}
export function getDocumentExplainersForService(service) {
  const requirements = Array.isArray(service?.documents) ? service.documents : [];
  return requirements.map((requirement, index) => {
    const label = typeof requirement === 'string'
      ? requirement
      : requirement?.name || requirement?.title || requirement?.label || '';
    return { requirement: label || 'Unlabelled service requirement', original: requirement, index, ...explainDocumentRequirement(label) };
  });
}
export function getDocumentTypeCatalogue() { return DOCUMENT_TYPES.map((item) => ({ ...item, terms: [...item.terms] })); }
