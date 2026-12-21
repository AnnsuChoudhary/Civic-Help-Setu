import { createElement as h, useState } from 'react';

const journey = {
  "id": "court-participation",
  "issue": 4063,
  "title": "International court documents and hearing participation",
  "category": "Legal support",
  "summary": "Find court portals, interpreter services, legal aid and deadline-awareness resources.",
  "tasks": [
    "Identify court, case type and official case portal.",
    "Confirm filing and service instructions directly with court.",
    "Ask about interpreter, accessibility and remote-hearing arrangements.",
    "Record hearing and filing dates from official notices.",
    "Seek qualified legal advice about representation and procedure."
  ],
  "caution": "Court deadlines can have serious consequences. This is not legal advice or a substitute for court instructions.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://e-justice.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Court document and hearing preparation organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "court",
        "label": "Court / tribunal",
        "type": "text",
        "required": false
      },
      {
        "id": "caseType",
        "label": "Matter type",
        "type": "select",
        "options": [
          "Civil",
          "Family",
          "Criminal",
          "Administrative",
          "Other"
        ],
        "required": false
      },
      {
        "id": "hearingDate",
        "label": "Hearing / filing date",
        "type": "date",
        "required": false
      },
      {
        "id": "access",
        "label": "Participation support needed",
        "type": "select",
        "options": [
          "Interpreter",
          "Disability accommodation",
          "Remote attendance",
          "Document format",
          "Other"
        ],
        "required": false
      }
    ],
    "documents": [
      "Court-issued notices and filing directions",
      "Required forms, copies and service rules",
      "Interpreter / accessibility request procedure",
      "Legal aid, duty counsel and filing deadline information"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function CourtSupportTool() {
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
        'COURT PARTICIPATION PREPARATION TOOL', '', 'REQUEST / CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS / EVIDENCE TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'PREPARATION CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Check the applicable official process and retain submission receipts.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Court participation preparation tool' },
      h('h3', null, 'Court participation preparation tool'),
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
