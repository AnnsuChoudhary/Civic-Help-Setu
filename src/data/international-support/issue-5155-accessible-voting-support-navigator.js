import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5155 = [
  {
    "level": "Polling Station",
    "body": "Presiding Officer / Booth Level Officer (BLO)",
    "role": "On-site ramp, wheelchair, priority queue, and companion-assistance coordination."
  },
  {
    "level": "District",
    "body": "District Election Officer (DEO) / Returning Officer (RO)",
    "role": "Facility gap escalation, postal ballot/home voting queries, and accessible transport requests."
  },
  {
    "level": "State",
    "body": "Chief Electoral Officer (CEO) State Portal",
    "role": "State-level accessibility notices, helpline escalation, and formal grievance review."
  },
  {
    "level": "National",
    "body": "Election Commission of India (ECI) Grievance Portal",
    "role": "Systemic accessibility complaints and official statutory guidelines."
  }
];

export const CHECKLIST_GROUPS_5155 = [
  {
    "heading": "Pre-election preparation",
    "items": [
      "Verify electoral roll entry and polling station address on the official voter portal.",
      "Check advance request deadlines for wheelchair, transport, or home-voting eligibility where notified.",
      "Confirm whether Braille ballot guidance, sign-language support, or companion-assistance rules apply.",
      "Note official district election helpline and BLO contact details before polling day."
    ]
  },
  {
    "heading": "Polling-day facility checks",
    "items": [
      "Step-free ramp/entry, clear doorway width, and firm accessible pathway to the voting compartment.",
      "Drinking water, shaded seating, and accessible toilet availability at the polling station.",
      "Priority entry queue for persons with disabilities, senior citizens, and pregnant voters.",
      "Proper lighting, magnifying sheet availability, and low-height EVM placement if needed."
    ]
  },
  {
    "heading": "Barrier & complaint documentation",
    "items": [
      "Record date, time, constituency/booth number, and objective barrier description (no sensitive IDs).",
      "Note whether the issue was raised with the Presiding Officer or BLO and any reference number received.",
      "Keep complaint text focused on accessibility facts and requested remediation."
    ]
  }
];

export const FRESHNESS_STATUSES_5155 = ["active","stale","missing","unverified"];

export function buildPreparationSummary_5155(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'ACCESSIBLE VOTING SUPPORT, POLLING STATION FACILITIES AND COMPLAINT PATHWAY NAVIGATOR',
    'Issue: #5155 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5155.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5155.forEach((group) => {
    lines.push('[' + group.heading + ']');
    group.items.forEach((text, index) => {
      const key = group.heading + ':' + index;
      lines.push((checkedItems[key] ? '- [x] ' : '- [ ] ') + text);
    });
  });

  lines.push(
    '',
    'DISCLAIMER',
    'Verify all rules, deadlines, and eligibility directly on official government/regulator portals.',
    'Do not include passwords, OTPs, Aadhaar, passport numbers, or bank account credentials.'
  );
  return lines.join('\n');
}

export function validateWorkflowValues_5155(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5155,
  id: 'accessible-voting-support-navigator',
  title: 'Accessible Voting Support, Polling Station Facilities and Complaint Pathway Navigator',
  category: 'Accessibility & Civic Rights',
  summary: 'Guide voters with disabilities, senior citizens, and escorts through polling station accessibility facilities, advance support requests, and official complaint pathways.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5155.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5155,
  checklistGroups: CHECKLIST_GROUPS_5155,
  resources: [
    {"name":"Election Commission of India (ECI)","jurisdiction":"India (Central)","url":"https://www.eci.gov.in/"},
    {"name":"Voter Services Portal (ECI)","jurisdiction":"India (Central)","url":"https://voters.eci.gov.in/"}
  ],
  workflow: {
    title: 'Accessible Voting Support, Polling Station Facilities and Complaint Pathway Navigator planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "stateUt",
        "label": "State / Union Territory",
        "type": "text",
        "required": true
    },
    {
        "id": "supportNeed",
        "label": "Primary accessibility support need",
        "type": "select",
        "options": [
            "Wheelchair / ramp access",
            "Visual assistance / Braille / magnifier",
            "Hearing / sign-language support",
            "Companion / escort assistance",
            "Home voting / postal ballot query",
            "Other barrier"
        ],
        "required": true
    },
    {
        "id": "stage",
        "label": "Current stage",
        "type": "select",
        "options": [
            "Pre-election planning",
            "Polling-day issue",
            "Post-election complaint"
        ],
        "required": true
    },
    {
        "id": "authorityContacted",
        "label": "Authority already contacted",
        "type": "select",
        "options": [
            "None yet",
            "BLO / Presiding Officer",
            "DEO / RO",
            "CEO / ECI Helpline"
        ],
        "required": false
    },
    {
        "id": "barrierSummary",
        "label": "Non-sensitive summary of need or barrier",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5155.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5155WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5155.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5155 : AUTHORITIES_5155.filter((entry) => entry.level === activeLevel)),
      [activeLevel]
    );

    const setValue = (id, value) => {
      setValues((current) => ({ ...current, [id]: value }));
      setStatusMessage('');
      setGenerated('');
    };

    const toggleCheck = (key) => {
      setCheckedItems((current) => ({ ...current, [key]: !current[key] }));
    };

    const handleSubmit = (event) => {
      event.preventDefault();
      const missing = validateWorkflowValues_5155(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5155(values, checkedItems));
      setStatusMessage('Preparation plan generated with ' + completedItems + ' of ' + totalItems + ' checklist items completed.');
    };

    const handleReset = () => {
      setValues({});
      setCheckedItems({});
      setGenerated('');
      setStatusMessage('All fields and checklist selections have been reset.');
    };

    const handleCopy = async () => {
      if (!generated) return;
      try {
        await navigator.clipboard.writeText(generated);
        setStatusMessage('Preparation plan copied to clipboard.');
      } catch {
        setStatusMessage('Clipboard unavailable. Please select and copy the generated plan manually.');
      }
    };

    return h('section', { className: 'ish-dedicated-tool', 'aria-label': journey.workflow.title },
      h('h3', null, journey.workflow.title),
      h('p', null, journey.workflow.description),

      h('div', { className: 'ish-tool-section', 'aria-label': 'Authority filter' },
        h('h4', null, 'Official authority & escalation matrix'),
        h('div', { className: 'ish-tool-actions' },
          ...['All', ...AUTHORITIES_5155.map((entry) => entry.level)].map((level) =>
            h('button', {
              key: level,
              type: 'button',
              'aria-pressed': activeLevel === level,
              onClick: () => setActiveLevel(level)
            }, level)
          )
        ),
        h('ul', null,
          ...visibleAuthorities.map((entry) =>
            h('li', { key: entry.level + '-' + entry.body },
              h('strong', null, entry.level + ' — ' + entry.body + ': '),
              entry.role
            )
          )
        )
      ),

      h('div', { className: 'ish-tool-section', 'aria-label': 'Interactive checklist' },
        h('h4', null, 'Preparation checklist (' + completedItems + '/' + totalItems + ' completed)'),
        ...CHECKLIST_GROUPS_5155.map((group) =>
          h('fieldset', { key: group.heading },
            h('legend', null, group.heading),
            ...group.items.map((text, index) => {
              const key = group.heading + ':' + index;
              return h('label', { key, className: 'ish-tool-field' },
                h('input', {
                  type: 'checkbox',
                  checked: Boolean(checkedItems[key]),
                  onChange: () => toggleCheck(key)
                }),
                h('span', null, text)
              );
            })
          )
        )
      ),

      h('form', { onSubmit: handleSubmit },
        ...fields.map((field) => h('label', { className: 'ish-tool-field', key: field.id },
          h('span', null, field.label + (field.required ? ' *' : '')),
          field.type === 'select'
            ? h('select', { value: values[field.id] || '', onChange: (e) => setValue(field.id, e.target.value), required: Boolean(field.required) },
                h('option', { value: '' }, 'Choose an option'),
                ...(field.options || []).map((option) => h('option', { key: option, value: option }, option)))
            : field.type === 'textarea'
              ? h('textarea', { rows: 3, value: values[field.id] || '', onChange: (e) => setValue(field.id, e.target.value), placeholder: 'Non-sensitive details only' })
              : h('input', { type: field.type === 'date' ? 'date' : 'text', value: values[field.id] || '', onChange: (e) => setValue(field.id, e.target.value), required: Boolean(field.required), placeholder: 'Non-sensitive details only' })
        )),
        h('div', { className: 'ish-tool-actions' },
          h('button', { type: 'submit' }, 'Generate preparation plan'),
          h('button', { type: 'button', onClick: handleReset }, 'Reset all'),
          h('button', { type: 'button', onClick: () => window.print(), disabled: !generated }, 'Print plan')
        )
      ),

      statusMessage ? h('p', { className: 'ish-tool-status', role: 'status' }, statusMessage) : null,
      generated ? h('div', { className: 'ish-tool-result' },
        h('h4', null, 'Generated preparation record'),
        h('pre', null, generated),
        h('button', { type: 'button', onClick: handleCopy }, 'Copy plan')
      ) : null,
      h('p', { className: 'ish-tool-privacy' }, 'Values stay in the current browser session only. Do not enter Aadhaar, passport numbers, OTPs, passwords, or bank account credentials.')
    );
  }
};

export default journey;
