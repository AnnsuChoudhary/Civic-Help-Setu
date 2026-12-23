export default {
  "id": "4812",
  "title": "Student Public Exam Question Paper and Syllabus Errata Reporting Portal",
  "summary": "A structured workflow for reporting suspected errors in public examination question papers, syllabi or official answer keys to the responsible examination authority.",
  "focus": "Only the examination authority can confirm an erratum, withdraw a question or revise an answer key. Reports are allegations for review, not verified defects; do not publish confidential, leaked or unreleased examination material.",
  "jurisdictionNote": "The competent board, university, testing agency or examination authority controls its own correction window and objection process. Deadlines, fees and accepted evidence must come from the current exam notice.",
  "steps": [
    {
      "title": "Identify the exact examination and paper",
      "detail": "Record the board or agency, examination name, subject, paper code, session and academic year."
    },
    {
      "title": "Check whether an erratum already exists",
      "detail": "Review the authority's official notices, revised syllabus, corrigenda and answer-key updates."
    },
    {
      "title": "Describe the suspected issue precisely",
      "detail": "Identify the question number, syllabus clause or answer-key item and explain the concern without reproducing restricted material."
    },
    {
      "title": "Read the official objection procedure",
      "detail": "Check the permitted grounds, evidence format, submission channel, fee if any and published deadline."
    },
    {
      "title": "Submit through the authorised channel",
      "detail": "Use the examination portal or designated grievance office and retain the acknowledgement."
    },
    {
      "title": "Track the authority's published decision",
      "detail": "Check for a formal corrigendum or final answer-key notice; do not treat an individual report as an official correction."
    }
  ],
  "checklist": [
    {
      "id": "exam",
      "label": "Record exam authority, subject, paper code and session",
      "detail": "Avoid posting candidate identifiers."
    },
    {
      "id": "notice",
      "label": "Save the official exam notice and current syllabus",
      "detail": "Check version and publication date."
    },
    {
      "id": "issue",
      "label": "Identify question, syllabus clause or answer-key reference",
      "detail": "Do not share leaked or unreleased question papers."
    },
    {
      "id": "evidence",
      "label": "Prepare a concise explanation and permitted supporting source",
      "detail": "Respect copyright and exam confidentiality."
    },
    {
      "id": "objection",
      "label": "Check the official objection window and submission rules",
      "detail": "Do not invent a fee or deadline."
    },
    {
      "id": "outcome",
      "label": "Monitor official corrigenda and final answer-key notices",
      "detail": "Label community reports as unverified until confirmed."
    }
  ],
  "scenarios": [
    {
      "title": "A question appears outside the published syllabus",
      "response": "Compare it with the exact syllabus version for that session and submit through the authority's stated process."
    },
    {
      "title": "Two answers appear plausible",
      "response": "Cite authoritative syllabus or subject references and follow the answer-key objection rules."
    },
    {
      "title": "Objection window has closed",
      "response": "Ask the authority whether any post-window grievance route exists; do not assume a late objection will be accepted."
    }
  ],
  "sourceHints": [
    "National Testing Agency: https://nta.ac.in/",
    "Central Board of Secondary Education: https://www.cbse.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, examination, provider and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Public Exam Question Paper and Syllabus Errata Reporting Portal planner",
    "description": "Prepare a non-sensitive enquiry or report. This planner does not submit a complaint or verify an authority's decision.",
    "fields": [
      {
        "name": "authority",
        "label": "Board / university / exam agency",
        "type": "text",
        "required": true
      },
      {
        "name": "exam",
        "label": "Examination name and session",
        "type": "text",
        "required": true
      },
      {
        "name": "subject",
        "label": "Subject / paper code",
        "type": "text",
        "required": true
      },
      {
        "name": "issueType",
        "label": "Suspected issue",
        "type": "select",
        "required": true,
        "options": [
          "Question wording / ambiguity",
          "Out-of-syllabus concern",
          "Answer-key error",
          "Syllabus document erratum",
          "Other"
        ]
      },
      {
        "name": "questionRef",
        "label": "Question or syllabus reference (no restricted content)",
        "type": "text",
        "required": false
      },
      {
        "name": "noticeUrl",
        "label": "Official exam notice or objection URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Confirm the examination authority and the exact paper or syllabus version.",
      "Check for an existing official corrigendum or answer-key update.",
      "Submit a concise report through the published objection channel and retain acknowledgement.",
      "Wait for the authority's formal notice before describing an issue as confirmed."
    ]
  }
};
