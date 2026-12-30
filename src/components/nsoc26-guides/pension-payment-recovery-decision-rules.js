/**
 * Domain rules for the pension payment recovery workspace.
 *
 * These rules classify the next enquiry; they do not establish entitlement,
 * confirm that a payment was issued, or replace scheme-specific instructions.
 * Keep the bank/payment-operator trace separate from the pension authority's
 * sanction, beneficiary-record and disbursement responsibilities.
 */

export const PAYMENT_FAILURE_CLASSES = Object.freeze({
  DESTINATION_UNAVAILABLE: 'destination-unavailable',
  DESTINATION_RESTRICTED: 'destination-restricted',
  ROUTING_FAILURE: 'routing-failure',
  PAYMENT_INSTRUCTION_UNKNOWN: 'payment-instruction-unknown',
  PAYMENT_RETURNED: 'payment-returned',
  PAYMENT_REVERSED: 'payment-reversed',
  BENEFICIARY_RECORD_REVIEW: 'beneficiary-record-review',
  SCHEME_REVIEW: 'scheme-review',
  CHANNEL_CHANGE: 'channel-change',
  UNCLASSIFIED: 'unclassified'
});

export const ORGANISATION_ROLES = Object.freeze({
  BANK: 'bank-or-account-provider',
  PAYMENT_OPERATOR: 'payment-operator',
  DISBURSING_AUTHORITY: 'pension-disbursing-authority',
  SANCTIONING_AUTHORITY: 'pension-sanctioning-authority',
  SCHEME_HELPDESK: 'official-scheme-helpdesk',
  GRIEVANCE_OFFICER: 'published-grievance-officer',
  BENEFICIARY: 'beneficiary-or-authorised-representative'
});

export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  /\botp\b/i,
  /\bpin\b/i,
  /password/i,
  /passcode/i,
  /cvv/i,
  /card number/i,
  /full account number/i,
  /aadhaar number/i,
  /full identity number/i,
  /internet banking/i,
  /mobile banking credential/i
]);

const RULES = [
  {
    id: 'closed-account',
    signals: ['account closed', 'closed account', 'account terminated'],
    classification: PAYMENT_FAILURE_CLASSES.DESTINATION_UNAVAILABLE,
    firstContact: ORGANISATION_ROLES.BANK,
    nextContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    questions: [
      'Can the provider confirm the account status through its authenticated channel?',
      'Is a written account-status response or complaint reference available?',
      'What official process applies to a payment destination change under this scheme?'
    ],
    avoid: [
      'Do not ask the pension authority to reactivate a bank account.',
      'Do not share credentials or a full account number in an informal message.'
    ]
  },
  {
    id: 'dormant-account',
    signals: ['dormant', 'inoperative', 'inactive account'],
    classification: PAYMENT_FAILURE_CLASSES.DESTINATION_RESTRICTED,
    firstContact: ORGANISATION_ROLES.BANK,
    nextContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    questions: [
      'Does the provider classify the account as dormant, inoperative or restricted?',
      'What current reactivation steps are published by the provider?',
      'Does the pension scheme require a separate payment-destination update after reactivation?'
    ],
    avoid: [
      'Do not assume reactivation automatically restarts a pension credit.',
      'Do not use a third-party agent to reactivate an account.'
    ]
  },
  {
    id: 'returned-payment',
    signals: ['returned', 'return code', 'rejected by bank', 'failed credit'],
    classification: PAYMENT_FAILURE_CLASSES.PAYMENT_RETURNED,
    firstContact: ORGANISATION_ROLES.BANK,
    nextContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    questions: [
      'Can the provider trace the payment instruction using a masked reference?',
      'Is a return reason or trace outcome available in writing?',
      'Does the disbursing authority need the return reason to review the next cycle?'
    ],
    avoid: [
      'Do not treat a bank-side return code as a final decision on pension eligibility.',
      'Do not send an unmasked transaction reference through a public channel.'
    ]
  },
  {
    id: 'reversed-payment',
    signals: ['reversed', 'reversal', 'credited then debited'],
    classification: PAYMENT_FAILURE_CLASSES.PAYMENT_REVERSED,
    firstContact: ORGANISATION_ROLES.BANK,
    nextContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    questions: [
      'Can the bank identify whether the entry is a reversal, correction or separate debit?',
      'What date and masked reference identify the entry?',
      'Has the pension authority received a return or reversal notification?'
    ],
    avoid: [
      'Do not assume that a reversal means the pension sanction was cancelled.',
      'Do not share a statement containing unrelated transactions unless the official process requires it.'
    ]
  },
  {
    id: 'no-instruction-known',
    signals: ['no instruction', 'no payment message', 'not received by bank', 'payment not credited', 'no credit received'],
    classification: PAYMENT_FAILURE_CLASSES.PAYMENT_INSTRUCTION_UNKNOWN,
    firstContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    nextContact: ORGANISATION_ROLES.BANK,
    questions: [
      'Was an instruction generated for the period being queried?',
      'Can the authority provide a non-sensitive dispatch or acknowledgement reference?',
      'If an instruction was sent, which provider should trace it?'
    ],
    avoid: [
      'Do not ask the bank to trace a payment that it cannot identify.',
      'Do not infer that a missing instruction proves ineligibility.'
    ]
  },
  {
    id: 'beneficiary-record',
    signals: ['name mismatch', 'record mismatch', 'beneficiary details', 'record correction'],
    classification: PAYMENT_FAILURE_CLASSES.BENEFICIARY_RECORD_REVIEW,
    firstContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    nextContact: ORGANISATION_ROLES.SANCTIONING_AUTHORITY,
    questions: [
      'Which field is reported as inconsistent, and what official correction channel applies?',
      'What proof is accepted under the current scheme instructions?',
      'Will a correction require a separate verification or acknowledgement?'
    ],
    avoid: [
      'Do not place identity documents in this planner.',
      'Do not assume a spelling correction can be made by the bank.'
    ]
  },
  {
    id: 'scheme-review',
    signals: ['life certificate', 'annual verification', 'eligibility review', 'scheme suspended'],
    classification: PAYMENT_FAILURE_CLASSES.SCHEME_REVIEW,
    firstContact: ORGANISATION_ROLES.SANCTIONING_AUTHORITY,
    nextContact: ORGANISATION_ROLES.SCHEME_HELPDESK,
    questions: [
      'Is a current verification or scheme review pending?',
      'Which official notice or rule describes the required action?',
      'How can the beneficiary obtain an acknowledgement after completing it?'
    ],
    avoid: [
      'Do not treat a general bank response as a scheme eligibility decision.',
      'Do not rely on an unofficial deadline forwarded through social media.'
    ]
  },
  {
    id: 'channel-change',
    signals: ['change bank', 'change account', 'change payment channel', 'new destination'],
    classification: PAYMENT_FAILURE_CLASSES.CHANNEL_CHANGE,
    firstContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
    nextContact: ORGANISATION_ROLES.BANK,
    questions: [
      'Does the scheme permit the requested destination or channel?',
      'Which official form, authentication and verification steps currently apply?',
      'When does the change take effect, and how can it be acknowledged?'
    ],
    avoid: [
      'Do not submit a change through an unsolicited link or agent.',
      'Do not assume a submitted request has taken effect without official acknowledgement.'
    ]
  }
];

const normalise = (value) => String(value || '')
  .toLocaleLowerCase()
  .normalize('NFKC')
  .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim();

export function classifyPaymentProblem(description = '') {
  const text = normalise(description);
  if (!text) {
    return {
      classification: PAYMENT_FAILURE_CLASSES.UNCLASSIFIED,
      ruleId: null,
      confidence: 'none',
      matchedSignals: [],
      firstContact: ORGANISATION_ROLES.BENEFICIARY,
      nextContact: ORGANISATION_ROLES.SCHEME_HELPDESK,
      questions: ['Describe the observed issue without entering personal identifiers.'],
      avoid: ['Do not enter OTPs, PINs, passwords or full account details.']
    };
  }

  const matches = RULES.map((rule) => ({
    rule,
    signals: rule.signals.filter((signal) => text.includes(normalise(signal)))
  })).filter((entry) => entry.signals.length > 0)
    .sort((a, b) => b.signals.join('').length - a.signals.join('').length);

  const match = matches[0];
  if (!match) {
    return {
      classification: PAYMENT_FAILURE_CLASSES.UNCLASSIFIED,
      ruleId: null,
      confidence: 'low',
      matchedSignals: [],
      firstContact: ORGANISATION_ROLES.SCHEME_HELPDESK,
      nextContact: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
      questions: [
        'Ask the official scheme helpdesk which authority owns this type of payment query.',
        'Request the correct official channel and retain its acknowledgement.',
        'Ask whether a bank-side trace is required before the authority can investigate.'
      ],
      avoid: ['Do not guess the responsible office from an unofficial message.']
    };
  }

  return {
    classification: match.rule.classification,
    ruleId: match.rule.id,
    confidence: match.signals.length > 1 ? 'high' : 'moderate',
    matchedSignals: match.signals,
    firstContact: match.rule.firstContact,
    nextContact: match.rule.nextContact,
    questions: [...match.rule.questions],
    avoid: [...match.rule.avoid]
  };
}

export function validatePrivateNote(value = '') {
  const text = String(value || '');
  const matches = SENSITIVE_FIELD_PATTERNS
    .filter((pattern) => pattern.test(text))
    .map((pattern) => pattern.source.replace(/\\b/g, '').replace(/[\\/]/g, ''));
  return {
    safe: matches.length === 0,
    warnings: matches.length
      ? ['This note may contain sensitive financial or identity information. Remove it before copying or sharing.']
      : [],
    matchedCategories: matches
  };
}

export function buildEnquiryChecklist(classification) {
  const selected = RULES.find((rule) => rule.classification === classification);
  if (!selected) {
    return [
      { id: 'identify-authority', label: 'Identify the responsible authority from an official source', required: true },
      { id: 'record-date', label: 'Record the date the issue was first observed', required: true },
      { id: 'request-reference', label: 'Request an acknowledgement for the enquiry', required: true },
      { id: 'confirm-next-step', label: 'Confirm the next step and expected follow-up channel', required: true }
    ];
  }
  return [
    { id: 'confirm-signal', label: 'Confirm the observed issue with the relevant provider', required: true },
    { id: 'request-trace', label: 'Request a trace result or written explanation where applicable', required: true },
    { id: 'record-acknowledgement', label: 'Record the complaint or acknowledgement reference privately', required: true },
    { id: 'handoff', label: 'Contact the next authority only with the minimum relevant information', required: true },
    { id: 'followup', label: 'Record the official follow-up route and date', required: true }
  ];
}

export function buildSafeEnquiryDraft({ issue, scheme, date, maskedReference } = {}) {
  const safe = (value, max = 120) => String(value || '')
    .replace(/[<>]/g, '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, max);
  const classification = classifyPaymentProblem(issue);
  return [
    'Subject: Request for guidance on a pension payment issue',
    '',
    'I am seeking guidance about the following payment issue:',
    'Issue: ' + safe(issue, 160),
    'Scheme / department: ' + (safe(scheme, 100) || 'Not specified'),
    'Date first noticed: ' + (safe(date, 20) || 'Not specified'),
    'Masked reference: ' + (safe(maskedReference, 24) || 'Not supplied'),
    '',
    'Please confirm whether this matter is handled by your office and identify the appropriate official next step.',
    'If another office is responsible, please provide its official contact route.',
    '',
    'I will provide any required supporting records only through the verified official process.',
    '',
    'Preparation aid only. This draft does not submit a request or establish payment status.',
    'Suggested first contact role: ' + classification.firstContact
  ].join('\n');
}

export function getOfficialChannelChecklist() {
  return [
    'Navigate to the department or provider website by entering its known official address.',
    'Check that the page identifies the relevant scheme, service or grievance channel.',
    'Check the page publication or revision date where one is provided.',
    'Confirm that the contact route is published on the official domain.',
    'Avoid links sent by unknown callers, social-media accounts or unsolicited messages.',
    'Never disclose OTPs, PINs, passwords or remote-access permissions.',
    'Keep a copy of the submitted enquiry and its acknowledgement.',
    'If a deadline is mentioned, verify it against the current official notice.'
  ];
}

export function getEvidenceCategories() {
  return [
    {
      id: 'scheme-context',
      title: 'Scheme context',
      examples: ['Scheme name', 'Department name', 'Public scheme notice'],
      handling: 'Keep only the minimum information needed to identify the scheme.',
      share: 'Share through the official channel if requested.'
    },
    {
      id: 'payment-period',
      title: 'Payment period',
      examples: ['Month or period expected', 'Date issue first noticed'],
      handling: 'A date or period is usually safer than copying an entire bank statement.',
      share: 'Share only the relevant period.'
    },
    {
      id: 'bank-response',
      title: 'Bank or provider response',
      examples: ['Complaint acknowledgement', 'Masked transaction reference', 'Written trace outcome'],
      handling: 'Remove unrelated transactions and account identifiers.',
      share: 'Use the verified provider or authority channel.'
    },
    {
      id: 'authority-response',
      title: 'Authority response',
      examples: ['Office name', 'Acknowledgement date', 'Official response reference'],
      handling: 'Keep a private copy and note any stated next step.',
      share: 'Do not publish private correspondence.'
    },
    {
      id: 'correction-request',
      title: 'Correction or channel-change request',
      examples: ['Official form title', 'Submission date', 'Receipt or acknowledgement'],
      handling: 'Do not store completed identity documents in this planner.',
      share: 'Submit only through the current scheme process.'
    }
  ];
}

export function getFollowUpPlan({ firstContactedAt, responseDueAt, acknowledgement } = {}) {
  const validDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const first = validDate(firstContactedAt);
  const due = validDate(responseDueAt);
  const hasAck = Boolean(String(acknowledgement || '').trim());
  const now = new Date();
  const daysSinceContact = first ? Math.floor((now - first) / 86400000) : null;
  const dueState = !due ? 'not-recorded' : now > due ? 'date-passed-check-official-route' : 'awaiting-published-date';
  return {
    acknowledgementRecorded: hasAck,
    daysSinceContact,
    dueState,
    suggestedActions: [
      ...(hasAck ? [] : ['Request and privately record an acknowledgement number.']),
      ...(!first ? ['Record the date the enquiry was submitted.'] : []),
      ...(!due ? ['Ask whether the authority publishes a response timeframe; do not assume one.'] : []),
      ...(due && now > due ? ['Check the authority website for its current escalation route and process.'] : []),
      'Keep follow-up factual and use the same official reference where possible.'
    ]
  };
}

export function getRoleBoundaryMatrix() {
  return [
    {
      role: ORGANISATION_ROLES.BANK,
      canUsuallyClarify: ['Account status', 'Provider-side transaction trace', 'Provider complaint acknowledgement'],
      cannotBeAssumedToDecide: ['Pension eligibility', 'Scheme sanction', 'Pension record correction']
    },
    {
      role: ORGANISATION_ROLES.PAYMENT_OPERATOR,
      canUsuallyClarify: ['Payment rail or operator-side trace where available', 'Operator reference and routing outcome'],
      cannotBeAssumedToDecide: ['Pension sanction', 'Beneficiary eligibility', 'Bank account reactivation']
    },
    {
      role: ORGANISATION_ROLES.DISBURSING_AUTHORITY,
      canUsuallyClarify: ['Whether a disbursement instruction was issued', 'Disbursement-side record and next official step'],
      cannotBeAssumedToDecide: ['Bank account reactivation', 'Provider-side account restriction']
    },
    {
      role: ORGANISATION_ROLES.SANCTIONING_AUTHORITY,
      canUsuallyClarify: ['Scheme sanction and beneficiary record process', 'Applicable scheme-specific verification route'],
      cannotBeAssumedToDecide: ['Provider-side transaction trace', 'Bank account operation']
    }
  ];
}

export function getPrivacyReview(value = '') {
  const validation = validatePrivateNote(value);
  return {
    ...validation,
    recommendedBeforeExport: [
      'Remove full account numbers and identity numbers.',
      'Remove OTPs, PINs, passwords and authentication codes.',
      'Remove unrelated bank transactions and third-party details.',
      'Check recipient and official domain before sharing.',
      'Keep an unredacted original only in a secure personal location, if retention is necessary.'
    ]
  };
}

export const PENSION_RECOVERY_RULES = RULES;
export default classifyPaymentProblem;
