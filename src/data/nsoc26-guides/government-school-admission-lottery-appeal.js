export default {
  "id": "4822",
  "title": "Student Government School Admission Lottery Result and Appeal Guide",
  "summary": "Help families find official admission notices, check lottery or waiting-list results and understand the published correction and appeal route.",
  "focus": "Lottery rules, eligibility, priority groups, schedules, draw methods, waiting-list movement and appeal windows vary by state and admission programme. A result or waiting-list position is not a guarantee of admission.",
  "jurisdictionNote": "RTE admissions and other government-school admission schemes have distinct state rules and portals. Use the exact state, programme, class and admission year notice.",
  "steps": [
    {
      "title": "Identify the admission programme",
      "detail": "Confirm whether the application is under RTE, a state entry-level scheme or a regular government-school process."
    },
    {
      "title": "Read the current admission schedule",
      "detail": "Check the official notice for eligibility, application dates, document verification, lottery and reporting stages."
    },
    {
      "title": "Open the authorised result channel",
      "detail": "Use the state or district portal named in the notice; avoid unofficial result links and agents."
    },
    {
      "title": "Understand the displayed status",
      "detail": "Distinguish selected, waitlisted, not selected, document verification pending and result unavailable."
    },
    {
      "title": "Request correction or appeal where allowed",
      "detail": "Follow only the published objection window, evidence rules and designated office."
    },
    {
      "title": "Complete admission verification",
      "detail": "If selected, report to the assigned school within the stated period and obtain an acknowledgement."
    }
  ],
  "checklist": [
    {
      "id": "programme",
      "label": "Record state, programme, class and admission year",
      "detail": "Do not mix RTE and general admission rules."
    },
    {
      "id": "notice",
      "label": "Save the official admission notice and schedule",
      "detail": "Check for later amendments or corrigenda."
    },
    {
      "id": "result",
      "label": "Use the portal linked by the responsible authority",
      "detail": "A third-party screenshot is not an official result."
    },
    {
      "id": "status",
      "label": "Record the exact status and date checked",
      "detail": "Do not infer a selection outcome from an application receipt."
    },
    {
      "id": "appeal",
      "label": "Check whether correction or appeal is permitted",
      "detail": "Use the published deadline and evidence list only."
    },
    {
      "id": "admission",
      "label": "Keep school reporting and document acknowledgement",
      "detail": "Do not pay an intermediary for a guaranteed seat."
    }
  ],
  "scenarios": [
    {
      "title": "Application is not found in the result list",
      "response": "Check application details privately and contact the portal helpdesk or admission authority."
    },
    {
      "title": "A waitlist position is displayed",
      "response": "Ask the authority how and when movement is published; do not assume a seat will become available."
    },
    {
      "title": "Name or category details appear incorrect",
      "response": "Use the official correction or objection route within the applicable window."
    }
  ],
  "sourceHints": [
    "Department of School Education and Literacy: https://dsel.education.gov.in/",
    "Right to Education portal: https://rteportal.nic.in/",
    "Ministry of Education: https://www.education.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, school, board and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Government School Admission Lottery Result and Appeal Guide planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Admission programme",
        "type": "select",
        "required": true,
        "options": [
          "RTE entry-level admission",
          "State government school admission",
          "Other / unsure"
        ]
      },
      {
        "name": "class",
        "label": "Entry class",
        "type": "text",
        "required": true
      },
      {
        "name": "admissionYear",
        "label": "Admission year",
        "type": "text",
        "required": true
      },
      {
        "name": "status",
        "label": "Current result status",
        "type": "select",
        "required": true,
        "options": [
          "Not published",
          "Selected",
          "Waitlisted",
          "Not selected",
          "Verification pending",
          "Record not found",
          "Unavailable"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official notice or result URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Identify the programme and current admission year before checking a result.",
      "Open the official result link in the admission notice.",
      "Follow only the published objection or appeal window and evidence requirements.",
      "Retain the acknowledgement and contact the admission authority for unresolved record mismatches."
    ]
  }
};
