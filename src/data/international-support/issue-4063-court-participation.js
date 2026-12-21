const journey = {
  "id": "court-participation",
  "issue": 4063,
  "title": "International court documents and hearing participation",
  "category": "Legal support",
  "summary": "Find court portals, interpreter services, legal aid and deadline-awareness resources.",
  "tasks": [
    "Identify court, case type and official case portal.",
    "Confirm filing and service instructions directly with court.",
    "Ask about interpreter, accessibility and remote-hearing arrangements.",
    "Record hearing and filing dates from official notices.",
    "Seek qualified legal advice about representation and procedure."
  ],
  "caution": "Court deadlines can have serious consequences. This is not legal advice or a substitute for court instructions.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://e-justice.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Court document and hearing preparation organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "court",
        "label": "Court / tribunal",
        "type": "text",
        "required": false
      },
      {
        "id": "caseType",
        "label": "Matter type",
        "type": "select",
        "options": [
          "Civil",
          "Family",
          "Criminal",
          "Administrative",
          "Other"
        ],
        "required": false
      },
      {
        "id": "hearingDate",
        "label": "Hearing / filing date",
        "type": "date",
        "required": false
      },
      {
        "id": "access",
        "label": "Participation support needed",
        "type": "select",
        "options": [
          "Interpreter",
          "Disability accommodation",
          "Remote attendance",
          "Document format",
          "Other"
        ],
        "required": false
      }
    ],
    "documents": [
      "Court-issued notices and filing directions",
      "Required forms, copies and service rules",
      "Interpreter / accessibility request procedure",
      "Legal aid, duty counsel and filing deadline information"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
