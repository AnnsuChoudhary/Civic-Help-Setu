const journey = {
  "id": "special-education",
  "issue": 4055,
  "title": "Special education and disability accommodation rights",
  "category": "Education",
  "summary": "Find education and disability authorities and prepare accommodation enquiries.",
  "tasks": [
    "Identify receiving school and public education or disability authority.",
    "Ask for accessible admissions and accommodation process.",
    "Prepare relevant education records and support information you choose to share.",
    "Request communication in an accessible format and keep responses.",
    "Find official complaint or appeal route if a request is refused."
  ],
  "caution": "Do not upload medical records; share sensitive information only with an authorised provider when necessary.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.un.org/development/desa/disabilities/convention-on-the-rights-of-persons-with-disabilities.html",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Education accommodation request planner",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "support",
        "label": "Support area",
        "type": "select",
        "options": [
          "Learning accommodation",
          "Physical access",
          "Communication",
          "Assistive technology",
          "Other"
        ],
        "required": false
      },
      {
        "id": "school",
        "label": "School / education authority",
        "type": "text",
        "required": false
      },
      {
        "id": "meetingDate",
        "label": "Meeting date",
        "type": "date",
        "required": false
      },
      {
        "id": "request",
        "label": "Accommodation requested",
        "type": "textarea",
        "required": false
      }
    ],
    "documents": [
      "Relevant learning / support plan (share securely with school)",
      "Specific classroom or access barriers",
      "Requested reasonable adjustments and review date",
      "School complaint and appeal procedure"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
