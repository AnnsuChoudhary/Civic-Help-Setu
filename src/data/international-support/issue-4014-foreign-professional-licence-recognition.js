import { createElement as h, useState } from 'react';

const REGULATOR_MAP = {
  Medicine: 'National Medical Commission (NMC) — screening exam (FMGE/NExT as notified), internship, registration.',
  Dentistry: 'Dental Council of India (DCI) — qualification recognition, screening exam, clinical internship, registration.',
  Pharmacy: 'Pharmacy Council of India (PCI) — degree/syllabus equivalence, state pharmacy council registration.',
  Nursing: 'Indian Nursing Council (INC) — qualification verification, state nursing council registration.',
  Law: 'Bar Council of India (BCI) — foreign university recognition, qualifying exam if required, AIBE, enrolment.',
  Architecture: 'Council of Architecture (CoA) — qualification equivalence assessment, registration under the Architects Act.'
};

const journey = {
  issue: 4014,
  id: 'foreign-professional-licence-recognition',
  title: 'Foreign professional licence recognition and Indian return-to-practice guide',
  category: 'Licensing & Careers',
  summary: 'Navigate Indian statutory regulators, screening exams, internships, and registration steps for professionals trained abroad.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Select your regulated profession and awarding country to identify the Indian statutory regulator.',
    'Confirm whether the foreign institution is recognised under current regulator notices.',
    'Check required screening/qualifying examinations and supervised internship steps.',
    'Gather authenticated degrees, transcripts, syllabus/clinical logs, and translations.',
    'Apply for provisional or permanent council registration before practising in India.'
  ],
  caution: 'This tool provides general information only. Final recognition, exam eligibility, and registration decisions are made solely by the statutory regulator.',
  resources: [
    {
      name: 'National Medical Commission (NMC)',
      jurisdiction: 'India (Central)',
      url: 'https://www.nmc.org.in/',
      note: 'Foreign medical graduate eligibility and screening guidelines.'
    },
    {
      name: 'Bar Council of India (BCI)',
      jurisdiction: 'India (Central)',
      url: 'https://www.barcouncilofindia.org/',
      note: 'Recognised foreign law universities and enrolment rules.'
    }
  ],
  workflow: {
    title: 'Return-to-practice regulator mapper',
    description: 'Choose your profession and qualification country to inspect the typical statutory pathway.',
    fields: [
      { id: 'profession', label: 'Profession', type: 'select', options: Object.keys(REGULATOR_MAP), required: true },
      { id: 'country', label: 'Qualification country', type: 'text', required: true },
      { id: 'registeredAbroad', label: 'Currently licensed in awarding country?', type: 'select', options: ['Yes', 'No', 'Provisional / in training'], required: false }
    ],
    documents: [
      'Authenticated degree certificate and official transcripts',
      'Syllabus / clinical hours log (where required by the council)',
      'Good-standing certificate from foreign licensing body (if applicable)',
      'Certified English translation and apostille/attestation'
    ],
    actions: [
      'Verify current recognition lists and exam notifications directly with the statutory council.',
      'Do not enter licence registration numbers, passport numbers, or Aadhaar here.'
    ]
  },

  tool: function ProfessionalLicenceTool() {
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
      const regulatorInfo = REGULATOR_MAP[values.profession] || 'Check the relevant statutory regulator.';
      const lines = [
        'RETURN-TO-PRACTICE REGULATOR SUMMARY (GENERAL INFORMATION ONLY)',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'INDIAN REGULATOR & TYPICAL PATHWAY',
        '- ' + regulatorInfo,
        '',
        'DOCUMENTS TO PREPARE',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item)
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Return-to-practice regulator mapper' },
      h('h3', null, 'Return-to-practice regulator mapper'),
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
          h('button', { type: 'submit' }, 'Generate regulator summary'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print summary')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter registration numbers or passport numbers.')
    );
  }
};

export default journey;
