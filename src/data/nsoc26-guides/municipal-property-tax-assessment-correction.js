export default {
  "id": "municipal-property-tax-assessment-correction",
  "title": "Municipal Property Tax Assessment and Correction Assistant",
  "summary": "Help property occupants and owners review a municipal property-tax assessment, identify possible record discrepancies and prepare a correction or objection through the responsible local authority.",
  "focus": "Assessment methods, unit values, rebates, exemptions, payment periods, interest and appeal deadlines are set by the relevant State/UT law and local body. This guide does not calculate an official tax demand, access property accounts or determine liability.",
  "jurisdictionNote": "Select the municipal corporation, municipality, town panchayat or other local authority that assesses the property. Confirm the assessment year and the local body's current rules before comparing values.",
  "steps": [
    {
      "title": "Identify the assessing local body and assessment year",
      "detail": "Use the assessment notice or official municipal website to confirm which authority issued the demand, the property category and the financial or assessment year. Do not assume a nearby authority is responsible."
    },
    {
      "title": "Review the assessment inputs",
      "detail": "Compare the notice with the locally published assessment method and available property records. Check property use, built-up or plot area, occupancy, construction type, zone or street classification and any recorded changes."
    },
    {
      "title": "Identify the type of discrepancy",
      "detail": "Separate a clerical error from a disagreement about area, use, classification, exemption, rebate, ownership record or a change in property status. Different issues may use different correction or objection routes."
    },
    {
      "title": "Check local exemptions, concessions and evidence rules",
      "detail": "Review the current municipal rules for eligible exemptions, concessions and reassessment. Confirm which evidence the local body accepts and whether an inspection or supporting plan is required."
    },
    {
      "title": "Prepare and submit a correction or objection",
      "detail": "Use the official municipal portal or designated assessment office. State the disputed field and the reason clearly, attach only the documents required by the authority and submit within the published time limit."
    },
    {
      "title": "Track the decision and verify the revised demand",
      "detail": "Retain the acknowledgement privately and use the official tracking channel. If the authority issues a revised assessment, verify the assessment year, property category, calculation basis, due date and any appeal or review instructions."
    }
  ],
  "checklist": [
    {
      "id": "local-body",
      "label": "Assessing municipal authority and assessment year confirmed",
      "detail": "Use the issuing notice and the local body's official portal."
    },
    {
      "id": "assessment-copy",
      "label": "Current assessment notice and available property record reviewed",
      "detail": "Keep property identifiers and full address private."
    },
    {
      "id": "inputs",
      "label": "Area, use, occupancy and classification checked against local rules",
      "detail": "Do not rely on a generic calculation from another municipality."
    },
    {
      "id": "discrepancy",
      "label": "Disputed assessment field and reason identified",
      "detail": "Separate clerical errors from classification or valuation objections."
    },
    {
      "id": "concession",
      "label": "Applicable exemption or concession rules checked",
      "detail": "Confirm eligibility and evidence with the local authority."
    },
    {
      "id": "deadline",
      "label": "Correction or appeal deadline checked in the official notice",
      "detail": "Do not assume a universal objection period."
    },
    {
      "id": "acknowledgement",
      "label": "Submission acknowledgement and decision retained privately",
      "detail": "Use the official portal to track the case."
    }
  ],
  "scenarios": [
    {
      "title": "Property area or usage is recorded incorrectly",
      "response": "Compare the recorded details with documents accepted by the local body and request correction through its published assessment process. An inspection may be required."
    },
    {
      "title": "A concession or exemption is not reflected",
      "response": "Check the current local eligibility rules and application window. Submit the required evidence through the official channel; do not assume a concession applies automatically."
    },
    {
      "title": "The notice appears to use an incorrect zone or property category",
      "response": "Ask the assessment office for the applicable classification basis and the procedure to challenge it. Zone definitions and valuation methods are local."
    },
    {
      "title": "An objection deadline has passed",
      "response": "Read the notice and local rules for late review, appeal or other remedies. Seek advice from the responsible authority; this guide cannot extend a statutory deadline."
    }
  ],
  "sourceHints": [
    "National Government Services Portal: https://services.india.gov.in/ — discovery starting point for municipal property-tax services.",
    "Relevant State/UT Urban Development or Municipal Administration Department — primary source for municipal law and assessment rules.",
    "Assessing municipal corporation, municipality or town panchayat official website — primary source for tax demand, valuation method, concessions, deadlines and correction forms.",
    "Official assessment notice and published local property-tax regulations — primary source for the applicable assessment year and objection route."
  ],
  "workflow": {
    "heading": "Prepare a municipal property-tax assessment review",
    "description": "This is a preparation assistant only. It does not calculate an official demand, retrieve a property account or submit an objection. Do not enter owner names, property identification numbers, full addresses, bank details, login credentials or uploaded property documents.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter State / UT"
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true,
        "placeholder": "Enter district"
      },
      {
        "name": "localBody",
        "label": "Assessing municipal authority",
        "type": "text",
        "required": true,
        "placeholder": "Enter verified local body"
      },
      {
        "name": "assessmentYear",
        "label": "Assessment year",
        "type": "text",
        "required": true,
        "placeholder": "Example: 2026–27"
      },
      {
        "name": "propertyUse",
        "label": "Property use shown on the notice",
        "type": "select",
        "required": true,
        "options": [
          "Residential",
          "Commercial",
          "Mixed use",
          "Industrial",
          "Vacant land",
          "Other / confirm locally"
        ]
      },
      {
        "name": "issueType",
        "label": "Assessment issue",
        "type": "select",
        "required": true,
        "options": [
          "Area or measurement discrepancy",
          "Property use or category",
          "Zone or street classification",
          "Exemption or concession",
          "Ownership or record detail",
          "Demand or payment mismatch",
          "Other / not sure"
        ]
      },
      {
        "name": "noticeDate",
        "label": "Date on assessment notice",
        "type": "date",
        "required": false
      },
      {
        "name": "reviewStatus",
        "label": "Preparation status",
        "type": "select",
        "required": true,
        "options": [
          "Notice not yet reviewed",
          "Local rules checked",
          "Discrepancy identified",
          "Evidence requirements confirmed",
          "Ready to contact local authority",
          "Objection submitted through official channel",
          "Decision received"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the assessing authority and assessment year from the official notice.",
      "Check the local assessment method, concession rules and correction deadline.",
      "Submit a correction or objection only through the verified municipal channel.",
      "Retain the acknowledgement privately and verify any revised demand with the authority."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use the assessing local body's official tax portal, State/UT municipal administration department and current municipal rules. Record the exact local jurisdiction, URL, effective date and last-verified date. Do not publish universal tax rates, valuation multipliers, deadlines or exemption rules.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect owner names, property identifiers, full addresses, bank details, passwords or document images. Do not store or publish individual assessment information."
  }
};
