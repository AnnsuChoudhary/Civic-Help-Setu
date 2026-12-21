import { createElement as h, useState } from 'react';

const journey = {
  "id": "workplace-discrimination",
  "issue": 4056,
  "title": "Foreign workplace harassment and discrimination reporting",
  "category": "Work and rights",
  "summary": "Find labour inspectorates, equality bodies, legal aid and safe evidence-preservation guidance.",
  "tasks": [
    "If immediate danger, move to safety and contact local emergency support.",
    "Record incidents factually with dates and work context.",
    "Preserve messages and documents lawfully.",
    "Check internal reporting options and independent labour or equality bodies.",
    "Ask a qualified adviser about deadlines, confidentiality and retaliation protections."
  ],
  "caution": "Avoid confrontation if it could increase risk. Protections vary by jurisdiction.",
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
    "title": "Workplace concern and evidence organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "issueType",
        "label": "Concern type",
        "type": "select",
        "options": [
          "Harassment",
          "Discrimination",
          "Retaliation",
          "Bullying",
          "Other"
        ],
        "required": false
      },
      {
        "id": "incidentDate",
        "label": "Most recent incident date",
        "type": "date",
        "required": false
      },
      {
        "id": "workplace",
        "label": "Employer / workplace",
        "type": "text",
        "required": false
      },
      {
        "id": "safeContact",
        "label": "Safe contact or reporting channel",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Dated factual incident notes",
      "Relevant policy and reporting route",
      "Witness details kept privately",
      "Union, worker representative or regulator contact options"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function WorkplaceConcernTool() {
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
        'WORKPLACE INCIDENT RECORD ORGANISER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Keep this record private and verify deadlines and reporting rules with the competent authority.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Workplace incident record organiser' },
      h('h3', null, 'Workplace incident record organiser'),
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
