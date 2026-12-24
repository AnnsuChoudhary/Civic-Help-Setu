export default {
  "id": "4835",
  "title": "Student Apprenticeship Stipend Delay and Grievance Route Guide",
  "summary": "Check apprenticeship contract, attendance and stipend records and prepare a documented follow-up for a delayed or disputed stipend.",
  "focus": "This guide organises a grievance but does not calculate legal entitlement, promise payment or replace the registered contract and current rules.",
  "jurisdictionNote": "Stipend rates, payment cycles and grievance channels depend on trade, contract, applicable rules and establishment.",
  "steps": [
    {
      "title": "Check the registered contract",
      "detail": "Confirm contract status, trade, establishment and stipend clause."
    },
    {
      "title": "Compare attendance records",
      "detail": "Check the disputed month, approved attendance, leave and corrections."
    },
    {
      "title": "Review current stipend rules",
      "detail": "Use the contract and current official rules; do not assume a universal payment date."
    },
    {
      "title": "Request a written reconciliation",
      "detail": "Ask the establishment for month-wise amounts, payment dates and reasons for any hold."
    },
    {
      "title": "Raise an official grievance",
      "detail": "Use the apprenticeship portal or published Adviser / Board route and retain the reference."
    },
    {
      "title": "Track the response securely",
      "detail": "Record dates and status without publishing bank or account details."
    }
  ],
  "checklist": [
    {
      "id": "contract",
      "label": "Keep the registered contract and stipend clause",
      "detail": "Do not rely on a verbal promise."
    },
    {
      "id": "attendance",
      "label": "Check approved attendance and leave",
      "detail": "Ask for correction if the record is inaccurate."
    },
    {
      "id": "period",
      "label": "List affected months and payment status",
      "detail": "Keep financial details private."
    },
    {
      "id": "reconciliation",
      "label": "Request a written month-wise explanation",
      "detail": "Ask which rule or contract clause is relied on."
    },
    {
      "id": "grievance",
      "label": "Submit through the official channel",
      "detail": "Keep acknowledgement and follow-up dates."
    },
    {
      "id": "resolution",
      "label": "Confirm payment or written resolution",
      "detail": "Check related apprenticeship records are updated."
    }
  ],
  "scenarios": [
    {
      "title": "Attendance is incorrect",
      "response": "Ask the supervisor to reconcile the attendance register and preserve the response."
    },
    {
      "title": "No reason is given for delay",
      "response": "Request written payment status and use the competent grievance route if unresolved."
    },
    {
      "title": "Amount differs from contract",
      "response": "Compare contract and current rules, then seek a written calculation from the establishment."
    }
  ],
  "sourceHints": [
    "Apprenticeship India: https://www.apprenticeshipindia.gov.in/",
    "Directorate General of Training: https://dgt.gov.in/",
    "Ministry of Skill Development and Entrepreneurship: https://www.msde.gov.in/",
    "Use the relevant Board of Apprenticeship Training / Board of Practical Training or Apprenticeship Adviser where applicable."
  ],
  "workflow": {
    "heading": "Apprenticeship stipend delay planner",
    "description": "Prepare a month-wise enquiry without entering bank credentials or account numbers.",
    "fields": [
      {
        "name": "trade",
        "label": "Trade / contract reference (no account number)",
        "type": "text",
        "required": true
      },
      {
        "name": "establishment",
        "label": "Establishment name",
        "type": "text",
        "required": true
      },
      {
        "name": "period",
        "label": "Month(s) affected",
        "type": "text",
        "required": true
      },
      {
        "name": "attendance",
        "label": "Attendance status",
        "type": "select",
        "required": true,
        "options": [
          "Approved",
          "Pending approval",
          "Correction requested",
          "Not available"
        ]
      },
      {
        "name": "payment",
        "label": "Payment status",
        "type": "select",
        "required": true,
        "options": [
          "Not credited",
          "Partially credited",
          "Amount differs",
          "Marked paid but not received",
          "Reason not provided"
        ]
      },
      {
        "name": "url",
        "label": "Official contract or grievance URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Compare the contract and current stipend rules for the affected period.",
      "Ask the establishment to reconcile attendance and payment status in writing.",
      "Use the official Apprenticeship Adviser or Board grievance route.",
      "Never send bank credentials, OTPs or full account details in a public complaint."
    ]
  }
};
