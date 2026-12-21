const journey = {
  "id": "workplace-discrimination",
  "issue": 4056,
  "title": "Foreign workplace harassment and discrimination reporting",
  "category": "Work and rights",
  "summary": "Find labour inspectorates, equality bodies, legal aid and safe evidence-preservation guidance.",
  "tasks": [
    "If immediate danger, move to safety and contact local emergency support.",
    "Record incidents factually with dates and work context.",
    "Preserve messages and documents lawfully.",
    "Check internal reporting options and independent labour or equality bodies.",
    "Ask a qualified adviser about deadlines, confidentiality and retaliation protections."
  ],
  "caution": "Avoid confrontation if it could increase risk. Protections vary by jurisdiction.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.ilo.org/international-labour-standards",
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
    "title": "Workplace concern and evidence organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "issueType",
        "label": "Concern type",
        "type": "select",
        "options": [
          "Harassment",
          "Discrimination",
          "Retaliation",
          "Bullying",
          "Other"
        ],
        "required": false
      },
      {
        "id": "incidentDate",
        "label": "Most recent incident date",
        "type": "date",
        "required": false
      },
      {
        "id": "workplace",
        "label": "Employer / workplace",
        "type": "text",
        "required": false
      },
      {
        "id": "safeContact",
        "label": "Safe contact or reporting channel",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Dated factual incident notes",
      "Relevant policy and reporting route",
      "Witness details kept privately",
      "Union, worker representative or regulator contact options"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
