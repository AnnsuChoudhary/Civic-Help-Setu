export default {
  "id": "4843",
  "title": "Student Public Recruitment Document Verification Appointment Checklist",
  "summary": "A neutral appointment-preparation checklist for public recruitment document verification, including originals, copies and official discrepancy handling.",
  "focus": "Helps applicants prepare from the actual recruitment notice; it does not certify document validity or guarantee appointment.",
  "jurisdictionNote": "Required originals, copies, formats, self-attestation, appointment windows and verification procedures vary by recruitment board and notice.",
  "steps": [
    {
      "title": "Identify the programme or recruitment notice",
      "detail": "Identify the recruiting authority, post, advertisement number and current verification notice."
    },
    {
      "title": "Retrieve the exact current requirements",
      "detail": "Read the notice's exact document list, format, language, self-attestation and photocopy requirements."
    },
    {
      "title": "Check records and identify any mismatch",
      "detail": "Compare names, dates and category details across documents and note any mismatch before the appointment."
    },
    {
      "title": "Verify evidence, format and approval needs",
      "detail": "Check whether originals must be accompanied by copies, translations, certificates or issuing-authority verification."
    },
    {
      "title": "Confirm the official appointment or claim route",
      "detail": "Confirm the venue, reporting instructions, rescheduling process and official contact from the recruiting authority's notice."
    },
    {
      "title": "Submit or attend and retain written proof",
      "detail": "Arrange documents in the requested order and retain the appointment notice and any discrepancy memo issued at verification."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the responsible authority and notice number",
      "detail": "Identify the recruiting authority, post, advertisement number and current verification notice."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or policy",
      "detail": "Read the notice's exact document list, format, language, self-attestation and photocopy requirements."
    },
    {
      "id": "item-3",
      "label": "Review the required records and conditions",
      "detail": "Compare names, dates and category details across documents and note any mismatch before the appointment."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required supporting documents",
      "detail": "Check whether originals must be accompanied by copies, translations, certificates or issuing-authority verification."
    },
    {
      "id": "item-5",
      "label": "Verify the official submission or appointment channel",
      "detail": "Confirm the venue, reporting instructions, rescheduling process and official contact from the recruiting authority's notice."
    },
    {
      "id": "item-6",
      "label": "Retain acknowledgement, memo or claim reference",
      "detail": "Arrange documents in the requested order and retain the appointment notice and any discrepancy memo issued at verification."
    }
  ],
  "scenarios": [
    {
      "title": "An original certificate is unavailable",
      "response": "Check the recruitment notice for accepted provisional or duplicate-document procedures and contact the board before the appointment."
    },
    {
      "title": "A name or date differs across records",
      "response": "Use the board's published discrepancy process and carry supporting correction evidence where requested."
    },
    {
      "title": "The appointment date cannot be attended",
      "response": "Use only the official rescheduling or representation channel; do not rely on informal messages or assumed extensions."
    }
  ],
  "sourceHints": [
    "Union Public Service Commission: https://upsc.gov.in/ — official recruitment notices and candidate instructions.",
    "Staff Selection Commission: https://ssc.gov.in/ — official examination and recruitment notices.",
    "Use the specific recruiting board's latest document-verification notice and candidate portal."
  ],
  "workflow": {
    "heading": "Recruitment document verification appointment planner",
    "description": "Prepare for a document-verification appointment using the current recruiting authority's official instructions.",
    "fields": [
      {
        "name": "authority",
        "label": "Recruiting authority and post",
        "type": "text",
        "required": true
      },
      {
        "name": "advertisement",
        "label": "Advertisement or recruitment cycle",
        "type": "text",
        "required": true
      },
      {
        "name": "appointment",
        "label": "Appointment date and reporting time",
        "type": "text",
        "required": true
      },
      {
        "name": "venue",
        "label": "Published verification venue",
        "type": "text",
        "required": true
      },
      {
        "name": "candidateCategory",
        "label": "Candidate category if relevant to the notice",
        "type": "select",
        "required": false,
        "options": [
          "General",
          "Reserved category",
          "PwBD",
          "Other or not stated"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official document-verification notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "queries",
        "label": "Missing document or accommodation query",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Download the exact document-verification notice for the recruitment cycle.",
      "Check original/copy requirements, format, validity dates and self-attestation instructions.",
      "Contact the recruiting authority promptly about missing records or accessibility arrangements.",
      "Carry the required documents and retain the appointment acknowledgement; never submit originals except as expressly directed."
    ]
  }
};