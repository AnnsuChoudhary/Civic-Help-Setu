export default {
  "id": "ration-card-member-addition-deletion",
  "title": "Ration Card Member Addition and Deletion Workflow",
  "summary": "Help households prepare a request to add or remove a member from a ration card and identify the correct State/UT food-supply authority and official application channel.",
  "focus": "Eligibility, household definitions, portability, supporting evidence, deletion grounds, service channels and processing times are determined by State/UT rules and local procedures. This guide does not modify a ration card or guarantee entitlement.",
  "jurisdictionNote": "Ration-card administration is handled through the relevant State/UT food and civil supplies department. Confirm the issuing State/UT, district and current local service channel; national portability information does not replace State/UT member-change rules.",
  "steps": [
    {
      "title": "Confirm the issuing State/UT and ration-card authority",
      "detail": "Identify the State/UT that issued the ration card and check its official food and civil supplies or e-District portal. Confirm whether the request is handled online, through a fair-price-shop-linked service centre or at a designated office."
    },
    {
      "title": "Choose the correct member-change request",
      "detail": "Select addition or deletion and identify the reason category. Addition may relate to a birth, marriage or household change; deletion may relate to death, migration, duplicate inclusion or formation of a separate household. The authority may require different evidence for each case."
    },
    {
      "title": "Check household and eligibility rules",
      "detail": "Review the State/UT's current household definition, duplicate-beneficiary rules, inclusion criteria and any required consent or declarations. Do not assume a member can be added to more than one active household card."
    },
    {
      "title": "Review the accepted evidence list",
      "detail": "Check the official instructions for proof of relationship or household change and any required declaration. The exact documents and accepted alternatives vary by State/UT and request reason."
    },
    {
      "title": "Submit through the official channel",
      "detail": "Complete the State/UT application or visit the designated office. Enter personal details only on the authority's secure official channel, never in this guide or a public message. Keep the acknowledgement privately."
    },
    {
      "title": "Track the request and verify the updated record",
      "detail": "Use the official application reference to track progress. If clarification is requested, respond through the same channel. After approval, verify the updated household member list and any effect on entitlement or fair-price-shop mapping with the authority."
    }
  ],
  "checklist": [
    {
      "id": "issuing-state",
      "label": "Issuing State/UT and competent food-supply authority confirmed",
      "detail": "Use the authority that issued or maintains the active ration-card record."
    },
    {
      "id": "request-type",
      "label": "Addition or deletion request type and reason identified",
      "detail": "Choose the reason that matches the actual household change."
    },
    {
      "id": "household-rule",
      "label": "Current household and duplicate-inclusion rules reviewed",
      "detail": "Confirm whether a separate card or transfer process is required."
    },
    {
      "id": "evidence",
      "label": "State/UT evidence checklist and accepted alternatives reviewed",
      "detail": "Requirements vary by reason and local rules."
    },
    {
      "id": "official-channel",
      "label": "Official portal or designated office confirmed",
      "detail": "Do not use unofficial agents or unsolicited payment links."
    },
    {
      "id": "acknowledgement",
      "label": "Application acknowledgement retained privately",
      "detail": "Keep reference numbers and family information confidential."
    },
    {
      "id": "updated-record",
      "label": "Updated member list and entitlement details checked",
      "detail": "Confirm the result through the official authority."
    }
  ],
  "scenarios": [
    {
      "title": "A member is already listed on another ration card",
      "response": "Ask the State/UT authority about duplicate inclusion, deletion or transfer requirements before submitting an addition request. Do not submit conflicting household declarations."
    },
    {
      "title": "The request is returned for missing relationship evidence",
      "response": "Review the exact reason in the official notice and check the State/UT's accepted evidence list. Ask the designated office about permitted alternatives."
    },
    {
      "title": "A household member has moved to another State",
      "response": "Check the issuing State's deletion or transfer procedure and the receiving State's inclusion process. Portability of foodgrain benefits does not automatically update the household member list."
    },
    {
      "title": "The online service is unavailable",
      "response": "Use the official State/UT department directory to identify the designated office or published alternate channel. Do not share Aadhaar or ration-card details with unofficial intermediaries."
    }
  ],
  "sourceHints": [
    "Department of Food and Public Distribution: https://dfpd.gov.in/ — central food-security policy and official department information.",
    "National Food Security Portal: https://nfsa.gov.in/ — national information and links related to food-security implementation.",
    "Relevant State/UT Food and Civil Supplies Department — primary source for ration-card member addition/deletion rules, documents, fees and tracking.",
    "State/UT e-District or food-supply service portal — verify the active member-change application channel and local instructions."
  ],
  "workflow": {
    "heading": "Prepare a ration-card member change request",
    "description": "This guide does not access or update a ration-card record. Do not enter names, Aadhaar numbers, ration-card numbers, phone numbers, full addresses, bank details or identity-document contents. Enter personal information only on the State/UT authority's secure official portal when required.",
    "fields": [
      {
        "name": "state",
        "label": "Issuing State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter issuing State / UT"
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true,
        "placeholder": "Enter district"
      },
      {
        "name": "authority",
        "label": "Food-supply authority / official portal",
        "type": "text",
        "required": true,
        "placeholder": "Enter verified authority"
      },
      {
        "name": "changeType",
        "label": "Member change requested",
        "type": "select",
        "required": true,
        "options": [
          "Add a household member",
          "Delete a household member",
          "Transfer / correction — confirm local process"
        ]
      },
      {
        "name": "reason",
        "label": "Reason category",
        "type": "select",
        "required": true,
        "options": [
          "Birth / new child",
          "Marriage or household change",
          "Death",
          "Migration to another household or State",
          "Duplicate inclusion",
          "Separate household formed",
          "Other / confirm with authority"
        ]
      },
      {
        "name": "evidenceStatus",
        "label": "Evidence preparation status",
        "type": "select",
        "required": true,
        "options": [
          "Official list not checked",
          "Evidence list reviewed",
          "Required evidence available",
          "Alternative evidence needs confirmation"
        ]
      },
      {
        "name": "channel",
        "label": "Application channel",
        "type": "select",
        "required": true,
        "options": [
          "State food-supply portal",
          "State e-District portal",
          "Designated service centre / office",
          "Not yet confirmed"
        ]
      },
      {
        "name": "status",
        "label": "Preparation status",
        "type": "select",
        "required": true,
        "options": [
          "Not started",
          "Authority confirmed",
          "Ready to apply",
          "Submitted through official channel",
          "Clarification requested",
          "Decision received"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the issuing State/UT and its current member-change rules.",
      "Check whether the request requires transfer, deletion or separate-household processing.",
      "Submit personal details only through the official secure channel.",
      "Verify the updated household list and entitlement with the State/UT authority."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use the Department of Food and Public Distribution, NFSA portal and relevant State/UT Food and Civil Supplies Department as primary sources. Record exact State/UT, URL, effective date and last-verified date. Do not state universal eligibility, processing times or document requirements.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect names, Aadhaar, ration-card numbers, phone numbers, full addresses, bank details or family document images. Never expose household membership or entitlement details publicly."
  }
};
