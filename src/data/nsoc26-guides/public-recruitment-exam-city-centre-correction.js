export default {
  "id": "4842",
  "title": "Student Public Recruitment Exam City Change and Centre Correction Guide",
  "summary": "A notice-specific guide to checking exam-city preferences, correcting centre-allocation errors and using official recruitment-board help channels.",
  "focus": "Helps applicants document an allocation issue; it does not change an exam centre or promise a correction window.",
  "jurisdictionNote": "Correction windows, city preferences, centre allocation and permitted changes depend on the recruitment authority, examination notice and current cycle.",
  "steps": [
    {
      "title": "Identify the examination and authority",
      "detail": "Identify the recruitment board, examination, advertisement or application number and current examination cycle."
    },
    {
      "title": "Locate the current notice and accommodation/allocation rule",
      "detail": "Read the latest admit-card or city-intimation notice and distinguish an exam city from the exact examination centre."
    },
    {
      "title": "Check the required evidence and format",
      "detail": "Check whether the authority has published a correction window, representation process or helpdesk for allocation errors."
    },
    {
      "title": "Confirm the current request window",
      "detail": "Compare the application confirmation and current notice to identify the exact mismatch without sharing full candidate credentials here."
    },
    {
      "title": "Prepare a minimal, accurate representation",
      "detail": "Prepare a concise representation with the masked application reference, affected field and supporting acknowledgement."
    },
    {
      "title": "Submit through the official channel and retain proof",
      "detail": "Submit through the official candidate portal or board helpdesk and retain the ticket number; do not rely on unofficial agents."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the examination and current cycle",
      "detail": "Identify the recruitment board, examination, advertisement or application number and current examination cycle."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice",
      "detail": "Read the latest admit-card or city-intimation notice and distinguish an exam city from the exact examination centre."
    },
    {
      "id": "item-3",
      "label": "Identify the relevant correction or accommodation rule",
      "detail": "Check whether the authority has published a correction window, representation process or helpdesk for allocation errors."
    },
    {
      "id": "item-4",
      "label": "Check required documents and request deadline",
      "detail": "Compare the application confirmation and current notice to identify the exact mismatch without sharing full candidate credentials here."
    },
    {
      "id": "item-5",
      "label": "Prepare only the necessary information",
      "detail": "Prepare a concise representation with the masked application reference, affected field and supporting acknowledgement."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written response",
      "detail": "Submit through the official candidate portal or board helpdesk and retain the ticket number; do not rely on unofficial agents."
    }
  ],
  "scenarios": [
    {
      "title": "The preferred city differs from the allotted city",
      "response": "Check the notice for whether preferences are binding or subject to availability; a preference does not guarantee allocation."
    },
    {
      "title": "The centre address appears incorrect",
      "response": "Verify the latest admit card and use the board's official correction/helpdesk route immediately."
    },
    {
      "title": "No correction window is published",
      "response": "Ask the board whether representations are accepted and do not assume that a change can be made."
    }
  ],
  "sourceHints": [
    "National Testing Agency: https://nta.ac.in/ — official examination notices and candidate support.",
    "Union Public Service Commission: https://upsc.gov.in/ — official recruitment examination instructions.",
    "Staff Selection Commission: https://ssc.gov.in/ — official notices, admit cards and candidate helpdesk."
  ],
  "workflow": {
    "heading": "Recruitment exam city or centre correction request",
    "description": "Prepare a correction enquiry where the exam city, centre address or candidate record appears incorrect.",
    "fields": [
      {
        "name": "authority",
        "label": "Examining or recruiting authority",
        "type": "text",
        "required": true
      },
      {
        "name": "exam",
        "label": "Examination name and cycle",
        "type": "text",
        "required": true
      },
      {
        "name": "applicationRef",
        "label": "Application reference (masked)",
        "type": "text",
        "required": true
      },
      {
        "name": "currentCity",
        "label": "City or centre currently shown",
        "type": "text",
        "required": true
      },
      {
        "name": "requestedCity",
        "label": "Correction requested and reason",
        "type": "textarea",
        "required": true
      },
      {
        "name": "correctionWindow",
        "label": "Correction window status",
        "type": "select",
        "required": true,
        "options": [
          "Open",
          "Closed",
          "Not announced",
          "Unknown"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official notice or candidate portal URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Check the official notice for the correction window and whether exam-city changes are permitted.",
      "Compare the submitted application, admit card and portal record before raising a discrepancy.",
      "Use only the authority's official candidate helpdesk or correction portal.",
      "Save the ticket reference and do not assume a requested city or centre change is approved."
    ]
  }
};