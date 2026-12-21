const journey = {
  "id": "school-transfer",
  "issue": 4054,
  "title": "Overseas school admission and education records transfer",
  "category": "Education",
  "summary": "Prepare school records, transcripts, language assessments and admission enquiries.",
  "tasks": [
    "Identify local education authority and school admission calendar.",
    "Request transcripts, attendance and grade-level records.",
    "Ask receiving school which translations or certified copies it accepts.",
    "Check whether language or placement assessments are required.",
    "Keep applications and written admission decisions."
  ],
  "caution": "Admission and grade-equivalency decisions belong to the receiving school or authority.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/education",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/education",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Overseas school admission and transfer organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "grade",
        "label": "Grade / year level",
        "type": "text",
        "required": false
      },
      {
        "id": "startDate",
        "label": "Expected start date",
        "type": "date",
        "required": false
      },
      {
        "id": "curriculum",
        "label": "Curriculum preference",
        "type": "select",
        "options": [
          "Local",
          "International",
          "National curriculum",
          "Specialist",
          "Undecided"
        ],
        "required": false
      },
      {
        "id": "school",
        "label": "Target school / authority",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Previous school reports and transcripts",
      "Transfer / leaving certificate",
      "Immunisation and health records required by school",
      "Language support, placement and admissions deadlines"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
