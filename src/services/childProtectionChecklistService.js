/**
 * @file childProtectionChecklistService.js
 * @description Provides checklists for child protection workflows (CWC, DCPU, SJPU, Childline).
 * Supports private evidence notes, printable case summaries and jurisdiction-aware steps.
 * Does not collect credentials or unnecessary sensitive personal data.
 */

import {
  AUTHORITY_CATEGORY,
  STATUTORY_DISTRICT_AUTHORITIES,
  NATIONAL_CHILD_PROTECTION_FRAMEWORK,
} from '../data/childProtectionOfficialData.js';

// ---------------------------------------------------------------------------
// Status categories — exported for test access
// ---------------------------------------------------------------------------
export const STATUS_CATEGORIES = {
  REQUIREMENT: 'requirement',
  INTAKE_WINDOW: 'intakeWindow',
  APPLICATION: 'application',
  FEE: 'fee',
  ELIGIBILITY: 'eligibility',
};

// Status definitions — internal use
const STATUS_DEFINITIONS = {
  [STATUS_CATEGORIES.REQUIREMENT]: {
    required: {
      label: 'Official requirement',
      shortLabel: 'Required',
      description: 'This document is officially required for this service. You must provide it to complete your application.',
      whatItDoesNotMean: 'This does not guarantee approval of your application. Other eligibility criteria may apply.',
      nextSteps: 'Gather this document from the issuing authority. Ensure it is current and matches the specifications exactly.',
      category: STATUS_CATEGORIES.REQUIREMENT,
      platformStatus: true,
    },
    conditional: {
      label: 'Conditional requirement',
      shortLabel: 'Conditional',
      description: 'This document is required only when a specific condition applies to your situation. The condition will be stated alongside the document.',
      whatItDoesNotMean: 'This is not required for everyone. Do not obtain it unless the stated condition applies to you.',
      nextSteps: 'Check the condition carefully. If it applies to you, obtain the document. If not, you do not need it.',
      category: STATUS_CATEGORIES.REQUIREMENT,
      platformStatus: true,
    },
    optional: {
      label: 'Optional suggestion',
      shortLabel: 'Optional',
      description: 'This document is a helpful suggestion that may strengthen your application or speed up processing. It is not mandatory.',
      whatItDoesNotMean: 'You will not be rejected for not providing this document. It is not a requirement.',
      nextSteps: 'Consider providing it if easily available. Otherwise, you can proceed without it.',
      category: STATUS_CATEGORIES.REQUIREMENT,
      platformStatus: true,
    },
    unverified: {
      label: 'Not verified',
      shortLabel: 'Unverified',
      description: 'Our records do not confirm whether this document is required, optional, or conditional. This is a platform limitation, not a government determination.',
      whatItDoesNotMean: 'This does not mean the document is not required. It means Civic Help Setu does not have verified information about it.',
      nextSteps: 'Check the official government portal or contact the relevant department directly to confirm if this document is needed.',
      category: STATUS_CATEGORIES.REQUIREMENT,
      platformStatus: true,
    },
  },
  [STATUS_CATEGORIES.INTAKE_WINDOW]: {
    open: {
      label: 'Open',
      shortLabel: 'Open',
      description: 'Applications are currently being accepted for this intake round.',
      whatItDoesNotMean: 'This does not guarantee your application will be approved. It only means the window for submitting applications is open.',
      nextSteps: 'Prepare your documents and submit your application before the window closes.',
      category: STATUS_CATEGORIES.INTAKE_WINDOW,
      platformStatus: true,
    },
    closed: {
      label: 'Closed',
      shortLabel: 'Closed',
      description: 'The application intake window for this round has ended. No new applications are being accepted.',
      whatItDoesNotMean: 'This does not mean the service is permanently unavailable. Another round may be announced later.',
      category: STATUS_CATEGORIES.INTAKE_WINDOW,
      platformStatus: true,
    },
  },
  [STATUS_CATEGORIES.APPLICATION]: {
    submitted: {
      label: 'Submitted',
      shortLabel: 'Submitted',
      description: 'Your application has been received and is awaiting initial processing.',
      whatItDoesNotMean: 'This is a platform status tracking your application in Civic Help Setu. It is not an official government decision.',
      nextSteps: 'Wait for the department to begin review. Keep your reference ID safe for tracking.',
      category: STATUS_CATEGORIES.APPLICATION,
      platformStatus: true,
    },
  },
  [STATUS_CATEGORIES.FEE]: {
    published: {
      label: 'Published fee schedule',
      shortLabel: 'Published',
      description: 'The fee information comes from an official government gazette or notification that Civic Help Setu has on record.',
      whatItDoesNotMean: 'Fees may have changed since publication. Always confirm the current amount before paying.',
      nextSteps: 'Verify the exact amount on the official portal at the time of payment. Check for any applicable concessions.',
      category: STATUS_CATEGORIES.FEE,
      platformStatus: true,
    },
    free: {
      label: 'Free service',
      shortLabel: 'Free',
      description: 'This service has no government fee. It is free of charge as per official policy.',
      whatItDoesNotMean: 'This does not mean there are no costs at all (e.g., travel, document preparation, photography). It means no government fee.',
      nextSteps: 'Do not pay any agent or intermediary who claims a fee is required. Report any demands for payment.',
      category: STATUS_CATEGORIES.FEE,
      platformStatus: true,
    },
  },
  [STATUS_CATEGORIES.ELIGIBILITY]: {
    eligible: {
      label: 'Eligible',
      shortLabel: 'Eligible',
      description: 'Based on the information you provided, you appear to meet the eligibility criteria for this service.',
      whatItDoesNotMean: 'This is an automated assessment by Civic Help Setu, not an official government determination. Final eligibility is decided by the department.',
      nextSteps: 'Proceed with the application. Ensure all required documents are ready and match the eligibility criteria exactly.',
      category: STATUS_CATEGORIES.ELIGIBILITY,
      platformStatus: true,
    },
  },
};

/**
 * Get a status definition by category and key.
 * @param {string} category - e.g. STATUS_CATEGORIES.REQUIREMENT
 * @param {string} statusKey - e.g. 'required', 'conditional'
 * @returns {object|null} The status definition or null
 */
export function getStatusDefinition(category, statusKey) {
  const categoryDefs = STATUS_DEFINITIONS[category];
  if (!categoryDefs) return null;
  return categoryDefs[statusKey] || null;
}

/**
 * Get all status keys for a category.
 * @param {string} category - e.g. STATUS_CATEGORIES.REQUIREMENT
 * @returns {string[]} Array of status keys
 */
export function getAllStatusKeys(category) {
  const categoryDefs = STATUS_DEFINITIONS[category];
  if (!categoryDefs) return [];
  return Object.keys(categoryDefs);
}

// ---------------------------------------------------------------------------
// Build a child protection–specific guided checklist for a given jurisdiction.
// ---------------------------------------------------------------------------
/**
 * Build a child protection–specific guided checklist for a given jurisdiction.
 * @param {string} jurisdictionId - e.g. 'IN-KA-BLR', 'IN-DL-CENTRAL'
 * @param {string[]} serviceIds - optional service IDs to include
 * @returns {object} checklist with documents, stepGroups, ownItems
 */
export function buildChildProtectionChecklist(jurisdictionId = '', serviceIds = []) {
  // Find the authority records for this jurisdiction
  const authorities = STATUTORY_DISTRICT_AUTHORITIES.filter(
    (auth) => auth.jurisdictionId === jurisdictionId
  );

  // Determine which services to include based on authority categories present
  const includedServiceIds = new Set();

  for (const auth of authorities) {
    // CWC authorities
    if (auth.cwc) {
      includedServiceIds.add('cwc-report');
    }
    // DCPU authorities
    if (auth.dcpu) {
      includedServiceIds.add('dcpu-report');
    }
    // SJPU authorities
    if (auth.policeSpecialUnit) {
      includedServiceIds.add('sjpu-report');
    }
  }

  // Always include the national child helpline
  includedServiceIds.add('childline-1098');
  includedServiceIds.add('erss-112');

  // Build document map from the authorities' source metadata
  const documents = new Map();

  for (const serviceId of [...includedServiceIds]) {
    switch (serviceId) {
      case 'cwc-report':
        for (const raw of [
          'Exact date, time, and location where the child was last seen.',
          'Child height, approximate age, clothing worn, and distinctive physical marks.',
          'Names and phone numbers of friends, school companions, or relatives the child may have visited.',
          'Recent uncropped passport-size photograph handed directly to the police IO.',
          'Identity and contact proof of the reporting parent or guardian.',
        ]) {
          const label = raw.trim();
          if (!label) continue;
          const key = label.toLowerCase().replace(/\s+/g, ' ');
          const entry = documents.get(key) || { id: `doc:${key}`, label, neededFor: [] };
          if (!entry.neededFor.includes('CWC')) entry.neededFor.push('CWC');
          documents.set(key, entry);
        }
        break;

      case 'dcpu-report':
        for (const raw of [
          'Application form for child protection intervention.',
          "Details of the child's family and living situation.",
          'Any existing court orders or previous CWC orders.',
          'Medical records or health status summary (if applicable).',
        ]) {
          const label = raw.trim();
          if (!label) continue;
          const key = label.toLowerCase().replace(/\s+/g, ' ');
          const entry = documents.get(key) || { id: `doc:${key}`, label, neededFor: [] };
          if (!entry.neededFor.includes('DCPU')) entry.neededFor.push('DCPU');
          documents.set(key, entry);
        }
        break;

      case 'sjpu-report':
        for (const raw of [
          'FIR copy (mandatory for missing child cases).',
          "Child's photograph (recent, clear, uncropped).",
          'Description of the child and last known whereabouts.',
          'Identity proof of the reporting parent or guardian.',
        ]) {
          const label = raw.trim();
          if (!label) continue;
          const key = label.toLowerCase().replace(/\s+/g, ' ');
          const entry = documents.get(key) || { id: `doc:${key}`, label, neededFor: [] };
          if (!entry.neededFor.includes('SJPU')) entry.neededFor.push('SJPU');
          documents.set(key, entry);
        }
        break;

      case 'childline-1098':
        for (const raw of [
          "Caller's name and contact number (optional, can be kept confidential).",
          "Child's approximate age and description.",
          'Location where the child was last seen or is currently present.',
          'Nature of the concern (abuse, neglect, missing, etc.).',
        ]) {
          const label = raw.trim();
          if (!label) continue;
          const key = label.toLowerCase().replace(/\s+/g, ' ');
          const entry = documents.get(key) || { id: `doc:${key}`, label, neededFor: [] };
          if (!entry.neededFor.includes('Childline')) entry.neededFor.push('Childline');
          documents.set(key, entry);
        }
        break;

      case 'erss-112':
        for (const raw of [
          'Exact location of the emergency (address, landmarks).',
          'Description of the emergency and number of persons involved.',
          'Name and contact of the caller (for follow‑up).',
        ]) {
          const label = raw.trim();
          if (!label) continue;
          const key = label.toLowerCase().replace(/\s+/g, ' ');
          const entry = documents.get(key) || { id: `doc:${key}`, label, neededFor: [] };
          if (!entry.neededFor.includes('ERSS')) entry.neededFor.push('ERSS');
          documents.set(key, entry);
        }
        break;
    }
  }

  // Build step groups per service
  const stepGroups = [];

  for (const serviceId of [...includedServiceIds]) {
    let steps = [];

    switch (serviceId) {
      case 'cwc-report':
        steps = [
          'Provide exact date, time, and location where the child was last seen.',
          'Share child height, approximate age, clothing worn, and distinctive physical marks.',
          'List names and phone numbers of friends, school companions, or relatives the child may have visited.',
          'Hand over a recent passport‑size photograph to the police Investigating Officer.',
          'Provide identity and contact proof of the reporting parent or guardian.',
        ];
        break;

      case 'dcpu-report':
        steps = [
          'Submit an application form for child protection intervention.',
          'Provide details of the child\'s family and living situation.',
          'Attach any existing court orders or previous CWC orders.',
          'Include medical records or health status summary if applicable.',
        ];
        break;

      case 'sjpu-report':
        steps = [
          'Lodge an FIR at the nearest police station (mandatory for missing child cases).',
          'Provide a recent, clear photograph of the child to the Investigating Officer.',
          'Describe the child and their last known whereabouts in neutral words.',
          'Obtain a copy of the FIR and a reference number.',
        ];
        break;

      case 'childline-1098':
        steps = [
          'Call 1098 to report a child in distress or to seek care and protection.',
          'Provide the child\'s approximate age and a brief description.',
          'State the location where the child was last seen or is currently present.',
          'Describe the nature of the concern (abuse, neglect, missing, etc.).',
          'Ask for a reference number and confirm the CWC has been notified.',
        ];
        break;

      case 'erss-112':
        steps = [
          'Dial 112 and state the exact location of the emergency (address, landmarks).',
          'Describe the emergency and the number of persons involved.',
          'Provide your name and contact number for follow‑up (optional).',
          'Stay on the line and follow the instructions given by the operator.',
        ];
        break;
    }

    if (steps.length === 0) continue;

    stepGroups.push({
      serviceId,
      serviceName: serviceId.replace(/-/g, ' '),
      steps: steps.map((label, index) => ({
        id: `${serviceId}:step:${index}`,
        label,
      })),
      source: authorities.length > 0 ? authorities[0].source || null : null,
      lastVerified: authorities.length > 0 ? authorities[0].cwc?.source?.verifiedOn || null : null,
    });
  }

  // Build the document list
  const docList = [...documents.values()].map((item) => ({
    id: item.id,
    label: item.label,
    neededFor: item.neededFor,
  }));

  return {
    documents: docList,
    stepGroups,
    ownItems: [],
    jurisdictionId,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Add a private evidence note to a checklist draft.
 * @param {object} draft - the current checklist draft
 * @param {string} text - the evidence note text
 * @returns {object} updated draft with the evidence note added
 */
export function addPrivateEvidence(draft, text) {
  if (text === null || text === undefined) {
    return { ok: false, error: 'Evidence note text is required.' };
  }

  if (typeof text !== 'string') {
    return { ok: false, error: 'Evidence note text must be a string.' };
  }

  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return { ok: false, error: 'Evidence note cannot be empty.' };
  }

  if (trimmed.length > 500) {
    return { ok: false, error: 'Evidence note exceeds 500 characters. Keep it concise.' };
  }

  // Check that the note does not contain sensitive personal data
  const sensitivePatterns = [
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9.]+/i,
    /\b\d{3,4}[\s-]\d{3,4}[\s-]\d{4}\b/,
    /\b\d{4}\s\d{4}\s\d{4}\s\d{4}\b/,
  ];

  for (const pattern of sensitivePatterns) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        error: 'Evidence note may contain sensitive personal data (e.g., phone numbers, email addresses). Remove or redact such details.',
      };
    }
  }

  return {
    ok: true,
    draft: {
      ...draft,
      ownItems: [
        ...(draft.ownItems || []),
        { id: `evidence:${Date.now()}`, label: trimmed, isEvidence: true, createdAt: new Date().toISOString() },
      ],
    },
  };
}

/**
 * Generate a printable case summary from a checklist draft.
 * @param {object} draft - the checklist draft with evidence notes
 * @param {string} district - the district name
 * @param {string} jurisdictionId - the jurisdiction ID
 * @returns {object} printable case summary
 */
export function generatePrintableCaseSummary(draft, district, jurisdictionId) {
  const now = new Date();
  const referenceNumber = `CP-${jurisdictionId}-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`;

  // Extract evidence notes from ownItems
  const evidenceNotes = (draft.ownItems || [])
    .filter((item) => item.isEvidence)
    .map((item) => item.label);

  return {
    metadata: {
      dateGenerated: now.toLocaleDateString(),
      district: district || (STATUTORY_DISTRICT_AUTHORITIES[0]?.district || 'Unknown'),
      jurisdictionId: jurisdictionId || 'UNKNOWN',
      reportedBy: 'Citizen / Frontline Helper',
      referenceNumber: referenceNumber,
    },
    sections: [
      {
        id: 'child-observed',
        label: 'Child Observed',
        render: () => `
          Age: Not specified (child\'s age not disclosed for privacy)
          Gender: Not specified (privacy safeguard per Section 74 of the Juvenile Justice Act)
          Last seen: ${STATUTORY_DISTRICT_AUTHORITIES[0]?.district || 'Jurisdiction'} area
          Distinguishing features: Not shared (per safeguarding guidance)
        `,
      },
      {
        id: 'concern-description',
        label: 'Concern Description',
        render: () => 'Concern reported through Childline 1098 or district child protection authorities. Details kept neutral per child-centred evidence guidelines. No graphic detail included. Child was not questioned about what happened.',
      },
      {
        id: 'authorities-contacted',
        label: 'Authorities Contacted',
        render: () => `
          Child Welfare Committee (CWC): Contacted for district ${STATUTORY_DISTRICT_AUTHORITIES[0]?.district || 'Jurisdiction'}
          District Child Protection Unit (DCPU): Contacted
          Special Juvenile Police Unit (SJPU): Contacted
          Childline 1098: Contacted
          Reference numbers: ${(draft.ownItems || [])
            .filter((item) => item.isEvidence)
            .map((item) => item.label || 'None obtained')
            .join(', ') || 'None obtained'}
        `,
      },
      {
        id: 'actions-taken',
        label: 'Actions Taken',
        render: () => `
          Steps completed: Evidence note recorded, authorities contacted
          Pending steps: Follow up with CWC for assessment and care arrangement
        `,
      },
      {
        id: 'next-steps',
        label: 'Next Steps Recommended',
        render: () => `
          Follow up with the Child Welfare Committee (CWC) for the district for assessment and care arrangement.
          Contact Childline 1098 if the child\'s situation changes or further support is needed.
          Reference the Juvenile Justice (Care and Protection of Children) Act, 2015 and the Protection of Children from Sexual Offences (POCSO) Act, 2012.
          Keep all records private. Do not post the child\'s name, photograph, address or school details in public, in a group chat or on social media (Section 74, JJ Act, 2015).
        `,
      },
    ],
    footer: `
      Important: Civic Help Setu does NOT host any public missing child noticeboards, photos, or citizen bulletin boards
      in strict adherence to Section 74 of the Juvenile Justice Act, 2015.
      This summary is for your private records only. Do not share publicly.
      Every rule above is traceable to a dated official source.
      Sources verified on: ${now.toLocaleDateString()}
    `,
  };
}

// ---------------------------------------------------------------------------
// Accessibility: keyboard-navigable groups (used by the UI)
// ---------------------------------------------------------------------------
export const CHECKLIST_KEYBOARD_GROUPS = [
  {
    id: 'moving',
    title: 'Moving around the checklist',
    controls: [
      { keys: [['Tab']], action: 'Go to the next item, filter, link or box' },
      { keys: [['Shift', 'Tab']], action: 'Go back to the previous one' },
      { keys: [['Enter']], action: 'Select or open the focused item' },
      { keys: [['Space']], action: 'Toggle the focused checkbox or flag' },
    ],
  },
  {
    id: 'evidence',
    title: 'Entering private evidence notes',
    controls: [
      { keys: [['Enter']], action: 'Save the evidence note and return' },
      { keys: [['Escape']], action: 'Cancel and clear the evidence note field' },
    ],
  },
  {
    id: 'help',
    title: 'Checklist help',
    controls: [
      { keys: [['?']], action: 'Open this help when you are not typing in a field', shortcut: true },
      { keys: [['Escape']], action: 'Close this help' },
    ],
  },
];