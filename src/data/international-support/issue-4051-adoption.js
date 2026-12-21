import { createElement as h, useState } from 'react';

const journey = {
  "id": "adoption",
  "issue": 4051,
  "title": "International adoption and child safeguarding",
  "category": "Family and documents",
  "summary": "Find competent authorities and safeguards for inter-country adoption; no private matching.",
  "tasks": [
    "Contact competent central authority before taking action.",
    "Check whether relevant countries participate in the Hague adoption framework.",
    "Use only officially authorised channels and accredited bodies where required.",
    "Ask for written guidance on eligibility and child safeguards.",
    "Report pressure for private payment or informal placement to authorities."
  ],
  "caution": "This tool does not arrange adoption or facilitate private placements. Avoid unverified intermediaries.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://cara.wcd.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Intercountry adoption pathway organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "origin",
        "label": "Child's country of origin",
        "type": "text",
        "required": false
      },
      {
        "id": "receiving",
        "label": "Prospective parent's residence country",
        "type": "text",
        "required": false
      },
      {
        "id": "stage",
        "label": "Current stage",
        "type": "select",
        "options": [
          "Exploring",
          "Eligibility assessment",
          "Approved / matched",
          "Court or authority process",
          "Post-placement"
        ],
        "required": false
      },
      {
        "id": "authority",
        "label": "Accredited authority / agency",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Official intercountry adoption authority guidance",
      "Accreditation and eligibility confirmation",
      "Child safeguarding and consent documentation",
      "Immigration, court and post-placement reporting requirements"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  },

  tool: function AdoptionTool() {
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
        'INTERCOUNTRY ADOPTION PATHWAY ORGANISER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Verify requirements with the competent authority before acting.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Intercountry adoption pathway organiser' },
      h('h3', null, 'Intercountry adoption pathway organiser'),
      h('p', null, 'Complete this feature-specific intake to generate a structured preparation record.'),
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
          h('button', { type: 'submit' }, 'Generate plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print')
        )
      ),
      error ? h('p', { role: 'status', className: 'ish-tool-status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('h4', null, 'Generated plan'), h('pre', null, generated), h('button', { type: 'button', onClick: copy }, 'Copy plan')) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Session-only form. Do not enter passport numbers, bank credentials, medical records or confidential case details.')
    );
  },
};
export default journey;
