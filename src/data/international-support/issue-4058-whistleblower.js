const journey = {
  "id": "whistleblower",
  "issue": 4058,
  "title": "Overseas whistleblower and public-interest disclosure support",
  "category": "Work and rights",
  "summary": "Find official regulators, ombuds offices and recognised reporting channels.",
  "tasks": [
    "Identify subject matter and regulator with legal responsibility.",
    "Review secure reporting and confidentiality instructions.",
    "Check whether anonymous reports are accepted and limits to confidentiality.",
    "Preserve material lawfully and avoid taking restricted information.",
    "Consider independent legal advice before disclosure."
  ],
  "caution": "This is not a secure whistleblowing channel. Do not submit confidential evidence here.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.ilo.org/international-labour-standards",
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
    "title": "Whistleblower reporting safety planner",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "concern",
        "label": "Report category",
        "type": "select",
        "options": [
          "Fraud",
          "Safety breach",
          "Corruption",
          "Retaliation",
          "Other"
        ],
        "required": false
      },
      {
        "id": "organisation",
        "label": "Organisation / sector",
        "type": "text",
        "required": false
      },
      {
        "id": "risk",
        "label": "Immediate retaliation or safety risk?",
        "type": "select",
        "options": [
          "Yes",
          "No",
          "Unsure"
        ],
        "required": false
      },
      {
        "id": "channel",
        "label": "Potential protected reporting channel",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Applicable protected disclosure rules and exclusions",
      "Secure reporting channel and confidentiality limits",
      "Factual chronology and supporting evidence stored securely",
      "Independent legal / worker-support advice where appropriate"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
