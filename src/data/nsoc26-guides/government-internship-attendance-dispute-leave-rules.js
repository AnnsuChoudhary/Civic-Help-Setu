export default {
  "id": "4845",
  "title": "Student Government Internship Attendance Dispute and Leave Rules Guide",
  "summary": "A notice-based guide to checking attendance calculations, permitted leave, supervisor records and official dispute routes for government internships.",
  "focus": "Helps interns organise attendance evidence and ask for a review; it does not determine attendance eligibility or promise stipend payment.",
  "jurisdictionNote": "Attendance thresholds, leave entitlements, holidays, absence regularisation and grievance channels vary by internship scheme and cohort notice.",
  "steps": [
    {
      "title": "Identify the programme and issuing authority",
      "detail": "Identify the internship scheme, host department, cohort and version of the terms accepted at joining."
    },
    {
      "title": "Retrieve the governing policy or certificate record",
      "detail": "Retrieve the official attendance and leave policy, including how holidays, field duty, remote work and approved absence are recorded."
    },
    {
      "title": "Compare the record and identify the exact issue",
      "detail": "Compare the disputed attendance entry with personal contemporaneous records and supervisor communications."
    },
    {
      "title": "Ask the responsible office for clarification",
      "detail": "Ask the host supervisor or nodal officer to explain the calculation and identify the specific dates or entries in dispute."
    },
    {
      "title": "Submit a documented correction or review request",
      "detail": "Prepare a factual correction request with only relevant evidence and submit it through the published programme channel."
    },
    {
      "title": "Retain the acknowledgement and verify the outcome",
      "detail": "Retain the acknowledgement and written decision; use the stated grievance or review route if the dispute remains unresolved."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the programme, cohort and responsible office",
      "detail": "Identify the internship scheme, host department, cohort and version of the terms accepted at joining."
    },
    {
      "id": "item-2",
      "label": "Save the current official policy or record",
      "detail": "Retrieve the official attendance and leave policy, including how holidays, field duty, remote work and approved absence are recorded."
    },
    {
      "id": "item-3",
      "label": "Identify the exact discrepancy and relevant dates",
      "detail": "Compare the disputed attendance entry with personal contemporaneous records and supervisor communications."
    },
    {
      "id": "item-4",
      "label": "Gather only relevant supporting evidence",
      "detail": "Ask the host supervisor or nodal officer to explain the calculation and identify the specific dates or entries in dispute."
    },
    {
      "id": "item-5",
      "label": "Submit through the issuer or host's official channel",
      "detail": "Prepare a factual correction request with only relevant evidence and submit it through the published programme channel."
    },
    {
      "id": "item-6",
      "label": "Retain acknowledgement and written decision",
      "detail": "Retain the acknowledgement and written decision; use the stated grievance or review route if the dispute remains unresolved."
    }
  ],
  "scenarios": [
    {
      "title": "A holiday or field visit is marked absent",
      "response": "Check the scheme's attendance definitions and request the supervisor to verify the official duty or holiday record."
    },
    {
      "title": "Leave approval was verbal",
      "response": "Ask the supervisor whether the programme accepts retrospective written confirmation and what evidence is needed."
    },
    {
      "title": "Stipend is affected by an attendance dispute",
      "response": "Request the written attendance calculation and the applicable stipend rule; do not assume payment is guaranteed or forfeited."
    }
  ],
  "sourceHints": [
    "Ministry of Skill Development and Entrepreneurship: https://www.msde.gov.in/ — official skill and internship programme information.",
    "National Career Service: https://www.ncs.gov.in/ — official career and employment services.",
    "Use the specific internship cohort notice, host department's attendance policy and published grievance procedure."
  ],
  "workflow": {
    "heading": "Internship attendance and leave clarification",
    "description": "Prepare a documented query about attendance entries, leave rules or an internship attendance dispute.",
    "fields": [
      {
        "name": "department",
        "label": "Government department or host institution",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Internship programme and cohort",
        "type": "text",
        "required": true
      },
      {
        "name": "period",
        "label": "Attendance period in question",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "Attendance or leave issue",
        "type": "select",
        "required": true,
        "options": [
          "Incorrect attendance entry",
          "Leave request",
          "Medical or authorised absence",
          "Attendance shortfall notice",
          "Portal mismatch"
        ]
      },
      {
        "name": "policyUrl",
        "label": "Official internship policy or notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "summary",
        "label": "Factual summary and dates",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Retrieve the current internship order, attendance policy and leave provisions.",
      "Compare attendance records with approved leave or supervisor communications.",
      "Raise a factual correction request with the designated internship coordinator.",
      "Keep the written response and follow the published review or appeal route if available."
    ]
  }
};