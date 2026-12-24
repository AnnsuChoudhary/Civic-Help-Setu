export default {
  "id": "4820",
  "title": "Student Single-Parent and Orphan Student Welfare Scheme Discovery",
  "summary": "A privacy-conscious starting point for discovering central and state education, care and welfare support that may apply to children from single-parent or orphan households.",
  "focus": "There is no single universal entitlement based only on a family label. Eligibility can depend on age, legal care status, income, residence, scheme purpose and state rules. Do not infer eligibility or request sensitive family records in this discovery planner.",
  "jurisdictionNote": "Central schemes, state child-protection services, education benefits and district-level support have different criteria and application authorities. A Child Welfare Committee or District Child Protection Unit may be relevant in specific care situations.",
  "steps": [
    {
      "title": "Describe the support need, not a public family history",
      "detail": "Identify whether the need concerns school fees, scholarship, residential care, nutrition, counselling or emergency protection."
    },
    {
      "title": "Check central and state scheme directories",
      "detail": "Search the relevant ministry, state department and district authority for current programmes and notices."
    },
    {
      "title": "Read the actual eligibility rules",
      "detail": "Check age, residence, income, education stage, care or guardianship criteria and any exclusions in the current scheme document."
    },
    {
      "title": "Identify the competent application authority",
      "detail": "Confirm whether the route is a school, district welfare office, child protection unit or official scholarship portal."
    },
    {
      "title": "Ask for a confidential eligibility clarification",
      "detail": "Use the official helpdesk or designated officer and share documents only through the authorised process."
    },
    {
      "title": "Record the outcome and next review date",
      "detail": "Keep references privately and seek qualified child-protection support where safety or care arrangements are involved."
    }
  ],
  "checklist": [
    {
      "id": "need",
      "label": "Select the support category being explored",
      "detail": "Avoid recording a child's full personal history in a public form."
    },
    {
      "id": "jurisdiction",
      "label": "Confirm state, district and education stage",
      "detail": "Schemes and implementing offices differ by location."
    },
    {
      "id": "scheme",
      "label": "Save the current official scheme guideline",
      "detail": "Check age, income and care-status definitions."
    },
    {
      "id": "authority",
      "label": "Identify the designated district or portal authority",
      "detail": "Do not rely on agents or social-media claims."
    },
    {
      "id": "documents",
      "label": "Ask which documents are required before collecting them",
      "detail": "Do not upload birth, death, custody or income records to unofficial sites."
    },
    {
      "id": "followup",
      "label": "Keep a private reference and written response",
      "detail": "Ask about a confidential route if the child is at risk."
    }
  ],
  "scenarios": [
    {
      "title": "A scheme mentions orphan status but not single-parent households",
      "response": "Do not extend eligibility by assumption; ask the scheme authority for its written interpretation."
    },
    {
      "title": "Family is unsure which office handles the case",
      "response": "Contact the district child-protection or welfare office for referral guidance."
    },
    {
      "title": "A child faces immediate safety or care concerns",
      "response": "Use the appropriate local child-protection or emergency service rather than waiting for a scholarship application."
    }
  ],
  "sourceHints": [
    "Ministry of Women and Child Development: https://wcd.gov.in/",
    "Mission Vatsalya: https://wcd.gov.in/schemes/mission-vatsalya",
    "National Scholarship Portal: https://scholarships.gov.in/",
    "Child Helpline: https://childhelpline.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Single-Parent and Orphan Student Welfare Scheme Discovery planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": false
      },
      {
        "name": "support",
        "label": "Support being explored",
        "type": "select",
        "required": true,
        "options": [
          "School fee or scholarship",
          "Residential / care support",
          "Nutrition or health support",
          "Counselling or child protection",
          "Other / unsure"
        ]
      },
      {
        "name": "educationStage",
        "label": "Education stage",
        "type": "select",
        "required": false,
        "options": [
          "School",
          "Higher secondary",
          "College / university",
          "Not applicable / unsure"
        ]
      },
      {
        "name": "authorityUrl",
        "label": "Official scheme or authority URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Start with the support need and the correct state or district.",
      "Read the scheme's own current eligibility and application rules.",
      "Ask the designated authority for confidential clarification before sharing sensitive documents.",
      "For immediate child-safety concerns, use the appropriate child-protection or emergency channel."
    ]
  }
};
