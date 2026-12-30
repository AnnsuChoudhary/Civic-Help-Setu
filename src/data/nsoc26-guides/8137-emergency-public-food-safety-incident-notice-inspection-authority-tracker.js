export default {
  id: '8137-emergency-public-food-safety-incident-notice-inspection-authority-tracker',
  title: '[NSOC26][level3][feature] Emergency public food safety incident notice and inspection authority tracker',
  summary: 'Track official food-safety incident notices affecting public distribution points, relief kitchens and community facilities. Show issuing authority, affected area, notice date, correction history and the official complaint route without independently declaring food safe or unsafe.',
  focus: 'Includes issue-specific reporting, a local source-backed notice register, duplicate review, freshness labels, authority routing, safety checklists and session-only exports.',
  jurisdictionNote: 'The competent authority depends on the exact locality, employer, facility or service owner. Confirm jurisdiction and the current grievance route from an authority-published source.',
  pageComponent: 'EmergencyCivicResponseWorkspace',
  workspaceConfig: {
  "issueId": 8137,
  "displayTitle": "Emergency public food safety incident notice and inspection authority tracker",
  "description": "Track official food-safety incident notices affecting public distribution points, relief kitchens and community facilities. Show issuing authority, affected area, notice date, correction history and the official complaint route without independently declaring food safe or unsafe.",
  "safetyNotice": "This tracker does not assess food, certify a meal or determine whether a product is safe. Follow current notices from the competent food-safety authority. Do not taste, handle or distribute a suspected contaminated item to test it; use the authority's published reporting process.",
  "reportHeading": "Food-safety notice discrepancy / public concern",
  "reportFields": [
    {
      "name": "area",
      "label": "Affected public area / locality",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "incidentType",
      "label": "Notice or service concern",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "Official contamination notice needs clarification",
        "Relief kitchen / community meal notice",
        "Public distribution point notice",
        "Notice appears corrected or withdrawn",
        "Inspection follow-up not visible",
        "Other / uncertain"
      ]
    },
    {
      "name": "observedDate",
      "label": "Date observed or notice date",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "facilityType",
      "label": "Public facility type",
      "type": "select",
      "required": true,
      "maxLength": 100,
      "options": [
        "Public distribution point",
        "Relief kitchen",
        "School / community meal facility",
        "Community centre",
        "Other / not known"
      ]
    },
    {
      "name": "description",
      "label": "Non-sensitive public observation (no patient or staff identities)",
      "type": "textarea",
      "required": true,
      "maxLength": 240
    },
    {
      "name": "noticeReference",
      "label": "Published notice reference (if known)",
      "type": "text",
      "required": false,
      "maxLength": 100
    }
  ],
  "noticeFields": [
    {
      "name": "title",
      "label": "Official food-safety notice title",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "area",
      "label": "Affected area / facility category",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "authority",
      "label": "Issuing food-safety authority",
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
        "corrected",
        "withdrawn",
        "under-review",
        "unknown"
      ]
    }
  ],
  "safetySteps": [
    "Read the original notice and confirm its issuing authority, affected product or facility, geographic scope and date.",
    "Do not independently label a food item or facility safe or unsafe based on a community post.",
    "Do not publish patient names, medical records, staff identities or private contact details.",
    "If someone may be seriously ill, seek appropriate medical help directly; this notice tracker is not an emergency or medical service."
  ],
  "authorityRoutes": [
    {
      "role": "District food safety authority",
      "when": "The concern relates to a local food premises, public kitchen or distribution point.",
      "confirm": "The district food safety officer / designated authority and the current complaint route from an official directory."
    },
    {
      "role": "State food safety department",
      "when": "A notice spans multiple districts or the State department issued the advisory.",
      "confirm": "The issuing order, affected locations and any later correction or withdrawal notice."
    },
    {
      "role": "Food Safety and Standards Authority of India",
      "when": "The issue concerns a central FSSAI notice, regulatory publication or national guidance.",
      "confirm": "The official FSSAI publication and the designated reporting channel; do not infer local inspection status."
    },
    {
      "role": "Facility-owning department",
      "when": "The affected site is a school meal, relief kitchen or public distribution facility.",
      "confirm": "The department responsible for operating the facility and the food-safety authority's role."
    }
  ],
  "checklistGroups": [
    {
      "id": "notice",
      "title": "Verify the notice",
      "items": [
        "Open the original authority notice rather than a forwarded screenshot.",
        "Record the issuing authority, publication date, affected area and notice reference.",
        "Check for a later correction, clarification or withdrawal.",
        "Do not infer a safety status beyond the notice's exact wording."
      ]
    },
    {
      "id": "scope",
      "title": "Check affected facilities",
      "items": [
        "Confirm whether the notice covers the named facility, product or locality.",
        "Distinguish a public distribution point from a relief kitchen or school meal site.",
        "Treat an unverified community report as a lead, not an official inspection finding."
      ]
    },
    {
      "id": "privacy",
      "title": "Protect people and sensitive records",
      "items": [
        "Do not include patient names, diagnoses, medical records or staff identities.",
        "Avoid publishing private phone numbers, photographs of people or personal documents.",
        "Use only non-identifying details necessary to locate the public notice."
      ]
    },
    {
      "id": "followup",
      "title": "Follow the official process",
      "items": [
        "Use the food-safety authority's published complaint channel.",
        "Check whether the authority has issued an inspection update or correction.",
        "Keep the official acknowledgement privately; this page does not create an authority case."
      ]
    }
  ],
  "scenarios": [
    {
      "title": "Two official notices conflict",
      "guidance": "Compare issuing authority, publication time, geographic scope and whether one notice explicitly corrects or supersedes another. If unclear, seek confirmation from the issuing authority; do not choose a safety conclusion."
    },
    {
      "title": "A notice has been withdrawn",
      "guidance": "Retain the withdrawal as part of the public notice history and display the withdrawal date. Do not silently erase the earlier notice or imply that the facility has been inspected again."
    },
    {
      "title": "A community post alleges contamination but no authority notice exists",
      "guidance": "Label the claim unverified and direct the resident to the competent food-safety authority. Do not republish the allegation as a confirmed incident."
    }
  ],
  "officialStartingPoints": [
    {
      "label": "Food Safety and Standards Authority of India",
      "url": "https://www.fssai.gov.in/",
      "note": "Official national regulator publications and department links; confirm the relevant State authority separately."
    },
    {
      "label": "National Government Services Portal",
      "url": "https://services.india.gov.in/",
      "note": "Discover the relevant State or district public service route."
    }
  ],
  "exportName": "food-safety-notice-review",
  "liveFeedConnected": false,
  "initialNotices": []
},
  checklist: [], steps: [], scenarios: [], sourceHints: [],
};
