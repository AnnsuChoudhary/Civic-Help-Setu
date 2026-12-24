export default {
  "id": "4821",
  "title": "Student School Transfer Certificate Delay and Correction Guide",
  "summary": "Explain how to request a school transfer certificate, follow up on delays and seek correction of inaccurate student or school-record details.",
  "focus": "Issuance, fees, supporting records, timelines and escalation depend on the school system, board and state rules. Do not assume a particular fee, mandatory no-dues condition or processing deadline.",
  "jurisdictionNote": "The school, local education authority and relevant board may have separate responsibilities. Confirm which institution holds the record and the applicable board or state instructions.",
  "steps": [
    {
      "title": "Identify the record-holding school",
      "detail": "Confirm the school that must issue the transfer certificate and whether it is affiliated to a board or state authority."
    },
    {
      "title": "Check the current TC procedure",
      "detail": "Read the school's published rules and relevant education authority guidance for documents, request mode and any applicable fee."
    },
    {
      "title": "Submit a written request",
      "detail": "Use the designated office or portal and keep a dated acknowledgement or reference."
    },
    {
      "title": "Review the draft or issued certificate",
      "detail": "Check spelling, date of birth, class, admission and leaving details against authorised records."
    },
    {
      "title": "Request a correction with evidence",
      "detail": "Submit only the documents the school or authority requires and ask for a corrected copy or written decision."
    },
    {
      "title": "Escalate a delay or refusal",
      "detail": "Contact the head of school, management or competent education authority using the published grievance route."
    }
  ],
  "checklist": [
    {
      "id": "issuer",
      "label": "Confirm the school and board responsible for the record",
      "detail": "The receiving school usually cannot correct the previous school's source record."
    },
    {
      "id": "procedure",
      "label": "Save current TC instructions and any applicable board circular",
      "detail": "Check for changes in the academic year."
    },
    {
      "id": "request",
      "label": "Keep the written request and acknowledgement",
      "detail": "Avoid sending identity documents through unofficial messaging accounts."
    },
    {
      "id": "comparison",
      "label": "Compare certificate fields with authorised school records",
      "detail": "Do not alter a certificate yourself."
    },
    {
      "id": "correction",
      "label": "Attach only requested supporting evidence",
      "detail": "Ask for a receipt and written response."
    },
    {
      "id": "escalation",
      "label": "Find the relevant education officer or board grievance route",
      "detail": "Record dates and reference numbers."
    }
  ],
  "scenarios": [
    {
      "title": "TC request has no acknowledgement",
      "response": "Resubmit through the school's official office or portal and ask for a dated receipt."
    },
    {
      "title": "School says a clearance is pending",
      "response": "Request the specific written rule and itemised pending requirement; do not assume an unpublished condition."
    },
    {
      "title": "Certificate contains a spelling or date error",
      "response": "Ask the issuing school to correct its underlying record and reissue the certificate."
    }
  ],
  "sourceHints": [
    "Ministry of Education: https://www.education.gov.in/",
    "Central Board of Secondary Education: https://www.cbse.gov.in/",
    "National Council of Educational Research and Training: https://ncert.nic.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, school, board and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "School Transfer Certificate Delay and Correction Guide planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "school",
        "label": "Issuing school",
        "type": "text",
        "required": true
      },
      {
        "name": "board",
        "label": "Board / education authority",
        "type": "text",
        "required": false
      },
      {
        "name": "requestType",
        "label": "Request type",
        "type": "select",
        "required": true,
        "options": [
          "New TC request",
          "Issuance delay",
          "Name correction",
          "Date of birth correction",
          "Other record correction",
          "Refusal / dispute"
        ]
      },
      {
        "name": "requestDate",
        "label": "Request date",
        "type": "date",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "School or authority procedure URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the record-holding school and applicable board or state rule.",
      "Submit a dated written request and retain its acknowledgement.",
      "For corrections, use the issuing school's authorised record-correction process.",
      "Escalate unresolved delays through the competent education authority."
    ]
  }
};
