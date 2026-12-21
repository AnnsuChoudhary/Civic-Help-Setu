import { createElement as h, useState } from 'react';

const journey = {
  "id": "special-education",
  "issue": 4055,
  "title": "Special education and disability accommodation rights",
  "category": "Education",
  "summary": "Find education and disability authorities and prepare accommodation enquiries.",
  "tasks": [
    "Identify receiving school and public education or disability authority.",
    "Ask for accessible admissions and accommodation process.",
    "Prepare relevant education records and support information you choose to share.",
    "Request communication in an accessible format and keep responses.",
    "Find official complaint or appeal route if a request is refused."
  ],
  "caution": "Do not upload medical records; share sensitive information only with an authorised provider when necessary.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.un.org/development/desa/disabilities/convention-on-the-rights-of-persons-with-disabilities.html",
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
    "title": "Education accommodation request planner",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "support",
        "label": "Support area",
        "type": "select",
        "options": [
          "Learning accommodation",
          "Physical access",
          "Communication",
          "Assistive technology",
          "Other"
        ],
        "required": false
      },
      {
        "id": "school",
        "label": "School / education authority",
        "type": "text",
        "required": false
      },
      {
        "id": "meetingDate",
        "label": "Meeting date",
        "type": "date",
        "required": false
      },
      {
        "id": "request",
        "label": "Accommodation requested",
        "type": "textarea",
        "required": false
      }
    ],
    "documents": [
      "Relevant learning / support plan (share securely with school)",
      "Specific classroom or access barriers",
      "Requested reasonable adjustments and review date",
      "School complaint and appeal procedure"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function SpecialEducationTool() {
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
        'EDUCATION ACCOMMODATION REQUEST BUILDER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Keep this record private and verify deadlines and reporting rules with the competent authority.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Education accommodation request builder' },
      h('h3', null, 'Education accommodation request builder'),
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
