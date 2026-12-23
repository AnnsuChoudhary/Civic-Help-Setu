export default {
  "id": "4854",
  "title": "Student Sports Injury Insurance Claim and Institution Support Guide",
  "summary": "A claim-preparation checklist for students injured during institution-supported sports activity, including policy verification and official insurer escalation.",
  "focus": "Helps organise policy and incident evidence; it does not determine coverage, liability, reimbursement or medical fitness.",
  "jurisdictionNote": "Coverage, exclusions, notification periods, approved providers and claim documents depend on the actual policy, insurer, institution and event.",
  "steps": [
    {
      "title": "Prioritise medical care and identify the incident",
      "detail": "Prioritise medical attention and follow the treating clinician's advice; do not delay care to complete paperwork."
    },
    {
      "title": "Retrieve the current official notice or policy",
      "detail": "Identify the event organiser, institution and policy or group-insurance administrator, if one was issued."
    },
    {
      "title": "Check applicable conditions and evidence",
      "detail": "Read the current policy schedule and wording for covered activities, exclusions, notification requirements and claim process."
    },
    {
      "title": "Prepare the required information safely",
      "detail": "Record the incident date, location, event details and institutional supervisor using the official incident-report route."
    },
    {
      "title": "Submit or notify through the official channel",
      "detail": "Ask the insurer or institution which medical bills, certificates and claim forms are required; submit only through its secure official channel."
    },
    {
      "title": "Track acknowledgement and published follow-up",
      "detail": "Retain claim acknowledgement and ask for the written reason and appeal or grievance route if the claim is queried or declined."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Prioritise medical care and record the incident",
      "detail": "Prioritise medical attention and follow the treating clinician's advice; do not delay care to complete paperwork."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or policy",
      "detail": "Identify the event organiser, institution and policy or group-insurance administrator, if one was issued."
    },
    {
      "id": "item-3",
      "label": "Verify conditions and any stated time limits",
      "detail": "Read the current policy schedule and wording for covered activities, exclusions, notification requirements and claim process."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required evidence",
      "detail": "Record the incident date, location, event details and institutional supervisor using the official incident-report route."
    },
    {
      "id": "item-5",
      "label": "Record official submission or notification proof",
      "detail": "Ask the insurer or institution which medical bills, certificates and claim forms are required; submit only through its secure official channel."
    },
    {
      "id": "item-6",
      "label": "Save written updates and escalation details",
      "detail": "Retain claim acknowledgement and ask for the written reason and appeal or grievance route if the claim is queried or declined."
    }
  ],
  "scenarios": [
    {
      "title": "The policy document cannot be located",
      "response": "Ask the institution's sports office or finance/insurance administrator for the policy schedule and insurer contact."
    },
    {
      "title": "The injury occurred during travel or an informal activity",
      "response": "Do not assume the activity is covered; ask the insurer to interpret the policy wording for the exact circumstances."
    },
    {
      "title": "A claim is delayed or rejected",
      "response": "Request the insurer's written status or decision and use the grievance route stated in the policy; this guide does not promise payment."
    }
  ],
  "sourceHints": [
    "Insurance Regulatory and Development Authority of India: https://irdai.gov.in/ — insurer and policyholder grievance information.",
    "National Consumer Helpline: https://consumerhelpline.gov.in/ — consumer grievance support where applicable.",
    "Use the institution's current group policy, event notice and insurer's official claim documents."
  ],
  "workflow": {
    "heading": "Sports injury insurance claim preparation",
    "description": "Organise the incident, policy details and insurer follow-up without sharing medical records here.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution or sports organiser",
        "type": "text",
        "required": true
      },
      {
        "name": "policy",
        "label": "Policy or group cover reference (masked)",
        "type": "text",
        "required": true
      },
      {
        "name": "incidentDate",
        "label": "Incident date",
        "type": "date",
        "required": true
      },
      {
        "name": "activity",
        "label": "Sport or institution-supported activity",
        "type": "text",
        "required": true
      },
      {
        "name": "claimStage",
        "label": "Current claim stage",
        "type": "select",
        "required": true,
        "options": [
          "Not notified",
          "Notice sent",
          "Documents requested",
          "Under review",
          "Queried or declined"
        ]
      },
      {
        "name": "questions",
        "label": "Questions for insurer or institution",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Obtain the current policy wording and claim form from the institution or insurer.",
      "Confirm covered activity, exclusions and notification deadlines directly with the insurer.",
      "Submit only required evidence through the insurer's secure official channel.",
      "Keep the claim acknowledgement and request written reasons for any query or rejection."
    ]
  }
};