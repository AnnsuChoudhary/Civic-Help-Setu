export default {
  "id": "4811",
  "title": "Student University Fieldwork Permission and Travel Approval Guide",
  "summary": "Help students prepare institutional permission for surveys, field visits and academic travel, including safety planning, consent and expense-rule checks.",
  "focus": "Permission requirements depend on the university, department, research ethics review, field location, participant group and funding conditions. A university approval does not replace any separate local permit, ethics clearance or participant consent that applies. Do not include participant personal data in public enquiries.",
  "jurisdictionNote": "The department, research supervisor, institutional ethics committee, university administration and relevant local authority may each have a distinct role. Verify requirements before travel or data collection.",
  "steps": [
    {
      "title": "Define the fieldwork activity and location",
      "detail": "Describe the academic purpose, dates, locations, methods, participants and supervising department."
    },
    {
      "title": "Check university and department rules",
      "detail": "Read the current fieldwork, travel, attendance, insurance and risk-assessment procedures."
    },
    {
      "title": "Confirm ethics and participant safeguards",
      "detail": "Ask whether ethics review, informed consent, child-safeguarding or data-protection approval is required before recruitment."
    },
    {
      "title": "Prepare a safety and travel plan",
      "detail": "Record transport, accommodation, emergency contacts, accessibility needs and check-in arrangements."
    },
    {
      "title": "Request written approval before departure",
      "detail": "Submit through the supervisor or designated office and obtain the required written authorisation."
    },
    {
      "title": "Follow expense and post-visit requirements",
      "detail": "Check the funding sanction for advance, reimbursement, receipts, report and asset rules; submit only through official channels."
    }
  ],
  "checklist": [
    {
      "id": "scope",
      "label": "Prepare a concise fieldwork plan",
      "detail": "Include purpose, methods, location and proposed dates."
    },
    {
      "id": "permission",
      "label": "Save the university's current permission and travel policy",
      "detail": "Confirm approval sequence and lead time."
    },
    {
      "id": "ethics",
      "label": "Check whether ethics or consent approval applies",
      "detail": "Do not begin participant research before required clearance."
    },
    {
      "id": "safety",
      "label": "Complete the required risk and emergency plan",
      "detail": "Use extra safeguards for remote or higher-risk locations."
    },
    {
      "id": "approval",
      "label": "Keep written supervisor and institutional approval",
      "detail": "Verbal permission may not satisfy university rules."
    },
    {
      "id": "expenses",
      "label": "Read the funding sanction and finance instructions",
      "detail": "Do not assume every travel or purchase cost is reimbursable."
    }
  ],
  "scenarios": [
    {
      "title": "Field site changes after approval",
      "response": "Ask the supervisor or approving office whether an amendment is required before proceeding."
    },
    {
      "title": "Research involves children or sensitive personal data",
      "response": "Seek the institution's ethics and safeguarding guidance before collecting information."
    },
    {
      "title": "Travel is urgent but approval is pending",
      "response": "Contact the designated authority; do not treat an unapproved plan as authorised."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "Anusandhan National Research Foundation: https://anrfonline.in/",
    "Ministry of Education: https://www.education.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected funding scheme, host institution, state and award year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "University Fieldwork Permission and Travel Approval Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an approval, expense claim or fellowship report.",
    "fields": [
      {
        "name": "university",
        "label": "University / institution",
        "type": "text",
        "required": true
      },
      {
        "name": "department",
        "label": "Department / programme",
        "type": "text",
        "required": true
      },
      {
        "name": "fieldwork",
        "label": "Fieldwork purpose and method",
        "type": "textarea",
        "required": true
      },
      {
        "name": "location",
        "label": "Proposed location / state",
        "type": "text",
        "required": true
      },
      {
        "name": "approvalStage",
        "label": "Approval stage",
        "type": "select",
        "required": true,
        "options": [
          "Planning",
          "Supervisor review",
          "Ethics review required",
          "Submitted to department",
          "University approval pending",
          "Approved",
          "Amendment required"
        ]
      },
      {
        "name": "policyUrl",
        "label": "Official university policy or form URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Identify every approval required by the university and field location.",
      "Confirm ethics, consent and safeguarding requirements before participant contact.",
      "Submit the travel and safety plan through the official institutional route.",
      "Follow the funding sanction and retain written approval and expense evidence."
    ]
  }
};
