import { createElement as h, useState } from 'react';

const journey = {
  "id": "local-registration",
  "issue": 4042,
  "title": "Foreign local registration and new-arrival formalities",
  "category": "New arrival",
  "summary": "Identify address registration, resident-card, tax-number and other post-arrival steps.",
  "tasks": [
    "Confirm rules for your immigration or residence status.",
    "Find the official municipal or immigration portal.",
    "Check the deadline and appointment process.",
    "Prepare required identity and address evidence.",
    "Keep submission receipts and record renewal dates."
  ],
  "caution": "Confirm requirements with the competent authority; another person's deadline may not apply.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/indian-missions-abroad-new.htm",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Arrival registration planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "arrival",
        "label": "Arrival date",
        "type": "date",
        "required": false
      },
      {
        "id": "status",
        "label": "Residence / visa status",
        "type": "select",
        "options": [
          "Visitor",
          "Student",
          "Worker",
          "Family member",
          "Permanent resident",
          "Other"
        ],
        "required": false
      },
      {
        "id": "address",
        "label": "Address proof available",
        "type": "select",
        "options": [
          "Lease",
          "Host declaration",
          "Hotel / temporary stay",
          "Not yet available"
        ],
        "required": false
      },
      {
        "id": "office",
        "label": "Registration office / portal",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Passport and relevant visa or permit",
      "Proof of local address",
      "Entry record or arrival confirmation",
      "Appointment confirmation and copies"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  },

  tool: function LocalRegistrationTool() {
    const [values, setValues] = useState({});
    const [generated, setGenerated] = useState('');
    const [error, setError] = useState('');
    const fields = journey.workflow.fields || [];
    const setValue = (id, value) => {
      setValues((current) => ({ ...current, [id]: value }));
      setError('');
      setGenerated('');
    };
    const generate = (event) => {
      event.preventDefault();
      const missing = fields.filter((field) => field.required && !String(values[field.id] || '').trim());
      if (missing.length) {
        setError('Please complete: ' + missing.map((field) => field.label).join(', '));
        return;
      }
      const lines = [
        'LOCAL REGISTRATION PREPARATION TOOL',
        '',
        'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'DOCUMENTS TO PREPARE',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'NEXT STEPS',
        ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '',
        'Existing journey checklist',
        ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '',
        'Prepared for personal organisation. Verify requirements with the competent authority.'
      ];
      setGenerated(lines.join('\\n'));
      setError('');
    };
    const copy = async () => {
      if (!generated) return;
      try {
        await navigator.clipboard.writeText(generated);
        setError('Plan copied to clipboard.');
      } catch {
        setError('Clipboard unavailable. Select the generated plan and copy it manually.');
      }
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Local registration preparation tool' },
      h('h3', null, 'Local registration preparation tool'),
      h('p', null, 'Complete the topic-specific fields and generate a preparation record with document and action checklists.'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : field.type === 'textarea'
              ? h('textarea', { rows: 3, value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Do not enter sensitive identifiers' })
              : h('input', { type: ['date', 'text'].includes(field.type) ? field.type : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate preparation plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' },
        h('h4', null, 'Generated preparation plan'),
        h('pre', null, generated),
        h('button', { type: 'button', onClick: copy }, 'Copy generated plan')
      ) : null,
      h('p', { className: 'ish-tool-privacy' }, 'This tool keeps entered values in the current page session. Do not enter passport numbers, bank credentials, medical records or confidential case details.')
    );
  },
};

export default journey;
