const journey = {
  "id": "data-privacy",
  "issue": 4059,
  "title": "International data privacy and personal-data rights",
  "category": "Digital rights",
  "summary": "Locate privacy regulators and prepare access, correction or deletion requests.",
  "tasks": [
    "Identify organisation and country or region governing the service.",
    "Find its official privacy contact and relevant regulator.",
    "Choose applicable request: access, correction, deletion or other right.",
    "Keep a copy and note response deadline.",
    "Escalate to regulator if response is late or inadequate."
  ],
  "caution": "Do not enter passwords, identity numbers or the personal data you want to access or delete.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://commission.europa.eu/law/law-topic/data-protection_en",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://ico.org.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Personal data rights request organiser",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "organisation",
        "label": "Organisation holding data",
        "type": "text",
        "required": false
      },
      {
        "id": "requestType",
        "label": "Request type",
        "type": "select",
        "options": [
          "Access",
          "Correction",
          "Deletion",
          "Restriction",
          "Portability",
          "Objection",
          "Complaint"
        ],
        "required": false
      },
      {
        "id": "sentDate",
        "label": "Request sent date",
        "type": "date",
        "required": false
      },
      {
        "id": "reference",
        "label": "Request / complaint reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Applicable privacy law and controller identity",
      "Identity verification method required by controller",
      "Request wording and submission confirmation",
      "Response deadline, extension and regulator complaint route"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
