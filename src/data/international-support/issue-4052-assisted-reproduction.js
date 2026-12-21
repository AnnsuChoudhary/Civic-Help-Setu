import { createElement as h, useState } from 'react';

const journey = {
  "id": "assisted-reproduction",
  "issue": 4052,
  "title": "Foreign surrogacy and assisted reproduction legal boundaries",
  "category": "Family and documents",
  "summary": "Locate official Indian and destination-country rules and professional-advice routes.",
  "tasks": [
    "Identify destination country and relevant Indian legal context.",
    "Read current official legislation and regulator guidance in both jurisdictions.",
    "Check parentage, citizenship, immigration and birth-registration implications.",
    "Obtain independent advice from qualified professionals in each jurisdiction.",
    "Do not sign or pay under pressure before legal and safeguarding checks."
  ],
  "caution": "Laws may prohibit or restrict arrangements. This is not legal or medical advice.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/",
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
    "title": "Assisted reproduction cross-border planning organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "destination",
        "label": "Treatment destination",
        "type": "text",
        "required": false
      },
      {
        "id": "residence",
        "label": "Residence country",
        "type": "text",
        "required": false
      },
      {
        "id": "stage",
        "label": "Current stage",
        "type": "select",
        "options": [
          "Research",
          "Clinic consultation",
          "Treatment planning",
          "Pregnancy / birth",
          "Parentage / registration"
        ],
        "required": false
      },
      {
        "id": "clinic",
        "label": "Licensed clinic / authority",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Licensed clinic and regulator verification",
      "Consent and counselling requirements",
      "Parentage, citizenship and birth-registration rules",
      "Travel, insurance and follow-up care arrangements"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function ReproductionTool() {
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
        'ASSISTED REPRODUCTION PLANNING TOOL', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Verify requirements with the competent authority before acting.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Assisted reproduction planning tool' },
      h('h3', null, 'Assisted reproduction planning tool'),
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
