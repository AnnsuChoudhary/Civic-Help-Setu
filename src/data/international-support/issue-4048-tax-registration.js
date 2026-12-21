const journey = {
  "id": "tax-registration",
  "issue": 4048,
  "title": "Foreign tax identification and filing resources",
  "category": "Finance",
  "summary": "Find official tax registration, filing calendars and forms without calculating tax liability.",
  "tasks": [
    "Identify country and relevant tax year.",
    "Check official tax-residence and registration guidance.",
    "Find tax authority's official registration portal.",
    "Record filing dates and extension rules from the authority.",
    "Ask a qualified tax professional about cross-border obligations."
  ],
  "caution": "This guide does not determine tax residence, calculate tax or provide tax advice.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.oecd.org/tax/",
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
    "title": "Tax registration readiness planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "taxCountry",
        "label": "Tax jurisdiction",
        "type": "text",
        "required": false
      },
      {
        "id": "status",
        "label": "Work / residence status",
        "type": "select",
        "options": [
          "Employee",
          "Self-employed",
          "Student",
          "Retired",
          "Other"
        ],
        "required": false
      },
      {
        "id": "incomeStart",
        "label": "Income start date",
        "type": "date",
        "required": false
      },
      {
        "id": "taxOffice",
        "label": "Tax authority / portal",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Tax identification registration requirements",
      "Residence and source-of-income records",
      "Employer or payer details",
      "Filing dates and official payment instructions"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
