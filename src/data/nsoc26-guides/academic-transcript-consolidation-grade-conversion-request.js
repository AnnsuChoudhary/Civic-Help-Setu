export default {
  "id": "4806",
  "title": "Student Academic Transcript Consolidation and Grade Conversion Request Guide",
  "summary": "A step-by-step guide for requesting consolidated transcripts, official grade-to-percentage conversion statements and corrections to academic records.",
  "focus": "Transcript formats, grade conversion formulae, issuing fees, processing windows, delivery methods and correction procedures are institution-specific. Never apply a generic CGPA multiplier unless the issuing university explicitly publishes it for the relevant programme and cohort.",
  "jurisdictionNote": "The degree-awarding university or examination authority is the authoritative issuer. A receiving employer, university or credential evaluator may impose separate document-format requirements, so confirm both sides before requesting a conversion certificate.",
  "steps": [
    {
      "title": "Identify the exact document needed",
      "detail": "Distinguish semester marksheets, consolidated transcript, provisional statement, degree certificate, medium-of-instruction letter and grade-conversion certificate."
    },
    {
      "title": "Check the receiving organisation's requirements",
      "detail": "Confirm accepted format, sealed or digitally signed copy, direct dispatch, language and validity expectations."
    },
    {
      "title": "Find the issuing university's current procedure",
      "detail": "Check the examination branch, controller of examinations, registrar or student portal for forms, fees and timelines."
    },
    {
      "title": "Verify the official grading and conversion rule",
      "detail": "Use only the formula or table published by the university for the relevant regulation and cohort."
    },
    {
      "title": "Submit the request with required evidence",
      "detail": "Provide the prescribed application and identity or academic references only through the authorised channel."
    },
    {
      "title": "Track issuance and request corrections if needed",
      "detail": "Keep the receipt and acknowledgement; report mismatched names, marks or course entries through the official records-correction route."
    }
  ],
  "checklist": [
    {
      "id": "document",
      "label": "List each requested academic document",
      "detail": "A consolidated transcript and conversion certificate may be separate requests."
    },
    {
      "id": "recipient",
      "label": "Confirm the receiving body's format requirements",
      "detail": "Ask whether sealed, digital or direct institutional delivery is needed."
    },
    {
      "id": "formula",
      "label": "Locate the university's official grade-conversion rule",
      "detail": "Do not use unofficial calculators as an official conversion."
    },
    {
      "id": "records",
      "label": "Check semester results and personal details",
      "detail": "Report discrepancies before requesting final consolidated records."
    },
    {
      "id": "application",
      "label": "Use the examination branch's current form and fee notice",
      "detail": "Treat fees and processing dates as unavailable until officially published."
    },
    {
      "id": "receipt",
      "label": "Keep application acknowledgement and dispatch details",
      "detail": "Use the official grievance route for delays or errors."
    }
  ],
  "scenarios": [
    {
      "title": "University does not publish a percentage conversion formula",
      "response": "Request an official letter stating that no prescribed conversion formula is available, if the university offers such confirmation."
    },
    {
      "title": "Receiving institution asks for a different format",
      "response": "Ask the receiving body whether it accepts an official university-issued equivalent or direct verification."
    },
    {
      "title": "Transcript contains a marks or name discrepancy",
      "response": "Use the university's correction process and attach only the evidence it specifically requests."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "National Academic Depository: https://nad.gov.in/",
    "Academic Bank of Credits: https://abc.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Show the date printed on the cited official notice; if unavailable, explicitly label it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected institution, programme, destination, authority and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; never present an expired call or notice as current."
  },
  "workflow": {
    "heading": "Academic Transcript Consolidation and Grade Conversion Request Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or confirm eligibility, availability or approval.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "university",
        "label": "Degree-awarding university",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Programme, regulation and cohort",
        "type": "text",
        "required": true
      },
      {
        "name": "documentType",
        "label": "Document requested",
        "type": "select",
        "required": true,
        "options": [
          "Consolidated transcript",
          "Grade-to-percentage conversion",
          "Duplicate marksheet",
          "Academic record correction",
          "Other"
        ]
      },
      {
        "name": "recipient",
        "label": "Receiving organisation (if applicable)",
        "type": "text",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "Official examination / transcript procedure URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm exactly which academic document the recipient requires.",
      "Find the issuing university's current procedure, fee notice and cohort-specific grading rule.",
      "Submit through the examination branch or official student portal and retain the acknowledgement.",
      "Escalate errors or delays through the university's published records grievance route."
    ]
  }
};
