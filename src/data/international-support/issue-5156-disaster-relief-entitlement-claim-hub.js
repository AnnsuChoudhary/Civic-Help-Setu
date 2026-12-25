import { createElement as h, useMemo, useState } from 'react';

export const AUTHORITIES_5156 = [
  {
    "level": "Local",
    "body": "Village / Ward Officer / Patwari / Municipal Ward Office",
    "role": "Initial spot inspection, panchnama/damage memo, and temporary shelter registration."
  },
  {
    "level": "District",
    "body": "District Magistrate / District Collector / DDMA",
    "role": "Official disaster notification, ex-gratia/relief sanction, and claim verification."
  },
  {
    "level": "State",
    "body": "State Disaster Management Authority (SDMA) / Revenue Department",
    "role": "State relief norms, SDRF assistance rules, and grievance appeals."
  },
  {
    "level": "Sectoral",
    "body": "Crop/Property Insurer & Agriculture Department",
    "role": "PMFBY/insurance claim intimation deadlines and separate loss surveys."
  }
];

export const CHECKLIST_GROUPS_5156 = [
  {
    "heading": "Immediate safety & notification",
    "items": [
      "Confirm personal safety and follow official evacuation/shelter instructions before documenting damage.",
      "Check whether the affected area is covered by an official disaster notification (flood, cyclone, earthquake, heatwave, etc.).",
      "Record the date and approximate time of the incident and shelter/relief camp token if issued."
    ]
  },
  {
    "heading": "Damage evidence (safety-first)",
    "items": [
      "Capture dated, clear photographs of structural, crop, or livelihood damage only when safe to do so.",
      "Keep an inventory of damaged essential items with approximate replacement descriptions.",
      "Obtain copy/acknowledgement of the official spot-inspection memo (panchnama) where conducted."
    ]
  },
  {
    "heading": "Multi-agency claim coordination",
    "items": [
      "Track separate deadlines for government relief (SDRF/state norms) vs. insurance claims.",
      "Maintain a single non-sensitive folder of acknowledgement receipts and inspection references.",
      "Never pay unofficial intermediaries promising faster relief approval."
    ]
  }
];

export const FRESHNESS_STATUSES_5156 = ["active","stale","conflicting","unverified"];

export function buildPreparationSummary_5156(values, checkedItems = {}) {
  const fields = journey.workflow.fields || [];
  const lines = [
    'PUBLIC DISASTER RELIEF ENTITLEMENT, DAMAGE EVIDENCE AND MULTI-AGENCY CLAIM PREPARATION HUB',
    'Issue: #5156 | Prepared for personal organisation only',
    '',
    'CASE DETAILS',
    ...fields.map((field) => '- ' + field.label + ': ' + (String(values[field.id] || '').trim() || 'Not provided')),
    '',
    'AUTHORITY & ESCALATION PATHWAY',
    ...AUTHORITIES_5156.map((entry) => '- [' + entry.level + '] ' + entry.body + ': ' + entry.role),
    '',
    'CHECKLIST STATUS',
  ];

  CHECKLIST_GROUPS_5156.forEach((group) => {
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

export function validateWorkflowValues_5156(values) {
  const fields = journey.workflow.fields || [];
  return fields
    .filter((field) => field.required && !String(values[field.id] || '').trim())
    .map((field) => field.label);
}

const journey = {
  issue: 5156,
  id: 'disaster-relief-entitlement-claim-hub',
  title: 'Public Disaster Relief Entitlement, Damage Evidence and Multi-Agency Claim Preparation Hub',
  category: 'Emergency & Relief',
  summary: 'Organise disaster relief entitlements, damage evidence checklists, and multi-agency claim preparation steps across district, state, and national portals.',
  lastVerified: '2026-12-24',
  status: 'active',
  tasks: CHECKLIST_GROUPS_5156.flatMap((group) => group.items).slice(0, 8),
  caution: 'Official requirements vary by jurisdiction and change over time. Verify current rules on official portals. No approval, eligibility, or legal outcome is guaranteed.',
  authorities: AUTHORITIES_5156,
  checklistGroups: CHECKLIST_GROUPS_5156,
  resources: [
    {"name":"National Disaster Management Authority (NDMA)","jurisdiction":"India (Central)","url":"https://ndma.gov.in/"},
    {"name":"Ministry of Home Affairs (Disaster Management Division)","jurisdiction":"India (Central)","url":"https://ndmindia.mha.gov.in/"}
  ],
  workflow: {
    title: 'Public Disaster Relief Entitlement, Damage Evidence and Multi-Agency Claim Preparation Hub planner',
    description: 'Complete the non-sensitive fields and track checklist progress to generate a printable preparation record.',
    fields: [
    {
        "id": "disasterType",
        "label": "Disaster / hazard type",
        "type": "select",
        "options": [
            "Flood / waterlogging",
            "Cyclone / storm",
            "Earthquake",
            "Landslide",
            "Fire / industrial hazard",
            "Drought / crop loss",
            "Other"
        ],
        "required": true
    },
    {
        "id": "lossCategory",
        "label": "Primary loss category",
        "type": "select",
        "options": [
            "Housing / shelter damage",
            "Crop / livestock loss",
            "Livelihood / shop / tools",
            "Essential household items",
            "Medical / injury support"
        ],
        "required": true
    },
    {
        "id": "stateDistrict",
        "label": "State / District (general only)",
        "type": "text",
        "required": true
    },
    {
        "id": "notificationStatus",
        "label": "Official disaster notification checked?",
        "type": "select",
        "options": [
            "Yes — notified",
            "Pending confirmation",
            "Not yet checked"
        ],
        "required": false
    },
    {
        "id": "evidenceNotes",
        "label": "Non-sensitive evidence notes",
        "type": "textarea",
        "required": false
    }
],
    documents: CHECKLIST_GROUPS_5156.flatMap((group) => group.items).slice(0, 6),
    actions: [
      'Confirm current deadlines and statutory rules on the linked official portals.',
      'Escalate in order through the authority matrix and save acknowledgement references.',
      'Never enter passwords, OTPs, Aadhaar, passport numbers, or bank details here.'
    ]
  },

  tool: function Issue5156WorkspaceTool() {
    const [values, setValues] = useState({});
    const [checkedItems, setCheckedItems] = useState({});
    const [generated, setGenerated] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [activeLevel, setActiveLevel] = useState('All');

    const fields = journey.workflow.fields || [];
    const totalItems = useMemo(
      () => CHECKLIST_GROUPS_5156.reduce((sum, group) => sum + group.items.length, 0),
      []
    );
    const completedItems = useMemo(
      () => Object.values(checkedItems).filter(Boolean).length,
      [checkedItems]
    );
    const visibleAuthorities = useMemo(
      () => (activeLevel === 'All' ? AUTHORITIES_5156 : AUTHORITIES_5156.filter((entry) => entry.level === activeLevel)),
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
      const missing = validateWorkflowValues_5156(values);
      if (missing.length) {
        setStatusMessage('Please complete required fields: ' + missing.join(', '));
        return;
      }
      setGenerated(buildPreparationSummary_5156(values, checkedItems));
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
          ...['All', ...AUTHORITIES_5156.map((entry) => entry.level)].map((level) =>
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
        ...CHECKLIST_GROUPS_5156.map((group) =>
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
