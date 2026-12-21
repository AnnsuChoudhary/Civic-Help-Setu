const journey = {
  "id": "academic-records",
  "issue": 4065,
  "title": "Missing academic records and transcript recovery",
  "category": "Education",
  "summary": "Recover foreign school or university records when an institution closes, merges or cannot be reached.",
  "tasks": [
    "Identify institution's successor, archive or records custodian.",
    "Contact education ministry, accreditation body or university regulator.",
    "Ask about official transcript verification and replacement procedures.",
    "Prepare enrolment dates, programme details and non-sensitive proof of attendance.",
    "Keep correspondence and ask receiving institution what alternatives it accepts."
  ],
  "caution": "Only the issuing institution, recognised custodian or competent authority can confirm an official record.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/education",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/education",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Missing academic records recovery organiser",
    "description": "Use this guided intake to organise the request and track the response from the institution or competent authority.",
    "fields": [
      {
        "id": "institution",
        "label": "School / college / university",
        "type": "text",
        "required": false
      },
      {
        "id": "recordType",
        "label": "Missing record",
        "type": "select",
        "options": [
          "Transcript",
          "Degree certificate",
          "Enrollment proof",
          "Exam result",
          "Transfer certificate",
          "Other"
        ],
        "required": false
      },
      {
        "id": "studyPeriod",
        "label": "Study period",
        "type": "text",
        "required": false
      },
      {
        "id": "lastContact",
        "label": "Last contact date",
        "type": "date",
        "required": false
      }
    ],
    "documents": [
      "Student identity verification requirements (do not store ID here)",
      "Registrar / records office contact and request form",
      "Fee, archive retrieval and processing timeline",
      "Alternative evidence and appeal route if records are unavailable"
    ],
    "actions": [
      "Contact the official records office or legal aid authority using a verified channel.",
      "Record the request date, response deadline, fees and reference number.",
      "Do not enter student numbers, passport numbers, passwords or confidential records in this planner."
    ]
  }
};
export default journey;
