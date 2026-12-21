import { createElement as h, useState } from 'react';

const journey = {
  issue: 4021,
  id: 'overseas-utility-connection-checklist-4021',
  title: 'Overseas Utility Connection and Disconnection Checklist for Indian Newcomers',
  category: 'New Arrival',
  summary: 'Guided checklist, official starting points, and session-only planner for Overseas Utility Connection and Disconnection Checklist for Indian Newcomers.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Review jurisdiction-specific requirements on the official government or regulator portal.',
    'Confirm applicable eligibility, deadlines, fees, and documentation before taking action.',
    'Prepare non-sensitive supporting records and keep reference numbers securely.',
    'Distinguish official statutory requirements from general informational guidance.',
    'Avoid sharing passwords, full payment credentials, Aadhaar, or passport numbers online.'
  ],
  caution: 'This tool provides general informational guidance only. Verify current rules with the competent official authority. No approval, eligibility, or legal outcome is guaranteed.',
  resources: [
    {
      name: 'GOV.UK Housing & Utilities (Example)',
      jurisdiction: 'Verify destination applicability',
      url: 'https://www.gov.uk/browse/housing',
      note: 'Confirm current scope, eligibility, and procedure on the official portal.'
    }
  ],
  workflow: {
    title: 'Overseas Utility Connection and Disconnection Checklist for Indian Newcomers planner',
    description: 'Record non-sensitive case details to generate a printable preparation checklist.',
    fields: [
      { id: 'jurisdiction', label: 'Country / jurisdiction', type: 'text', required: true },
      { id: 'goal', label: 'Primary goal or issue type', type: 'text', required: true },
      { id: 'targetDate', label: 'Relevant date or deadline', type: 'date', required: false },
      { id: 'authorityChecked', label: 'Official portal checked?', type: 'select', options: ['Yes — verified', 'Partially checked', 'Not yet checked'], required: false }
    ],
    documents: [
      'Official portal guidance reference URL',
      'Written correspondence, notices, or receipts (non-sensitive summary)',
      'Checklist of jurisdiction-specific supporting documents'
    ],
    actions: [
      'Confirm current deadlines and requirements directly with the official authority.',
      'Keep entered values non-sensitive; do not enter passport numbers, bank credentials, or Aadhaar.'
    ]
  },

  tool: function Issue4021Tool() {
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
        'OVERSEAS UTILITY CONNECTION AND DISCONNECTION CHECKLIST FOR INDIAN NEWCOMERS',
        '',
        'CASE SUMMARY',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'DOCUMENTS TO PREPARE',
        ...(journey.workflow.documents || []).map((entry) => '- [ ] ' + entry),
        '',
        'NEXT STEPS',
        ...(journey.workflow.actions || []).map((entry, idx) => (idx + 1) + '. ' + entry)
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': journey.workflow.title },
      h('h3', null, journey.workflow.title),
      h('p', null, journey.workflow.description),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (e) => setValue(field.id, e.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : h('input', { type: field.type === 'date' ? 'date' : 'text', value: values[field.id] || '', onChange: (e) => setValue(field.id, e.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate preparation plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter sensitive personal identifiers.')
    );
  }
};

export default journey;
