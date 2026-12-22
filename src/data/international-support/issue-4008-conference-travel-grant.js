import { createElement as h, useState } from 'react';

const journey = {
  issue: 4008,
  id: 'conference-travel-grant',
  title: 'International conference travel grant and academic funding finder',
  category: 'Education & Research',
  summary: 'Organise public grants, funding components, deadlines, and reusable document checklists for Indian students and researchers attending overseas conferences.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Classify eligibility by applicant type, discipline, career stage, and event purpose.',
    'Check funding components including airfare cap, registration fee, accommodation, and visa fee coverage.',
    'Confirm call status (active, upcoming, rolling, or expired) directly on the official portal.',
    'Prepare the reusable document checklist (acceptance letter, HoD/supervisor NOC, budget, CV).',
    'Disclose any partial funding to comply with non-duplication rules.'
  ],
  caution: 'Call windows, funding caps, and eligibility rules change frequently. Always verify current requirements on the official funding portal. No eligibility or grant approval is guaranteed.',
  resources: [
    {
      name: 'ANRF / SERB International Travel Support',
      jurisdiction: 'India (Central)',
      url: 'https://anrfonline.in/',
      note: 'Verify active call status, career-stage eligibility, and submission lead time.'
    },
    {
      name: 'DBT Travel Support Portal',
      jurisdiction: 'India (Central)',
      url: 'https://dbtindia.gov.in/',
      note: 'Life sciences and biotechnology conference travel grant guidelines.'
    },
    {
      name: 'ICSSR International Travel Grant',
      jurisdiction: 'India (Central)',
      url: 'https://icssr.org/',
      note: 'Social sciences conference and seminar travel support.'
    }
  ],
  workflow: {
    title: 'Conference travel grant planner',
    description: 'Organise your applicant profile, target event, and document readiness without storing sensitive personal identifiers.',
    fields: [
      {
        id: 'applicantType',
        label: 'Applicant type',
        type: 'select',
        options: ['Undergraduate / Master student', 'PhD scholar', 'Postdoctoral fellow', 'Faculty / Scientist', 'Independent researcher'],
        required: true
      },
      {
        id: 'discipline',
        label: 'Discipline',
        type: 'select',
        options: ['STEM & Engineering', 'Medicine & Life Sciences', 'Social Sciences', 'Humanities', 'Interdisciplinary'],
        required: true
      },
      {
        id: 'careerStage',
        label: 'Career stage',
        type: 'select',
        options: ['Early-career', 'Doctoral candidate', 'Mid-career faculty', 'Senior investigator'],
        required: false
      },
      {
        id: 'eventPurpose',
        label: 'Event purpose',
        type: 'select',
        options: ['Oral paper presentation', 'Poster presentation', 'Invited talk', 'Workshop / Summer school', 'Symposium'],
        required: false
      },
      {
        id: 'eventDate',
        label: 'Target event date',
        type: 'date',
        required: false
      },
      {
        id: 'callStatus',
        label: 'Call status seen on official portal',
        type: 'select',
        options: ['Active', 'Upcoming', 'Rolling', 'Expired', 'Not yet checked'],
        required: false
      }
    ],
    documents: [
      'Official letter of acceptance (oral/poster presentation or invited participation)',
      'Institutional No Objection Certificate (NOC) / supervisor or HoD endorsement',
      'Itemized budget estimate (economy airfare, registration fee, stay, visa fee)',
      'Updated academic CV and publication list',
      'Abstract/first page of paper and official conference programme URL',
      'Declaration of non-duplication or partial funding disclosure'
    ],
    actions: [
      'Confirm the funding call is currently active on the official agency portal before applying.',
      'Check submission lead-time rules relative to the conference start date.',
      'Keep copies of boarding passes, attendance certificates, and receipts for post-event settlement.',
      'Do not enter passport numbers, bank account numbers, Aadhaar, or passwords here.'
    ]
  },

  tool: function ConferenceTravelGrantTool() {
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
        'CONFERENCE TRAVEL GRANT PREPARATION PLAN',
        '',
        'APPLICANT & EVENT DETAILS',
        ...fields.map((field) => '- ' + field.label + ': ' + (values[field.id] || 'Not provided')),
        '',
        'REUSABLE DOCUMENT CHECKLIST',
        ...(journey.workflow.documents || []).map((item) => '- [ ] ' + item),
        '',
        'NEXT STEPS',
        ...(journey.workflow.actions || []).map((item, index) => (index + 1) + '. ' + item),
        '',
        'Prepared for personal organisation. Verify call status and eligibility on official portals.'
      ];
      setGenerated(lines.join('\n'));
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
    return h('section', { className: 'ish-dedicated-tool', 'aria-label': 'Conference travel grant planner' },
      h('h3', null, 'Conference travel grant planner'),
      h('p', null, 'Organise your eligibility profile and generate a reusable application-document checklist.'),
      h('form', { onSubmit: generate },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : h('input', { type: field.type === 'date' ? 'date' : 'text', value: values[field.id] || '', onChange: (event) => setValue(field.id, event.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate grant checklist'),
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
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current page session only. Do not enter passport numbers, bank credentials, or Aadhaar.')
    );
  }
};

export default journey;
