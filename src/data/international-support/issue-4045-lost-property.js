import { createElement as h, useState } from 'react';

const journey = {
  "id": "lost-property",
  "issue": 4045,
  "title": "International lost property and stolen belongings",
  "category": "Travel",
  "summary": "Find airport, transit, hotel, police and consular reporting routes.",
  "tasks": [
    "Identify the last known location and responsible venue or operator.",
    "Use the official lost-property portal or service desk.",
    "If theft is suspected, check local police reporting procedures.",
    "List item descriptions and proof of ownership securely.",
    "Contact banks, carriers or insurers through verified channels if needed."
  ],
  "caution": "Do not post passport numbers, full card numbers, passwords or recovery codes.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/consular-services.htm",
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
    "title": "Lost property report organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "item",
        "label": "Lost item category",
        "type": "select",
        "options": [
          "Passport / identity document",
          "Phone / electronics",
          "Wallet / payment card",
          "Luggage",
          "Other"
        ],
        "required": false
      },
      {
        "id": "lostDate",
        "label": "Date last seen",
        "type": "date",
        "required": false
      },
      {
        "id": "place",
        "label": "Last known location",
        "type": "text",
        "required": false
      },
      {
        "id": "reportRef",
        "label": "Police / lost-property reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Item description and distinguishing features",
      "Serial number recorded privately (do not paste here)",
      "Transport / venue ticket or booking reference",
      "Replacement or blocking confirmation"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  },

  tool: function LostPropertyTool() {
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
        'LOST PROPERTY REPORT BUILDER',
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
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Lost property report builder' },
      h('h3', null, 'Lost property report builder'),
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
