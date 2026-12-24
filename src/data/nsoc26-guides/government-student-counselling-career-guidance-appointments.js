export default {
  "id": "4813",
  "title": "Student Government Student Counselling and Career Guidance Appointment Directory",
  "summary": "Help students discover government or publicly supported counselling and career-guidance services and prepare for an appointment through verified contact routes.",
  "focus": "Service scope, eligibility, appointment availability, confidentiality and referral procedures vary by provider. This directory must not invent open slots or imply that counselling replaces emergency or specialist care.",
  "jurisdictionNote": "Career guidance may be offered through schools, colleges, National Career Service and state employment offices. Student wellbeing counselling may be offered through separate education or health channels.",
  "steps": [
    {
      "title": "Choose the type of support needed",
      "detail": "Distinguish career exploration, course guidance, job-search support, academic counselling and personal wellbeing support."
    },
    {
      "title": "Find an official provider",
      "detail": "Search the relevant school, university, state department, employment office or government service directory."
    },
    {
      "title": "Check eligibility and service scope",
      "detail": "Read who can use the service, whether it is free, what languages are supported and whether referral is required."
    },
    {
      "title": "Confirm appointment instructions directly",
      "detail": "Use the provider's published contact or booking channel; do not assume a directory listing means a slot is available."
    },
    {
      "title": "Prepare questions and access needs",
      "detail": "Bring only relevant non-sensitive information and request accessibility or language support if needed."
    },
    {
      "title": "Record the follow-up route",
      "detail": "Ask about next steps, referrals and complaint channels; seek urgent support through the appropriate local service if safety is at risk."
    }
  ],
  "checklist": [
    {
      "id": "support",
      "label": "Select career, academic or wellbeing support",
      "detail": "Different services may have different confidentiality rules."
    },
    {
      "id": "provider",
      "label": "Save the provider's official contact and service page",
      "detail": "Check location and target age or student group."
    },
    {
      "id": "eligibility",
      "label": "Confirm service eligibility and any referral requirement",
      "detail": "Do not assume every service is open to all students."
    },
    {
      "id": "appointment",
      "label": "Ask the provider about current appointment availability",
      "detail": "Do not publish personal appointment details."
    },
    {
      "id": "preparation",
      "label": "Prepare questions and accessibility needs",
      "detail": "Avoid sharing unnecessary medical or family history."
    },
    {
      "id": "followup",
      "label": "Record referral and feedback instructions",
      "detail": "Use emergency support for immediate risk."
    }
  ],
  "scenarios": [
    {
      "title": "Directory contact does not respond",
      "response": "Verify the number on the provider's official website and contact the parent department."
    },
    {
      "title": "Student needs both career and wellbeing support",
      "response": "Ask whether separate services or a referral are appropriate; do not treat them as interchangeable."
    },
    {
      "title": "No appointment slots are shown",
      "response": "Contact the provider to ask about its current booking process; do not infer real-time availability."
    }
  ],
  "sourceHints": [
    "National Career Service: https://www.ncs.gov.in/",
    "Ministry of Education: https://www.education.gov.in/",
    "Manodarpan: https://manodarpan.education.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, examination, provider and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Government Student Counselling and Career Guidance Appointment Directory planner",
    "description": "Prepare a non-sensitive enquiry or report. This planner does not submit a complaint or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "supportType",
        "label": "Support type",
        "type": "select",
        "required": true,
        "options": [
          "Career guidance",
          "Course / academic counselling",
          "Student wellbeing counselling",
          "Employment / skills guidance",
          "Other"
        ]
      },
      {
        "name": "provider",
        "label": "School, college or provider",
        "type": "text",
        "required": false
      },
      {
        "name": "language",
        "label": "Preferred service language",
        "type": "text",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "Official service or booking URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Identify the support category and appropriate public provider.",
      "Check the provider's current scope, eligibility and confidentiality information.",
      "Confirm appointment availability directly through the official channel.",
      "Keep appointment details private and use urgent local support if immediate safety is involved."
    ]
  }
};
