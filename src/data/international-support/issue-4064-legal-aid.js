const journey = {
  "id": "legal-aid",
  "issue": 4064,
  "title": "Foreign legal aid and community advice centre locator",
  "category": "Legal support",
  "summary": "Locate government-funded legal aid, public advice centres and recognised community support.",
  "tasks": [
    "Select destination country and broad legal issue.",
    "Find official legal-aid eligibility and application page.",
    "Check whether advice is free, means-tested or limited by case type.",
    "Verify organisation recognition, contact details and language support.",
    "Prepare a short issue summary and questions for appointment."
  ],
  "caution": "A directory link is not an endorsement. Confirm fees, eligibility and credentials directly.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://e-justice.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/indian-missions-abroad-new.htm",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Cross-border legal aid referral organiser",
    "description": "Use this guided intake to organise the request and track the response from the institution or competent authority.",
    "fields": [
      {
        "id": "country",
        "label": "Country / jurisdiction",
        "type": "text",
        "required": false
      },
      {
        "id": "matter",
        "label": "Legal matter",
        "type": "select",
        "options": [
          "Family",
          "Employment",
          "Immigration",
          "Housing",
          "Civil dispute",
          "Criminal",
          "Other"
        ],
        "required": false
      },
      {
        "id": "urgency",
        "label": "Urgency",
        "type": "select",
        "options": [
          "Immediate safety concern",
          "Deadline within 7 days",
          "Deadline later",
          "General enquiry"
        ],
        "required": false
      },
      {
        "id": "language",
        "label": "Preferred language / interpreter need",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Legal aid eligibility and means-test criteria",
      "Official legal aid authority / bar referral route",
      "Relevant deadlines and hearing notices",
      "Translation and interpretation availability"
    ],
    "actions": [
      "Contact the official records office or legal aid authority using a verified channel.",
      "Record the request date, response deadline, fees and reference number.",
      "Do not enter student numbers, passport numbers, passwords or confidential records in this planner."
    ]
  }
};
export default journey;
