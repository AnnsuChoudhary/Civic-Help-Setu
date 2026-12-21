const journey = {
  "id": "platform-appeal",
  "issue": 4060,
  "title": "Foreign online platform suspension and appeal",
  "category": "Digital rights",
  "summary": "Prepare platform appeals, payment evidence and relevant complaint routes.",
  "tasks": [
    "Read platform's official suspension notice and appeal instructions.",
    "Record account status, notice date and appeal deadline.",
    "Collect policy notices and payment statements with sensitive fields redacted.",
    "Submit appeal through verified platform channel and save reference.",
    "Check consumer, data or digital regulator if an external route applies."
  ],
  "caution": "Never share login credentials, recovery codes or OTPs with an appeal helper.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://commission.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Online platform suspension appeal organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "platform",
        "label": "Platform / service",
        "type": "text",
        "required": false
      },
      {
        "id": "action",
        "label": "Account action",
        "type": "select",
        "options": [
          "Suspension",
          "Termination",
          "Content removal",
          "Feature restriction",
          "Payment hold"
        ],
        "required": false
      },
      {
        "id": "noticeDate",
        "label": "Notice date",
        "type": "date",
        "required": false
      },
      {
        "id": "caseId",
        "label": "Appeal / case reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Original notice and policy section cited",
      "Relevant account activity and context",
      "Appeal deadline and official review form",
      "Copies of appeal submission and platform response"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
