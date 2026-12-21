import { createElement as h, useState } from 'react';

const journey = {
  "id": "whistleblower",
  "issue": 4058,
  "title": "Overseas whistleblower and public-interest disclosure support",
  "category": "Work and rights",
  "summary": "Find official regulators, ombuds offices and recognised reporting channels.",
  "tasks": [
    "Identify subject matter and regulator with legal responsibility.",
    "Review secure reporting and confidentiality instructions.",
    "Check whether anonymous reports are accepted and limits to confidentiality.",
    "Preserve material lawfully and avoid taking restricted information.",
    "Consider independent legal advice before disclosure."
  ],
  "caution": "This is not a secure whistleblowing channel. Do not submit confidential evidence here.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.ilo.org/international-labour-standards",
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
    "title": "Whistleblower reporting safety planner",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "concern",
        "label": "Report category",
        "type": "select",
        "options": [
          "Fraud",
          "Safety breach",
          "Corruption",
          "Retaliation",
          "Other"
        ],
        "required": false
      },
      {
        "id": "organisation",
        "label": "Organisation / sector",
        "type": "text",
        "required": false
      },
      {
        "id": "risk",
        "label": "Immediate retaliation or safety risk?",
        "type": "select",
        "options": [
          "Yes",
          "No",
          "Unsure"
        ],
        "required": false
      },
      {
        "id": "channel",
        "label": "Potential protected reporting channel",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Applicable protected disclosure rules and exclusions",
      "Secure reporting channel and confidentiality limits",
      "Factual chronology and supporting evidence stored securely",
      "Independent legal / worker-support advice where appropriate"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function WhistleblowerTool() {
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
        'PROTECTED DISCLOSURE PREPARATION TOOL', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Keep this record private and verify deadlines and reporting rules with the competent authority.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Protected disclosure preparation tool' },
      h('h3', null, 'Protected disclosure preparation tool'),
      h('p', null, 'Create a structured record and next-step checklist for this issue. Use a secure official channel for evidence or confidential information.'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : field.type === 'textarea'
              ? h('textarea', { rows: 3, value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), placeholder: 'Non-sensitive summary only' })
              : h('input', { type: ['date', 'text'].includes(field.type) ? field.type : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Build action plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Clear'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print')
        )
      ),
      error ? h('p', { role: 'status', className: 'ish-tool-status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('h4', null, 'Your action plan'), h('pre', null, generated), h('button', { type: 'button', onClick: copy }, 'Copy plan')) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values remain in this page session. Do not enter medical records, identity numbers, passwords or confidential evidence.')
    );
  },
};
export default journey;
