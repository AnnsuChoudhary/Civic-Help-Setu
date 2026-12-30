export default {
  "id": "public-notice-digitisation-review",
  "title": "Public Notice Board Digitisation and Authenticity Review Workspace",
  "summary": "A controlled workflow for turning public notice-board material into searchable, accessible summaries while preserving source provenance and human review.",
  "focus": "Notice capture, OCR quality checks, multilingual review, correction history and superseded-publication handling.",
  "jurisdictionNote": "Record procedures, fees, evidence requirements and competent offices vary by State/UT and record type. Confirm current instructions with the official record custodian. This is a preparation workspace, not an official record service.",
  "pageComponent": "PublicNoticeDigitisationReview",
  "steps": [
    {
      "title": "Register the source location and issuing authority",
      "detail": "Register the source location and issuing authority. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Capture the notice without altering the original",
      "detail": "Capture the notice without altering the original. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Transcribe text and flag uncertain OCR passages",
      "detail": "Transcribe text and flag uncertain OCR passages. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Have a second reviewer verify dates, amounts and legal wording",
      "detail": "Have a second reviewer verify dates, amounts and legal wording. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Prepare accessible summaries and translations",
      "detail": "Prepare accessible summaries and translations. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    },
    {
      "title": "Record corrections, publication validity and supersession",
      "detail": "Record corrections, publication validity and supersession. Confirm the current requirement with the responsible office and preserve the original source. Do not infer eligibility, authenticity or legal effect from incomplete information."
    }
  ],
  "checklist": [
    {
      "id": "task-1",
      "label": "Record source location and issuing authority"
    },
    {
      "id": "task-2",
      "label": "Retain an unchanged copy of the original notice"
    },
    {
      "id": "task-3",
      "label": "Capture publication and validity dates exactly as printed"
    },
    {
      "id": "task-4",
      "label": "Mark unclear scan areas for human review"
    },
    {
      "id": "task-5",
      "label": "Verify deadlines and legal references against the original"
    },
    {
      "id": "task-6",
      "label": "Complete a second-person review before publishing a summary"
    },
    {
      "id": "task-7",
      "label": "Record translation reviewer and language variant"
    },
    {
      "id": "task-8",
      "label": "Mark superseded or withdrawn notices clearly"
    }
  ],
  "scenarios": [
    {
      "title": "Poor scan or faded text",
      "detail": "Do not guess missing words. Mark the passage as unreadable and seek a clearer original or authority confirmation."
    },
    {
      "title": "Two notices appear identical",
      "detail": "Compare issuing authority, publication date, reference and validity period before treating them as duplicates."
    },
    {
      "title": "A notice has been superseded",
      "detail": "Preserve the earlier version for traceability and clearly label the newer official publication."
    },
    {
      "title": "Translation changes a deadline",
      "detail": "Pause publication and request a qualified human review against the original-language notice."
    }
  ],
  "sourceHints": [
    "Preserve the original notice separately from any OCR text or translation.",
    "Dates, deadlines, amounts and statutory references require human verification.",
    "A digitised summary must not replace the source publication."
  ],
  "workspaceConfig": {
    "topics": [
      "New notice",
      "OCR correction",
      "Translation review",
      "Duplicate notice",
      "Superseded notice"
    ],
    "evidence": [
      "Original notice image or scan",
      "Source location and capture date",
      "Issuing authority and reference",
      "Reviewer notes and correction history"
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
