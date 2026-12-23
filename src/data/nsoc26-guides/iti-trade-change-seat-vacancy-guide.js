// Guide data module. Export the object so Vite can load it through import.meta.glob.
export default {
  "id": "4837",
  "title": "Student Industrial Training Institute Trade Change and Seat Vacancy Guide",
  "summary": "Understand ITI trade-change requests, published vacancy notices and the official counselling or institute route before making a change.",
  "focus": "Trade changes and vacant seats depend on the applicable admission authority, counselling round, institute and trade. A displayed vacancy is not a confirmed allotment.",
  "jurisdictionNote": "ITI admission, migration between trades, seat matrices, eligibility and deadlines are administered through State/UT or central admission processes and can differ by session and institute.",
  "steps": [
    {
      "title": "Identify the admission authority and session",
      "detail": "Confirm the State/UT or central admission process, academic session, institute and current trade."
    },
    {
      "title": "Read the institute and counselling rules",
      "detail": "Check whether trade change is permitted, when it may be requested and whether merit, category or seat rules apply."
    },
    {
      "title": "Verify the published seat-vacancy notice",
      "detail": "Use the current official round-wise matrix and confirm the trade, unit, shift and institute with the authority."
    },
    {
      "title": "Check eligibility and consequences before opting",
      "detail": "Ask how a change affects attendance, training duration, practical modules, scholarship or hostel arrangements."
    },
    {
      "title": "Submit through the authorised counselling or institute route",
      "detail": "Use the prescribed form or portal and retain the submitted choice and acknowledgement."
    },
    {
      "title": "Confirm the written allotment and record update",
      "detail": "Do not attend a different trade or assume a change until the institute or counselling authority confirms it in writing."
    }
  ],
  "checklist": [
    {
      "id": "session",
      "label": "Record session, admission authority and institute",
      "detail": "Rules from another session may not apply."
    },
    {
      "id": "trade",
      "label": "Record current trade and requested trade",
      "detail": "Confirm trade names, codes, unit and shift."
    },
    {
      "id": "rules",
      "label": "Save the current trade-change or counselling notice",
      "detail": "Check request window, merit and eligibility conditions."
    },
    {
      "id": "vacancy",
      "label": "Verify vacancy in the latest official seat matrix",
      "detail": "An old vacancy list or informal message is not proof of availability."
    },
    {
      "id": "impact",
      "label": "Ask about attendance, credits and training-duration impact",
      "detail": "Request written clarification before accepting a change."
    },
    {
      "id": "approval",
      "label": "Retain acknowledgement and written allotment",
      "detail": "Confirm the institute record and portal display are updated."
    }
  ],
  "scenarios": [
    {
      "title": "Vacancy appears in a social-media post",
      "response": "Verify the seat against the current official counselling notice and contact the institute through published details."
    },
    {
      "title": "Institute says a trade change is not allowed",
      "response": "Ask for the applicable admission rule and the competent appeal or counselling contact in writing."
    },
    {
      "title": "Portal and institute records show different trades",
      "response": "Preserve both records and request correction from the admission authority before relying on either."
    }
  ],
  "sourceHints": [
    "Directorate General of Training: https://dgt.gov.in/",
    "NCVT MIS: https://www.ncvtmis.gov.in/",
    "Skill India Digital Hub: https://www.skillindiadigital.gov.in/",
    "Check the State/UT Directorate of Training or official ITI counselling portal for the current session."
  ],
  "workflow": {
    "heading": "ITI trade-change and vacancy enquiry planner",
    "description": "Prepare a session-specific question list without entering registration passwords or identity numbers.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT admission authority",
        "type": "text",
        "required": true
      },
      {
        "name": "session",
        "label": "Admission session",
        "type": "text",
        "required": true
      },
      {
        "name": "institute",
        "label": "ITI name and code",
        "type": "text",
        "required": true
      },
      {
        "name": "currentTrade",
        "label": "Current trade",
        "type": "text",
        "required": true
      },
      {
        "name": "requestedTrade",
        "label": "Requested trade",
        "type": "text",
        "required": true
      },
      {
        "name": "noticeUrl",
        "label": "Official vacancy or counselling notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "status",
        "label": "Current request status",
        "type": "select",
        "required": true,
        "options": [
          "Not started",
          "Rules being checked",
          "Vacancy verified",
          "Request submitted",
          "Awaiting written decision",
          "Record correction needed"
        ]
      }
    ],
    "nextSteps": [
      "Verify the current session's official trade-change rules and seat matrix.",
      "Ask the institute about training-duration, attendance and assessment consequences.",
      "Submit through the authorised route and keep the acknowledgement.",
      "Wait for written approval and confirm the trade record is updated before acting."
    ]
  }
};
