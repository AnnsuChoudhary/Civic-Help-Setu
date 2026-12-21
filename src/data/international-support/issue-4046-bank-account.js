const journey = {
  "id": "bank-account",
  "issue": 4046,
  "title": "Foreign bank account opening and consumer protection",
  "category": "Finance",
  "summary": "Understand common account-opening documents and locate regulators and deposit-protection information.",
  "tasks": [
    "Check whether residence status permits the account type.",
    "Ask the bank for its official document and fee schedule.",
    "Compare account charges, minimum balances and transfer fees.",
    "Find the country's banking regulator and deposit-protection scheme.",
    "Keep application outcomes and complaint references securely."
  ],
  "caution": "Never enter online-banking credentials, PINs, OTPs or full card details.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.worldbank.org/en/topic/financialinclusion",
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
    "title": "Bank account readiness planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "accountUse",
        "label": "Account purpose",
        "type": "select",
        "options": [
          "Everyday banking",
          "Salary",
          "Student",
          "Savings",
          "Business"
        ],
        "required": false
      },
      {
        "id": "residence",
        "label": "Residence status",
        "type": "select",
        "options": [
          "Resident",
          "New arrival",
          "Non-resident",
          "Temporary visitor"
        ],
        "required": false
      },
      {
        "id": "bank",
        "label": "Bank under consideration",
        "type": "text",
        "required": false
      },
      {
        "id": "fees",
        "label": "Fee / deposit questions",
        "type": "textarea",
        "required": false
      }
    ],
    "documents": [
      "Accepted identity and address evidence",
      "Tax residency self-certification requirements",
      "Fee schedule and minimum-balance terms",
      "Deposit protection and complaint route"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
