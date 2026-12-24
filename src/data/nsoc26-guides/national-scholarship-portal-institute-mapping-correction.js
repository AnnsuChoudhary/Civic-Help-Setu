export default {
  "id": "4834",
  "title": "Student National Scholarship Portal Institute Mapping Correction Guide",
  "summary": "Resolve institute-search, mapping and verification mismatches on the National Scholarship Portal by identifying the responsible institute and nodal-officer route.",
  "focus": "Institute mapping and scholarship verification are handled by portal administrators and designated nodal officers. A correction request does not guarantee approval or scholarship selection.",
  "jurisdictionNote": "Institute registration, identifiers, scheme eligibility and verification stages vary by institution type, State/UT and scholarship scheme.",
  "steps": [
    {
      "title": "Identify the scheme and academic year",
      "detail": "Check the scheme name, application cycle, institution type and current application status."
    },
    {
      "title": "Confirm the institution identity",
      "detail": "Match the legal name, campus, address and applicable AISHE, UDISE or other identifier."
    },
    {
      "title": "Check portal mapping and verification",
      "detail": "Determine whether the institute is absent, listed under another name, inactive or not mapped to the scheme."
    },
    {
      "title": "Contact the Institute Nodal Officer",
      "detail": "Ask the institution to confirm portal registration and whether it can initiate a mapping correction."
    },
    {
      "title": "Escalate through the scheme's nodal route",
      "detail": "Use the State Nodal Officer or Ministry contact listed for the scheme."
    },
    {
      "title": "Recheck the portal after confirmation",
      "detail": "Record the response and verify the application is linked to the correct institute."
    }
  ],
  "checklist": [
    {
      "id": "scheme",
      "label": "Record scheme name and academic year",
      "detail": "Do not use another scheme's mapping instructions."
    },
    {
      "id": "identity",
      "label": "Verify official institution name and identifier",
      "detail": "Use a government registry or institutional source."
    },
    {
      "id": "status",
      "label": "Save the portal error or institute-search message",
      "detail": "Hide application numbers in shared screenshots."
    },
    {
      "id": "nodal",
      "label": "Find the current Institute Nodal Officer contact",
      "detail": "Verify details through the institution or portal."
    },
    {
      "id": "request",
      "label": "Ask for written mapping-correction instructions",
      "detail": "Never share login credentials or OTPs."
    },
    {
      "id": "verify",
      "label": "Check portal status after the response",
      "detail": "An acknowledgement is not proof of correction."
    }
  ],
  "scenarios": [
    {
      "title": "Institute is missing from search",
      "response": "Ask the nodal officer to confirm registration and scheme-year activation."
    },
    {
      "title": "Similar institute names appear",
      "response": "Compare campus, address and official identifier with the nodal officer."
    },
    {
      "title": "Application is held at institute verification",
      "response": "Ask which field or document is pending and follow the scheme-specific route."
    }
  ],
  "sourceHints": [
    "National Scholarship Portal: https://scholarships.gov.in/",
    "AISHE: https://aishe.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/"
  ],
  "workflow": {
    "heading": "NSP institute mapping correction planner",
    "description": "Prepare a focused request for the Institute Nodal Officer.",
    "fields": [
      {
        "name": "scheme",
        "label": "Scholarship scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "year",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "institution",
        "label": "Official institution name and campus",
        "type": "text",
        "required": true
      },
      {
        "name": "identifier",
        "label": "AISHE / UDISE / other code",
        "type": "text",
        "required": false
      },
      {
        "name": "problem",
        "label": "Mapping issue",
        "type": "select",
        "required": true,
        "options": [
          "Institution not listed",
          "Duplicate listing",
          "Incorrect name or campus",
          "Inactive status",
          "Wrong institute linked"
        ]
      },
      {
        "name": "url",
        "label": "Official NSP or scheme URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Confirm institution identity and identifier from an official source.",
      "Contact the Institute Nodal Officer and request correction instructions for the relevant scheme year.",
      "Use the State Nodal Officer or Ministry escalation route if unresolved.",
      "Recheck the portal after written confirmation; do not assume scholarship approval."
    ]
  }
};
