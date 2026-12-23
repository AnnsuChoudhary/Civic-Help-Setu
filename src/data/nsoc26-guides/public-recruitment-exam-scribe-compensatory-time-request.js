export default {
  "id": "4841",
  "title": "Student Public Recruitment Exam Scribe and Compensatory Time Request Guide",
  "summary": "A safe preparation guide for requesting examination accommodations, including scribe arrangements, compensatory time and official supporting documentation.",
  "focus": "Explains how to find the notice-specific accommodation route; it does not assess disability, certify eligibility or guarantee approval.",
  "jurisdictionNote": "Accommodation eligibility, certificates, request windows, scribe qualifications and compensatory time are governed by the current examination notice and applicable rules.",
  "steps": [
    {
      "title": "Identify the examination and authority",
      "detail": "Identify the examination authority, recruitment notice, examination date and candidate category relevant to the request."
    },
    {
      "title": "Locate the current notice and accommodation/allocation rule",
      "detail": "Locate the current notice section on benchmark disability, scribe eligibility, compensatory time and permitted accommodations."
    },
    {
      "title": "Check the required evidence and format",
      "detail": "Check the required certificate format, issuing authority, validity and any undertaking or scribe declaration specified by the board."
    },
    {
      "title": "Confirm the current request window",
      "detail": "Confirm the request deadline and submission channel in the current notice; do not rely on previous examination cycles."
    },
    {
      "title": "Prepare a minimal, accurate representation",
      "detail": "Prepare only the required documents and avoid entering diagnosis details or full identity numbers in this guide."
    },
    {
      "title": "Submit through the official channel and retain proof",
      "detail": "Submit the request through the official portal or designated board channel and retain the acknowledgement and written decision."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the examination and current cycle",
      "detail": "Identify the examination authority, recruitment notice, examination date and candidate category relevant to the request."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice",
      "detail": "Locate the current notice section on benchmark disability, scribe eligibility, compensatory time and permitted accommodations."
    },
    {
      "id": "item-3",
      "label": "Identify the relevant correction or accommodation rule",
      "detail": "Check the required certificate format, issuing authority, validity and any undertaking or scribe declaration specified by the board."
    },
    {
      "id": "item-4",
      "label": "Check required documents and request deadline",
      "detail": "Confirm the request deadline and submission channel in the current notice; do not rely on previous examination cycles."
    },
    {
      "id": "item-5",
      "label": "Prepare only the necessary information",
      "detail": "Prepare only the required documents and avoid entering diagnosis details or full identity numbers in this guide."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written response",
      "detail": "Submit the request through the official portal or designated board channel and retain the acknowledgement and written decision."
    }
  ],
  "scenarios": [
    {
      "title": "The notice is unclear about scribe eligibility",
      "response": "Ask the examination authority for written clarification using the official helpdesk before the request window closes."
    },
    {
      "title": "The certificate format differs from an older notice",
      "response": "Use the current cycle's prescribed format and do not assume an earlier certificate template will be accepted."
    },
    {
      "title": "An accommodation request is pending near exam day",
      "response": "Contact the board through the published urgent candidate-support channel and retain the reference; approval is not assumed."
    }
  ],
  "sourceHints": [
    "Department of Empowerment of Persons with Disabilities: https://depwd.gov.in/ — official disability-rights and accessibility information.",
    "National Testing Agency: https://nta.ac.in/ — examination notices and candidate accommodation instructions.",
    "Use the recruiting board's current examination notice, prescribed forms and official candidate helpdesk."
  ],
  "workflow": {
    "heading": "Scribe and compensatory-time request planner",
    "description": "Prepare an accommodation request using the examination authority's current rules and published deadline.",
    "fields": [
      {
        "name": "authority",
        "label": "Examining authority",
        "type": "text",
        "required": true
      },
      {
        "name": "exam",
        "label": "Examination and cycle",
        "type": "text",
        "required": true
      },
      {
        "name": "candidateType",
        "label": "Accommodation requested",
        "type": "select",
        "required": true,
        "options": [
          "Scribe",
          "Compensatory time",
          "Both",
          "Other permitted accommodation"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official examination accommodation notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "requestStage",
        "label": "Request stage",
        "type": "select",
        "required": true,
        "options": [
          "Not started",
          "Documents being prepared",
          "Submitted",
          "Clarification requested",
          "Approved or declined"
        ]
      },
      {
        "name": "arrangement",
        "label": "Accessibility or examination arrangement query",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Read the current examination notice and accommodation rules for the candidate category.",
      "Check the prescribed certificate, format, scribe eligibility and application deadline.",
      "Submit the request and supporting documents only through the authority's official channel.",
      "Retain written approval and confirm the permitted arrangement before examination day."
    ]
  }
};