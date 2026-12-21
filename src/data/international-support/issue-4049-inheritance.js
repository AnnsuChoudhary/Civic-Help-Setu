const journey = {
  "id": "inheritance",
  "issue": 4049,
  "title": "International inheritance and estate administration",
  "category": "Family and documents",
  "summary": "Locate probate, court, consular and legal-aid resources for cross-border estates.",
  "tasks": [
    "List countries where the person lived and where assets may be located.",
    "Identify probate or succession authority in each jurisdiction.",
    "Check whether a will, death certificate or certified translation is required.",
    "Ask about deadlines, representation and document authentication.",
    "Seek independent legal advice before distributing estate assets."
  ],
  "caution": "Inheritance rules can conflict across jurisdictions; this checklist does not determine entitlement.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/consular-services.htm",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Cross-border estate document organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "deceasedCountry",
        "label": "Country of death / estate",
        "type": "text",
        "required": false
      },
      {
        "id": "relationship",
        "label": "Relationship to deceased",
        "type": "select",
        "options": [
          "Spouse / partner",
          "Child",
          "Parent",
          "Sibling",
          "Other"
        ],
        "required": false
      },
      {
        "id": "will",
        "label": "Will status",
        "type": "select",
        "options": [
          "Known will",
          "No known will",
          "Unknown"
        ],
        "required": false
      },
      {
        "id": "representative",
        "label": "Estate representative / lawyer",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Death certificate and certified copies",
      "Will / probate / succession documents",
      "Asset and liability inventory",
      "Translation, apostille or legalisation requirements"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
