const journey = {
  "id": "workplace-injury",
  "issue": 4057,
  "title": "International workplace injury and compensation preparation",
  "category": "Work and rights",
  "summary": "Document workplace injuries and locate occupational safety and compensation channels.",
  "tasks": [
    "Seek medical or emergency assistance when needed.",
    "Follow workplace incident-reporting and local safety requirements.",
    "Keep incident reports and relevant records securely.",
    "Identify workers' compensation or insurance administrator.",
    "Check claim deadlines and appeal routes with the official authority."
  ],
  "caution": "This planner does not assess medical fitness, liability or compensation eligibility.",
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
      "url": "https://www.usa.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Workplace injury claim preparation planner",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "injuryDate",
        "label": "Incident date",
        "type": "date",
        "required": false
      },
      {
        "id": "injuryType",
        "label": "Injury category",
        "type": "text",
        "required": false
      },
      {
        "id": "employer",
        "label": "Employer / workplace",
        "type": "text",
        "required": false
      },
      {
        "id": "claimRef",
        "label": "Insurer / claim reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Medical assessment and treatment records stored securely",
      "Incident report and employer notification",
      "Wage / work schedule evidence",
      "Claim deadlines, insurer contact and appeal steps"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
