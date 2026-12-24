export default {
  "id": "4832",
  "title": "Student Academic Bank of Credits Account and Credit Transfer Help Guide",
  "summary": "Understand Academic Bank of Credits account access, credit display, institution mapping and the official process for transfer or correction requests.",
  "focus": "Credit transfer is subject to applicable UGC regulations and participating-institution decisions. A credit display does not itself guarantee admission, equivalence or transfer approval.",
  "jurisdictionNote": "Credit accumulation, validity, transfer and redemption depend on regulations, programme rules and the receiving institution.",
  "steps": [
    {
      "title": "Confirm account and identity linkage",
      "detail": "Use the official ABC portal and verify the account is associated with the correct student and institution records."
    },
    {
      "title": "Check participating institutions",
      "detail": "Confirm sending and receiving institutions, programme and academic year."
    },
    {
      "title": "Review the credit statement",
      "detail": "Compare course names, credits and semester with the university transcript."
    },
    {
      "title": "Identify the specific request",
      "detail": "Separate missing credit, incorrect mapping, institution-linking issue and transfer or redemption enquiry."
    },
    {
      "title": "Contact the university ABC nodal officer",
      "detail": "Ask which records and approval steps apply under current institutional rules."
    },
    {
      "title": "Track the decision and updated statement",
      "detail": "Retain acknowledgement and confirm receiving-institution acceptance where relevant."
    }
  ],
  "checklist": [
    {
      "id": "account",
      "label": "Access ABC only through its official portal",
      "detail": "Do not share passwords or OTPs."
    },
    {
      "id": "institution",
      "label": "Confirm sending and receiving institution participation",
      "detail": "Check current programme rules."
    },
    {
      "id": "credits",
      "label": "Compare ABC statement with official transcript",
      "detail": "Record course and credit discrepancies."
    },
    {
      "id": "rule",
      "label": "Check current UGC and institution rules",
      "detail": "Do not assume every credit is transferable."
    },
    {
      "id": "request",
      "label": "Contact the university ABC nodal officer",
      "detail": "Ask for correction or transfer steps in writing."
    },
    {
      "id": "outcome",
      "label": "Save the written decision and updated statement",
      "detail": "A submitted request is not an approved transfer."
    }
  ],
  "scenarios": [
    {
      "title": "Credits are missing",
      "response": "Ask the issuing institution whether the course record was transmitted correctly."
    },
    {
      "title": "Institution is unavailable",
      "response": "Confirm participation and account-linking steps with the ABC nodal officer."
    },
    {
      "title": "Receiving university rejects a displayed credit",
      "response": "Request the applicable programme and transfer rule in writing; visibility does not establish equivalence."
    }
  ],
  "sourceHints": [
    "Academic Bank of Credits: https://abc.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/",
    "National Academic Depository: https://nad.gov.in/"
  ],
  "workflow": {
    "heading": "Academic Bank of Credits support planner",
    "description": "Record course and institution information for a university enquiry without entering account credentials.",
    "fields": [
      {
        "name": "sending",
        "label": "Sending institution",
        "type": "text",
        "required": true
      },
      {
        "name": "receiving",
        "label": "Receiving institution",
        "type": "text",
        "required": false
      },
      {
        "name": "programme",
        "label": "Programme and academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "ABC issue type",
        "type": "select",
        "required": true,
        "options": [
          "Account or institution mapping",
          "Missing credit",
          "Incorrect course or credit value",
          "Transfer / redemption enquiry",
          "Recognition by receiving institution"
        ]
      },
      {
        "name": "course",
        "label": "Course / semester reference",
        "type": "text",
        "required": false
      },
      {
        "name": "url",
        "label": "Official ABC or UGC rule URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Compare the ABC statement with the official transcript and programme record.",
      "Check current UGC regulations and both institutions' transfer rules.",
      "Contact the university ABC nodal officer and retain the written response.",
      "Confirm the updated statement and receiving-institution decision before relying on a transfer."
    ]
  }
};
