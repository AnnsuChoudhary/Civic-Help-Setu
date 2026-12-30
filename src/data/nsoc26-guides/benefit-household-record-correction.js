export default {
  "id": "benefit-household-record-correction",
  "title": "Public Benefit Duplicate Household Record Correction Workflow",
  "summary": "A privacy-conscious workspace to identify the department maintaining each household record, prepare correction requests and track acknowledgements without exposing sensitive identifiers.",
  "focus": "Household record reconciliation, split and merged household scenarios, department routing and evidence minimisation.",
  "jurisdictionNote": "Processes, competent authorities, fees, documents and complaint routes vary by State/UT and scheme. Confirm the current requirements using the responsible authority's official publication. This workspace is a preparation aid, not an official submission or determination.",
  "pageComponent": "BenefitHouseholdRecordCorrection",
  "steps": [
    {
      "title": "Map the affected benefit schemes and record owners",
      "detail": "Map the affected benefit schemes and record owners. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    },
    {
      "title": "Determine whether records are duplicated, merged or split",
      "detail": "Determine whether records are duplicated, merged or split. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    },
    {
      "title": "Compare only the minimum fields needed to identify the mismatch",
      "detail": "Compare only the minimum fields needed to identify the mismatch. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    },
    {
      "title": "Confirm the correction authority and accepted evidence",
      "detail": "Confirm the correction authority and accepted evidence. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    },
    {
      "title": "Prepare a separate request for each record-owning department",
      "detail": "Prepare a separate request for each record-owning department. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    },
    {
      "title": "Retain acknowledgements and verify the corrected record",
      "detail": "Retain acknowledgements and verify the corrected record. Confirm the current requirement with the record-owning department or other responsible authority. Record the source and date checked, and avoid including unnecessary personal information."
    }
  ],
  "checklist": [
    {
      "id": "task-1",
      "label": "List affected schemes and departments"
    },
    {
      "id": "task-2",
      "label": "Identify the authoritative household record for each scheme"
    },
    {
      "id": "task-3",
      "label": "Classify the issue as duplicate, merged, split or inconsistent"
    },
    {
      "id": "task-4",
      "label": "Record only masked or non-sensitive reference details"
    },
    {
      "id": "task-5",
      "label": "Check official correction requirements and accepted proof"
    },
    {
      "id": "task-6",
      "label": "Prepare a separate request for each record owner"
    },
    {
      "id": "task-7",
      "label": "Retain submission acknowledgement numbers privately"
    },
    {
      "id": "task-8",
      "label": "Verify the corrected result with the relevant department"
    }
  ],
  "scenarios": [
    {
      "title": "Two households share one record",
      "detail": "Ask the record-owning department to review the household mapping. Avoid sending full identity documents to multiple offices unless the official process requires them."
    },
    {
      "title": "A household was split after relocation",
      "detail": "Confirm whether the scheme permits household separation and which department maintains the master record."
    },
    {
      "title": "Names or dates differ between systems",
      "detail": "Identify which record is authoritative for each scheme and follow each department's correction procedure."
    },
    {
      "title": "An agent offers to fix records for a fee",
      "detail": "Use the official department channel and do not share OTPs, passwords or original documents with an intermediary."
    }
  ],
  "sourceHints": [
    "Verify the department that owns each scheme record before submitting a correction.",
    "Do not assume one department can alter another department's database.",
    "Keep copies of official acknowledgements and correction orders."
  ],
  "workspaceConfig": {
    "topics": [
      "Household split",
      "Merged household",
      "Duplicate entry",
      "Inconsistent member details"
    ],
    "evidence": [
      "Masked scheme reference",
      "Official acknowledgement",
      "Relevant correction order",
      "Proof listed by the authority"
    ],
    "stages": [
      "Intake and classification",
      "Authority and source verification",
      "Evidence preparation",
      "Submission and acknowledgement",
      "Follow-up and closure"
    ]
  }
};
