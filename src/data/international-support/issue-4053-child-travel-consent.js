const journey = {
  "id": "child-travel-consent",
  "issue": 4053,
  "title": "Child travel consent and guardianship documents",
  "category": "Family and documents",
  "summary": "Check border, airline and guardian-document requirements for children travelling internationally.",
  "tasks": [
    "Confirm child's route, nationality and travel companions.",
    "Check official border and airline rules for one-parent or unaccompanied travel.",
    "Ask whether consent, custody or guardianship documents are required.",
    "Confirm translation, notarisation or apostille requirements.",
    "Carry emergency contacts and relevant court documents securely."
  ],
  "caution": "Requirements differ by route, airline and custody circumstances; confirm with each authority.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/consular-services.htm",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Child travel consent checklist",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "travelDate",
        "label": "Travel date",
        "type": "date",
        "required": false
      },
      {
        "id": "route",
        "label": "Countries / route",
        "type": "text",
        "required": false
      },
      {
        "id": "traveller",
        "label": "Accompanying adult",
        "type": "select",
        "options": [
          "Both parents",
          "One parent",
          "Guardian",
          "School / group",
          "Child travelling alone"
        ],
        "required": false
      },
      {
        "id": "consent",
        "label": "Consent document status",
        "type": "select",
        "options": [
          "Not started",
          "Drafted",
          "Signed",
          "Notarised / certified",
          "Not required (officially confirmed)"
        ],
        "required": false
      }
    ],
    "documents": [
      "Child's passport and visa requirements",
      "Consent letter wording and signing rules",
      "Custody / guardianship evidence where applicable",
      "Airline and border authority requirements"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
