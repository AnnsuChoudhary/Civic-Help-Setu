import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5163 = [
  {
    "level": "Frontline",
    "body": "CSC / Gram Panchayat / Municipal Facilitation Desk",
    "role": "Assisted re-verification, KYC/document update guidance, and local notice display."
  },
  {
    "level": "District",
    "body": "District Nodal Officer / Line Department",
    "role": "Transitional exemption processing, beneficiary list corrections, and grievance intake."
  },
  {
    "level": "State",
    "body": "State Scheme Directorate / Social Welfare Dept.",
    "role": "State implementation circulars, effective dates, and deadline extensions."
  },
  {
    "level": "National",
    "body": "Concerned Union Ministry / myScheme Portal",
    "role": "Official Gazette notifications, scheme guidelines, and national eligibility rules."
  }
];

export const CHECKLIST_GROUPS_5163 = [
  {
    "heading": "Rule-change verification",
    "items": [
      "Verify the official circular, notification date, and effective date (ignore unverified forwards).",
      "Compare old vs. updated eligibility criteria, income caps, or renewal frequencies.",
      "Check whether existing beneficiaries have a grace period or automatic migration."
    ]
  },
  {
    "heading": "Transition checklist",
    "items": [
      "List newly required documents or portal re-verification steps.",
      "Confirm deadline for updating records to avoid interruption of benefits.",
      "Save submission acknowledgements and verify status through official portals only."
    ]
  },
  {
    "heading": "Misinformation & privacy guard",
    "items": [
      "Never share OTPs, bank PINs, or passwords with callers claiming to update scheme KYC.",
      "Cross-check every fee claim against official government circulars."
    ]
  }
];

export const FRESHNESS_STATUSES_5163 = ["active","stale","conflicting","expired"];

export function buildPreparationSummary_5163(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC GOVERNMENT SCHEME RULE CHANGE IMPACT AND BENEFICIARY TRANSITION CHECKLIST ENGINE',
    'Issue: #5163 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5163.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5163.forEach((group) => {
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

export function validateWorkflowValues_5163(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5163,
  id: 'scheme-rule-change-transition-engine',
  title: 'Public Government Scheme Rule Change Impact and Beneficiary Transition Checklist Engine',
  category: 'Policy & Welfare',
  summary: 'Help citizens and frontline helpers interpret government scheme rule changes, effective dates, transitional exemptions, and updated document checklists.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5163.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5163,
  checklistGroups: CHECKLIST_GROUPS_5163,
  resources: [
    {"name":"myScheme Official Portal","jurisdiction":"India (Central)","url":"https://www.myscheme.gov.in/"},
    {"name":"India.gov.in National Portal","jurisdiction":"India (Central)","url":"https://www.india.gov.in/"}
  ],
  workflow: {
    title: 'Public Government Scheme Rule Change Impact and Beneficiary Transition Checklist Engine planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "schemeCategory",
        "label": "Scheme category",
        "type": "select",
        "options": [
            "Social pension / welfare",
            "Health / insurance",
            "Housing / subsidy",
            "Agriculture / farmer support",
            "Education / scholarship",
            "Employment / livelihood"
        ],
        "required": true
    },
    {
        "id": "changeType",
        "label": "Type of rule change",
        "type": "select",
        "options": [
            "New document / KYC rule",
            "Eligibility threshold update",
            "Portal / application migration",
            "Renewal deadline change",
            "Benefit amount / payment mode"
        ],
        "required": true
    },
    {
        "id": "effectiveDate",
        "label": "Notified effective date",
        "type": "date",
        "required": false
    },
    {
        "id": "beneficiaryStatus",
        "label": "Beneficiary status",
        "type": "select",
        "options": [
            "Existing beneficiary",
            "New applicant",
            "Pending renewal",
            "Paused / under review"
        ],
        "required": false
    },
    {
        "id": "notes",
        "label": "Non-sensitive circular / transition notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5163.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5163WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5163.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5163 : AUTHORITIES_5163.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5163(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5163(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5163.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5163.map((group) =>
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
