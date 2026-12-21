import { createElement as h, useState } from 'react';

const journey = {
  "id": "data-privacy",
  "issue": 4059,
  "title": "International data privacy and personal-data rights",
  "category": "Digital rights",
  "summary": "Locate privacy regulators and prepare access, correction or deletion requests.",
  "tasks": [
    "Identify organisation and country or region governing the service.",
    "Find its official privacy contact and relevant regulator.",
    "Choose applicable request: access, correction, deletion or other right.",
    "Keep a copy and note response deadline.",
    "Escalate to regulator if response is late or inadequate."
  ],
  "caution": "Do not enter passwords, identity numbers or the personal data you want to access or delete.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://commission.europa.eu/law/law-topic/data-protection_en",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://ico.org.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Personal data rights request organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "organisation",
        "label": "Organisation holding data",
        "type": "text",
        "required": false
      },
      {
        "id": "requestType",
        "label": "Request type",
        "type": "select",
        "options": [
          "Access",
          "Correction",
          "Deletion",
          "Restriction",
          "Portability",
          "Objection",
          "Complaint"
        ],
        "required": false
      },
      {
        "id": "sentDate",
        "label": "Request sent date",
        "type": "date",
        "required": false
      },
      {
        "id": "reference",
        "label": "Request / complaint reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Applicable privacy law and controller identity",
      "Identity verification method required by controller",
      "Request wording and submission confirmation",
      "Response deadline, extension and regulator complaint route"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function DataPrivacyTool() {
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
        'PERSONAL DATA RIGHTS REQUEST BUILDER', '', 'REQUEST / CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS / EVIDENCE TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'PREPARATION CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Check the applicable official process and retain submission receipts.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Personal data rights request builder' },
      h('h3', null, 'Personal data rights request builder'),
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
