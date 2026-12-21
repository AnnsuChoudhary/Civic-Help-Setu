import { createElement as h, useState } from 'react';

const journey = {
  "id": "driving-permit",
  "issue": 4043,
  "title": "International driving permit and foreign driving rules",
  "category": "Travel",
  "summary": "Check licence recognition, permit needs, age limits, vehicle categories and insurance.",
  "tasks": [
    "Identify destination and length of stay.",
    "Check recognition of an Indian driving licence.",
    "Confirm whether an International Driving Permit is required and who may issue it.",
    "Check vehicle class, minimum age and translation requirements.",
    "Confirm insurance cover and local road rules before driving."
  ],
  "caution": "An International Driving Permit is not a standalone licence and does not guarantee permission to drive.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://parivahan.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/driving",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Driving permit eligibility organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "licenceCountry",
        "label": "Issuing country",
        "type": "text",
        "required": false
      },
      {
        "id": "destination",
        "label": "Destination country",
        "type": "text",
        "required": false
      },
      {
        "id": "licenceType",
        "label": "Licence type",
        "type": "select",
        "options": [
          "Full",
          "Provisional",
          "Commercial",
          "Other"
        ],
        "required": false
      },
      {
        "id": "stay",
        "label": "Expected stay",
        "type": "select",
        "options": [
          "Short visit",
          "Temporary residence",
          "Long-term residence"
        ],
        "required": false
      }
    ],
    "documents": [
      "Current driving licence",
      "Passport and residence evidence",
      "Certified translation if required",
      "Official permit application and photo requirements"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  },

  tool: function DrivingPermitTool() {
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
        'DRIVING PERMIT READINESS TOOL',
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
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Driving permit readiness tool' },
      h('h3', null, 'Driving permit readiness tool'),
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
