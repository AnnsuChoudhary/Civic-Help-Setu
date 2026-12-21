import { createElement as h, useState } from 'react';

const journey = {
  "id": "legal-aid",
  "issue": 4064,
  "title": "Foreign legal aid and community advice centre locator",
  "category": "Legal support",
  "summary": "Locate government-funded legal aid, public advice centres and recognised community support.",
  "tasks": [
    "Select destination country and broad legal issue.",
    "Find official legal-aid eligibility and application page.",
    "Check whether advice is free, means-tested or limited by case type.",
    "Verify organisation recognition, contact details and language support.",
    "Prepare a short issue summary and questions for appointment."
  ],
  "caution": "A directory link is not an endorsement. Confirm fees, eligibility and credentials directly.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://e-justice.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/indian-missions-abroad-new.htm",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Cross-border legal aid referral organiser",
    "description": "Use this guided intake to organise the request and track the response from the institution or competent authority.",
    "fields": [
      {
        "id": "country",
        "label": "Country / jurisdiction",
        "type": "text",
        "required": false
      },
      {
        "id": "matter",
        "label": "Legal matter",
        "type": "select",
        "options": [
          "Family",
          "Employment",
          "Immigration",
          "Housing",
          "Civil dispute",
          "Criminal",
          "Other"
        ],
        "required": false
      },
      {
        "id": "urgency",
        "label": "Urgency",
        "type": "select",
        "options": [
          "Immediate safety concern",
          "Deadline within 7 days",
          "Deadline later",
          "General enquiry"
        ],
        "required": false
      },
      {
        "id": "language",
        "label": "Preferred language / interpreter need",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Legal aid eligibility and means-test criteria",
      "Official legal aid authority / bar referral route",
      "Relevant deadlines and hearing notices",
      "Translation and interpretation availability"
    ],
    "actions": [
      "Contact the official records office or legal aid authority using a verified channel.",
      "Record the request date, response deadline, fees and reference number.",
      "Do not enter student numbers, passport numbers, passwords or confidential records in this planner."
    ]
  },

  tool: function LegalAidTool() {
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
        'LEGAL AID REFERRAL ORGANISER', '', 'REQUEST DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'FOLLOW-UP CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Verify the correct authority, deadline and submission process.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Legal aid referral organiser' },
      h('h3', null, 'Legal aid referral organiser'),
      h('p', null, 'Organise the request, identify records to gather and prepare a follow-up plan.'),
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
          h('button', { type: 'submit' }, 'Build recovery plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print')
        )
      ),
      error ? h('p', { role: 'status', className: 'ish-tool-status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('h4', null, 'Generated plan'), h('pre', null, generated), h('button', { type: 'button', onClick: copy }, 'Copy plan')) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Information remains in page memory only. Do not enter student IDs, passport numbers, passwords or confidential records.')
    );
  },
};
export default journey;
