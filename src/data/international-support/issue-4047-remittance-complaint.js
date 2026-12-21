const journey = {
  "id": "remittance-complaint",
  "issue": 4047,
  "title": "International money transfer complaint and tracking",
  "category": "Finance",
  "summary": "Organise evidence for delayed, failed or misdirected remittances and find escalation routes.",
  "tasks": [
    "Collect the transfer receipt and provider reference.",
    "Record date, amount and currencies without exposing full account numbers.",
    "Check provider's official tracing and complaint process.",
    "Ask for written status and expected response timeframe.",
    "Escalate to relevant financial regulator if appropriate."
  ],
  "caution": "Do not share transaction credentials, passwords, OTPs or recipient banking details.",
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
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Money transfer complaint tracker",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "provider",
        "label": "Transfer provider",
        "type": "text",
        "required": false
      },
      {
        "id": "transferDate",
        "label": "Transfer date",
        "type": "date",
        "required": false
      },
      {
        "id": "problem",
        "label": "Problem type",
        "type": "select",
        "options": [
          "Delayed transfer",
          "Incorrect amount",
          "Unexpected fee",
          "Recipient not credited",
          "Suspected fraud"
        ],
        "required": false
      },
      {
        "id": "caseRef",
        "label": "Provider complaint reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Transfer receipt and transaction reference (store securely)",
      "Exchange rate and fee disclosure",
      "Provider complaint and response timeline",
      "Regulator or ombudsman escalation criteria"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
