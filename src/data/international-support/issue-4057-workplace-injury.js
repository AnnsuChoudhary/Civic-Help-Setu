import { createElement as h, useState } from 'react';

const journey = {
  "id": "workplace-injury",
  "issue": 4057,
  "title": "International workplace injury and compensation preparation",
  "category": "Work and rights",
  "summary": "Document workplace injuries and locate occupational safety and compensation channels.",
  "tasks": [
    "Seek medical or emergency assistance when needed.",
    "Follow workplace incident-reporting and local safety requirements.",
    "Keep incident reports and relevant records securely.",
    "Identify workers' compensation or insurance administrator.",
    "Check claim deadlines and appeal routes with the official authority."
  ],
  "caution": "This planner does not assess medical fitness, liability or compensation eligibility.",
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
      "url": "https://www.usa.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Workplace injury claim preparation planner",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "injuryDate",
        "label": "Incident date",
        "type": "date",
        "required": false
      },
      {
        "id": "injuryType",
        "label": "Injury category",
        "type": "text",
        "required": false
      },
      {
        "id": "employer",
        "label": "Employer / workplace",
        "type": "text",
        "required": false
      },
      {
        "id": "claimRef",
        "label": "Insurer / claim reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Medical assessment and treatment records stored securely",
      "Incident report and employer notification",
      "Wage / work schedule evidence",
      "Claim deadlines, insurer contact and appeal steps"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  },

  tool: function WorkplaceInjuryTool() {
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
        'WORKPLACE INJURY CLAIM ORGANISER', '', 'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'EXISTING CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Keep this record private and verify deadlines and reporting rules with the competent authority.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Workplace injury claim organiser' },
      h('h3', null, 'Workplace injury claim organiser'),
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
