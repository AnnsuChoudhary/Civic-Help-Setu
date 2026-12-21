import { createElement as h, useState } from 'react';

const journey = {
  "id": "academic-records",
  "issue": 4065,
  "title": "Missing academic records and transcript recovery",
  "category": "Education",
  "summary": "Recover foreign school or university records when an institution closes, merges or cannot be reached.",
  "tasks": [
    "Identify institution's successor, archive or records custodian.",
    "Contact education ministry, accreditation body or university regulator.",
    "Ask about official transcript verification and replacement procedures.",
    "Prepare enrolment dates, programme details and non-sensitive proof of attendance.",
    "Keep correspondence and ask receiving institution what alternatives it accepts."
  ],
  "caution": "Only the issuing institution, recognised custodian or competent authority can confirm an official record.",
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
    "title": "Missing academic records recovery organiser",
    "description": "Use this guided intake to organise the request and track the response from the institution or competent authority.",
    "fields": [
      {
        "id": "institution",
        "label": "School / college / university",
        "type": "text",
        "required": false
      },
      {
        "id": "recordType",
        "label": "Missing record",
        "type": "select",
        "options": [
          "Transcript",
          "Degree certificate",
          "Enrollment proof",
          "Exam result",
          "Transfer certificate",
          "Other"
        ],
        "required": false
      },
      {
        "id": "studyPeriod",
        "label": "Study period",
        "type": "text",
        "required": false
      },
      {
        "id": "lastContact",
        "label": "Last contact date",
        "type": "date",
        "required": false
      }
    ],
    "documents": [
      "Student identity verification requirements (do not store ID here)",
      "Registrar / records office contact and request form",
      "Fee, archive retrieval and processing timeline",
      "Alternative evidence and appeal route if records are unavailable"
    ],
    "actions": [
      "Contact the official records office or legal aid authority using a verified channel.",
      "Record the request date, response deadline, fees and reference number.",
      "Do not enter student numbers, passport numbers, passwords or confidential records in this planner."
    ]
  },

  tool: function AcademicRecordsTool() {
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
        'MISSING ACADEMIC RECORDS RECOVERY TOOL', '', 'REQUEST DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '', 'DOCUMENTS TO PREPARE', ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '', 'NEXT STEPS', ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '', 'FOLLOW-UP CHECKLIST', ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '', 'Verify the correct authority, deadline and submission process.'
      ].join('\\n'));
      setError('');
    };
    const copy = async () => { try { await navigator.clipboard.writeText(generated); setError('Plan copied.'); } catch { setError('Clipboard unavailable; select the plan and copy it manually.'); } };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Missing academic records recovery tool' },
      h('h3', null, 'Missing academic records recovery tool'),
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
