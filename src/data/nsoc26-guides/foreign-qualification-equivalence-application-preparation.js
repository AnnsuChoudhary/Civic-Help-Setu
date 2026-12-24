export default {
  "id": "4805",
  "title": "Student Foreign Qualification Equivalence Application Preparation Guide",
  "summary": "Help applicants identify the appropriate Indian equivalence authority for a foreign school or higher-education qualification and prepare an evidence-based application.",
  "focus": "Equivalence authority and criteria depend on the qualification level, country, awarding institution, recognition status, programme and intended use in India. Do not assume one authority handles every school, professional or university qualification, and do not treat application submission as approval.",
  "jurisdictionNote": "For foreign higher-education qualifications, the Association of Indian Universities (AIU) operates an equivalence service for specified purposes. Professional regulators, admission bodies, employers and school boards may have separate requirements; verify the intended use and current authority before applying.",
  "steps": [
    {
      "title": "Define the qualification and intended use",
      "detail": "Record the country, awarding institution, qualification level, programme and whether equivalence is needed for admission, employment or another purpose."
    },
    {
      "title": "Identify the competent Indian authority",
      "detail": "Check AIU guidance for higher-education equivalence and confirm whether a professional regulator, school board or receiving institution has jurisdiction instead."
    },
    {
      "title": "Check recognition and qualification comparability",
      "detail": "Review the authority's current criteria for institutional recognition, programme duration, entry requirements, mode and study records."
    },
    {
      "title": "Prepare the official academic evidence",
      "detail": "Check requirements for certificates, transcripts, duration, grading scale, accreditation and certified translations where applicable."
    },
    {
      "title": "Submit through the authority's current application route",
      "detail": "Use the official portal or published procedure and retain the application reference and fee receipt if applicable."
    },
    {
      "title": "Respond to verification requests and track the decision",
      "detail": "Provide additional evidence only through the authorised channel and obtain the formal equivalence outcome before relying on it."
    }
  ],
  "checklist": [
    {
      "id": "purpose",
      "label": "State why equivalence is required",
      "detail": "The competent authority can differ by intended use."
    },
    {
      "id": "qualification",
      "label": "Record country, awarding body and qualification level",
      "detail": "Use the exact award title printed on the certificate."
    },
    {
      "id": "authority",
      "label": "Confirm the responsible Indian authority",
      "detail": "Check AIU, professional regulator, board or receiving institution requirements."
    },
    {
      "id": "recognition",
      "label": "Check awarding institution and programme recognition",
      "detail": "Do not assume recognition from a university's name alone."
    },
    {
      "id": "documents",
      "label": "Review current document and translation requirements",
      "detail": "Do not upload unnecessary identity or financial records."
    },
    {
      "id": "application",
      "label": "Save official instructions, receipt and reference",
      "detail": "No approval is implied by successful submission."
    }
  ],
  "scenarios": [
    {
      "title": "AIU is not the relevant authority for the intended purpose",
      "response": "Ask the receiving university, employer or professional regulator to identify the required equivalence route in writing."
    },
    {
      "title": "Awarding institution or programme recognition is unclear",
      "response": "Seek confirmation from the competent authority before paying an application fee or ordering translations."
    },
    {
      "title": "Documents use a different language or name format",
      "response": "Follow the authority's current certified translation and name-linkage requirements; do not alter original records."
    }
  ],
  "sourceHints": [
    "Association of Indian Universities: https://www.aiu.ac.in/",
    "University Grants Commission: https://www.ugc.gov.in/",
    "National Medical Commission: https://www.nmc.org.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Show the date printed on the cited official notice; if unavailable, explicitly label it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected institution, programme, destination, authority and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; never present an expired call or notice as current."
  },
  "workflow": {
    "heading": "Foreign Qualification Equivalence Application Preparation Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or confirm eligibility, availability or approval.",
    "fields": [
      {
        "name": "qualificationCountry",
        "label": "Country of qualification",
        "type": "text",
        "required": true
      },
      {
        "name": "awardingBody",
        "label": "Awarding institution / board",
        "type": "text",
        "required": true
      },
      {
        "name": "qualificationLevel",
        "label": "Qualification level",
        "type": "select",
        "required": true,
        "options": [
          "School qualification",
          "Undergraduate",
          "Postgraduate",
          "Doctoral",
          "Professional qualification",
          "Other / unsure"
        ]
      },
      {
        "name": "intendedUse",
        "label": "Purpose in India",
        "type": "select",
        "required": true,
        "options": [
          "University admission",
          "Employment",
          "Professional registration",
          "School admission",
          "Other"
        ]
      },
      {
        "name": "authorityStatus",
        "label": "Authority identified?",
        "type": "select",
        "required": true,
        "options": [
          "AIU appears relevant",
          "Professional regulator may apply",
          "Receiving institution must confirm",
          "Not sure"
        ]
      },
      {
        "name": "authorityUrl",
        "label": "Official equivalence authority URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Clarify the intended use and qualification level before choosing an authority.",
      "Check the current AIU or relevant regulator guidance and recognition criteria.",
      "Prepare only the academic records and translations required by that authority.",
      "Track the formal decision and confirm any separate receiving-institution requirements."
    ]
  }
};
