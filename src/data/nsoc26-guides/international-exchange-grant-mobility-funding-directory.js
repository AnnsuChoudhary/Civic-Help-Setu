export default {
  "id": "4804",
  "title": "Student International Exchange Grant and Mobility Funding Directory",
  "summary": "A discovery guide for finding public and institution-administered student exchange and academic mobility funding, comparing conditions and preparing a nomination enquiry.",
  "focus": "There is no single universal exchange grant. Destination, host partnership, degree level, nomination, travel period, eligible cost categories, co-funding and application windows vary by programme and call. This guide lists official discovery routes rather than claiming live availability or guaranteed funding.",
  "jurisdictionNote": "National education and scholarship bodies may publish international cooperation opportunities, while universities nominate students under bilateral agreements and host-specific calls. The institution's international relations office and the current funding call determine the student's route.",
  "steps": [
    {
      "title": "Define the mobility plan",
      "detail": "Identify the study or research purpose, destination, host institution, duration, academic level and proposed term."
    },
    {
      "title": "Search official programme and funding sources",
      "detail": "Check government education portals, scholarship agencies, embassies and the home university's international office."
    },
    {
      "title": "Verify whether a current call applies",
      "detail": "Read the call's publication date, deadline, destination list, eligible applicants and host or partner restrictions."
    },
    {
      "title": "Compare funding components and obligations",
      "detail": "Check whether tuition, travel, living costs, insurance or visa expenses are covered, and whether co-funding or repayment conditions apply."
    },
    {
      "title": "Confirm institutional nomination and academic approval",
      "detail": "Ask about partner agreements, credit recognition, supervisor consent, language evidence and internal selection timelines."
    },
    {
      "title": "Apply through the named authority and track the result",
      "detail": "Submit only through the current official route and retain acknowledgement; distinguish nomination, selection and final grant sanction."
    }
  ],
  "checklist": [
    {
      "id": "mobility",
      "label": "Define destination, host and academic period",
      "detail": "A programme may support only listed countries or partner institutions."
    },
    {
      "id": "call",
      "label": "Save the current official funding call",
      "detail": "Check publication and closing dates directly from the notice."
    },
    {
      "id": "eligibility",
      "label": "Confirm nationality, degree level and enrolment conditions",
      "detail": "Do not assume all students or destinations qualify."
    },
    {
      "id": "funding",
      "label": "Check each covered cost and any student contribution",
      "detail": "Never infer grant amount or reimbursement from an old call."
    },
    {
      "id": "nomination",
      "label": "Ask the international office about internal selection",
      "detail": "A university nomination may be required before the external application."
    },
    {
      "id": "obligations",
      "label": "Review reporting, insurance, visa and return requirements",
      "detail": "Keep grant terms and written clarification."
    }
  ],
  "scenarios": [
    {
      "title": "No current call is published",
      "response": "Contact the university international relations office and ask about upcoming partner nominations; do not present an expired call as open."
    },
    {
      "title": "Destination is not listed in a funding programme",
      "response": "Check bilateral university agreements or another official programme rather than assuming an exception."
    },
    {
      "title": "External grant requires home-university nomination",
      "response": "Follow the university's internal selection calendar and obtain written nomination confirmation before the external deadline."
    }
  ],
  "sourceHints": [
    "Ministry of Education: https://www.education.gov.in/",
    "Indian Council for Cultural Relations: https://www.iccr.gov.in/",
    "Study in India: https://studyinindia.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Show the date printed on the cited official notice; if unavailable, explicitly label it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected institution, programme, destination, authority and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; never present an expired call or notice as current."
  },
  "workflow": {
    "heading": "International Exchange Grant and Mobility Funding Directory planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or confirm eligibility, availability or approval.",
    "fields": [
      {
        "name": "homeState",
        "label": "Home institution State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "homeInstitution",
        "label": "Home university / institution",
        "type": "text",
        "required": true
      },
      {
        "name": "destination",
        "label": "Intended destination country",
        "type": "text",
        "required": true
      },
      {
        "name": "host",
        "label": "Host institution / partner",
        "type": "text",
        "required": false
      },
      {
        "name": "mobilityType",
        "label": "Mobility purpose",
        "type": "select",
        "required": true,
        "options": [
          "Semester exchange",
          "Short-term study",
          "Research visit",
          "Joint programme",
          "Internship / training",
          "Other"
        ]
      },
      {
        "name": "academicYear",
        "label": "Proposed academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "callUrl",
        "label": "Official programme or current call URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Define destination, host institution, academic period and mobility purpose.",
      "Search current official calls and verify eligibility, deadline and funding components.",
      "Ask the home university's international office about partner status and nomination.",
      "Apply through the named authority and retain the formal selection or sanction decision."
    ]
  }
};
