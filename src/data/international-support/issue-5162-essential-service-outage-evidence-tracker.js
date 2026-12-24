import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5162 = [
  {
    "level": "Utility Desk",
    "body": "DISCOM / Water Board / Telecom Complaint Centre",
    "role": "Docket/ticket issuance, scheduled maintenance notices, and field repair dispatch."
  },
  {
    "level": "Internal Grievance",
    "body": "Consumer Grievance Redressal Forum (CGRF) / Appellate Authority",
    "role": "SLA breach review and compensation eligibility under published standards."
  },
  {
    "level": "Regulator",
    "body": "State Electricity Regulatory Commission (SERC) / TRAI / Municipal Body",
    "role": "Standards of Performance (SoP) rules and systemic outage monitoring."
  },
  {
    "level": "Consumer",
    "body": "National Consumer Helpline (NCH) / Consumer Commission",
    "role": "Escalation when utility ignores statutory resolution timelines."
  }
];

export const CHECKLIST_GROUPS_5162 = [
  {
    "heading": "Outage logging & ticket proof",
    "items": [
      "Record outage start time, restoration time, affected service, and official complaint docket ID.",
      "Check whether a planned-maintenance notice was published in advance.",
      "Note repeated interruptions within the same billing cycle."
    ]
  },
  {
    "heading": "Restoration & SLA comparison",
    "items": [
      "Compare actual downtime against the utility published Standards of Performance (SoP).",
      "Record any official estimated restoration time (ERT) revisions."
    ]
  },
  {
    "heading": "Compensation / escalation packet",
    "items": [
      "Compile docket timeline, downtime duration, and non-sensitive notice screenshots.",
      "Escalate first to the utility CGRF/nodal officer before filing with a regulator."
    ]
  }
];

export const FRESHNESS_STATUSES_5162 = ["active","stale","missing","unverified"];

export function buildPreparationSummary_5162(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC ESSENTIAL SERVICE OUTAGE, RESTORATION NOTICE AND COMPENSATION RULE EVIDENCE TRACKER',
    'Issue: #5162 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5162.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5162.forEach((group) => {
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

export function validateWorkflowValues_5162(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5162,
  id: 'essential-service-outage-evidence-tracker',
  title: 'Public Essential Service Outage, Restoration Notice and Compensation Rule Evidence Tracker',
  category: 'Utilities & Accountability',
  summary: 'Track electricity, water, telecom, and civic outages, verify official restoration notices, and prepare structured evidence for SLA/compensation claims.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5162.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5162,
  checklistGroups: CHECKLIST_GROUPS_5162,
  resources: [
    {"name":"National Consumer Helpline (India)","jurisdiction":"India (Central)","url":"https://consumerhelpline.gov.in/"},
    {"name":"Ministry of Power (India)","jurisdiction":"India (Central)","url":"https://powermin.gov.in/"}
  ],
  workflow: {
    title: 'Public Essential Service Outage, Restoration Notice and Compensation Rule Evidence Tracker planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "serviceType",
        "label": "Essential service",
        "type": "select",
        "options": [
            "Electricity / power",
            "Drinking water supply",
            "Sewerage / sanitation",
            "Telecom / broadband",
            "Cooking gas (LPG/PNG)"
        ],
        "required": true
    },
    {
        "id": "areaType",
        "label": "Area type",
        "type": "select",
        "options": [
            "Urban / municipal",
            "Semi-urban / town",
            "Rural / panchayat"
        ],
        "required": true
    },
    {
        "id": "outageDate",
        "label": "Outage start date",
        "type": "date",
        "required": false
    },
    {
        "id": "ticketLogged",
        "label": "Official complaint ticket logged?",
        "type": "select",
        "options": [
            "Yes — docket issued",
            "Attempted — no ticket",
            "Not yet logged"
        ],
        "required": false
    },
    {
        "id": "notes",
        "label": "Non-sensitive outage timeline notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5162.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5162WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5162.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5162 : AUTHORITIES_5162.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5162(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5162(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5162.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5162.map((group) =>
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
