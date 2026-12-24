import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5161 = [
  {
    "level": "Harbour / Local",
    "body": "Fisheries Cooperative / Harbour Master",
    "role": "Boat token verification, safety gear checks, and local closure announcements."
  },
  {
    "level": "District",
    "body": "Assistant Director of Fisheries / District Collector",
    "role": "Permit renewals, seasonal ban relief enrollment, and weather-stoppage advisories."
  },
  {
    "level": "State",
    "body": "State Fisheries Department & Marine Police",
    "role": "Official uniform fishing-ban dates, coastal zone rules, and vessel registration."
  },
  {
    "level": "National",
    "body": "Department of Fisheries / IMD / Indian Coast Guard",
    "role": "Cyclone warnings, national PMMSY schemes, and maritime safety advisories."
  }
];

export const CHECKLIST_GROUPS_5161 = [
  {
    "heading": "Permit & vessel compliance",
    "items": [
      "Check fishing licence/vessel registration validity and renewal lead time.",
      "Confirm required safety equipment (life jackets, communication gear, vessel markings).",
      "Verify coastal zone restrictions and protected marine area boundaries."
    ]
  },
  {
    "heading": "Seasonal closure & weather notices",
    "items": [
      "Verify official state uniform fishing-ban start and end dates.",
      "Check IMD cyclone/rough-sea advisories before every departure.",
      "Follow harbour closure instructions immediately during severe weather."
    ]
  },
  {
    "heading": "Livelihood relief preparation",
    "items": [
      "Check enrollment windows for seasonal ban saving-cum-relief schemes.",
      "Maintain non-sensitive records of cooperative membership and permit renewal receipts."
    ]
  }
];

export const FRESHNESS_STATUSES_5161 = ["active","expired","stale","unverified"];

export function buildPreparationSummary_5161(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC COASTAL LIVELIHOOD PERMIT, SEASONAL CLOSURE AND RELIEF NOTICE COORDINATION PORTAL',
    'Issue: #5161 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5161.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5161.forEach((group) => {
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

export function validateWorkflowValues_5161(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5161,
  id: 'coastal-livelihood-permit-relief-portal',
  title: 'Public Coastal Livelihood Permit, Seasonal Closure and Relief Notice Coordination Portal',
  category: 'Coastal & Livelihoods',
  summary: 'Coordinate fishing/coastal livelihood permits, seasonal ban/closure notices, weather advisories, and livelihood relief scheme preparation steps.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5161.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5161,
  checklistGroups: CHECKLIST_GROUPS_5161,
  resources: [
    {"name":"Department of Fisheries (Government of India)","jurisdiction":"India (Central)","url":"https://dof.gov.in/"},
    {"name":"India Meteorological Department (IMD)","jurisdiction":"India (Central)","url":"https://mausam.imd.gov.in/"}
  ],
  workflow: {
    title: 'Public Coastal Livelihood Permit, Seasonal Closure and Relief Notice Coordination Portal planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "coastalState",
        "label": "Coastal State / UT",
        "type": "text",
        "required": true
    },
    {
        "id": "activityType",
        "label": "Livelihood activity",
        "type": "select",
        "options": [
            "Artisanal / traditional fishing",
            "Mechanised / motorised vessel",
            "Aquaculture / coastal farming",
            "Harbour / post-harvest worker",
            "Other"
        ],
        "required": true
    },
    {
        "id": "topic",
        "label": "Planning focus",
        "type": "select",
        "options": [
            "Permit / vessel renewal",
            "Seasonal fishing ban dates",
            "Weather / safety advisory",
            "Ban-period livelihood relief"
        ],
        "required": true
    },
    {
        "id": "notes",
        "label": "Non-sensitive planning notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5161.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5161WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5161.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5161 : AUTHORITIES_5161.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5161(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5161(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5161.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5161.map((group) =>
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
