export default {
  "id": "government-record-correction-certified-copy-planner",
  "title": "Government Office Record Correction and Certified Copy Request Planner",
  "summary": "A record-specific planner to identify the responsible office, prepare a correction or certified-copy request and track source requirements and acknowledgements.",
  "focus": "Record type selection, name/date/address correction, certified copy preparation, fee verification and appeal routing.",
  "jurisdictionNote": "Record procedures, fees, evidence requirements and competent offices vary by State/UT and record type. Confirm current instructions with the official record custodian. This is a preparation workspace, not an official record service.",
  "pageComponent": "GovernmentRecordCorrectionPlanner",
  "steps": [
    {
      "title": "Identify the record type and issuing office",
      "detail": "Identify the record type and issuing office. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Determine whether the request is for correction, inspection or certified copy",
      "detail": "Determine whether the request is for correction, inspection or certified copy. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Check the official correction and certified-copy procedure",
      "detail": "Check the official correction and certified-copy procedure. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Identify the minimum supporting evidence accepted",
      "detail": "Identify the minimum supporting evidence accepted. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Verify fees and payment method from the current schedule",
      "detail": "Verify fees and payment method from the current schedule. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Submit through the official channel and retain acknowledgement",
      "detail": "Submit through the official channel and retain acknowledgement. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    }
  ],
  "checklist": [
    {
      "id": "task-1",
      "label": "Identify the record and issuing authority"
    },
    {
      "id": "task-2",
      "label": "Classify the request as correction or certified copy"
    },
    {
      "id": "task-3",
      "label": "Confirm the relevant jurisdiction and record custodian"
    },
    {
      "id": "task-4",
      "label": "Check current forms and supporting evidence"
    },
    {
      "id": "task-5",
      "label": "Verify fees from an official current schedule"
    },
    {
      "id": "task-6",
      "label": "Prepare a concise factual explanation of the error"
    },
    {
      "id": "task-7",
      "label": "Retain acknowledgement and payment receipt privately"
    },
    {
      "id": "task-8",
      "label": "Record the official appeal or escalation route"
    }
  ],
  "scenarios": [
    {
      "title": "Name spelling correction",
      "detail": "Compare the record with the authority-accepted supporting document and ask whether an affidavit or other evidence is required."
    },
    {
      "title": "Date or clerical error",
      "detail": "Describe the exact field and requested correction without changing or annotating the original record."
    },
    {
      "title": "Address update",
      "detail": "Confirm whether the office maintains the address field or whether another department must update the source record first."
    },
    {
      "title": "Certified copy needed for another office",
      "detail": "Ask whether a digitally signed copy, certified extract or physical copy is accepted by the receiving authority."
    }
  ],
  "sourceHints": [
    "Use the record custodian's official portal or office instructions.",
    "Fees, accepted evidence and appeal routes vary by record type and jurisdiction.",
    "Do not upload full identity documents to unofficial websites or agents."
  ],
  "workspaceConfig": {
    "topics": [
      "Name correction",
      "Date correction",
      "Address correction",
      "Certified copy",
      "Other clerical error"
    ],
    "evidence": [
      "Record type and approximate issue date",
      "Masked record reference",
      "Authority-issued acknowledgement",
      "Proof specifically listed by the record custodian"
    ],
    "stages": [
      "Source registration",
      "Content verification",
      "Human review",
      "Publication or submission",
      "Correction and follow-up"
    ]
  }
};
