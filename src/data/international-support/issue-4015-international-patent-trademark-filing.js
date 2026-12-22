import { createElement as h, useState } from 'react';

const IP_ROUTES = {
  Patent: 'Start with IP India (CGPDTM) and check foreign-filing licence rules. International options: Paris Convention (12-month priority) or PCT (WIPO, 30/31-month national phase).',
  Trademark: 'Start with an Indian basic application/registration (IP India). International options: Madrid Protocol (WIPO) or direct national filings (6-month priority).',
  'Industrial Design': 'Protect ornamental visual appearance via IP India. Check whether Hague System (WIPO) or direct national filings apply to target markets.',
  Copyright: 'Covers original literary, artistic, musical, and software works. Protection generally arises on creation in Berne Convention countries; registration supports evidence.'
};

const journey = {
  issue: 4015,
  id: 'international-patent-trademark-filing',
  title: 'International patent and trademark filing support for Indian innovators',
  category: 'Innovation & IP',
  summary: 'Compare patents, trademarks, designs, and copyright, and plan Indian starting points, WIPO systems, jurisdictions, and priority deadlines.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Identify whether your asset needs patent, trademark, industrial design, or copyright protection.',
    'Check Indian starting points (IP India / CGPDTM) and foreign-filing licence requirements.',
    'Map target jurisdictions for manufacturing, sales, licensing, and competitor activity.',
    'Track Paris Convention (12m patent / 6m trademark) and PCT (30/31m) deadlines.',
    'Consult a registered patent agent or IP attorney before public disclosure or filing.'
  ],
  caution: 'This tool is informational only and does not constitute legal advice or replace a registered patent agent or trademark attorney.',
  resources: [
    {
      name: 'IP India (CGPDTM)',
      jurisdiction: 'India (Central)',
      url: 'https://ipindia.gov.in/',
      note: 'Official Indian patent, design, and trademark filing portal.'
    },
    {
      name: 'WIPO PCT & Madrid Systems',
      jurisdiction: 'International',
      url: 'https://www.wipo.int/',
      note: 'Official guides for PCT patent and Madrid trademark international filings.'
    }
  ],
  workflow: {
    title: 'International IP filing & deadline planner',
    description: 'Select your IP type and target markets to generate a non-confidential planning checklist.',
    fields: [
      { id: 'ipType', label: 'IP type', type: 'select', options: Object.keys(IP_ROUTES), required: true },
      { id: 'targetMarkets', label: 'Target jurisdictions / countries', type: 'text', required: true },
      { id: 'indianFiling', label: 'Basic Indian application filed?', type: 'select', options: ['Yes', 'No — planning first filing', 'Not applicable (e.g., copyright)'], required: false },
      { id: 'priorityDate', label: 'Earliest priority / filing date (optional)', type: 'date', required: false }
    ],
    documents: [
      'List of target jurisdictions (sales, manufacturing, licensing)',
      'Foreign-filing licence check (for inventions made in India)',
      'Priority deadline calendar (Paris Convention / PCT national phase)',
      'Budget for official fees, local agents, translations, and renewals'
    ],
    actions: [
      'Avoid public disclosure of an invention before checking patent filing rules.',
      'Do not enter confidential invention disclosures, trade secrets, or passwords here.'
    ]
  },

  tool: function InternationalIpTool() {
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
      const route = IP_ROUTES[values.ipType] || 'Consult a qualified IP professional.';
      const lines = [
        'INTERNATIONAL IP FILING PLAN (INFORMATIONAL ONLY — NOT LEGAL ADVICE)',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'FILING ROUTE OVERVIEW',
        '- ' + route,
        '',
        'PLANNING CHECKLIST',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item)
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'International IP filing planner' },
      h('h3', null, 'International IP filing planner'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : h('input', { type: field.type === 'date' ? 'date' : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-confidential details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate IP plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter confidential invention details.')
    );
  }
};

export default journey;
