export default {
  id: '7857',
  title: 'Public Pension Payment Channel Change and Failed Transaction Recovery Guide',
  summary: 'Understand how to separate bank-side payment failures from pension-authority record changes, prepare a traceable enquiry and keep sensitive account information private.',
  focus: 'Interactive payment-recovery planner with a local checklist, channel-change preparation, transaction timeline and evidence export.',
  jurisdictionNote: 'Pension rules, payment channels, forms, timelines and competent offices vary by scheme and State/UT. Confirm the current process with the official pension sanctioning authority and the bank or payment channel involved.',
  pageComponent: 'PensionPaymentRecoveryWorkspace',
  steps: [
    { title: 'Identify the pension scheme and sanctioning authority', detail: 'Use the pension order, official scheme portal or previous official correspondence. Do not rely on an agent or an unverified message.' },
    { title: 'Classify the payment issue', detail: 'Separate a bank account or channel problem from a pension sanction, eligibility, life-certificate or beneficiary-record issue.' },
    { title: 'Ask the bank to trace the transaction', detail: 'Use the bank’s official branch, app or grievance channel. Request a complaint reference and the transaction trace or return reason where available.' },
    { title: 'Contact the pension disbursing authority', detail: 'If the bank confirms a return or no payment instruction, contact the pension disbursing or sanctioning authority through its published channel.' },
    { title: 'Request a channel change only through the official process', detail: 'Confirm whether the scheme permits a bank, branch or payment-channel change and which verification steps are required.' },
    { title: 'Keep a dated record', detail: 'Record dates, masked references, office names and acknowledgement numbers. Never include PINs, passwords, OTPs or full account credentials.' }
  ],
  checklist: [
    { id: 'scheme', label: 'Scheme name and pension reference located' },
    { id: 'authority', label: 'Pension sanctioning or disbursing authority identified' },
    { id: 'bank', label: 'Bank or payment-channel complaint raised through an official route' },
    { id: 'reference', label: 'Bank acknowledgement or transaction reference retained privately' },
    { id: 'reason', label: 'Failure, return or reversal reason requested' },
    { id: 'handoff', label: 'Correct authority hand-off confirmed' },
    { id: 'change', label: 'Official channel-change requirements checked' },
    { id: 'followup', label: 'Follow-up date and escalation route recorded' }
  ],
  scenarios: [
    { title: 'Account closed or frozen', detail: 'Ask the bank for the account status and written guidance. Separately ask the pension authority how to update the payment destination under the scheme rules.' },
    { title: 'Dormant or inoperative account', detail: 'Confirm reactivation requirements with the bank. Do not assume the pension authority can reactivate a bank account.' },
    { title: 'Payment returned or reversed', detail: 'Request the trace result and return code from the bank or payment operator, then share only the minimum reference details with the pension authority.' },
    { title: 'No credit and no bank trace', detail: 'Ask the pension disbursing office whether a payment instruction was issued and whether the beneficiary record needs review.' }
  ],
  sourceHints: [
    'Use the official pension scheme or State/UT social welfare portal for scheme-specific instructions.',
    'Use the bank website, branch or official grievance channel for account status and transaction tracing.',
    'Record the source URL and date checked; an old circular may have been superseded.'
  ],
  workflow: {
    heading: 'Prepare a payment recovery enquiry',
    description: 'Enter only non-secret reference information. This form stays in the current browser session and does not contact a bank or government office.',
    fields: [
      { name: 'scheme', label: 'Pension scheme or department', required: true, placeholder: 'Scheme name only' },
      { name: 'issue', label: 'Payment issue', type: 'select', required: true, options: ['Payment not credited', 'Transaction returned', 'Payment reversed', 'Account closed', 'Account dormant or inoperative', 'Payment channel change'] },
      { name: 'channel', label: 'Current payment channel', type: 'select', required: true, options: ['Bank account', 'Post office', 'Direct benefit transfer', 'Other / not sure'] },
      { name: 'authority', label: 'Authority or bank office contacted', placeholder: 'Office name; do not enter personal contact details' },
      { name: 'reference', label: 'Masked acknowledgement/reference', placeholder: 'Last few characters only; no full account number' },
      { name: 'date', label: 'Date issue first noticed', type: 'date' },
      { name: 'notes', label: 'What response or return reason was provided?', type: 'textarea', placeholder: 'Keep notes factual and avoid sensitive information.' }
    ],
    nextSteps: [
      'Request a written transaction trace or return reason from the bank/payment channel.',
      'Confirm whether the pension authority issued the payment instruction.',
      'Use only the official process to update a bank account or payment channel.',
      'Retain acknowledgements and follow the published grievance escalation route.'
    ]
  }
};
