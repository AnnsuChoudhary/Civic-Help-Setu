import { createElement as h, useState } from 'react';

const journey = {
  issue: 4013,
  id: 'foreign-credential-evaluation-planner',
  title: 'Indian student foreign credential evaluation and degree recognition planner',
  category: 'Education & Research',
  summary: 'Distinguish academic equivalence, professional licensing, and employer verification for overseas degrees and route to the right Indian authority.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Distinguish whether you need academic equivalence, statutory licensing, or employer verification.',
    'Check the relevant Indian authority (AIU, UGC/AICTE, or statutory professional council).',
    'Verify accreditation status of the awarding foreign university.',
    'Prepare degree certificates, transcripts, grading scale, and certified English translations.',
    'Check apostille or embassy attestation requirements before submission.'
  ],
  caution: 'No single equivalence certificate guarantees acceptance by every Indian university, statutory regulator, or employer. Always confirm the receiving authority policy.',
  resources: [
    {
      name: 'Association of Indian Universities (AIU)',
      jurisdiction: 'India (Central)',
      url: 'https://www.aiu.ac.in/',
      note: 'Academic equivalence portal and guidelines for foreign degrees.'
    },
    {
      name: 'University Grants Commission (UGC)',
      jurisdiction: 'India (Central)',
      url: 'https://www.ugc.gov.in/',
      note: 'Official notices on foreign degree recognition and collaborations.'
    }
  ],
  workflow: {
    title: 'Credential evaluation router',
    description: 'Select your qualification type and intended use to generate a document and translation checklist.',
    fields: [
      { id: 'intendedUse', label: 'Intended use in India', type: 'select', options: ['Academic equivalence / admission', 'Professional licensing / practice', 'Employer background verification'], required: true },
      { id: 'qualificationLevel', label: 'Qualification level', type: 'select', options: ['High school / diploma', 'Bachelor degree', 'Master degree', 'Doctoral (PhD)', 'Professional degree (medicine, law, etc.)'], required: true },
      { id: 'awardingCountry', label: 'Awarding country', type: 'text', required: false },
      { id: 'language', label: 'Transcript language', type: 'select', options: ['English', 'Non-English (certified translation needed)'], required: false }
    ],
    documents: [
      'Final degree certificate or provisional diploma',
      'Semester-by-semester official transcripts with grading scale',
      'Proof of accreditation in the awarding country',
      'Certified English translation (if not issued in English)',
      'Apostille or embassy attestation (where required)'
    ],
    actions: [
      'Confirm the specific university, council, or employer policy before paying fees.',
      'Do not enter passport numbers, roll numbers, or Aadhaar here.'
    ]
  },

  tool: function CredentialEvaluationTool() {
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
      const route = values.intendedUse === 'Professional licensing / practice'
        ? 'Statutory professional council (e.g., NMC, DCI, PCI, INC, BCI, CoA)'
        : values.intendedUse === 'Employer background verification'
          ? 'Employer HR verification (equivalence certificate is not a hiring guarantee)'
          : 'Association of Indian Universities (AIU) / UGC notices';
      const lines = [
        'FOREIGN CREDENTIAL EVALUATION PLAN',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'SUGGESTED OFFICIAL STARTING POINT',
        '- ' + route,
        '',
        'DOCUMENT & TRANSLATION CHECKLIST',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item)
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Credential evaluation router' },
      h('h3', null, 'Credential evaluation router'),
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
          h('button', { type: 'submit' }, 'Generate evaluation plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter roll numbers or passport numbers.')
    );
  }
};

export default journey;
