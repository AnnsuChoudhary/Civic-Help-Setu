// Structured quality-review cases for public notice digitisation.
// Each entry prompts human verification and source preservation.
export const publicNoticeReviewCases = [
  {
    "id": "notice-review-001",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-002",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Glare or shadow",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-003",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Skewed perspective",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-004",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Partial crop",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-005",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Mixed-language content",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-006",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Handwritten annotation",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-007",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-008",
    "noticeIssue": "Missing issuing authority",
    "captureCondition": "Duplicate scan",
    "scenario": "The displayed material does not clearly identify the office responsible for the notice. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Verify the issuing office through an official directory before treating the notice as authoritative.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-009",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-010",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Glare or shadow",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-011",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Skewed perspective",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-012",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Partial crop",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-013",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Mixed-language content",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-014",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Handwritten annotation",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-015",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-016",
    "noticeIssue": "Unclear publication date",
    "captureCondition": "Duplicate scan",
    "scenario": "The notice has no readable issue date or the date is partly obscured. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Ask the custodian to confirm the date and whether the notice remains in force.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-017",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Low-resolution photograph",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-018",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Glare or shadow",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-019",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Skewed perspective",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-020",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Partial crop",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-021",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Mixed-language content",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-022",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Handwritten annotation",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-023",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-024",
    "noticeIssue": "Conflicting versions",
    "captureCondition": "Duplicate scan",
    "scenario": "Two copies show different wording, dates or instructions. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Preserve both copies and ask the issuer which version is current; do not silently merge text.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-025",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Low-resolution photograph",
    "scenario": "A later notice may have replaced the displayed material. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-026",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Glare or shadow",
    "scenario": "A later notice may have replaced the displayed material. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-027",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Skewed perspective",
    "scenario": "A later notice may have replaced the displayed material. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-028",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Partial crop",
    "scenario": "A later notice may have replaced the displayed material. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-029",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Mixed-language content",
    "scenario": "A later notice may have replaced the displayed material. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-030",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Handwritten annotation",
    "scenario": "A later notice may have replaced the displayed material. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-031",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "A later notice may have replaced the displayed material. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-032",
    "noticeIssue": "Possible superseded notice",
    "captureCondition": "Duplicate scan",
    "scenario": "A later notice may have replaced the displayed material. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Check for a withdrawal, corrigendum, extension or replacement notice from the same authority.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-033",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Low-resolution photograph",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-034",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Glare or shadow",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-035",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Skewed perspective",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-036",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Partial crop",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-037",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Mixed-language content",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-038",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Handwritten annotation",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-039",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-040",
    "noticeIssue": "Unreadable OCR text",
    "captureCondition": "Duplicate scan",
    "scenario": "Automated text extraction contains uncertain words, figures or names. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Compare every uncertain passage against the original image and mark it for human review.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-041",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Low-resolution photograph",
    "scenario": "A translated summary may not match the source-language notice. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-042",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Glare or shadow",
    "scenario": "A translated summary may not match the source-language notice. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-043",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Skewed perspective",
    "scenario": "A translated summary may not match the source-language notice. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-044",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Partial crop",
    "scenario": "A translated summary may not match the source-language notice. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-045",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Mixed-language content",
    "scenario": "A translated summary may not match the source-language notice. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-046",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Handwritten annotation",
    "scenario": "A translated summary may not match the source-language notice. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-047",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "A translated summary may not match the source-language notice. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-048",
    "noticeIssue": "Translation discrepancy",
    "captureCondition": "Duplicate scan",
    "scenario": "A translated summary may not match the source-language notice. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Retain the source text and obtain review from a competent language reviewer.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-049",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Low-resolution photograph",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-050",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Glare or shadow",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-051",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Skewed perspective",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-052",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Partial crop",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-053",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Mixed-language content",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-054",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Handwritten annotation",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-055",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-056",
    "noticeIssue": "Missing page or annexure",
    "captureCondition": "Duplicate scan",
    "scenario": "A referenced schedule, page or attachment is absent. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Ask the issuing office for the complete publication and record the missing item.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-057",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Low-resolution photograph",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-058",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Glare or shadow",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-059",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Skewed perspective",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-060",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Partial crop",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-061",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Mixed-language content",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-062",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Handwritten annotation",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-063",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-064",
    "noticeIssue": "Unverified QR code or link",
    "captureCondition": "Duplicate scan",
    "scenario": "A code or shortened link appears on the notice but its destination is unclear. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Do not follow an unverified destination; independently locate the authority's official site.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-065",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-066",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Glare or shadow",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-067",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Skewed perspective",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-068",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Partial crop",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-069",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Mixed-language content",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-070",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Handwritten annotation",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-071",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-072",
    "noticeIssue": "Damaged or altered display",
    "captureCondition": "Duplicate scan",
    "scenario": "The physical notice appears torn, overwritten or partly covered. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Capture the condition as observed and ask the custodian for an official copy.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-073",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-074",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Glare or shadow",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-075",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Skewed perspective",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-076",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Partial crop",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-077",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Mixed-language content",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-078",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Handwritten annotation",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-079",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-080",
    "noticeIssue": "Ambiguous deadline",
    "captureCondition": "Duplicate scan",
    "scenario": "The deadline, time zone or extension wording is unclear. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Request written clarification from the issuer before relying on an interpreted deadline.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-081",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-082",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Glare or shadow",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-083",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Skewed perspective",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-084",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Partial crop",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-085",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Mixed-language content",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-086",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Handwritten annotation",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-087",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-088",
    "noticeIssue": "Personal data exposed",
    "captureCondition": "Duplicate scan",
    "scenario": "The notice appears to display private personal details beyond what is necessary. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Avoid republishing the material and report the exposure to the responsible custodian.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-089",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Low-resolution photograph",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: The capture may obscure small print, seals or date fields.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-090",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Glare or shadow",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: Lighting conditions may make parts of the notice hard to interpret.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-091",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Skewed perspective",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: The photograph is not aligned with the notice and may distort OCR.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-092",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Partial crop",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: One or more edges or pages may be outside the captured frame.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-093",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Mixed-language content",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: The notice includes more than one language or script.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-094",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Handwritten annotation",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: A handwritten note may have been added after publication.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-095",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Stamp or seal ambiguity",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: A seal or signature is visible but cannot be reliably interpreted.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  },
  {
    "id": "notice-review-096",
    "noticeIssue": "Accessibility barrier",
    "captureCondition": "Duplicate scan",
    "scenario": "The notice is available only as an image or in a format difficult to read. Capture context: Several files may represent the same notice or revision.",
    "verificationAction": "Request an accessible text or alternative format while preserving the original publication.",
    "qualityChecks": [
      "Confirm the source location and custodian.",
      "Compare the transcription with the original image.",
      "Mark uncertain characters, dates, amounts and names for human review.",
      "Record the version and date checked."
    ],
    "provenanceFields": [
      "Issuing authority as displayed",
      "Notice reference and publication date if legible",
      "Capture date and permitted source location",
      "Original file name and integrity checksum where available"
    ],
    "accessibilityAction": "Provide a searchable text alternative while retaining the source-language original and describing any uncertainty.",
    "publicationRule": "Do not publish an unverified transcription as an official notice; label draft summaries and review status clearly.",
    "correctionProcess": "Record the correction, reviewer, date and reason; retain the earlier version in the audit history.",
    "privacyRule": "Redact personal information from public copies where required, but preserve the original securely for authorised review.",
    "closureEvidence": "The record custodian confirms the current version or supplies an authoritative replacement.",
    "caution": "OCR output, a photograph or a QR destination alone does not establish authenticity or legal effect."
  }
];

export function searchPublicNoticeReviewCases(query='', issue='All') {
 const needle=String(query).trim().toLowerCase();
 return publicNoticeReviewCases.filter((item)=>{
  const categoryMatch=issue==='All'||item.noticeIssue===issue;
  const haystack=[item.noticeIssue,item.captureCondition,item.scenario,item.verificationAction].join(' ').toLowerCase();
  return categoryMatch&&(!needle||haystack.includes(needle));
 });
}
export function getPublicNoticeReviewCase(id){return publicNoticeReviewCases.find((item)=>item.id===id)||null;}
