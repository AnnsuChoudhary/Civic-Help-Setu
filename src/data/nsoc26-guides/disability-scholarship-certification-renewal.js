export default {
  "id": "4819",
  "title": "Student Disability Scholarship Certification and Renewal Process Navigator",
  "summary": "Help students identify the relevant disability scholarship rules, understand certificate and UDID documentation routes, and prepare a renewal enquiry.",
  "focus": "Disability certification, benchmark thresholds, accepted documents, renewal rules and scholarship eligibility are scheme-specific. A UDID card or certificate does not by itself guarantee scholarship eligibility; do not publish diagnoses or medical records.",
  "jurisdictionNote": "Central and state scholarship schemes may use different eligibility criteria and renewal procedures. Verify the current scheme notice and the competent medical certification authority for the student's state.",
  "steps": [
    {
      "title": "Identify the exact scholarship scheme",
      "detail": "Record the scheme name, academic year, education level and responsible department."
    },
    {
      "title": "Read current disability eligibility rules",
      "detail": "Check the scheme's definition, benchmark criteria if applicable, course coverage and any renewal conditions."
    },
    {
      "title": "Confirm the accepted certificate route",
      "detail": "Use the official UDID or state medical-board instructions; check validity, issuing authority and update procedure."
    },
    {
      "title": "Prepare renewal evidence",
      "detail": "Use the current notice to confirm academic progress, continuation, attendance or other documents required for that scheme."
    },
    {
      "title": "Submit through the official portal",
      "detail": "Follow the scheme's stated registration or renewal route and keep acknowledgement details private."
    },
    {
      "title": "Resolve verification or renewal gaps",
      "detail": "Contact the scheme helpdesk, institute nodal officer or district certification authority according to the issue."
    }
  ],
  "checklist": [
    {
      "id": "scheme",
      "label": "Save the current scholarship guideline",
      "detail": "Eligibility and renewal criteria can change by scheme and year."
    },
    {
      "id": "certificate",
      "label": "Check certificate validity and issuing authority",
      "detail": "Do not assume every scheme accepts every document type."
    },
    {
      "id": "udid",
      "label": "Use the official UDID service where applicable",
      "detail": "Never share login credentials or OTPs."
    },
    {
      "id": "renewal",
      "label": "Confirm academic progress and continuation evidence",
      "detail": "Use only the current scheme checklist."
    },
    {
      "id": "submission",
      "label": "Keep the official acknowledgement and date",
      "detail": "Do not submit duplicate applications without checking the portal guidance."
    },
    {
      "id": "privacy",
      "label": "Share medical records only with the authorised authority",
      "detail": "Remove diagnoses and certificate numbers from public enquiries."
    }
  ],
  "scenarios": [
    {
      "title": "Certificate is pending or expired",
      "response": "Ask the designated medical authority about the official assessment, renewal or correction process."
    },
    {
      "title": "Scholarship portal rejects a certificate",
      "response": "Check the scheme's accepted document rules and ask the institute nodal officer for the exact rejection reason."
    },
    {
      "title": "Renewal is blocked by missing academic data",
      "response": "Ask the institution to verify the transmitted academic record and keep the written response."
    }
  ],
  "sourceHints": [
    "Department of Empowerment of Persons with Disabilities: https://depwd.gov.in/",
    "UDID portal: https://www.swavlambancard.gov.in/",
    "National Scholarship Portal: https://scholarships.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Disability Scholarship Certification and Renewal Process Navigator planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "scheme",
        "label": "Scholarship scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "academicYear",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "Certification or renewal issue",
        "type": "select",
        "required": true,
        "options": [
          "New certificate / assessment",
          "Certificate renewal or correction",
          "UDID application / update",
          "Scholarship renewal",
          "Institute verification",
          "Other"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official scheme or certification URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Identify the exact scholarship and academic year.",
      "Check the scheme's accepted disability documentation and renewal rules.",
      "Use the official UDID or state certification authority route where applicable.",
      "Contact the institute nodal officer or scheme helpdesk for a documented rejection or delay reason."
    ]
  }
};
