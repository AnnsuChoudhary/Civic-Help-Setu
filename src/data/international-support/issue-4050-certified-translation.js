import { createElement as h, useState } from 'react';

const journey = {
  "id": "certified-translation",
  "issue": 4050,
  "title": "Cross-border translation and certified-copy planner",
  "category": "Family and documents",
  "summary": "Check when certified translations, notarisation, apostilles or consular legalisation may be needed.",
  "tasks": [
    "Ask receiving authority which language and translator credentials it accepts.",
    "Confirm whether original, certified copy or notarised copy is required.",
    "Check whether an apostille or consular legalisation applies.",
    "Verify competent authority and document format before paying a provider.",
    "Keep copies and receipts while protecting original documents."
  ],
  "caution": "An apostille does not certify the truth of document contents or guarantee acceptance.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions/specialised-sections/apostille",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Certified translation requirements planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "document",
        "label": "Document type",
        "type": "select",
        "options": [
          "Birth / marriage certificate",
          "Academic record",
          "Court document",
          "Identity document",
          "Other"
        ],
        "required": false
      },
      {
        "id": "issuingCountry",
        "label": "Issuing country",
        "type": "text",
        "required": false
      },
      {
        "id": "receivingAuthority",
        "label": "Receiving authority",
        "type": "text",
        "required": false
      },
      {
        "id": "deadline",
        "label": "Required-by date",
        "type": "date",
        "required": false
      }
    ],
    "documents": [
      "Original document and legible copy",
      "Receiving authority's translator acceptance rules",
      "Certification / notarisation / apostille instructions",
      "Spelling and name consistency check"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  },

  tool: function TranslationTool() {
    const [values, setValues] = useState({});
    const [generated, setGenerated] = useState('');
    const [error, setError] = useState('');
    const fields = journey.workflow.fields || [];
    const setValue = (id, value) => {
      setValues((current) => ({ ...current, [id]: value }));
      setError('');
      setGenerated('');
    };
    const generate = (event) => {
      event.preventDefault();
      const missing = fields.filter((field) => field.required && !String(values[field.id] || '').trim());
      if (missing.length) {
        setError('Please complete: ' + missing.map((field) => field.label).join(', '));
        return;
      }
      const lines = [
        'CERTIFIED TRANSLATION REQUEST ORGANISER',
        '',
        'CASE DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'DOCUMENTS TO PREPARE',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'NEXT STEPS',
        ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '',
        'Existing journey checklist',
        ...(journey.tasks || []).map((item) => '- [ ] ' + item),
        '',
        'Prepared for personal organisation. Verify requirements with the competent authority.'
      ];
      setGenerated(lines.join('\\n'));
      setError('');
    };
    const copy = async () => {
      if (!generated) return;
      try {
        await navigator.clipboard.writeText(generated);
        setError('Plan copied to clipboard.');
      } catch {
        setError('Clipboard unavailable. Select the generated plan and copy it manually.');
      }
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Certified translation request organiser' },
      h('h3', null, 'Certified translation request organiser'),
      h('p', null, 'Complete the topic-specific fields and generate a preparation record with document and action checklists.'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : field.type === 'textarea'
              ? h('textarea', { rows: 3, value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Do not enter sensitive identifiers' })
              : h('input', { type: ['date', 'text'].includes(field.type) ? field.type : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate preparation plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' },
        h('h4', null, 'Generated preparation plan'),
        h('pre', null, generated),
        h('button', { type: 'button', onClick: copy }, 'Copy generated plan')
      ) : null,
      h('p', { className: 'ish-tool-privacy' }, 'This tool keeps entered values in the current page session. Do not enter passport numbers, bank credentials, medical records or confidential case details.')
    );
  },
};
export default journey;
