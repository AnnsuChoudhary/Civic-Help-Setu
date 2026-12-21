const journey = {
  "id": "assisted-reproduction",
  "issue": 4052,
  "title": "Foreign surrogacy and assisted reproduction legal boundaries",
  "category": "Family and documents",
  "summary": "Locate official Indian and destination-country rules and professional-advice routes.",
  "tasks": [
    "Identify destination country and relevant Indian legal context.",
    "Read current official legislation and regulator guidance in both jurisdictions.",
    "Check parentage, citizenship, immigration and birth-registration implications.",
    "Obtain independent advice from qualified professionals in each jurisdiction.",
    "Do not sign or pay under pressure before legal and safeguarding checks."
  ],
  "caution": "Laws may prohibit or restrict arrangements. This is not legal or medical advice.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/",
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
    "title": "Assisted reproduction cross-border planning organiser",
    "description": "Use this guided intake to prepare questions and organise next steps. Share sensitive records only through the official secure channel.",
    "fields": [
      {
        "id": "destination",
        "label": "Treatment destination",
        "type": "text",
        "required": false
      },
      {
        "id": "residence",
        "label": "Residence country",
        "type": "text",
        "required": false
      },
      {
        "id": "stage",
        "label": "Current stage",
        "type": "select",
        "options": [
          "Research",
          "Clinic consultation",
          "Treatment planning",
          "Pregnancy / birth",
          "Parentage / registration"
        ],
        "required": false
      },
      {
        "id": "clinic",
        "label": "Licensed clinic / authority",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Licensed clinic and regulator verification",
      "Consent and counselling requirements",
      "Parentage, citizenship and birth-registration rules",
      "Travel, insurance and follow-up care arrangements"
    ],
    "actions": [
      "Confirm the correct official agency, school, employer or insurer for the jurisdiction.",
      "Record dates, case references and the name of the office contacted.",
      "If there is immediate danger or a medical emergency, use local emergency services; do not rely on this planner."
    ]
  }
};
export default journey;
