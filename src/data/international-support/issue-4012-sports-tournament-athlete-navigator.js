import { createElement as h, useState } from 'react';

const journey = {
  issue: 4012,
  id: 'sports-tournament-athlete-navigator',
  title: 'International sports tournament travel and athlete support navigator',
  category: 'Sports & Mobility',
  summary: 'Official support routes for Indian athletes, coaches, and para-athletes covering federation selection, clearances, funding, insurance, and accessible travel.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Confirm selection/nomination by the recognised National Sports Federation (NSF) or PCI.',
    'Check whether MYAS/MEA travel clearance is required for official representation.',
    'Review funding eligibility under MYAS, SAI, TOPS, or state sports directorates.',
    'Verify sports-injury insurance, medical evacuation, and equipment documentation.',
    'Complete accessible-travel checks for mobility aids, batteries, and escort accreditation.'
  ],
  caution: 'Selection, clearances, and grant approvals are governed by the relevant federation and government authority. No promise of eligibility or funding is made.',
  resources: [
    {
      name: 'Ministry of Youth Affairs and Sports (MYAS)',
      jurisdiction: 'India (Central)',
      url: 'https://yas.nic.in/',
      note: 'National sports schemes, clearances, and official guidelines.'
    },
    {
      name: 'Sports Authority of India (SAI)',
      jurisdiction: 'India (Central)',
      url: 'https://sportsauthorityofindia.nic.in/',
      note: 'Athlete support programmes, TOPS, and training infrastructure.'
    }
  ],
  workflow: {
    title: 'Athlete travel & support planner',
    description: 'Organise event level, athlete category, federation checks, and accessible-travel prompts.',
    fields: [
      { id: 'athleteCategory', label: 'Athlete category', type: 'select', options: ['Senior athlete', 'Junior / Youth athlete', 'Para-athlete', 'Coach / Official'], required: true },
      { id: 'eventLevel', label: 'Event level', type: 'select', options: ['Olympic / Paralympic qualifier', 'World Cup / Championship', 'Asian / Commonwealth Games', 'Invitational meet'], required: true },
      { id: 'sport', label: 'Sport / discipline', type: 'text', required: false },
      { id: 'accessibleTravel', label: 'Requires mobility-aid / guide / accessible-travel planning?', type: 'select', options: ['Yes', 'No'], required: false }
    ],
    documents: [
      'Federation (NSF/PCI) selection or endorsement letter',
      'Official event invitation and accreditation confirmation',
      'Travel clearance / government NOC (where applicable)',
      'Sports-injury and emergency evacuation insurance policy',
      'Serialized gear inventory (plus battery/arms permits if applicable)'
    ],
    actions: [
      'Confirm airline rules for wheelchairs, prosthetics, or oversized sports gear in advance.',
      'Do not enter passport numbers, disability certificate numbers, or medical records here.'
    ]
  },

  tool: function AthleteNavigatorTool() {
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
        'ATHLETE OVERSEAS TOURNAMENT SUPPORT PLAN',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'REQUIRED DOCUMENTS',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        ...(values.accessibleTravel === 'Yes' ? ['', 'ACCESSIBLE TRAVEL PROMPTS', '- [ ] Confirm mobility-aid/battery stowage with airline', '- [ ] Confirm accessible ground transport and venue access', '- [ ] Confirm escort/guide accreditation if required'] : [])
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Athlete travel and support planner' },
      h('h3', null, 'Athlete travel and support planner'),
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
          h('button', { type: 'submit' }, 'Generate support plan'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter medical records or passport numbers.')
    );
  }
};

export default journey;
