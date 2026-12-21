import { createElement as h, useState } from 'react';

const journey = {
  issue: 4009,
  id: 'foreign-internship-verification',
  title: 'Foreign internship and research placement verification guide',
  category: 'Education & Research',
  summary: 'Verify host institution identity, supervisor affiliation, offer terms, visa category, and payment red flags before paying fees or sharing documents.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Confirm the host institution exists on an official accreditation or corporate registry.',
    'Cross-check supervisor affiliation and institutional email domain independently.',
    'Review the written offer for dates, duties, location, compensation, and fee terms.',
    'Screen for red flags such as guaranteed visas or personal-account payments.',
    'Check permitted internship/research visa categories on the destination country portal.'
  ],
  caution: 'This checklist is for personal due diligence only. It does not declare any offer genuine or guarantee safety, employment, or visa approval.',
  resources: [
    {
      name: 'Ministry of External Affairs (MEA) Advisories',
      jurisdiction: 'India (Central)',
      url: 'https://www.mea.gov.in/',
      note: 'General travel advisories and Indian mission contact directories.'
    },
    {
      name: 'eMigrate Official Portal',
      jurisdiction: 'India (Central)',
      url: 'https://emigrate.gov.in/',
      note: 'Official overseas employment advisory resources where applicable.'
    }
  ],
  workflow: {
    title: 'Internship verification due-diligence record',
    description: 'Record non-sensitive checks for an overseas internship or research placement offer.',
    fields: [
      { id: 'hostInstitution', label: 'Host institution / lab name', type: 'text', required: true },
      { id: 'destinationCountry', label: 'Destination country', type: 'text', required: true },
      { id: 'domainVerified', label: 'Official institutional domain checked?', type: 'select', options: ['Yes — verified', 'No — free webmail / mismatch', 'Not yet checked'], required: false },
      { id: 'paymentRequest', label: 'Any fee or personal-account payment requested?', type: 'select', options: ['No fee requested', 'Official institutional invoice only', 'Personal account / agent fee (RED FLAG)'], required: false },
      { id: 'visaCategory', label: 'Proposed visa category', type: 'text', required: false }
    ],
    documents: [
      'Written offer letter on official institutional letterhead',
      'Independent screenshot/URL of supervisor faculty or staff profile',
      'Official fee schedule or stipend confirmation',
      'Destination-country visa guidance page reference'
    ],
    actions: [
      'Pause immediately if asked for guaranteed-visa fees or personal-account transfers.',
      'Confirm the visa category permits paid or unpaid internship/research activity.',
      'Do not upload passport numbers, bank credentials, or Aadhaar here.'
    ]
  },

  tool: function ForeignInternshipTool() {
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
        'FOREIGN INTERNSHIP DUE-DILIGENCE RECORD (NOT A GENUINENESS GUARANTEE)',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'DOCUMENTS TO CHECK',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'NEXT STEPS',
        ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item)
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Internship verification due-diligence record' },
      h('h3', null, 'Internship verification due-diligence record'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : h('input', { type: 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate due-diligence record'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print record')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter sensitive personal identifiers.')
    );
  }
};

export default journey;
