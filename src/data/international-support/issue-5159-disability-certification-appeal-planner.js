import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5159 = [
  {
    "level": "Hospital / Board",
    "body": "Notified District Medical Board / CMO Office",
    "role": "Initial clinical assessment, percentage evaluation, and certificate issuance."
  },
  {
    "level": "District",
    "body": "District Social Welfare Officer (DSWO) / DDRC",
    "role": "Application tracking, assistive-device referrals, and scheme linkage."
  },
  {
    "level": "Appellate",
    "body": "State Appellate Medical Authority",
    "role": "Reassessment requests and formal appeals against rejection or percentage disputes."
  },
  {
    "level": "Statutory",
    "body": "Chief Commissioner / State Commissioner for Persons with Disabilities",
    "role": "Grievances regarding delays, denial of accessible processes, or statutory rights."
  }
];

export const CHECKLIST_GROUPS_5159 = [
  {
    "heading": "Application / reassessment preparation",
    "items": [
      "Check current notified assessment guidelines for the relevant disability category.",
      "Gather relevant medical summaries and prior certificates (keep raw files offline/secure).",
      "Confirm hospital/medical board appointment dates and accessible venue arrangements."
    ]
  },
  {
    "heading": "Appeal & delay tracking",
    "items": [
      "Record application submission date, rejection/dispute date, and statutory appeal window.",
      "Note written reasons provided for deferral, rejection, or percentage change.",
      "Request written acknowledgement for every reassessment or appeal filing."
    ]
  },
  {
    "heading": "Assistive support linkage",
    "items": [
      "Check eligibility for ADIP assistive devices, DDRC rehabilitation services, and state schemes.",
      "Verify whether temporary certificates require scheduled renewal planning."
    ]
  }
];

export const FRESHNESS_STATUSES_5159 = ["active","stale","missing","unverified"];

export function buildPreparationSummary_5159(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC DISABILITY CERTIFICATION APPEAL, REASSESSMENT AND ASSISTIVE SUPPORT PATHWAY PLANNER',
    'Issue: #5159 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5159.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5159.forEach((group) => {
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

export function validateWorkflowValues_5159(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5159,
  id: 'disability-certification-appeal-planner',
  title: 'Public Disability Certification Appeal, Reassessment and Assistive Support Pathway Planner',
  category: 'Accessibility & Welfare',
  summary: 'Plan UDID/disability certificate applications, reassessment requests, rejection appeals, and assistive-support referrals using official statutory channels.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5159.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5159,
  checklistGroups: CHECKLIST_GROUPS_5159,
  resources: [
    {"name":"Unique Disability ID (UDID) Portal","jurisdiction":"India (Central)","url":"https://www.swavlambancard.gov.in/"},
    {"name":"Department of Empowerment of Persons with Disabilities (DEPwD)","jurisdiction":"India (Central)","url":"https://disabilityaffairs.gov.in/"}
  ],
  workflow: {
    title: 'Public Disability Certification Appeal, Reassessment and Assistive Support Pathway Planner planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "pathwayStage",
        "label": "Current stage",
        "type": "select",
        "options": [
            "New application / UDID",
            "Pending / delayed",
            "Rejection appeal",
            "Percentage reassessment",
            "Renewal planning",
            "Assistive support referral"
        ],
        "required": true
    },
    {
        "id": "stateUt",
        "label": "State / Union Territory",
        "type": "text",
        "required": true
    },
    {
        "id": "boardContacted",
        "label": "Medical board / authority contacted",
        "type": "select",
        "options": [
            "None yet",
            "District Medical Board",
            "DSWO / DDRC",
            "State Appellate Authority",
            "Commissioner for PwD"
        ],
        "required": false
    },
    {
        "id": "notes",
        "label": "Non-sensitive planning notes (no medical/ID numbers)",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5159.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5159WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5159.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5159 : AUTHORITIES_5159.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5159(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5159(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5159.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5159.map((group) =>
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
