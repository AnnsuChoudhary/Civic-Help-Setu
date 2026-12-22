import { createElement as h, useState } from 'react';

const journey = {
  issue: 4010,
  id: 'volunteer-safety-checker',
  title: 'International volunteer programme safety and legitimacy checker',
  category: 'Safety & Travel',
  summary: 'Due-diligence guide for Indians considering overseas volunteer placements covering registration, safeguarding, fees, insurance, and visa status.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Verify charity or NGO registration in the host country public registry.',
    'Check written safeguarding and child-protection policies before committing.',
    'Confirm itemized fees, refund terms, accommodation, and insurance coverage.',
    'Contact independent former volunteers outside recruiter-controlled links.',
    'Confirm that the visa category permits volunteering (tourist status may not).'
  ],
  caution: 'Tourist visas or visa-free entry may not permit volunteering or unpaid work. Always verify permitted activities with the destination country immigration authority.',
  resources: [
    {
      name: 'Ministry of External Affairs (MEA) India',
      jurisdiction: 'India (Central)',
      url: 'https://www.mea.gov.in/',
      note: 'Indian mission contacts and general overseas travel advisories.'
    },
    {
      name: 'UK Charity Commission Register (example registry)',
      jurisdiction: 'United Kingdom',
      url: 'https://www.gov.uk/find-charity-information',
      note: 'Verify registered charity status where applicable.'
    }
  ],
  workflow: {
    title: 'Volunteer placement safety check',
    description: 'Capture host organisation, destination, dates, fees, and safeguarding details.',
    fields: [
      { id: 'hostOrg', label: 'Host organisation name', type: 'text', required: true },
      { id: 'destination', label: 'Destination country / city', type: 'text', required: true },
      { id: 'programmeDates', label: 'Programme dates / duration', type: 'text', required: false },
      { id: 'fees', label: 'Total fees & refund policy noted', type: 'text', required: false },
      { id: 'activities', label: 'Activities (note if working with children/vulnerable groups)', type: 'text', required: false }
    ],
    documents: [
      'Official NGO/charity registration record',
      'Written safeguarding / child-protection policy',
      'Signed volunteer agreement and refund terms',
      'Medical and emergency evacuation insurance policy',
      'Destination-country visa guidance and emergency hotline list'
    ],
    actions: [
      'Do not rely on tourist status for volunteering without official confirmation.',
      'Save local police, ambulance, and nearest Indian embassy contacts before travel.',
      'Do not enter passport numbers, bank credentials, or sensitive IDs here.'
    ]
  },

  tool: function VolunteerSafetyTool() {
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
        'VOLUNTEER PROGRAMME SAFETY & LEGITIMACY RECORD',
        '',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'SAFETY CHECKLIST',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'REMINDER: Tourist status may not permit volunteering or work.'
      ];
      setGenerated(lines.join('\n'));
      setError('');
    };
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Volunteer placement safety check' },
      h('h3', null, 'Volunteer placement safety check'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          h('input', { type: 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate safety checklist'),
          h('button', { type: 'button', onClick: () => { setValues({}); setGenerated(''); setError(''); } }, 'Reset fields'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print checklist')
        )
      ),
      error ? h('p', { className: 'ish-tool-status', role: 'status' }, error) : null,
      generated ? h('div', { className: 'ish-tool-result' }, h('pre', null, generated)) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter sensitive personal identifiers.')
    );
  }
};

export default journey;
