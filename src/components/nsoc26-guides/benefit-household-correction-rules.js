// Decision support for classifying household-record correction requests.
// The functions return preparation guidance only; an authority decides the official record.

export const HOUSEHOLD_ISSUE_TYPES = Object.freeze([
  "Duplicate household key",
  "Unexpected household merge",
  "Household split after relocation",
  "Member omitted",
  "Member attached to wrong household",
  "Name variation",
  "Date mismatch",
  "Address mismatch",
  "Relationship field mismatch",
  "Inactive record still linked",
  "Different scheme master records",
  "Correction rejected without reason"
]);

export const HOUSEHOLD_WORKFLOW_STAGES = Object.freeze([
  "Intake",
  "Record ownership",
  "Mismatch classification",
  "Source verification",
  "Evidence minimisation",
  "Request drafting",
  "Submission",
  "Follow-up",
  "Decision review",
  "Verification"
]);

export const HOUSEHOLD_PRIVACY_RULES = Object.freeze([
  "Never place OTPs, passwords, full identity numbers, bank details or biometric information in this workspace.",
  "Do not send identity documents to an agent or an unverified messaging number.",
  "Do not assume a correction in one scheme updates another scheme's database.",
  "Keep original documents in the user's custody unless an official process expressly requires otherwise.",
  "Use a masked reference in notes and store the full acknowledgement separately in a secure personal location.",
  "Ask for an accessible or assisted channel if the published process cannot be used safely.",
  "Do not pay an unofficial intermediary for a guaranteed correction or expedited approval.",
  "A preparation record is not proof of submission, approval, eligibility or a change to a government database."
]);

const signals = [
  { type: 'Duplicate household key', words: ['duplicate', 'same household', 'two entries', 'repeat record'], priority: 1 },
  { type: 'Unexpected household merge', words: ['merged', 'combined household', 'separate families'], priority: 2 },
  { type: 'Household split after relocation', words: ['relocation', 'moved', 'split household', 'new address'], priority: 3 },
  { type: 'Member omitted', words: ['missing member', 'not listed', 'omitted', 'add member'], priority: 4 },
  { type: 'Member attached to wrong household', words: ['wrong household', 'linked elsewhere', 'attached to another'], priority: 5 },
  { type: 'Name variation', words: ['spelling', 'transliteration', 'name mismatch'], priority: 6 },
  { type: 'Date mismatch', words: ['date mismatch', 'date of birth', 'incorrect date'], priority: 7 },
  { type: 'Address mismatch', words: ['address mismatch', 'old address', 'address update'], priority: 8 },
  { type: 'Relationship field mismatch', words: ['relationship', 'relation field'], priority: 9 },
  { type: 'Inactive record still linked', words: ['inactive', 'old record', 'departed member'], priority: 10 },
  { type: 'Different scheme master records', words: ['different scheme', 'two schemes', 'not synchronised'], priority: 11 },
  { type: 'Correction rejected without reason', words: ['rejected', 'refused', 'no reason', 'not accepted'], priority: 12 }
];

export function classifyHouseholdCorrection(description = '') {
  const text = String(description).toLowerCase();
  const matches = signals.map((signal) => ({
    ...signal,
    matchedWords: signal.words.filter((word) => text.includes(word))
  })).filter((signal) => signal.matchedWords.length > 0)
    .sort((a, b) => b.matchedWords.length - a.matchedWords.length || a.priority - b.priority);
  return {
    primary: matches[0]?.type || 'Needs manual classification',
    alternatives: matches.slice(1).map((match) => match.type),
    matchedTerms: matches.flatMap((match) => match.matchedWords),
    confidence: matches.length ? (matches[0].matchedWords.length > 1 ? 'Multiple matching terms' : 'One matching term') : 'No rule matched',
    instruction: 'Confirm the category with the record-owning authority before choosing a correction route.'
  };
}

export function validateMaskedReference(value = '') {
  const text = String(value).trim();
  if (!text) return { valid: true, message: 'No reference supplied.' };
  if (/\b\d{8,}\b/.test(text)) return { valid: false, message: 'This looks like a full numeric identifier. Use a masked reference instead.' };
  if (/(otp|password|pin|cvv|account number)/i.test(text)) return { valid: false, message: 'Do not store credentials or financial secrets in the workspace.' };
  return { valid: true, message: 'Reference format does not show an obvious full numeric identifier; still review it before saving.' };
}

export function buildCorrectionRequestOutline({ scheme = '', jurisdiction = '', issue = '', desiredChange = '' } = {}) {
  return [
    'Subject: Request to review a household-record discrepancy',
    'Scheme / service: ' + (scheme || '[scheme name]'),
    'Jurisdiction: ' + (jurisdiction || '[State / district / local office]'),
    'Issue observed: ' + (issue || '[brief factual description]'),
    'Requested review: ' + (desiredChange || '[specific field or relationship to verify]'),
    'Please identify the applicable correction procedure, accepted evidence, acknowledgement method and review route.',
    'No conclusion about eligibility or household status is asserted by this request.'
  ].join('\\n');
}

export function getHouseholdCorrectionRoute(issueType) {
  const map = {
    "Duplicate household key": {"owner":"Scheme record-owning department","firstAction":"Compare the scheme's own acknowledgement references and ask the record owner to confirm whether the entries are duplicates.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Unexpected household merge": {"owner":"Scheme record-owning department","firstAction":"Request a controlled review of the household relationship and ask what proof is accepted for separation.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Household split after relocation": {"owner":"Scheme record-owning department","firstAction":"Check whether the scheme recognises the new household composition and whether address evidence is required.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Member omitted": {"owner":"Scheme record-owning department","firstAction":"Ask whether the member must be added through a dedicated member-update workflow.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Member attached to wrong household": {"owner":"Scheme record-owning department","firstAction":"Avoid attempting changes in multiple portals; ask the record-owning office to trace the source entry.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Name variation": {"owner":"Scheme record-owning department","firstAction":"Identify the authoritative name record and request the scheme-specific correction procedure.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Date mismatch": {"owner":"Scheme record-owning department","firstAction":"Ask which underlying document the authority accepts for the field and whether a correction order is needed.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Address mismatch": {"owner":"Scheme record-owning department","firstAction":"Distinguish an address update from a household split or transfer before submitting a request.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Relationship field mismatch": {"owner":"Scheme record-owning department","firstAction":"Ask the record owner to explain the allowed relationship values and required evidence.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Inactive record still linked": {"owner":"Scheme record-owning department","firstAction":"Request the authority's process for marking a record inactive without deleting a valid history.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Different scheme master records": {"owner":"Scheme record-owning department","firstAction":"Treat each scheme as a separate record owner and avoid assuming a shared master database.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."},
    "Correction rejected without reason": {"owner":"Scheme record-owning department","firstAction":"Request the rejection reason, applicable rule or missing-document list through the official channel.","evidence":"Only the evidence listed by the authority","escalation":"Use the published grievance or review route after obtaining a reasoned response."}
  };
  return map[issueType] || { owner: 'Confirm the scheme record owner', firstAction: 'Describe the discrepancy and ask for the official correction procedure.', evidence: 'Do not submit documents until the authority confirms what is required.', escalation: 'Follow the review route published for the scheme.' };
}

// Questions that help a resident obtain a precise, auditable response from the record owner.
export const HOUSEHOLD_REVIEW_QUESTIONS = Object.freeze({
  "Duplicate household key": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Unexpected household merge": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Household split after relocation": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Member omitted": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Member attached to wrong household": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Name variation": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Date mismatch": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Address mismatch": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Relationship field mismatch": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Inactive record still linked": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Different scheme master records": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ],
  "Correction rejected without reason": [
    "Which source record is treated as authoritative for this scheme?",
    "What exact field or household relationship needs review?",
    "Which current form, service page or office instruction governs this correction?",
    "What minimum evidence is accepted, and how should unrelated identifiers be redacted?",
    "Can the request be submitted remotely or through an accessible assisted channel?",
    "How will an acknowledgement and written decision be provided?",
    "What is the published review or grievance route if the request is declined?"
  ]
});

export function getHouseholdReviewQuestions(issueType) {
  return HOUSEHOLD_REVIEW_QUESTIONS[issueType] || [
    'Which authority owns the affected record?',
    'What published procedure applies?',
    'What minimum evidence is required?',
    'How can the resident obtain an acknowledgement and reasoned response?'
  ];
}
