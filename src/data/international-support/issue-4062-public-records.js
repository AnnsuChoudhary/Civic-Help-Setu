import { createElement as h, useState } from 'react';

const journey = {
  "id": "public-records",
  "issue": 4062,
  "title": "Foreign public records and freedom of information requests",
  "category": "Public records",
  "summary": "Find request portals, eligibility rules, fees, timelines and appeal information.",
  "tasks": [
    "Identify public body that holds requested record.",
    "Check whether non-residents may request it and what exemptions apply.",
    "Use official request portal or prescribed form.",
    "Record fees, response periods and reference number.",
    "Review internal review and independent appeal process."
  ],
  "caution": "Access rights and response timelines vary; disclosure is not guaranteed.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/make-a-freedom-of-information-request",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.foia.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Public information request builder",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "authority",
        "label": "Public authority",
        "type": "text",
        "required": false
      },
      {
        "id": "record",
        "label": "Records requested",
        "type": "textarea",
        "required": false
      },
      {
        "id": "dateRange",
        "label": "Date range covered",
        "type": "text",
        "required": false
      },
      {
        "id": "format",
        "label": "Preferred response format",
        "type": "select",
        "options": [
          "Electronic copy",
          "Inspection",
          "Accessible format",
          "Any lawful format"
        ],
        "required": false
      }
    ],
    "documents": [
      "Identify the correct records-holding authority",
      "Describe records narrowly and include date range",
      "Check exemptions, fees and statutory response period",
      "Keep request receipt and appeal / review instructions"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function PublicRecordsTool() {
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
        'PUBLIC INFORMATION REQUEST BUILDER', '', 'REQUEST / CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS / EVIDENCE TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'PREPARATION CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Check the applicable official process and retain submission receipts.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Public information request builder' },
      h('h3', null, 'Public information request builder'),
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
