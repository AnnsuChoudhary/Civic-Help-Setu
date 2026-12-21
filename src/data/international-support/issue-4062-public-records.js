const journey = {
  "id": "public-records",
  "issue": 4062,
  "title": "Foreign public records and freedom of information requests",
  "category": "Public records",
  "summary": "Find request portals, eligibility rules, fees, timelines and appeal information.",
  "tasks": [
    "Identify public body that holds requested record.",
    "Check whether non-residents may request it and what exemptions apply.",
    "Use official request portal or prescribed form.",
    "Record fees, response periods and reference number.",
    "Review internal review and independent appeal process."
  ],
  "caution": "Access rights and response timelines vary; disclosure is not guaranteed.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/make-a-freedom-of-information-request",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.foia.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Public information request builder",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "authority",
        "label": "Public authority",
        "type": "text",
        "required": false
      },
      {
        "id": "record",
        "label": "Records requested",
        "type": "textarea",
        "required": false
      },
      {
        "id": "dateRange",
        "label": "Date range covered",
        "type": "text",
        "required": false
      },
      {
        "id": "format",
        "label": "Preferred response format",
        "type": "select",
        "options": [
          "Electronic copy",
          "Inspection",
          "Accessible format",
          "Any lawful format"
        ],
        "required": false
      }
    ],
    "documents": [
      "Identify the correct records-holding authority",
      "Describe records narrowly and include date range",
      "Check exemptions, fees and statutory response period",
      "Keep request receipt and appeal / review instructions"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
