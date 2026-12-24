export default {
  "id": "4814",
  "title": "Student Public Hostel Seat Allotment Status and Waiting-List Guide",
  "summary": "Help applicants understand public hostel allotment notices, verify their status and follow the published waiting-list and grievance process.",
  "focus": "Seat availability, eligibility, priority, allotment rounds, waiting-list movement and reporting deadlines are controlled by the relevant state or institution. A waiting-list position does not guarantee a vacancy or admission.",
  "jurisdictionNote": "Public hostels may be administered by social welfare, tribal welfare, minority welfare, education or university authorities. Confirm the exact department, hostel and admission year.",
  "steps": [
    {
      "title": "Identify the hostel and administering authority",
      "detail": "Confirm the hostel type, district, department, student category and current admission cycle."
    },
    {
      "title": "Read the current allotment rules",
      "detail": "Check eligibility, priority criteria, document verification and the published selection method."
    },
    {
      "title": "Use the official status or notice channel",
      "detail": "Open the portal or notice board named by the department; avoid unofficial lists and paid agents."
    },
    {
      "title": "Understand the allotment stage",
      "detail": "Distinguish selected, provisional, waitlisted, rejected, document-pending and result-not-published statuses."
    },
    {
      "title": "Follow reporting and waitlist instructions",
      "detail": "Check the official notice for reporting, acceptance, vacancy publication and next-round procedures."
    },
    {
      "title": "Raise a correction or grievance",
      "detail": "Use the designated hostel office or department grievance route and retain a written acknowledgement."
    }
  ],
  "checklist": [
    {
      "id": "hostel",
      "label": "Record hostel name, type and administering department",
      "detail": "Rules can differ across hostel categories."
    },
    {
      "id": "cycle",
      "label": "Save the current admission notice and schedule",
      "detail": "Check for amended lists and updated dates."
    },
    {
      "id": "status",
      "label": "Record the exact portal status and date checked",
      "detail": "A waitlist number is not a guaranteed seat."
    },
    {
      "id": "documents",
      "label": "Check the official verification checklist",
      "detail": "Do not submit originals unless the notice requires it."
    },
    {
      "id": "reporting",
      "label": "Confirm reporting and acceptance instructions",
      "detail": "Ask the authority if the notice is unclear."
    },
    {
      "id": "grievance",
      "label": "Find the department's correction or grievance route",
      "detail": "Keep application references private."
    }
  ],
  "scenarios": [
    {
      "title": "Name is missing from the published list",
      "response": "Check the official application record and ask the hostel authority about a documented search or correction."
    },
    {
      "title": "Applicant is waitlisted",
      "response": "Ask how vacancy rounds are announced and monitor only the official channel."
    },
    {
      "title": "Selected applicant cannot report by the stated date",
      "response": "Contact the authority immediately to ask whether an extension or alternate procedure exists; do not assume one."
    }
  ],
  "sourceHints": [
    "Ministry of Social Justice and Empowerment: https://socialjustice.gov.in/",
    "Ministry of Tribal Affairs: https://tribal.nic.in/",
    "Ministry of Minority Affairs: https://minorityaffairs.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, examination, provider and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Public Hostel Seat Allotment Status and Waiting-List Guide planner",
    "description": "Prepare a non-sensitive enquiry or report. This planner does not submit a complaint or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "department",
        "label": "Administering department",
        "type": "select",
        "required": true,
        "options": [
          "Social Welfare",
          "Tribal Welfare",
          "Minority Welfare",
          "Education / University",
          "Other / unsure"
        ]
      },
      {
        "name": "hostel",
        "label": "Hostel name",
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
        "label": "Current allotment status",
        "type": "select",
        "required": true,
        "options": [
          "Application submitted",
          "Verification pending",
          "Provisionally selected",
          "Selected",
          "Waitlisted",
          "Not selected",
          "Not published",
          "Unavailable"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official allotment notice or portal URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the hostel's administering department and current admission cycle.",
      "Read the published allotment and waiting-list rules before interpreting a status.",
      "Use official notices for reporting dates and vacancy rounds.",
      "Submit corrections through the designated authority and retain acknowledgement."
    ]
  }
};
