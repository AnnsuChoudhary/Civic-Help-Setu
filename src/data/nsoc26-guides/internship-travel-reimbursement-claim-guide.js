export default {
  "id": "4844",
  "title": "Student Public Internship Travel Reimbursement Claim Guide",
  "summary": "A claim-readiness workflow for travel undertaken under a public internship programme, including policy checks, expense evidence and official follow-up.",
  "focus": "Helps interns organise a claim according to the published scheme rules; it does not calculate entitlement or guarantee reimbursement.",
  "jurisdictionNote": "Permitted journeys, fare classes, caps, approvals, deadlines and payment timelines vary by programme, cohort and host department.",
  "steps": [
    {
      "title": "Identify the internship programme and travel policy",
      "detail": "Identify the internship programme, host department, cohort and applicable travel-support notice."
    },
    {
      "title": "Retrieve the exact current requirements",
      "detail": "Check whether the journey required prior approval and whether the policy covers local travel, intercity travel or both."
    },
    {
      "title": "Check records and identify any mismatch",
      "detail": "Read the current rules for permitted modes, fare class, caps, dates, booking conditions and excluded expenses."
    },
    {
      "title": "Verify evidence, format and approval needs",
      "detail": "Organise tickets, receipts, travel approvals and attendance or event evidence in the format requested by the programme."
    },
    {
      "title": "Confirm the official appointment or claim route",
      "detail": "Ask the nodal officer which claim form, submission window and verification stages apply; do not infer a deadline from another cohort."
    },
    {
      "title": "Submit or attend and retain written proof",
      "detail": "Submit through the official channel and retain the acknowledgement, claim reference and written clarification for any queried item."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the internship programme and travel policy",
      "detail": "Identify the internship programme, host department, cohort and applicable travel-support notice."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or policy",
      "detail": "Check whether the journey required prior approval and whether the policy covers local travel, intercity travel or both."
    },
    {
      "id": "item-3",
      "label": "Review the required records and conditions",
      "detail": "Read the current rules for permitted modes, fare class, caps, dates, booking conditions and excluded expenses."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required supporting documents",
      "detail": "Organise tickets, receipts, travel approvals and attendance or event evidence in the format requested by the programme."
    },
    {
      "id": "item-5",
      "label": "Verify the official submission or appointment channel",
      "detail": "Ask the nodal officer which claim form, submission window and verification stages apply; do not infer a deadline from another cohort."
    },
    {
      "id": "item-6",
      "label": "Retain acknowledgement, memo or claim reference",
      "detail": "Submit through the official channel and retain the acknowledgement, claim reference and written clarification for any queried item."
    }
  ],
  "scenarios": [
    {
      "title": "Travel was booked before approval",
      "response": "Check the policy for retrospective approval; do not assume the expense will be reimbursed."
    },
    {
      "title": "A receipt is missing",
      "response": "Ask the programme office which alternative evidence, if any, it accepts before submitting an incomplete claim."
    },
    {
      "title": "Claim status remains pending",
      "response": "Use the official claim reference to ask the designated finance or programme office for the current stage and any missing document."
    }
  ],
  "sourceHints": [
    "Ministry of Skill Development and Entrepreneurship: https://www.msde.gov.in/ — public skill and internship programme information.",
    "National Government Services Portal: https://services.india.gov.in/ — discover official public programme channels.",
    "Use the internship cohort's travel policy, approval notice and host department's claim instructions."
  ],
  "workflow": {
    "heading": "Internship travel reimbursement claim preparation",
    "description": "Organise a reimbursement enquiry for approved internship travel and verify the applicable scheme rules.",
    "fields": [
      {
        "name": "host",
        "label": "Host department or institution",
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
        "name": "travelPeriod",
        "label": "Travel dates",
        "type": "text",
        "required": true
      },
      {
        "name": "travelType",
        "label": "Travel category",
        "type": "select",
        "required": true,
        "options": [
          "Official duty travel",
          "Joining or reporting travel",
          "Training or field visit",
          "Other"
        ]
      },
      {
        "name": "approval",
        "label": "Prior travel approval status",
        "type": "select",
        "required": true,
        "options": [
          "Written approval",
          "Verbal guidance only",
          "No approval yet",
          "Not applicable or unclear"
        ]
      },
      {
        "name": "claimUrl",
        "label": "Official reimbursement policy or portal URL",
        "type": "url",
        "required": true
      },
      {
        "name": "claimSummary",
        "label": "Expense heads and clarification needed",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Check the internship order and written travel reimbursement policy before making a claim.",
      "Verify eligible travel class, fare caps, approval requirements and submission deadlines.",
      "Prepare only the receipts and proof explicitly required by the host authority.",
      "Submit through the official finance channel and retain the claim acknowledgement."
    ]
  }
};