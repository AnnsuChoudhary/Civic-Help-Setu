import { createElement as h, useState } from 'react';

const journey = {
  issue: 4011,
  id: 'cultural-delegation-artist-mobility',
  title: 'Indian cultural delegation and artist mobility support directory',
  category: 'Culture & Mobility',
  summary: 'Support directory for solo Indian artists and group delegations planning overseas exhibitions, performances, residencies, and cultural exchanges.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Review relevant public cultural bodies (ICCR, Ministry of Culture, national academies).',
    'Confirm solo artist vs. group delegation roster, leader, and collective invitation terms.',
    'Verify passport validity and correct cultural/performance visa category.',
    'Arrange medical, travel, and musical-instrument/artwork transit insurance.',
    'Prepare serialized equipment inventory and check ATA Carnet or customs rules.'
  ],
  caution: 'Deadlines and eligibility are source-dependent and time-sensitive. Verify current grant rules directly on official portals before departure.',
  resources: [
    {
      name: 'Indian Council for Cultural Relations (ICCR)',
      jurisdiction: 'India (Central)',
      url: 'https://www.iccr.gov.in/',
      note: 'Outbound cultural delegations and empanelment information.'
    },
    {
      name: 'Ministry of Culture, Government of India',
      jurisdiction: 'India (Central)',
      url: 'https://www.indiaculture.gov.in/',
      note: 'Grants and international cultural exchange programmes.'
    }
  ],
  workflow: {
    title: 'Artist mobility & delegation planner',
    description: 'Plan invitation, visa, insurance, equipment, and customs readiness for solo artists or groups.',
    fields: [
      { id: 'travellerType', label: 'Traveller type', type: 'select', options: ['Solo artist', 'Group delegation / troupe'], required: true },
      { id: 'eventType', label: 'Event type', type: 'select', options: ['Exhibition', 'Performance / Festival', 'Residency', 'Exchange programme'], required: true },
      { id: 'destination', label: 'Destination country', type: 'text', required: false },
      { id: 'equipment', label: 'Instruments / artworks requiring customs review?', type: 'select', options: ['Yes — ATA Carnet / temporary export check', 'No special equipment'], required: false }
    ],
    documents: [
      'Official host invitation letter with venue, dates, and participant list',
      'Group roster and institutional endorsement (for delegations)',
      'Travel, medical, and instrument/artwork transit insurance',
      'Serialized equipment / artwork inventory for customs',
      'Written remuneration, tax, and per-diem agreement'
    ],
    actions: [
      'Confirm deadlines and eligibility on official portals as they are time-sensitive.',
      'Do not enter passport numbers, bank details, or sensitive personal IDs here.'
    ]
  },

  tool: function ArtistMobilityTool() {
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
        'CULTURAL DELEGATION / ARTIST MOBILITY CHECKLIST',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'PLANNING DOCUMENTS',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'Note: Deadlines and eligibility are source-dependent and time-sensitive.'
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Artist mobility and delegation planner' },
      h('h3', null, 'Artist mobility and delegation planner'),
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
          h('button', { type: 'submit' }, 'Generate mobility checklist'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print checklist')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter passport numbers or bank credentials.')
    );
  }
};

export default journey;
