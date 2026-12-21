import { createElement as h, useState } from 'react';

const journey = {
  "id": "platform-appeal",
  "issue": 4060,
  "title": "Foreign online platform suspension and appeal",
  "category": "Digital rights",
  "summary": "Prepare platform appeals, payment evidence and relevant complaint routes.",
  "tasks": [
    "Read platform's official suspension notice and appeal instructions.",
    "Record account status, notice date and appeal deadline.",
    "Collect policy notices and payment statements with sensitive fields redacted.",
    "Submit appeal through verified platform channel and save reference.",
    "Check consumer, data or digital regulator if an external route applies."
  ],
  "caution": "Never share login credentials, recovery codes or OTPs with an appeal helper.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://commission.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Online platform suspension appeal organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "platform",
        "label": "Platform / service",
        "type": "text",
        "required": false
      },
      {
        "id": "action",
        "label": "Account action",
        "type": "select",
        "options": [
          "Suspension",
          "Termination",
          "Content removal",
          "Feature restriction",
          "Payment hold"
        ],
        "required": false
      },
      {
        "id": "noticeDate",
        "label": "Notice date",
        "type": "date",
        "required": false
      },
      {
        "id": "caseId",
        "label": "Appeal / case reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Original notice and policy section cited",
      "Relevant account activity and context",
      "Appeal deadline and official review form",
      "Copies of appeal submission and platform response"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function PlatformAppealTool() {
    const [values, setValues] = useState({});
    const [generated, setGenerated] = useState('');
    const [error, setError] = useState('');
    const fields = journey.workflow.fields || [];
    const setValue = (id, value) => { setValues((current) => ({ ...current, [id]: value })); setError(''); setGenerated(''); };
    const generate = (event) => {
      event.preventDefault();
      const missing = fields.filter((field) => field.required && !String(values[field.id] || '').trim());
      if (missing.length) { setError('Please complete: ' + missing.map((field) => field.label).join(', ')); return; }
      setGenerated([
        'PLATFORM APPEAL EVIDENCE ORGANISER', '', 'REQUEST / CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS / EVIDENCE TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'PREPARATION CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Check the applicable official process and retain submission receipts.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Platform appeal evidence organiser' },
      h('h3', null, 'Platform appeal evidence organiser'),
      h('p', null, 'Prepare a structured request or appeal record, with a document list and next-step checklist.'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : field.type === 'textarea'
              ? h('textarea', { rows: 3, value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), placeholder: 'Non-sensitive details only' })
              : h('input', { type: ['date', 'text'].includes(field.type) ? field.type : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate request plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print')
        )
      ),
      error ? h('p', { role: 'status', className: 'ish-tool-status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('h4', null, 'Generated request plan'), h('pre', null, generated), h('button', { type: 'button', onClick: copy }, 'Copy plan')) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Information remains in page memory only. Do not enter passwords, identity numbers, privileged legal advice or confidential evidence.')
    );
  },
};
export default journey;
