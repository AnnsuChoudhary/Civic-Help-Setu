export default {
  "id": "4831",
  "title": "Student University Migration Certificate Issuance Status Guide",
  "summary": "Prepare a university-specific migration certificate enquiry, verify published application and fee instructions, and follow up on delayed issuance or dispatch.",
  "focus": "Processing, fees and timelines are set by the issuing university. A receipt or portal status is not proof that a certificate has been issued or dispatched. Never share passwords, OTPs or account credentials with an intermediary or in a public enquiry.",
  "jurisdictionNote": "Application eligibility, documents, fees, processing stages, delivery and escalation differ by university and student circumstances.",
  "steps": [
    {
      "title": "Identify the issuing university and purpose",
      "detail": "Confirm which university holds the academic record and which institution requests the certificate."
    },
    {
      "title": "Check the current university procedure",
      "detail": "Read the latest examination or registrar notice for eligibility, documents, application mode and published fee."
    },
    {
      "title": "Prepare the requested documents",
      "detail": "Use only the current checklist; ask whether no-dues or transfer records are required."
    },
    {
      "title": "Submit through the official channel",
      "detail": "Use the university portal or designated office and retain application and payment acknowledgements."
    },
    {
      "title": "Track processing and dispatch stages",
      "detail": "Ask whether the application is under verification, approved, printed or dispatched."
    },
    {
      "title": "Escalate an unresolved delay",
      "detail": "Contact the examination branch or registrar, then the published grievance route where applicable."
    }
  ],
  "checklist": [
    {
      "id": "issuer",
      "label": "Record issuing university and campus",
      "detail": "The receiving institution does not issue the previous university's certificate."
    },
    {
      "id": "purpose",
      "label": "Confirm why the certificate is required",
      "detail": "Check whether migration, transfer or another document is needed."
    },
    {
      "id": "rules",
      "label": "Save the current official application notice",
      "detail": "Verify documents, fee and submission route."
    },
    {
      "id": "submission",
      "label": "Keep application and payment acknowledgements",
      "detail": "Use official payment methods."
    },
    {
      "id": "status",
      "label": "Record the latest portal status and date",
      "detail": "Pending status is not an issued certificate."
    },
    {
      "id": "escalation",
      "label": "Find registrar or examination grievance route",
      "detail": "Request written status and retain the response."
    }
  ],
  "scenarios": [
    {
      "title": "Application is delayed",
      "response": "Ask the examination branch for the processing stage and written reason."
    },
    {
      "title": "Payment succeeded but no acknowledgement appears",
      "response": "Check official payment reconciliation before paying again."
    },
    {
      "title": "Marked dispatched but not received",
      "response": "Ask the university for dispatch reference and official delivery or collection procedure."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "National Academic Depository: https://nad.gov.in/",
    "DigiLocker: https://www.digilocker.gov.in/"
  ],
  "workflow": {
    "heading": "Migration certificate application and delay planner",
    "description": "Prepare a university enquiry using non-sensitive details.",
    "fields": [
      {
        "name": "university",
        "label": "Issuing university",
        "type": "text",
        "required": true
      },
      {
        "name": "campus",
        "label": "Campus / affiliated college",
        "type": "text",
        "required": false
      },
      {
        "name": "purpose",
        "label": "Receiving institution or purpose",
        "type": "text",
        "required": true
      },
      {
        "name": "date",
        "label": "Application date",
        "type": "date",
        "required": false
      },
      {
        "name": "status",
        "label": "Latest application status",
        "type": "select",
        "required": true,
        "options": [
          "Not applied",
          "Submitted",
          "Under verification",
          "Fee reconciliation",
          "Approved",
          "Printed",
          "Dispatched",
          "Status unavailable"
        ]
      },
      {
        "name": "url",
        "label": "Official university procedure URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Check the issuing university's latest migration certificate instructions and fee notice.",
      "Confirm the exact document required by the receiving institution.",
      "Ask the examination branch for the current processing stage and retain written acknowledgement.",
      "Use the published registrar or student grievance route if the delay remains unresolved."
    ]
  }
};
