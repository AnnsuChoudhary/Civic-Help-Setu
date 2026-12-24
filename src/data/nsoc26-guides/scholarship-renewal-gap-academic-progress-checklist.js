export default {
  "id": "4817",
  "title": "Student Scholarship Renewal Gap and Academic Progress Document Checklist",
  "summary": "Help students identify why a scholarship renewal is interrupted and prepare the academic-progress evidence required by the current scheme.",
  "focus": "Renewal eligibility, minimum academic progress, attendance, promotion and accepted documents vary by scheme and academic year. Do not invent a pass percentage, attendance threshold or grace period; verify the current guideline.",
  "jurisdictionNote": "The scheme authority sets renewal conditions while the institution may verify enrolment and academic records. Central, state and institution-administered scholarships may use different portals and calendars.",
  "steps": [
    {
      "title": "Identify the scholarship and renewal year",
      "detail": "Record the scheme name, current academic year, course, institution and previous sanction period."
    },
    {
      "title": "Read the current renewal guideline",
      "detail": "Check continuation conditions, academic progress, attendance, promotion, course duration and any permitted gap provisions."
    },
    {
      "title": "Compare the portal record with institution records",
      "detail": "Check whether marks, result, enrolment or progression details were uploaded and verified."
    },
    {
      "title": "Prepare only the requested evidence",
      "detail": "Use the scheme's current checklist for marksheets, promotion proof, bonafide or other documents."
    },
    {
      "title": "Resolve a gap or failed verification",
      "detail": "Ask the institution nodal officer or scheme helpdesk for the exact missing field, rule or correction route."
    },
    {
      "title": "Submit and preserve the renewal acknowledgement",
      "detail": "Keep the date, reference and later status; a submitted renewal is not a sanction guarantee."
    }
  ],
  "checklist": [
    {
      "id": "scheme",
      "label": "Save the latest scheme guideline and renewal notice",
      "detail": "Check the academic year and scheme version."
    },
    {
      "id": "progress",
      "label": "Confirm the applicable academic-progress rule",
      "detail": "Do not assume the same threshold applies across schemes."
    },
    {
      "id": "records",
      "label": "Collect current marksheet or progression evidence only if requested",
      "detail": "Use official copies and avoid unnecessary personal records."
    },
    {
      "id": "institution",
      "label": "Ask the institution to verify enrolment and academic data",
      "detail": "Request correction of source records where needed."
    },
    {
      "id": "gap",
      "label": "Check whether a gap, repeat or delayed result is addressed by the scheme",
      "detail": "Ask for a written interpretation instead of assuming a waiver."
    },
    {
      "id": "submission",
      "label": "Keep the renewal acknowledgement and status history",
      "detail": "Never share passwords or OTPs with an intermediary."
    }
  ],
  "scenarios": [
    {
      "title": "Portal shows renewal ineligible after a course transition",
      "response": "Compare the course progression with the current scheme rule and ask the nodal officer for the precise rule applied."
    },
    {
      "title": "Marks or promotion data is missing",
      "response": "Ask the institution to verify the academic record transmission before resubmitting."
    },
    {
      "title": "A study gap or repeated semester is recorded",
      "response": "Check whether the scheme has a documented exception or appeal process; do not assume continuation."
    }
  ],
  "sourceHints": [
    "National Scholarship Portal: https://scholarships.gov.in/",
    "Ministry of Education: https://www.education.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Scholarship Renewal Gap and Academic Progress Document Checklist planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "scheme",
        "label": "Scholarship scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "academicYear",
        "label": "Renewal academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "institution",
        "label": "Institution / course",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "Renewal gap",
        "type": "select",
        "required": true,
        "options": [
          "Academic result pending",
          "Promotion / progression mismatch",
          "Attendance or marks query",
          "Study gap / repeat year",
          "Portal renewal not open",
          "Other"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Current official scheme notice",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Read the current renewal guideline for the exact scheme and year.",
      "Confirm the applicable progress rule before preparing documents.",
      "Ask the institution to reconcile missing or incorrect academic data.",
      "Use the scheme helpdesk for an unresolved eligibility or gap interpretation."
    ]
  }
};
