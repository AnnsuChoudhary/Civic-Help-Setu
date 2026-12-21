export const GRIEVANCE_ISSUE_TYPES = Object.freeze([
  { id: 'service_delay', label: 'Service delay or no response' },
  { id: 'incorrect_information', label: 'Incorrect public information' },
  { id: 'service_denial', label: 'Service denied or application returned' },
  { id: 'office_conduct', label: 'Office or staff conduct' },
  { id: 'public_infrastructure', label: 'Public infrastructure or civic facility' },
  { id: 'other', label: 'Other public-service issue' },
]);

const SENSITIVE_PATTERNS = [
  { id: 'email', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, label: 'email address' },
  { id: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/, label: 'phone number' },
  { id: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, label: '12-digit identity number' },
  { id: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i, label: 'PAN-like identifier' },
];

export function detectWorksheetPersonalData(value) {
  const text = typeof value === 'string' ? value : '';
  return SENSITIVE_PATTERNS.filter((pattern) => pattern.regex.test(text)).map((pattern) => pattern.label);
}

export function validateGrievanceWorksheet(input = {}) {
  const errors = [];
  const issueType = GRIEVANCE_ISSUE_TYPES.some((item) => item.id === input.issueType) ? input.issueType : '';
  if (!issueType) errors.push('Choose an issue type.');

  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (summary.length < 20) errors.push('Describe the public-service issue in at least 20 characters.');
  if (summary.length > 1200) errors.push('Keep the issue summary within 1,200 characters.');

  const authority = typeof input.authority === 'string' ? input.authority.trim() : '';
  if (authority.length > 160) errors.push('Keep the public authority name within 160 characters.');

  const date = typeof input.eventDate === 'string' ? input.eventDate.trim() : '';
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push('Use YYYY-MM-DD for the relevant event date.');
  } else if (date) {
    const [year, month, day] = date.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
      errors.push('Enter a real calendar date.');
    }
  }

  const personalData = detectWorksheetPersonalData(summary);
  if (personalData.length) errors.push(`Remove personal data before preparing this worksheet: ${personalData.join(', ')}.`);

  return { isValid: errors.length === 0, errors, sanitized: { issueType, summary, authority, eventDate: date } };
}

export function buildGrievanceWorksheetDraft(input = {}) {
  const validation = validateGrievanceWorksheet(input);
  if (!validation.isValid) {
    const error = new Error(validation.errors.join(' '));
    error.code = 'invalid_grievance_worksheet';
    error.errors = validation.errors;
    throw error;
  }

  const issue = GRIEVANCE_ISSUE_TYPES.find((item) => item.id === validation.sanitized.issueType);
  return [
    'PUBLIC-SERVICE GRIEVANCE PREPARATION NOTES',
    '',
    'Issue type: ' + issue.label,
    'Public authority (if known): ' + (validation.sanitized.authority || 'Not identified yet'),
    'Relevant date: ' + (validation.sanitized.eventDate || 'Not recorded'),
    '',
    'Issue summary:',
    validation.sanitized.summary,
    '',
    'Evidence to organise (do not attach or paste personal documents here):',
    '- Public notices or published service instructions',
    '- A redacted acknowledgement or receipt, if relevant',
    '- Dates of previous contact and the public channel used',
    '',
    'Questions to ask the responsible authority:',
    '- Which office or officer is responsible for this service?',
    '- What published rule or service timeline applies?',
    '- What is the official acknowledgement or tracking process?',
    '- Where is the official grievance route published?',
    '',
    'This is a preparation worksheet only. It does not submit a complaint, contact an authority, or provide legal advice.',
    'Verify the correct authority and official grievance channel before submitting anything.',
  ].join('\n');
}
