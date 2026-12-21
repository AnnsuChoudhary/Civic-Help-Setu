import { createElement as h, useState } from 'react';

const journey = {
  "id": "digital-accessibility",
  "issue": 4061,
  "title": "Digital accessibility complaints and standards",
  "category": "Digital rights",
  "summary": "Find official disability-rights channels for inaccessible websites, apps and public services.",
  "tasks": [
    "Describe inaccessible task and assistive technology involved.",
    "Record page, service and date without private account information.",
    "Check provider's accessibility contact and complaint process.",
    "Identify public-sector accessibility or equality regulator where applicable.",
    "Request accessible response format and retain complaint reference."
  ],
  "caution": "Standards and complaint jurisdiction differ between public and private services and countries.",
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
      "url": "https://commission.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Digital accessibility issue tracker",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "service",
        "label": "Website / app / service",
        "type": "text",
        "required": false
      },
      {
        "id": "barrier",
        "label": "Barrier type",
        "type": "select",
        "options": [
          "Keyboard navigation",
          "Screen reader",
          "Captions / audio",
          "Contrast / text",
          "Forms / authentication",
          "Other"
        ],
        "required": false
      },
      {
        "id": "device",
        "label": "Assistive technology / device",
        "type": "text",
        "required": false
      },
      {
        "id": "impact",
        "label": "What task is blocked?",
        "type": "textarea",
        "required": false
      }
    ],
    "documents": [
      "Page or feature location and date observed",
      "Steps to reproduce without sharing personal data",
      "Assistive technology and browser details",
      "Accessible support channel and requested remediation"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  },

  tool: function AccessibilityTool() {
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
        'DIGITAL ACCESSIBILITY ISSUE REPORT BUILDER', '', 'REQUEST / CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS / EVIDENCE TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'PREPARATION CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Check the applicable official process and retain submission receipts.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Digital accessibility issue report builder' },
      h('h3', null, 'Digital accessibility issue report builder'),
      h('p', null, 'Prepare a structured request or appeal record, with a document list and next-step checklist.'),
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
          h('button', { type: 'submit' }, 'Generate request plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print')
        )
      ),
      error ? h('p', { role: 'status', className: 'ish-tool-status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('h4', null, 'Generated request plan'), h('pre', null, generated), h('button', { type: 'button', onClick: copy }, 'Copy plan')) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Information remains in page memory only. Do not enter passwords, identity numbers, privileged legal advice or confidential evidence.')
    );
  },
};
export default journey;
