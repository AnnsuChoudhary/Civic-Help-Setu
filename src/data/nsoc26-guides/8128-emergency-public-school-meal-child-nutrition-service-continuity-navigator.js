export default {
  id: '8128-emergency-public-school-meal-child-nutrition-service-continuity-navigator',
  title: '[NSOC26][level3][feature] Emergency public school meal and child nutrition service continuity navigator',
  summary: 'Guide families to official school-meal and child-nutrition continuity notices during school closures, disasters or local disruptions. Distinguish published alternative distribution arrangements from unverified messages without collecting child-level information.',
  focus: 'Includes a dedicated outage / continuity enquiry, official source register, freshness labels, authority routing, privacy-first fields, readiness checklist and session-only exports.',
  jurisdictionNote: 'Telecom operators, education departments and welfare authorities have different complaint and service responsibilities. Confirm the correct operator or public authority from its official website; no live local outage status is supplied.',
  pageComponent: 'EmergencyCivicResponseWorkspace',
  workspaceConfig: {
  "issueId": 8128,
  "displayTitle": "Emergency public school meal and child nutrition service continuity navigator",
  "description": "Guide families to official school-meal and child-nutrition continuity notices during school closures, disasters or local disruptions. Distinguish published alternative distribution arrangements from unverified messages without collecting child-level information.",
  "safetyNotice": "Do not enter children's names, school IDs, attendance, photographs, health conditions, dietary records or family identity details. This guide does not confirm a meal distribution point or guarantee food availability. Follow the latest education or child-welfare department notice.",
  "reportHeading": "School meal / child nutrition continuity enquiry",
  "reportFields": [
    {
      "name": "area",
      "label": "District / block / school locality (no child details)",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "serviceType",
      "label": "Service pathway",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "School meal programme",
        "Anganwadi / child nutrition service",
        "Alternative distribution arrangement",
        "School closure continuity notice",
        "Other / not sure"
      ]
    },
    {
      "name": "disruptionType",
      "label": "Continuity concern",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "No alternative arrangement notice found",
        "Published schedule appears outdated",
        "Distribution point unclear",
        "Notice conflicts with another official update",
        "Accessibility or language support unclear",
        "Other / uncertain"
      ]
    },
    {
      "name": "observedDate",
      "label": "Date of notice / enquiry",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "description",
      "label": "Non-identifying service question",
      "type": "textarea",
      "required": true,
      "maxLength": 240
    },
    {
      "name": "noticeReference",
      "label": "Published school / district notice reference (optional)",
      "type": "text",
      "required": false,
      "maxLength": 100
    }
  ],
  "noticeFields": [
    {
      "name": "title",
      "label": "Official meal continuity notice title",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "area",
      "label": "District / locality covered",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "authority",
      "label": "Issuing education / child-welfare authority",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "sourceUrl",
      "label": "Official notice URL",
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
      "label": "Notice state",
      "type": "select",
      "required": true,
      "maxLength": 40,
      "options": [
        "active",
        "revised",
        "withdrawn",
        "superseded",
        "unknown"
      ]
    }
  ],
  "safetySteps": [
    "Use current district or department notices for alternative meal arrangements; do not rely on forwarded messages.",
    "Do not publish child identities, school IDs, attendance or health / nutrition records.",
    "Do not assume a distribution point or meal schedule is operating without an authority notice.",
    "For an immediate child-protection or medical concern, use the appropriate official service directly."
  ],
  "authorityRoutes": [
    {
      "role": "District education department",
      "when": "The concern relates to school closure, school meal continuity or an education department notice.",
      "confirm": "The district education office, current circular and school-level public communication process."
    },
    {
      "role": "State / UT education department",
      "when": "A State-level school meal or closure policy governs the continuity arrangement.",
      "confirm": "The latest government order and any later revision or district implementation notice."
    },
    {
      "role": "Women and Child Development / ICDS authority",
      "when": "The service relates to Anganwadi or supplementary child nutrition services.",
      "confirm": "The district programme office, current service coverage and officially published alternative arrangements."
    },
    {
      "role": "District administration",
      "when": "The disruption is part of an emergency relief or disaster response.",
      "confirm": "The district order and designated coordination office for essential services."
    }
  ],
  "checklistGroups": [
    {
      "id": "notice",
      "title": "Find the current official notice",
      "items": [
        "Locate the notice on the education or child-welfare department website.",
        "Record the issuing authority, publication date and covered district / block.",
        "Check whether a later circular supersedes the earlier notice.",
        "Do not infer distribution time or location if it is not published."
      ]
    },
    {
      "id": "service",
      "title": "Separate school meal and child nutrition routes",
      "items": [
        "Confirm whether the service is a school meal or Anganwadi nutrition programme.",
        "Check which department owns the specific continuity arrangement.",
        "Do not assume one programme's notice applies to another."
      ]
    },
    {
      "id": "privacy",
      "title": "Protect children and families",
      "items": [
        "Do not enter names, school IDs, attendance or health details.",
        "Avoid sharing photographs or individual nutrition records.",
        "Use general service questions only."
      ]
    },
    {
      "id": "followup",
      "title": "Ask the responsible authority",
      "items": [
        "Use the published district or programme grievance channel.",
        "Ask how alternative arrangements are communicated during the disruption.",
        "Keep any acknowledgement privately; this page does not create a case number."
      ]
    }
  ],
  "scenarios": [
    {
      "title": "Two school notices conflict",
      "guidance": "Compare issuing authority, publication date, covered schools and whether a later circular explicitly supersedes the earlier one. Ask the district education office to confirm."
    },
    {
      "title": "No district alternative arrangement is published",
      "guidance": "Show the status as unavailable or unknown and ask the district authority for current instructions. Do not invent a meal schedule or distribution location."
    },
    {
      "title": "A parent shares a child's health or identity record",
      "guidance": "Do not include the material in this public preparation workspace. Use a confidential official channel if the department requires individual information."
    }
  ],
  "officialStartingPoints": [
    {
      "label": "Ministry of Education",
      "url": "https://education.gov.in/",
      "note": "Official national education policy and department starting point; State and district implementation must be confirmed."
    },
    {
      "label": "Ministry of Women and Child Development",
      "url": "https://wcd.gov.in/",
      "note": "Official child-welfare and nutrition programme starting point."
    }
  ],
  "exportName": "school-meal-continuity-enquiry",
  "liveFeedConnected": false,
  "initialNotices": []
},
  checklist: [], steps: [], scenarios: [], sourceHints: [],
};
