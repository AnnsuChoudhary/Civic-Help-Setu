import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5160 = [
  {
    "level": "Institution",
    "body": "Admissions / Accounts Office & Student Grievance Redressal Committee (SGRC)",
    "role": "Written withdrawal acknowledgement, fee-refund calculation, and internal review."
  },
  {
    "level": "University",
    "body": "Registrar / University Ombudsperson",
    "role": "Escalation when affiliated college misses refund timeline or withholds documents."
  },
  {
    "level": "Regulator",
    "body": "UGC e-Samadhaan / AICTE Grievance Portal",
    "role": "Statutory refund-policy compliance and institutional grievance escalation."
  },
  {
    "level": "Scholarships",
    "body": "National Scholarship Portal (NSP) / State Scholarship Dept.",
    "role": "Clarifying disbursement holds, recovery notices, or clawback rules."
  }
];

export const CHECKLIST_GROUPS_5160 = [
  {
    "heading": "Withdrawal & fee-refund proof",
    "items": [
      "Keep dated proof of seat withdrawal request submitted through official portal/email.",
      "Save fee payment receipts and the official prospectus/refund slab published for the session.",
      "Verify statutory refund policy notices from UGC/AICTE applicable to your admission year."
    ]
  },
  {
    "heading": "Original documents & scholarship checks",
    "items": [
      "Request immediate return of original certificates where withholding is prohibited by regulator rules.",
      "Review any scholarship clawback/recovery notice carefully against published scheme terms.",
      "Never share bank passwords, OTPs, or full card details during refund follow-up."
    ]
  },
  {
    "heading": "Escalation readiness",
    "items": [
      "Escalate first in writing to the institution SGRC and University Ombudsperson.",
      "File on UGC e-Samadhaan or relevant regulator portal with acknowledgement reference numbers."
    ]
  }
];

export const FRESHNESS_STATUSES_5160 = ["active","stale","conflicting","unverified"];

export function buildPreparationSummary_5160(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC HIGHER EDUCATION FEE REFUND, SCHOLARSHIP CLAWBACK AND INSTITUTION GRIEVANCE NAVIGATOR',
    'Issue: #5160 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5160.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5160.forEach((group) => {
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

export function validateWorkflowValues_5160(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5160,
  id: 'higher-education-fee-refund-grievance-navigator',
  title: 'Public Higher Education Fee Refund, Scholarship Clawback and Institution Grievance Navigator',
  category: 'Education & Grievance',
  summary: 'Help students navigate university/college fee-refund rules, withdrawal deadlines, scholarship clawback disputes, and official grievance escalation portals.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5160.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5160,
  checklistGroups: CHECKLIST_GROUPS_5160,
  resources: [
    {"name":"University Grants Commission (UGC)","jurisdiction":"India (Central)","url":"https://www.ugc.gov.in/"},
    {"name":"UGC e-Samadhaan Grievance Portal","jurisdiction":"India (Central)","url":"https://samadhaan.ugc.ac.in/"}
  ],
  workflow: {
    title: 'Public Higher Education Fee Refund, Scholarship Clawback and Institution Grievance Navigator planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "issueType",
        "label": "Primary issue",
        "type": "select",
        "options": [
            "Admission fee refund delay",
            "Partial / disputed deduction",
            "Withheld original documents",
            "Scholarship clawback / recovery notice",
            "Hostel / caution deposit refund"
        ],
        "required": true
    },
    {
        "id": "regulator",
        "label": "Applicable regulator",
        "type": "select",
        "options": [
            "UGC (University / College)",
            "AICTE (Technical / Management)",
            "NMC / Health council",
            "Other / unsure"
        ],
        "required": true
    },
    {
        "id": "withdrawalDate",
        "label": "Withdrawal / request date",
        "type": "date",
        "required": false
    },
    {
        "id": "escalationStage",
        "label": "Current escalation level",
        "type": "select",
        "options": [
            "Admissions / Accounts Office",
            "SGRC / Ombudsperson",
            "UGC e-Samadhaan / Regulator",
            "Not yet escalated"
        ],
        "required": false
    },
    {
        "id": "summary",
        "label": "Non-sensitive summary of dispute",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5160.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5160WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5160.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5160 : AUTHORITIES_5160.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5160(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5160(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5160.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5160.map((group) =>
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
