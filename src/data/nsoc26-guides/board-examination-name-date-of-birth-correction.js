export default {
  "id": "4829",
  "title": "Student Board Examination Name and Date-of-Birth Correction Workflow",
  "summary": "Understand the difference between correcting an existing board record and resolving a mismatch in school or civil-registration evidence.",
  "focus": "Corrections are controlled by the issuing board and applicable rules. This workflow does not promise acceptance or imply that a correction is always available.",
  "jurisdictionNote": "Correction grounds, evidence, fees, time limits and competent authorities differ across CBSE, CISCE, NIOS and State/UT boards and examination years.",
  "steps": [
    {
      "title": "Identify the issuing board and examination year",
      "detail": "Confirm board, class, examination session, school and document where the mismatch appears."
    },
    {
      "title": "Separate a typographical correction from a substantive change",
      "detail": "Identify whether the issue is spelling, expanded name, date-of-birth mismatch or a change supported by civil records."
    },
    {
      "title": "Read the board's current correction rules",
      "detail": "Use the exact board notice for eligibility, school forwarding, evidence, fees and time limits."
    },
    {
      "title": "Reconcile school and civil-registration records",
      "detail": "Ask the school or competent registrar to confirm the primary record before submitting conflicting documents."
    },
    {
      "title": "Submit through the prescribed board channel",
      "detail": "Use the school or board portal as required and keep the complete acknowledgement."
    },
    {
      "title": "Verify the amended certificate or written decision",
      "detail": "Check all fields and ask about the formal review route if the request is declined."
    }
  ],
  "checklist": [
    {
      "id": "board",
      "label": "Record board, school and examination year",
      "detail": "Different boards and years may follow different rules."
    },
    {
      "id": "field",
      "label": "Identify the exact field and correction type",
      "detail": "A spelling correction and substantive change are not identical."
    },
    {
      "id": "rule",
      "label": "Save the current board correction circular",
      "detail": "Check time window, evidence and school forwarding requirements."
    },
    {
      "id": "evidence",
      "label": "Prepare only evidence listed by the board",
      "detail": "Keep original civil or school records secure."
    },
    {
      "id": "submission",
      "label": "Retain application and fee acknowledgement",
      "detail": "Use the official board or school route."
    },
    {
      "id": "decision",
      "label": "Inspect corrected record or written refusal",
      "detail": "Ask for the formal review route if disputed."
    }
  ],
  "scenarios": [
    {
      "title": "School record and certificate differ",
      "response": "Ask the school to confirm its source register and follow the board's correction process."
    },
    {
      "title": "Date of birth differs from civil records",
      "response": "Check which proof the board accepts and whether registrar correction is required first."
    },
    {
      "title": "Request is outside the correction window",
      "response": "Request the applicable rule and written decision, then check whether formal review exists."
    }
  ],
  "sourceHints": [
    "CBSE: https://www.cbse.gov.in/",
    "CISCE: https://cisce.org/",
    "NIOS: https://www.nios.ac.in/"
  ],
  "workflow": {
    "heading": "Board certificate correction planner",
    "description": "Record non-sensitive case details; do not enter full identity numbers or upload certificates here.",
    "fields": [
      {
        "name": "board",
        "label": "Issuing board",
        "type": "select",
        "required": true,
        "options": [
          "CBSE",
          "CISCE",
          "NIOS",
          "State / UT Board",
          "Other recognised board"
        ]
      },
      {
        "name": "year",
        "label": "Examination year and class",
        "type": "text",
        "required": true
      },
      {
        "name": "school",
        "label": "School name and location",
        "type": "text",
        "required": true
      },
      {
        "name": "field",
        "label": "Correction requested",
        "type": "select",
        "required": true,
        "options": [
          "Name spelling",
          "Expanded / abbreviated name",
          "Date of birth",
          "Parent or guardian name",
          "Other record mismatch"
        ]
      },
      {
        "name": "policyUrl",
        "label": "Official board correction rules URL",
        "type": "url",
        "required": true
      },
      {
        "name": "recordStatus",
        "label": "School record status",
        "type": "select",
        "required": true,
        "options": [
          "Matches certificate",
          "Differs from certificate",
          "Correction requested",
          "Not yet checked"
        ]
      }
    ],
    "nextSteps": [
      "Identify the board circular applicable to the examination year.",
      "Ask the school to verify original admission and register records.",
      "Prepare only evidence and fees specified by current board rules.",
      "Submit through the prescribed route and retain the written decision."
    ]
  }
};
