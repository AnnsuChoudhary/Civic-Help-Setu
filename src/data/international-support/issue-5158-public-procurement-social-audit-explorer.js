import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5158 = [
  {
    "level": "Site / Ward",
    "body": "Executing Department / Junior Engineer",
    "role": "Work-site display board, measurement book, and milestone execution."
  },
  {
    "level": "Local Body",
    "body": "Gram Panchayat / Municipal Corporation Social Audit Unit",
    "role": "Public hearings (Jan Sunwai), muster-roll inspection, and local verification."
  },
  {
    "level": "Department",
    "body": "Procurement / Vigilance Cell",
    "role": "Tender compliance, contract deviations, and quality-test report review."
  },
  {
    "level": "Statutory",
    "body": "RTI Public Information Officer (PIO) / State Audit",
    "role": "Certified copies of work orders, payment releases, and formal audit references."
  }
];

export const CHECKLIST_GROUPS_5158 = [
  {
    "heading": "Work order & tender metadata",
    "items": [
      "Record tender ID / work order reference, issuing department, and sanctioned budget.",
      "Check scheduled start date, completion deadline, and any published extension notices.",
      "Verify whether the work-site information board matches the published tender scope."
    ]
  },
  {
    "heading": "Milestone & physical verification",
    "items": [
      "Document visible milestone status using dated, non-personal photographs taken from public areas.",
      "Compare claimed deliverables (road length, drainage, street lights, building) against observable progress.",
      "Flag discrepancies neutrally without alleging fraud or naming private individuals."
    ]
  },
  {
    "heading": "Social audit & RTI follow-up",
    "items": [
      "Prepare a factual social-audit summary citing tender reference and observation date.",
      "Request missing completion certificates or quality-test reports through official RTI channels.",
      "Store all records without personal phone numbers or private identity data."
    ]
  }
];

export const FRESHNESS_STATUSES_5158 = ["active","stale","conflicting","unverified"];

export function buildPreparationSummary_5158(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC PROCUREMENT WORK ORDER, MILESTONE AND CITIZEN SOCIAL AUDIT EVIDENCE EXPLORER',
    'Issue: #5158 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5158.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5158.forEach((group) => {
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

export function validateWorkflowValues_5158(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5158,
  id: 'public-procurement-social-audit-explorer',
  title: 'Public Procurement Work Order, Milestone and Citizen Social Audit Evidence Explorer',
  category: 'Transparency & Audits',
  summary: 'Inspect public work orders, tender milestones, completion deadlines, and prepare structured, privacy-safe citizen social audit evidence packets.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5158.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5158,
  checklistGroups: CHECKLIST_GROUPS_5158,
  resources: [
    {"name":"Central Public Procurement Portal (CPPP)","jurisdiction":"India (Central)","url":"https://eprocure.gov.in/"},
    {"name":"Government e-Marketplace (GeM)","jurisdiction":"India (Central)","url":"https://gem.gov.in/"}
  ],
  workflow: {
    title: 'Public Procurement Work Order, Milestone and Citizen Social Audit Evidence Explorer planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "workOrderRef",
        "label": "Tender / Work order reference",
        "type": "text",
        "required": true
    },
    {
        "id": "department",
        "label": "Issuing department / local body",
        "type": "text",
        "required": true
    },
    {
        "id": "sector",
        "label": "Work category",
        "type": "select",
        "options": [
            "Roads / footpaths",
            "Water / drainage",
            "Street lighting",
            "School / health building",
            "Park / public facility",
            "Other"
        ],
        "required": true
    },
    {
        "id": "milestoneStatus",
        "label": "Observed status",
        "type": "select",
        "options": [
            "Not started",
            "In progress (on track)",
            "Delayed / stalled",
            "Marked complete with gaps",
            "Completed"
        ],
        "required": false
    },
    {
        "id": "auditNotes",
        "label": "Objective, factual observation notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5158.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5158WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5158.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5158 : AUTHORITIES_5158.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5158(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5158(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5158.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5158.map((group) =>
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
