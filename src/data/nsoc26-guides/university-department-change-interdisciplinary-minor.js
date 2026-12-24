export default {
  "id": "4808",
  "title": "Student University Department Change and Interdisciplinary Minor Application Guide",
  "summary": "A practical guide for checking institution-specific department transfer and interdisciplinary minor rules, mapping credits and submitting a complete request.",
  "focus": "Department changes and minor pathways are governed primarily by the university's regulations, programme structure, available seats and academic calendar. National credit frameworks provide context but do not automatically grant a transfer or minor approval.",
  "jurisdictionNote": "Separate national academic-credit policy from the university's own ordinances, department rules and current notices. The registrar, academic section, department office or designated faculty adviser confirms the applicable process.",
  "steps": [
    {
      "title": "Identify the requested academic pathway",
      "detail": "Clarify whether the request is an internal department transfer, programme change, interdisciplinary minor, elective basket or credit accumulation."
    },
    {
      "title": "Read the current university regulations",
      "detail": "Check permitted entry points, prerequisites, minimum credits, grade conditions, seat limits, restrictions and application windows."
    },
    {
      "title": "Confirm credit and curriculum compatibility",
      "detail": "Ask both departments how completed courses, prerequisites, credit values and remaining semesters would be treated."
    },
    {
      "title": "Check approvals and supporting records",
      "detail": "Identify required endorsements from the current department, receiving department, academic adviser or registrar."
    },
    {
      "title": "Submit through the authorised academic channel",
      "detail": "Use the prescribed form or portal and retain the acknowledgement; do not rely on an informal verbal assurance."
    },
    {
      "title": "Track the decision and appeal route",
      "detail": "Ask for written reasons if declined or delayed and follow the university's published representation or grievance procedure."
    }
  ],
  "checklist": [
    {
      "id": "regulation",
      "label": "Save the current ordinance and department/minor notice",
      "detail": "Confirm programme, cohort and academic year applicability."
    },
    {
      "id": "eligibility",
      "label": "Check prerequisites, grade and credit conditions",
      "detail": "Do not infer eligibility from another department's rules."
    },
    {
      "id": "capacity",
      "label": "Ask whether seats or course availability constrain entry",
      "detail": "Availability must be confirmed by the receiving department."
    },
    {
      "id": "mapping",
      "label": "Request written credit-equivalence guidance",
      "detail": "Do not assume every completed course will transfer."
    },
    {
      "id": "approval",
      "label": "List each required department or registrar approval",
      "detail": "Confirm the order and official submission channel."
    },
    {
      "id": "decision",
      "label": "Keep acknowledgement and written decision",
      "detail": "Use the formal appeal route if one is published."
    }
  ],
  "scenarios": [
    {
      "title": "The receiving department says no seats are available",
      "response": "Ask whether the regulation provides an alternate intake, waitlist or next application cycle."
    },
    {
      "title": "Completed credits are not mapped as expected",
      "response": "Request a course-by-course written evaluation from the authorised academic office."
    },
    {
      "title": "A minor conflicts with timetable or prerequisites",
      "response": "Ask the programme coordinator about approved alternatives; do not enrol on the assumption that an exception will be granted."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "Academic Bank of Credits: https://abc.gov.in/",
    "National Education Policy 2020: https://www.education.gov.in/nep/about-nep"
  ],
  "sourcePolicy": {
    "publicationDate": "Show the date printed on the cited official notice; if unavailable, explicitly label it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected institution, programme, destination, authority and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; never present an expired call or notice as current."
  },
  "workflow": {
    "heading": "University Department Change and Interdisciplinary Minor Application Guide planner",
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
        "label": "Current programme and department",
        "type": "text",
        "required": true
      },
      {
        "name": "academicYear",
        "label": "Academic year / cohort",
        "type": "text",
        "required": true
      },
      {
        "name": "requestType",
        "label": "Requested change",
        "type": "select",
        "required": true,
        "options": [
          "Department transfer",
          "Programme change",
          "Interdisciplinary minor",
          "Credit / elective mapping",
          "Other"
        ]
      },
      {
        "name": "regulationUrl",
        "label": "Official university regulation or notice URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Identify the exact university ordinance and cohort-specific rules.",
      "Ask the receiving department to confirm prerequisites, seat availability and credit mapping.",
      "Submit the request through the official academic channel with the prescribed approvals.",
      "Use the registrar or published grievance process for an unresolved decision."
    ]
  }
};
