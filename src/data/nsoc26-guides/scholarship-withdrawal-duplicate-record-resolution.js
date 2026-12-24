export default {
  "id": "4864",
  "title": "Student Public Scholarship Application Withdrawal and Duplicate Record Resolution",
  "summary": "A guided workflow for students who need to withdraw a public scholarship application or resolve duplicate application records without creating conflicting submissions.",
  "focus": "Helps applicants identify the scheme authority and prepare a correction request; it cannot withdraw an application, merge records or guarantee recovery of a benefit.",
  "jurisdictionNote": "Withdrawal windows, duplicate-record rules, correction permissions, refund consequences and grievance routes differ by scholarship scheme, State/UT and application cycle.",
  "steps": [
    {
      "title": "Identify the scholarship scheme",
      "detail": "Record the scheme name, academic year, application reference and responsible State or Central department."
    },
    {
      "title": "Check the current scheme rules",
      "detail": "Read the official notice for withdrawal, edit, duplicate submission, cancellation and appeal provisions."
    },
    {
      "title": "Determine which record is authoritative",
      "detail": "Compare submission acknowledgements and dates; do not create another application to work around a duplicate warning."
    },
    {
      "title": "Contact the scheme helpdesk",
      "detail": "Ask whether the records can be linked, corrected or cancelled and which application reference should remain active."
    },
    {
      "title": "Prepare a minimal correction request",
      "detail": "Provide only the identifiers requested through the official secure channel and explain the duplicate or withdrawal reason clearly."
    },
    {
      "title": "Retain the written outcome",
      "detail": "Save the ticket number and written confirmation; verify the portal status before making another submission."
    }
  ],
  "checklist": [
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-1",
      "label": "Identify the scholarship scheme",
      "detail": "Record the scheme name, academic year, application reference and responsible State or Central department."
    },
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-2",
      "label": "Check the current scheme rules",
      "detail": "Read the official notice for withdrawal, edit, duplicate submission, cancellation and appeal provisions."
    },
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-3",
      "label": "Determine which record is authoritative",
      "detail": "Compare submission acknowledgements and dates; do not create another application to work around a duplicate warning."
    },
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-4",
      "label": "Contact the scheme helpdesk",
      "detail": "Ask whether the records can be linked, corrected or cancelled and which application reference should remain active."
    },
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-5",
      "label": "Prepare a minimal correction request",
      "detail": "Provide only the identifiers requested through the official secure channel and explain the duplicate or withdrawal reason clearly."
    },
    {
      "id": "scholarship-withdrawal-duplicate-record-resolution-6",
      "label": "Retain the written outcome",
      "detail": "Save the ticket number and written confirmation; verify the portal status before making another submission."
    }
  ],
  "scenarios": [
    {
      "title": "Two applications show different bank or institute details",
      "response": "Ask the scheme authority which record is active and how to correct it; do not assume the latest submission overrides the earlier one."
    },
    {
      "title": "The portal has no withdrawal button",
      "response": "Check the scheme notice and request the official manual withdrawal procedure from the nodal officer."
    },
    {
      "title": "A duplicate is marked ineligible",
      "response": "Request the rule and record reference supporting the status and use the published grievance route."
    }
  ],
  "sourceHints": [
    "National Scholarship Portal: https://scholarships.gov.in/ — official central scholarship portal, where applicable.",
    "National Government Services Portal: https://services.india.gov.in/ — discover State/UT scholarship services.",
    "Use the exact scheme guidelines, current academic-year notice and designated nodal officer."
  ],
  "workflow": {
    "heading": "Scholarship withdrawal and duplicate record resolution",
    "description": "Prepare a safe correction or withdrawal enquiry without creating another conflicting scholarship application.",
    "fields": [
      {
        "name": "scheme",
        "label": "Scholarship scheme and authority",
        "type": "text",
        "required": true
      },
      {
        "name": "year",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "reference",
        "label": "Application reference (masked)",
        "type": "text",
        "required": true
      },
      {
        "name": "stage",
        "label": "Current application stage",
        "type": "select",
        "required": true,
        "options": [
          "Draft",
          "Submitted",
          "Under verification",
          "Approved",
          "Payment pending",
          "Closed"
        ]
      },
      {
        "name": "issue",
        "label": "Issue to resolve",
        "type": "select",
        "required": true,
        "options": [
          "Withdraw application",
          "Duplicate record",
          "Wrong scheme or year",
          "Correction request",
          "Status conflict"
        ]
      },
      {
        "name": "portal",
        "label": "Official scheme portal URL",
        "type": "url",
        "required": true
      },
      {
        "name": "summary",
        "label": "Short factual explanation",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Read the current scheme rules for withdrawal, edits and duplicate applications.",
      "Compare acknowledgements and dates to identify the record that should remain active.",
      "Contact the scheme helpdesk before creating another application or changing records.",
      "Retain the ticket number and verify the written outcome in the official portal."
    ]
  }
};