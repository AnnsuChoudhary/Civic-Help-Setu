export default {
  "id": "4833",
  "title": "Student DigiLocker Academic Document Retrieval and Mismatch Guide",
  "summary": "Find issuer-published academic records in DigiLocker, distinguish retrieval errors from source-record mismatches and contact the correct issuing authority.",
  "focus": "DigiLocker displays documents issued by participating issuers. It cannot independently correct a board or university source record and never needs your password or OTP for this guide.",
  "jurisdictionNote": "Available documents and correction routes depend on the issuing board, university, year, document type and issuer integration.",
  "steps": [
    {
      "title": "Check the issuer and document type",
      "detail": "Confirm whether the document is expected from a board, university or other participating issuer."
    },
    {
      "title": "Use the official DigiLocker account and issuer search",
      "detail": "Select the exact issuer and document category through the official app or website."
    },
    {
      "title": "Classify the problem",
      "detail": "A missing document, failed fetch and incorrect name, date or marks are different issues."
    },
    {
      "title": "Check the source record with the issuer",
      "detail": "Compare the original board or university record and ask whether the data was transmitted correctly."
    },
    {
      "title": "Contact the correct support channel",
      "detail": "Use DigiLocker support for platform retrieval issues and the issuer for source-data corrections."
    },
    {
      "title": "Re-fetch after correction",
      "detail": "Follow the issuer's re-publication process and verify the document details before use."
    }
  ],
  "checklist": [
    {
      "id": "issuer",
      "label": "Record issuer, board or university and document type",
      "detail": "Use the exact issuer shown in the official record."
    },
    {
      "id": "year",
      "label": "Record examination or award year",
      "detail": "Older records may use a separate digitisation process."
    },
    {
      "id": "error",
      "label": "Classify missing document, fetch failure or mismatch",
      "detail": "Hide personal identifiers in shared screenshots."
    },
    {
      "id": "source",
      "label": "Compare with the issuing authority's original record",
      "detail": "DigiLocker cannot change a source record."
    },
    {
      "id": "support",
      "label": "Use platform or issuer support as appropriate",
      "detail": "Never disclose passwords, OTPs or security PINs."
    },
    {
      "id": "verify",
      "label": "Re-fetch and inspect the corrected document",
      "detail": "Check name, award and date before sharing."
    }
  ],
  "scenarios": [
    {
      "title": "Document is not listed",
      "response": "Confirm issuer and category, then ask whether the record has been published to DigiLocker."
    },
    {
      "title": "Fetch returns an error",
      "response": "Record the non-sensitive error and contact DigiLocker support."
    },
    {
      "title": "Name or marks differ from the original",
      "response": "Ask the board or university to correct its source record before re-publication."
    }
  ],
  "sourceHints": [
    "DigiLocker: https://www.digilocker.gov.in/",
    "DigiLocker support: https://support.digilocker.gov.in/",
    "National Academic Depository: https://nad.gov.in/"
  ],
  "workflow": {
    "heading": "DigiLocker academic document issue planner",
    "description": "Prepare a support request without entering a password, PIN, OTP or full identity number.",
    "fields": [
      {
        "name": "issuer",
        "label": "Issuing board / university",
        "type": "text",
        "required": true
      },
      {
        "name": "document",
        "label": "Academic document type",
        "type": "select",
        "required": true,
        "options": [
          "Mark sheet",
          "Passing certificate",
          "Degree / diploma",
          "Migration / transfer record",
          "Other"
        ]
      },
      {
        "name": "year",
        "label": "Examination / award year",
        "type": "text",
        "required": true
      },
      {
        "name": "problem",
        "label": "Issue type",
        "type": "select",
        "required": true,
        "options": [
          "Document not listed",
          "Fetch error",
          "Incorrect name or date",
          "Incorrect marks",
          "Issuer unavailable"
        ]
      },
      {
        "name": "url",
        "label": "Official DigiLocker or issuer support URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Confirm the document issuer and expected publication channel.",
      "Use DigiLocker support for platform errors and the issuer for source-record errors.",
      "Do not send passwords, OTPs, PINs or full identity numbers to support staff.",
      "Re-fetch after the issuer confirms that the corrected record is available."
    ]
  }
};
