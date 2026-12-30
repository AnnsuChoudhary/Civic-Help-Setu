export default {
  "id": "birth-certificate-name-spelling-correction",
  "title": "Birth Certificate Name Spelling Correction Guide",
  "summary": "Prepare a request to correct a spelling discrepancy on a birth certificate and identify the registrar or local authority responsible for the record.",
  "focus": "Correction rules depend on the original registration entry, age of the person, place of birth and State/UT procedure. A spelling correction is different from adding a previously unrecorded name, changing identity details or correcting a parentage/date entry.",
  "jurisdictionNote": "Start with the Registrar of Births and Deaths or local registration unit that holds the original birth record. Confirm whether the record is maintained by a municipal body, panchayat, cantonment or another notified registrar.",
  "steps": [
    {
      "title": "Locate the original registration authority",
      "detail": "Identify the place of birth and the registrar or local body that holds the original entry. Use the State/UT civil registration service directory or the official local-body website to confirm the competent office."
    },
    {
      "title": "Classify the correction requested",
      "detail": "Check whether the issue is a typographical spelling error, a missing given name, a change after registration, or a mismatch in another field. Do not treat a substantive name change as a simple spelling correction."
    },
    {
      "title": "Compare the certificate with original records",
      "detail": "Review the available birth registration extract and contemporaneous records such as hospital or institutional records. Confirm which document the registrar accepts as primary evidence; school, passport or identity records may not replace the original registration evidence."
    },
    {
      "title": "Check the applicable local procedure",
      "detail": "Read the registrar's current instructions for correction, supporting declarations, witnesses, affidavits or other orders. Requirements can differ by State/UT and by the nature and age of the entry."
    },
    {
      "title": "Submit the correction request through the registrar",
      "detail": "Use the official portal or office and provide only the documents specifically required. Keep the application acknowledgement privately and do not send original certificates through an unverified intermediary."
    },
    {
      "title": "Verify the corrected certificate",
      "detail": "When the authority issues an updated extract, check the spelling and all other fields against the approved correction. Ask the registrar to explain any remaining discrepancy before using the certificate for another application."
    }
  ],
  "checklist": [
    {
      "id": "registrar",
      "label": "Original birth registration authority identified",
      "detail": "Confirm the registrar and local body responsible for the place of birth."
    },
    {
      "id": "correction-type",
      "label": "Correction type distinguished from a name addition or legal name change",
      "detail": "Ask the registrar which procedure applies to the exact discrepancy."
    },
    {
      "id": "original-record",
      "label": "Original registration details and available contemporaneous evidence reviewed",
      "detail": "Do not assume later-issued identity records are sufficient proof."
    },
    {
      "id": "requirements",
      "label": "Current local evidence and declaration requirements checked",
      "detail": "Use the registrar's published checklist for the relevant jurisdiction."
    },
    {
      "id": "application",
      "label": "Official correction application channel confirmed",
      "detail": "Use only the registrar's official portal or office."
    },
    {
      "id": "receipt",
      "label": "Acknowledgement retained privately",
      "detail": "Keep application references and original records secure."
    },
    {
      "id": "reissued-copy",
      "label": "Corrected certificate checked before onward use",
      "detail": "Verify every field and the registrar's certification."
    }
  ],
  "scenarios": [
    {
      "title": "The request is treated as a name addition rather than a spelling correction",
      "response": "Ask the registrar to classify the request based on the original entry and local rules. A missing name or later name change may require a different procedure from correcting a typographical error."
    },
    {
      "title": "The registrar asks for an affidavit or supporting order",
      "response": "Check the current State/UT and registrar instructions to understand when that document is required. Do not assume an affidavit alone guarantees approval."
    },
    {
      "title": "The certificate was issued by a different local authority",
      "response": "Contact the registrar that maintains the original record or follow the official transfer/referral process. The current residential address may not determine which registrar can amend the birth entry."
    },
    {
      "title": "The corrected copy still contains a mismatch",
      "response": "Compare the issued copy with the registrar's approved correction and request clarification through the official correction channel before relying on it."
    }
  ],
  "sourceHints": [
    "Office of the Registrar General & Census Commissioner, India: https://censusindia.gov.in/ — official civil registration information and national guidance.",
    "Civil Registration System: https://crsorgi.gov.in/ — official registration portal; check current service availability for the State/UT.",
    "Relevant State/UT Chief Registrar and local Registrar of Births and Deaths — primary source for correction procedure, evidence and fees.",
    "Municipal corporation, municipality or gram panchayat official website — confirm the local registration unit and published contact channel."
  ],
  "workflow": {
    "heading": "Prepare a birth certificate spelling-correction request",
    "description": "This guide is for preparation only and does not amend or retrieve a birth record. Do not enter the person's full name, certificate number, Aadhaar, date of birth, home address or upload identity documents here.",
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
        "name": "registrar",
        "label": "Registrar / local registration authority",
        "type": "text",
        "required": true,
        "placeholder": "Enter authority confirmed from an official source"
      },
      {
        "name": "personAge",
        "label": "Person's age group",
        "type": "select",
        "required": true,
        "options": [
          "Minor",
          "Adult",
          "Not sure — confirm with registrar"
        ]
      },
      {
        "name": "correctionType",
        "label": "Type of correction",
        "type": "select",
        "required": true,
        "options": [
          "Typographical spelling error",
          "Missing given name",
          "Spelling differs across records",
          "Substantive name change",
          "Other field correction — confirm procedure"
        ]
      },
      {
        "name": "recordSource",
        "label": "Original registration evidence available",
        "type": "select",
        "required": true,
        "options": [
          "Hospital / birth institution record",
          "Original birth register extract",
          "Other contemporaneous record",
          "Not available — ask registrar"
        ]
      },
      {
        "name": "channel",
        "label": "Official correction channel",
        "type": "select",
        "required": true,
        "options": [
          "State civil registration portal",
          "Municipal / local registrar office",
          "Panchayat registrar office",
          "Not yet confirmed"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the original registrar and exact correction category.",
      "Read the current State/UT and local registrar evidence checklist.",
      "Submit only through the official registrar channel and retain the acknowledgement privately.",
      "Verify the corrected extract against the registrar's approved entry before onward use."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use the Registrar General of India, State/UT Chief Registrar and local Registrar of Births and Deaths as primary sources. Record jurisdiction, source URL, effective/publication date and last-verified date. Do not state a universal correction deadline, fee or affidavit requirement.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect names, birth dates, certificate numbers, Aadhaar, full addresses or identity-document images. Do not publish application details."
  }
};
