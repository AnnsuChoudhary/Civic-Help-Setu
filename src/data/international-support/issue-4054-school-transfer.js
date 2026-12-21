import { createElement as h, useState } from 'react';

const journey = {
  "id": "school-transfer",
  "issue": 4054,
  "title": "Overseas school admission and education records transfer",
  "category": "Education",
  "summary": "Prepare school records, transcripts, language assessments and admission enquiries.",
  "tasks": [
    "Identify local education authority and school admission calendar.",
    "Request transcripts, attendance and grade-level records.",
    "Ask receiving school which translations or certified copies it accepts.",
    "Check whether language or placement assessments are required.",
    "Keep applications and written admission decisions."
  ],
  "caution": "Admission and grade-equivalency decisions belong to the receiving school or authority.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/education",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/education",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Overseas school admission and transfer organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "grade",
        "label": "Grade / year level",
        "type": "text",
        "required": false
      },
      {
        "id": "startDate",
        "label": "Expected start date",
        "type": "date",
        "required": false
      },
      {
        "id": "curriculum",
        "label": "Curriculum preference",
        "type": "select",
        "options": [
          "Local",
          "International",
          "National curriculum",
          "Specialist",
          "Undecided"
        ],
        "required": false
      },
      {
        "id": "school",
        "label": "Target school / authority",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Previous school reports and transcripts",
      "Transfer / leaving certificate",
      "Immunisation and health records required by school",
      "Language support, placement and admissions deadlines"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function SchoolTransferTool() {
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
        'OVERSEAS SCHOOL TRANSFER ORGANISER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Keep this record private and verify deadlines and reporting rules with the competent authority.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Overseas school transfer organiser' },
      h('h3', null, 'Overseas school transfer organiser'),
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
