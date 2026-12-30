export default {
  id: '8116-public-gas-cylinder-supply-disruption-emergency-complaint-routing-guide',
  title: '[NSOC26][level3][feature] Public gas cylinder supply disruption and emergency complaint routing guide',
  summary: 'Help residents distinguish routine LPG booking or delivery problems from suspected leaks or immediate danger, verify distributor information and follow official consumer complaint escalation.',
  focus: 'Includes an issue-specific information / complaint preparation workflow, official source register, freshness labels, authority routing, safety checklist and session-only exports.',
  jurisdictionNote: 'Confirm the responsible oil marketing company, authorised distributor, State / district authority or Ministry process from a current official source. No live fuel or LPG availability is supplied.',
  pageComponent: 'EmergencyCivicResponseWorkspace',
  workspaceConfig: {
  "issueId": 8116,
  "displayTitle": "Public gas cylinder supply disruption and emergency complaint routing guide",
  "description": "Help residents distinguish routine LPG booking or delivery problems from suspected leaks or immediate danger, verify distributor information and follow official consumer complaint escalation.",
  "safetyNotice": "If a gas leak is suspected, move away to a safe location, avoid flames and do not operate electrical switches near the suspected leak; contact the authorised LPG emergency service or emergency responders from a safe location. Do not attempt repairs. Never enter OTPs, passwords, consumer IDs or payment credentials here.",
  "reportHeading": "LPG booking / delivery / safety enquiry",
  "reportFields": [
    {
      "name": "area",
      "label": "Approximate locality / district",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "provider",
      "label": "LPG provider (if known)",
      "type": "text",
      "required": false,
      "maxLength": 120
    },
    {
      "name": "issueType",
      "label": "Choose the concern type",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "Routine booking issue",
        "Delivery delayed / not received",
        "Distributor identity or mapping unclear",
        "Consumer complaint escalation",
        "Suspected gas leak / immediate danger",
        "Other / uncertain"
      ]
    },
    {
      "name": "observedDate",
      "label": "Date observed",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "description",
      "label": "Non-sensitive description (no consumer ID, OTP or address)",
      "type": "textarea",
      "required": true,
      "maxLength": 240
    },
    {
      "name": "publicNoticeRef",
      "label": "Official notice / complaint process reference (optional)",
      "type": "text",
      "required": false,
      "maxLength": 100
    }
  ],
  "noticeFields": [
    {
      "name": "title",
      "label": "Official LPG supply / safety notice title",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "area",
      "label": "District / service coverage",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "authority",
      "label": "Issuing oil marketing company / authority",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "sourceUrl",
      "label": "Official provider / notice URL",
      "type": "url",
      "required": true,
      "maxLength": 500
    },
    {
      "name": "verifiedAt",
      "label": "Last checked date",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "status",
      "label": "Published notice state",
      "type": "select",
      "required": true,
      "maxLength": 40,
      "options": [
        "active",
        "corrected",
        "withdrawn",
        "restored",
        "unknown"
      ]
    }
  ],
  "safetySteps": [
    "For a suspected leak, move to a safe location, avoid flames and do not operate electrical switches near the suspected leak.",
    "Contact the authorised LPG emergency service or emergency responders from a safe location.",
    "Do not attempt repairs, disconnect equipment or test for leaks yourself.",
    "For routine booking / delivery issues, use the provider's official consumer portal and published escalation process."
  ],
  "authorityRoutes": [
    {
      "role": "Authorised LPG distributor / provider",
      "when": "The issue concerns booking, delivery, distributor mapping or consumer service.",
      "confirm": "The provider's official distributor directory and published consumer complaint route."
    },
    {
      "role": "Oil marketing company grievance channel",
      "when": "A routine complaint has not been resolved by the distributor.",
      "confirm": "The provider's current first-level and escalation process and complaint acknowledgement."
    },
    {
      "role": "LPG emergency response service",
      "when": "A suspected leak or immediate safety concern exists.",
      "confirm": "Use the provider's published emergency route from a safe location; do not use this page for emergency dispatch."
    },
    {
      "role": "Ministry of Petroleum and Natural Gas / public grievance route",
      "when": "The issue falls within the Ministry's published consumer or policy grievance scope.",
      "confirm": "The current ministry process and jurisdiction; do not assume it replaces provider emergency response."
    }
  ],
  "checklistGroups": [
    {
      "id": "classify",
      "title": "Classify routine versus urgent concerns",
      "items": [
        "Separate booking / delivery delays from suspected leaks or immediate danger.",
        "For suspected leaks, move to safety and contact the authorised emergency route directly.",
        "Do not use a routine grievance form for an immediate emergency."
      ]
    },
    {
      "id": "provider",
      "title": "Verify the distributor and provider",
      "items": [
        "Use the oil marketing company's official distributor directory.",
        "Check the locality mapping and provider notice date.",
        "Do not trust an unsolicited caller or forwarded distributor number."
      ]
    },
    {
      "id": "privacy",
      "title": "Protect consumer credentials",
      "items": [
        "Do not enter consumer IDs, full addresses, phone numbers or payment details.",
        "Never share OTPs, passwords or account PINs.",
        "Keep complaint references privately after using the provider's official channel."
      ]
    },
    {
      "id": "escalation",
      "title": "Escalate routine complaints",
      "items": [
        "Use the distributor's published consumer complaint process.",
        "Retain the provider acknowledgement privately.",
        "Follow the oil marketing company's published escalation route if unresolved."
      ]
    }
  ],
  "scenarios": [
    {
      "title": "A suspected leak is reported",
      "guidance": "Do not attempt to inspect or repair the cylinder or connection. Move away, avoid flames and nearby electrical switches, and contact the authorised emergency service from a safe location."
    },
    {
      "title": "A delivery delay is mistaken for an emergency",
      "guidance": "Use the provider's routine booking / delivery complaint route unless there is a separate immediate safety concern."
    },
    {
      "title": "A caller requests an OTP to expedite delivery",
      "guidance": "Do not share the OTP or credentials. Verify the caller using the provider's official website or customer channel."
    }
  ],
  "officialStartingPoints": [
    {
      "label": "Ministry of Petroleum and Natural Gas",
      "url": "https://mopng.gov.in/",
      "note": "Official policy and consumer information; provider-specific emergency routes must be checked directly."
    },
    {
      "label": "National Government Services Portal",
      "url": "https://services.india.gov.in/",
      "note": "Discover official public service and grievance channels."
    }
  ],
  "exportName": "lpg-supply-consumer-enquiry",
  "liveFeedConnected": false,
  "initialNotices": []
},
  checklist: [], steps: [], scenarios: [], sourceHints: [],
};
