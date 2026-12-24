export default {
  "id": "4807",
  "title": "Student University Course Withdrawal and Academic Break Re-entry Guide",
  "summary": "Help students understand formal withdrawal, temporary academic breaks and re-entry requirements before they make an irreversible enrolment decision.",
  "focus": "Withdrawal, semester breaks, readmission, maximum programme duration, credit validity, fee treatment and counselling requirements vary by university and programme. Do not assume a break is automatically approved or that credits remain valid indefinitely.",
  "jurisdictionNote": "National frameworks may describe broad credit and academic flexibility, but the university's ordinances, programme regulations, funding conditions and current circulars determine the student's actual process.",
  "steps": [
    {
      "title": "Clarify the type of academic interruption",
      "detail": "Distinguish semester leave, temporary withdrawal, programme discontinuation, medical or personal break and formal course withdrawal."
    },
    {
      "title": "Read the applicable university rules",
      "detail": "Check notice periods, maximum duration, re-entry eligibility, credit validity, repeat requirements and any return conditions."
    },
    {
      "title": "Ask about academic and financial consequences",
      "detail": "Confirm fee liability, refund rules, scholarship or hostel implications and whether any approval is needed before stopping attendance."
    },
    {
      "title": "Prepare the required request and evidence",
      "detail": "Use only the documentation specified by the institution; ask confidentially about sensitive circumstances."
    },
    {
      "title": "Obtain written approval or withdrawal confirmation",
      "detail": "Submit to the designated academic office and keep the dated acknowledgement and decision."
    },
    {
      "title": "Plan re-entry before the return term",
      "detail": "Confirm curriculum changes, course availability, credit mapping, registration dates and any bridging or counselling requirement."
    }
  ],
  "checklist": [
    {
      "id": "category",
      "label": "Identify leave, withdrawal or discontinuation route",
      "detail": "The routes can have different consequences."
    },
    {
      "id": "rule",
      "label": "Save the current programme ordinance",
      "detail": "Check maximum duration and re-entry clauses."
    },
    {
      "id": "credits",
      "label": "Ask how completed credits will be treated",
      "detail": "Do not assume credits expire or remain valid without a rule."
    },
    {
      "id": "fees",
      "label": "Request written fee and refund clarification",
      "detail": "Do not infer a refund from a withdrawal request."
    },
    {
      "id": "approval",
      "label": "Submit to the designated academic authority",
      "detail": "Keep proof of submission and written decision."
    },
    {
      "id": "reentry",
      "label": "Confirm return-term requirements in advance",
      "detail": "Check curriculum updates and registration steps."
    }
  ],
  "scenarios": [
    {
      "title": "Student has stopped attending but has not filed a request",
      "response": "Contact the academic section promptly to understand the recorded enrolment status and formal options."
    },
    {
      "title": "Programme curriculum changed during the break",
      "response": "Ask the department for a written transition or credit-mapping plan before re-registration."
    },
    {
      "title": "Scholarship or hostel support may be affected",
      "response": "Check the separate scheme or accommodation rules with the responsible office; academic leave approval does not automatically preserve other benefits."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "Academic Bank of Credits: https://abc.gov.in/",
    "Ministry of Education: https://www.education.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Show the date printed on the cited official notice; if unavailable, explicitly label it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected institution, programme, destination, authority and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; never present an expired call or notice as current."
  },
  "workflow": {
    "heading": "University Course Withdrawal and Academic Break Re-entry Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or confirm eligibility, availability or approval.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "university",
        "label": "University / institution",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Programme and current semester",
        "type": "text",
        "required": true
      },
      {
        "name": "requestType",
        "label": "Academic interruption",
        "type": "select",
        "required": true,
        "options": [
          "Temporary semester break",
          "Course withdrawal",
          "Programme discontinuation",
          "Re-entry / readmission",
          "Unsure"
        ]
      },
      {
        "name": "status",
        "label": "Current enrolment status",
        "type": "select",
        "required": true,
        "options": [
          "Currently enrolled",
          "Leave requested",
          "Withdrawal requested",
          "Withdrawn",
          "Break already taken",
          "Preparing to return"
        ]
      },
      {
        "name": "regulationUrl",
        "label": "Official university rule or form URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the exact interruption category with the academic section.",
      "Read the programme's current withdrawal, leave and re-entry rules.",
      "Get written clarification on credit, fee, scholarship and hostel consequences.",
      "Before returning, confirm curriculum mapping and registration requirements."
    ]
  }
};
