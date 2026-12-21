import { createElement as h, useState } from 'react';

const journey = {
  "id": "remittance-complaint",
  "issue": 4047,
  "title": "International money transfer complaint and tracking",
  "category": "Finance",
  "summary": "Organise evidence for delayed, failed or misdirected remittances and find escalation routes.",
  "tasks": [
    "Collect the transfer receipt and provider reference.",
    "Record date, amount and currencies without exposing full account numbers.",
    "Check provider's official tracing and complaint process.",
    "Ask for written status and expected response timeframe.",
    "Escalate to relevant financial regulator if appropriate."
  ],
  "caution": "Do not share transaction credentials, passwords, OTPs or recipient banking details.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.worldbank.org/en/topic/financialinclusion",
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
    "title": "Money transfer complaint tracker",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "provider",
        "label": "Transfer provider",
        "type": "text",
        "required": false
      },
      {
        "id": "transferDate",
        "label": "Transfer date",
        "type": "date",
        "required": false
      },
      {
        "id": "problem",
        "label": "Problem type",
        "type": "select",
        "options": [
          "Delayed transfer",
          "Incorrect amount",
          "Unexpected fee",
          "Recipient not credited",
          "Suspected fraud"
        ],
        "required": false
      },
      {
        "id": "caseRef",
        "label": "Provider complaint reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Transfer receipt and transaction reference (store securely)",
      "Exchange rate and fee disclosure",
      "Provider complaint and response timeline",
      "Regulator or ombudsman escalation criteria"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  },

  tool: function RemittanceComplaintTool() {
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
        'MONEY TRANSFER COMPLAINT BUILDER',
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
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Money transfer complaint builder' },
      h('h3', null, 'Money transfer complaint builder'),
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
