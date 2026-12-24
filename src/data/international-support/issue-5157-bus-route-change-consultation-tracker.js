import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5157 = [
  {
    "level": "Depot / Route",
    "body": "Bus Depot Manager / Operations Desk",
    "role": "Timetable publication, stop signage updates, and low-floor bus deployment logs."
  },
  {
    "level": "City / Transit",
    "body": "Municipal / State Road Transport Undertaking (SRTU)",
    "role": "Route rationalization proposals, public notices, and passenger consultation windows."
  },
  {
    "level": "Regional",
    "body": "Regional Transport Authority (RTA)",
    "role": "Permit approvals, route modification orders, and formal objection hearings."
  },
  {
    "level": "State",
    "body": "State Transport Commissioner / Department",
    "role": "State-wide accessibility standards and policy-level escalation."
  }
];

export const CHECKLIST_GROUPS_5157 = [
  {
    "heading": "Route change verification",
    "items": [
      "Compare old vs. new route maps, stop lists, first/last bus timings, and transfer points.",
      "Check effective date, trial period duration, and official notice number.",
      "Record whether temporary diversions have an announced restoration date."
    ]
  },
  {
    "heading": "Accessibility & equity impact",
    "items": [
      "Check loss of direct access to hospitals, schools, railway stations, or employment hubs.",
      "Note impact on step-free/low-floor bus frequency, wheelchair boarding, and safe stop crossings.",
      "Document extra fare or transfer burden created for daily wage workers, students, and seniors."
    ]
  },
  {
    "heading": "Passenger consultation submission",
    "items": [
      "Submit written objections/suggestions before the published consultation deadline.",
      "Include route number, affected stop names, and objective commuter impact summary.",
      "Save submission acknowledgement or portal reference number."
    ]
  }
];

export const FRESHNESS_STATUSES_5157 = ["active","expired","missing","stale"];

export function buildPreparationSummary_5157(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC BUS ROUTE CHANGE, ACCESSIBILITY IMPACT AND PASSENGER CONSULTATION TRACKER',
    'Issue: #5157 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5157.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5157.forEach((group) => {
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

export function validateWorkflowValues_5157(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5157,
  id: 'bus-route-change-consultation-tracker',
  title: 'Public Bus Route Change, Accessibility Impact and Passenger Consultation Tracker',
  category: 'Public Transport',
  summary: 'Track public bus route modifications, timetable cuts, accessibility impacts on commuters, and official passenger consultation submission deadlines.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5157.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5157,
  checklistGroups: CHECKLIST_GROUPS_5157,
  resources: [
    {"name":"Ministry of Road Transport and Highways (MoRTH)","jurisdiction":"India (Central)","url":"https://morth.nic.in/"},
    {"name":"Parivahan Sewa Portal","jurisdiction":"India (Central)","url":"https://parivahan.gov.in/"}
  ],
  workflow: {
    title: 'Public Bus Route Change, Accessibility Impact and Passenger Consultation Tracker planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "routeNumber",
        "label": "Bus route number / corridor",
        "type": "text",
        "required": true
    },
    {
        "id": "changeType",
        "label": "Type of change",
        "type": "select",
        "options": [
            "Route withdrawal",
            "Stop removal / relocation",
            "Frequency reduction",
            "Timetable shift",
            "Fare / transfer change",
            "Low-floor bus removal"
        ],
        "required": true
    },
    {
        "id": "cityOperator",
        "label": "City / transport operator",
        "type": "text",
        "required": true
    },
    {
        "id": "consultationOpen",
        "label": "Public consultation open?",
        "type": "select",
        "options": [
            "Yes — deadline active",
            "Closed",
            "Not announced / missing"
        ],
        "required": false
    },
    {
        "id": "impactNotes",
        "label": "Non-sensitive commuter impact notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5157.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5157WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5157.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5157 : AUTHORITIES_5157.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5157(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5157(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5157.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5157.map((group) =>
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
