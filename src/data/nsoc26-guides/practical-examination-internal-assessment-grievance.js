export default {
  "id": "4830",
  "title": "Student Practical Examination and Internal Assessment Grievance Guide",
  "summary": "Prepare an evidence-based request to review disputed practical or internal assessment marks through the institution's published process.",
  "focus": "Assessment review, rechecking and appeal rights depend on university or board regulations. This guide does not promise a mark change or prescribe a universal deadline.",
  "jurisdictionNote": "Internal and practical assessment rules vary by university, autonomous institution, board, programme and academic year.",
  "steps": [
    {
      "title": "Identify the assessment and governing rules",
      "detail": "Record programme, course, semester, assessment type and the university or board responsible."
    },
    {
      "title": "Obtain the published marking and review policy",
      "detail": "Check the current ordinance for internal marks, practical evaluation, moderation and appeal windows."
    },
    {
      "title": "Compare the record with available evidence",
      "detail": "Use submitted work, attendance, practical acknowledgements and published rubrics; do not alter evidence."
    },
    {
      "title": "Raise the issue with the designated office",
      "detail": "Follow the department, course coordinator or examination branch route in the policy."
    },
    {
      "title": "Request a written review or explanation",
      "detail": "State the discrepancy and ask for review stage, permitted evidence and applicable timeline."
    },
    {
      "title": "Escalate through the formal grievance mechanism",
      "detail": "Use the university grievance cell, ombudsperson or board route where available."
    }
  ],
  "checklist": [
    {
      "id": "assessment",
      "label": "Record course, semester and assessment component",
      "detail": "Distinguish practical, internal, viva and theory marks."
    },
    {
      "id": "policy",
      "label": "Save current assessment and review regulations",
      "detail": "Check academic year and request window."
    },
    {
      "id": "evidence",
      "label": "Collect original, dated supporting records",
      "detail": "Do not create or edit evidence after the event."
    },
    {
      "id": "rubric",
      "label": "Compare only the published rubric and marks record",
      "detail": "Do not assume another student's marks."
    },
    {
      "id": "request",
      "label": "Submit a specific written review request",
      "detail": "Keep acknowledgement and protect classmates' records."
    },
    {
      "id": "escalation",
      "label": "Find the next formal grievance authority",
      "detail": "Follow the institution's stated sequence."
    }
  ],
  "scenarios": [
    {
      "title": "Internal marks differ from the component breakdown",
      "response": "Ask the course coordinator or examination branch to explain the recorded components under the applicable policy."
    },
    {
      "title": "Practical attendance or submission is missing",
      "response": "Request correction using dated attendance or submission acknowledgement, if available."
    },
    {
      "title": "Institution does not respond",
      "response": "Use the formal grievance or ombudsperson route and include the original acknowledgement."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "All India Council for Technical Education: https://www.aicte-india.org/",
    "CBSE: https://www.cbse.gov.in/"
  ],
  "workflow": {
    "heading": "Assessment review and grievance planner",
    "description": "Prepare a factual request without exposing another student's marks or private records.",
    "fields": [
      {
        "name": "institution",
        "label": "University / board / institution",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Programme, course and semester",
        "type": "text",
        "required": true
      },
      {
        "name": "assessment",
        "label": "Assessment type",
        "type": "select",
        "required": true,
        "options": [
          "Practical examination",
          "Internal assessment",
          "Viva / project",
          "Attendance or submission record",
          "Combined assessment"
        ]
      },
      {
        "name": "issue",
        "label": "Specific discrepancy",
        "type": "textarea",
        "required": true
      },
      {
        "name": "policyUrl",
        "label": "Official assessment or grievance policy URL",
        "type": "url",
        "required": true
      },
      {
        "name": "requestDate",
        "label": "Date of original request",
        "type": "date",
        "required": false
      }
    ],
    "nextSteps": [
      "Read the current university or board assessment ordinance and review window.",
      "Compare the published rubric with your own dated assessment records.",
      "Submit a concise request to the designated examination or department office.",
      "Use the formal grievance or ombudsperson route if the first-stage request remains unresolved."
    ]
  }
};
