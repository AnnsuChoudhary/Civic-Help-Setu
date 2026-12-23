// Guide data module. Export the object so Vite can load it through import.meta.glob.
export default {
  "id": "4838",
  "title": "Student Skill Training Assessment Re-Test and Certificate Delay Guide",
  "summary": "A practical route for checking skill-assessment results, understanding the awarding body's re-test process and following up on delayed certificates.",
  "focus": "Assessment review, re-test eligibility and certificate release are controlled by the relevant scheme, assessment agency and awarding body. This guide does not guarantee a re-test, pass result or certificate date.",
  "jurisdictionNote": "Rules vary by qualification, scheme, training provider, assessment agency, awarding body and programme batch. Verify the exact qualification code and current candidate notice.",
  "steps": [
    {
      "title": "Identify the qualification and awarding body",
      "detail": "Record the qualification title and code, scheme, training centre, assessment agency and batch shown on official records."
    },
    {
      "title": "Retrieve the published result and assessment record",
      "detail": "Use the authorised candidate portal or training-provider channel; compare the result date and assessment components."
    },
    {
      "title": "Check the review and re-test provisions",
      "detail": "Read the applicable qualification and scheme notice for review grounds, permitted attempts, fees if published and request windows."
    },
    {
      "title": "Ask the training provider to reconcile a missing result",
      "detail": "Request written confirmation that attendance, assessment attendance and candidate records were transmitted correctly."
    },
    {
      "title": "Track certificate processing with the issuer",
      "detail": "Confirm whether the certificate is pending assessment validation, moderation, approval or digital issuance; do not infer a release date."
    },
    {
      "title": "Escalate with a documented timeline",
      "detail": "Use the awarding body's published grievance route and include the acknowledgement, qualification code and relevant dates."
    }
  ],
  "checklist": [
    {
      "id": "qualification",
      "label": "Record qualification title, code, scheme and batch",
      "detail": "Use the exact code printed on the enrolment or assessment record."
    },
    {
      "id": "issuer",
      "label": "Identify the awarding body and assessment agency",
      "detail": "Do not assume the training centre is the certificate issuer."
    },
    {
      "id": "result",
      "label": "Save the official result page or written result notice",
      "detail": "Keep the publication date and assessment component details."
    },
    {
      "id": "review",
      "label": "Verify re-test or result-review rules for this qualification",
      "detail": "Check attempt limits, grounds, process and any published fee."
    },
    {
      "id": "records",
      "label": "Ask the provider to confirm attendance and candidate data",
      "detail": "Do not share passwords or OTPs to obtain a status update."
    },
    {
      "id": "grievance",
      "label": "Save the grievance reference and written response",
      "detail": "Escalate only through the issuer's published route."
    }
  ],
  "scenarios": [
    {
      "title": "Result is absent from the portal",
      "response": "Ask the training provider and assessment agency to confirm data transmission and the official result publication channel."
    },
    {
      "title": "Candidate disagrees with an assessment result",
      "response": "Check whether the scheme permits review or re-assessment and submit only within the published process."
    },
    {
      "title": "Certificate remains pending after the result",
      "response": "Ask the awarding body which processing stage is pending and request a written status reference."
    }
  ],
  "sourceHints": [
    "Skill India Digital Hub: https://www.skillindiadigital.gov.in/",
    "National Council for Vocational Education and Training: https://ncvet.gov.in/",
    "Directorate General of Training: https://dgt.gov.in/",
    "Use the awarding body's official candidate portal and written assessment notice."
  ],
  "workflow": {
    "heading": "Skill assessment and certificate follow-up planner",
    "description": "Record non-sensitive qualification and status details to prepare a clear enquiry for the awarding body.",
    "fields": [
      {
        "name": "qualification",
        "label": "Qualification title or code",
        "type": "text",
        "required": true
      },
      {
        "name": "scheme",
        "label": "Scheme / batch / training provider",
        "type": "text",
        "required": true
      },
      {
        "name": "awardingBody",
        "label": "Awarding body or assessment agency",
        "type": "text",
        "required": true
      },
      {
        "name": "resultDate",
        "label": "Result publication date",
        "type": "date",
        "required": false
      },
      {
        "name": "issue",
        "label": "Issue type",
        "type": "select",
        "required": true,
        "options": [
          "Result not visible",
          "Request result review",
          "Re-test information",
          "Certificate pending",
          "Record mismatch"
        ]
      },
      {
        "name": "sourceUrl",
        "label": "Official notice or portal URL",
        "type": "url",
        "required": true
      },
      {
        "name": "lastChecked",
        "label": "Last checked date",
        "type": "date",
        "required": true
      }
    ],
    "nextSteps": [
      "Check the exact qualification and scheme notice, including later corrigenda.",
      "Ask the provider or assessment agency to verify candidate and attendance records.",
      "Use the awarding body's published review or grievance channel and save the acknowledgement.",
      "Record the publication date and last-verified date; do not rely on an unofficial promised release date."
    ]
  }
};
