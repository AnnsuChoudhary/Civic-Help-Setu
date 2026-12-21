import { createElement as h, useState } from 'react';

const journey = {
  "id": "child-travel-consent",
  "issue": 4053,
  "title": "Child travel consent and guardianship documents",
  "category": "Family and documents",
  "summary": "Check border, airline and guardian-document requirements for children travelling internationally.",
  "tasks": [
    "Confirm child's route, nationality and travel companions.",
    "Check official border and airline rules for one-parent or unaccompanied travel.",
    "Ask whether consent, custody or guardianship documents are required.",
    "Confirm translation, notarisation or apostille requirements.",
    "Carry emergency contacts and relevant court documents securely."
  ],
  "caution": "Requirements differ by route, airline and custody circumstances; confirm with each authority.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/consular-services.htm",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Child travel consent checklist",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "travelDate",
        "label": "Travel date",
        "type": "date",
        "required": false
      },
      {
        "id": "route",
        "label": "Countries / route",
        "type": "text",
        "required": false
      },
      {
        "id": "traveller",
        "label": "Accompanying adult",
        "type": "select",
        "options": [
          "Both parents",
          "One parent",
          "Guardian",
          "School / group",
          "Child travelling alone"
        ],
        "required": false
      },
      {
        "id": "consent",
        "label": "Consent document status",
        "type": "select",
        "options": [
          "Not started",
          "Drafted",
          "Signed",
          "Notarised / certified",
          "Not required (officially confirmed)"
        ],
        "required": false
      }
    ],
    "documents": [
      "Child's passport and visa requirements",
      "Consent letter wording and signing rules",
      "Custody / guardianship evidence where applicable",
      "Airline and border authority requirements"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function ChildTravelTool() {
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
        'CHILD TRAVEL CONSENT ORGANISER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Verify requirements with the competent authority before acting.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Child travel consent organiser' },
      h('h3', null, 'Child travel consent organiser'),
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
