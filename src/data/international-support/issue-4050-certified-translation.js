const journey = {
  "id": "certified-translation",
  "issue": 4050,
  "title": "Cross-border translation and certified-copy planner",
  "category": "Family and documents",
  "summary": "Check when certified translations, notarisation, apostilles or consular legalisation may be needed.",
  "tasks": [
    "Ask receiving authority which language and translator credentials it accepts.",
    "Confirm whether original, certified copy or notarised copy is required.",
    "Check whether an apostille or consular legalisation applies.",
    "Verify competent authority and document format before paying a provider.",
    "Keep copies and receipts while protecting original documents."
  ],
  "caution": "An apostille does not certify the truth of document contents or guarantee acceptance.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions/specialised-sections/apostille",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Certified translation requirements planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "document",
        "label": "Document type",
        "type": "select",
        "options": [
          "Birth / marriage certificate",
          "Academic record",
          "Court document",
          "Identity document",
          "Other"
        ],
        "required": false
      },
      {
        "id": "issuingCountry",
        "label": "Issuing country",
        "type": "text",
        "required": false
      },
      {
        "id": "receivingAuthority",
        "label": "Receiving authority",
        "type": "text",
        "required": false
      },
      {
        "id": "deadline",
        "label": "Required-by date",
        "type": "date",
        "required": false
      }
    ],
    "documents": [
      "Original document and legible copy",
      "Receiving authority's translator acceptance rules",
      "Certification / notarisation / apostille instructions",
      "Spelling and name consistency check"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
