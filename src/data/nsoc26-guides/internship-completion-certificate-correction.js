export default {
  "id": "4846",
  "title": "Student Public Internship Completion Certificate Correction Guide",
  "summary": "A correction workflow for errors in publicly supported internship completion certificates, including verification of the issuing authority and evidence preparation.",
  "focus": "Helps students request correction through the issuer; it does not create certificates or verify internship completion independently.",
  "jurisdictionNote": "Certificate formats, correction eligibility, issuing offices and supporting documents vary by programme, host institution and academic year.",
  "steps": [
    {
      "title": "Identify the programme and issuing authority",
      "detail": "Identify the internship programme, host organisation, cohort and authority that issued or is responsible for the certificate."
    },
    {
      "title": "Retrieve the governing policy or certificate record",
      "detail": "Compare the certificate with the official internship record and identify the exact field that is incorrect."
    },
    {
      "title": "Compare the record and identify the exact issue",
      "detail": "Check the programme's published certificate correction process and confirm whether the host, institution or programme office must approve the change."
    },
    {
      "title": "Ask the responsible office for clarification",
      "detail": "Prepare the certificate reference, internship dates and supporting record relevant to the disputed field; redact unrelated personal information."
    },
    {
      "title": "Submit a documented correction or review request",
      "detail": "Submit a written correction request through the issuer's official channel and ask whether the original certificate must be surrendered or retained."
    },
    {
      "title": "Retain the acknowledgement and verify the outcome",
      "detail": "Save the acknowledgement and corrected certificate; verify the revised details before using it for recruitment or academic credit."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the programme, cohort and responsible office",
      "detail": "Identify the internship programme, host organisation, cohort and authority that issued or is responsible for the certificate."
    },
    {
      "id": "item-2",
      "label": "Save the current official policy or record",
      "detail": "Compare the certificate with the official internship record and identify the exact field that is incorrect."
    },
    {
      "id": "item-3",
      "label": "Identify the exact discrepancy and relevant dates",
      "detail": "Check the programme's published certificate correction process and confirm whether the host, institution or programme office must approve the change."
    },
    {
      "id": "item-4",
      "label": "Gather only relevant supporting evidence",
      "detail": "Prepare the certificate reference, internship dates and supporting record relevant to the disputed field; redact unrelated personal information."
    },
    {
      "id": "item-5",
      "label": "Submit through the issuer or host's official channel",
      "detail": "Submit a written correction request through the issuer's official channel and ask whether the original certificate must be surrendered or retained."
    },
    {
      "id": "item-6",
      "label": "Retain acknowledgement and written decision",
      "detail": "Save the acknowledgement and corrected certificate; verify the revised details before using it for recruitment or academic credit."
    }
  ],
  "scenarios": [
    {
      "title": "Name or date is misspelled",
      "response": "Compare against the issuer's accepted identity or enrolment record and ask which supporting proof is required."
    },
    {
      "title": "The internship record itself is incomplete",
      "response": "Contact the host supervisor or programme coordinator to reconcile attendance and completion evidence before requesting certificate reissue."
    },
    {
      "title": "The certificate was issued by a third-party platform",
      "response": "Verify which organisation is legally responsible for the certificate and use its official correction route."
    }
  ],
  "sourceHints": [
    "Ministry of Skill Development and Entrepreneurship: https://www.msde.gov.in/ — public skill and internship programme information.",
    "National Apprenticeship Promotion Scheme: https://www.apprenticeshipindia.gov.in/ — official apprenticeship portal, where applicable.",
    "Use the issuing programme's official certificate policy, internship portal and host-institution contact."
  ],
  "workflow": {
    "heading": "Internship completion certificate correction request",
    "description": "Prepare a concise correction or reissue request for an internship completion certificate.",
    "fields": [
      {
        "name": "issuer",
        "label": "Issuing institution or employer",
        "type": "text",
        "required": true
      },
      {
        "name": "internship",
        "label": "Internship programme or department",
        "type": "text",
        "required": true
      },
      {
        "name": "completionDate",
        "label": "Internship completion date",
        "type": "date",
        "required": true
      },
      {
        "name": "errorType",
        "label": "Certificate discrepancy",
        "type": "select",
        "required": true,
        "options": [
          "Name spelling",
          "Dates or duration",
          "Role or department",
          "Supervisor details",
          "Missing certificate",
          "Other"
        ]
      },
      {
        "name": "reference",
        "label": "Certificate or internship reference (masked)",
        "type": "text",
        "required": false
      },
      {
        "name": "correction",
        "label": "Describe the correction needed",
        "type": "textarea",
        "required": true
      },
      {
        "name": "officialUrl",
        "label": "Official issuer or HR contact URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Compare the certificate with the offer, attendance and completion records.",
      "Identify the office authorised to issue or correct the certificate.",
      "Submit only the evidence requested through the issuer's official channel.",
      "Retain the ticket or email acknowledgement and verify the corrected certificate before use."
    ]
  }
};