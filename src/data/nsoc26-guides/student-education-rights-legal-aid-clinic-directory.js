export default {
  "id": "4860",
  "title": "Student Public Legal Aid Clinic and Education Rights Support Directory",
  "summary": "A referral guide to public legal services, legal aid clinics and education-rights support channels for students facing institutional or access disputes.",
  "focus": "Helps students find an appropriate public support route; it is not legal advice, does not assess case merits and does not create a lawyer-client relationship.",
  "jurisdictionNote": "Legal aid eligibility, clinic availability, subject-matter jurisdiction and complaint routes depend on the State Legal Services Authority, district and facts of the matter.",
  "steps": [
    {
      "title": "Define the education-related issue",
      "detail": "Summarise the issue, institution type, location and any response or order already received."
    },
    {
      "title": "Identify the appropriate public legal aid body",
      "detail": "Check the National or State Legal Services Authority and the District Legal Services Authority for local services."
    },
    {
      "title": "Review eligibility and service scope",
      "detail": "Read current legal aid eligibility criteria and whether the matter is within the authority's remit."
    },
    {
      "title": "Locate a legal aid clinic or referral desk",
      "detail": "Use official authority listings or the institution's verified legal aid clinic details; confirm hours before visiting."
    },
    {
      "title": "Prepare a concise document set",
      "detail": "Organise notices, correspondence and relevant dates; redact unrelated personal information and retain originals."
    },
    {
      "title": "Request assistance through the official channel",
      "detail": "Ask for an acknowledgement and next steps; use urgent local support where an immediate safety issue exists."
    }
  ],
  "checklist": [
    {
      "id": "student-education-rights-legal-aid-clinic-directory-1",
      "label": "Define the education-related issue",
      "detail": "Summarise the issue, institution type, location and any response or order already received."
    },
    {
      "id": "student-education-rights-legal-aid-clinic-directory-2",
      "label": "Identify the appropriate public legal aid body",
      "detail": "Check the National or State Legal Services Authority and the District Legal Services Authority for local services."
    },
    {
      "id": "student-education-rights-legal-aid-clinic-directory-3",
      "label": "Review eligibility and service scope",
      "detail": "Read current legal aid eligibility criteria and whether the matter is within the authority's remit."
    },
    {
      "id": "student-education-rights-legal-aid-clinic-directory-4",
      "label": "Locate a legal aid clinic or referral desk",
      "detail": "Use official authority listings or the institution's verified legal aid clinic details; confirm hours before visiting."
    },
    {
      "id": "student-education-rights-legal-aid-clinic-directory-5",
      "label": "Prepare a concise document set",
      "detail": "Organise notices, correspondence and relevant dates; redact unrelated personal information and retain originals."
    },
    {
      "id": "student-education-rights-legal-aid-clinic-directory-6",
      "label": "Request assistance through the official channel",
      "detail": "Ask for an acknowledgement and next steps; use urgent local support where an immediate safety issue exists."
    }
  ],
  "scenarios": [
    {
      "title": "A student faces an imminent hearing or deadline",
      "response": "Contact the relevant legal services authority promptly and verify the deadline from the official notice; this guide cannot extend it."
    },
    {
      "title": "The institution offers an internal grievance process",
      "response": "Check whether the internal route and external legal aid route can run in parallel, based on qualified advice."
    },
    {
      "title": "A directory listing has no current contact",
      "response": "Confirm the office through the State or District Legal Services Authority before sharing documents."
    }
  ],
  "sourceHints": [
    "National Legal Services Authority: https://nalsa.gov.in/ — public legal aid and Lok Adalat information.",
    "Department of Higher Education: https://www.education.gov.in/ — higher-education policy and institutional information.",
    "Use the relevant State Legal Services Authority and District Legal Services Authority official directory."
  ],
  "workflow": {
    "heading": "Education rights and public legal aid referral planner",
    "description": "Prepare a referral enquiry to the appropriate legal services authority or recognised education-rights support clinic.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "Education-related issue",
        "type": "select",
        "required": true,
        "options": [
          "Admission or exclusion",
          "Scholarship or fee dispute",
          "Discrimination or harassment",
          "Disability accommodation",
          "Academic record or certificate",
          "Other"
        ]
      },
      {
        "name": "urgency",
        "label": "Urgency",
        "type": "select",
        "required": true,
        "options": [
          "Immediate safety concern",
          "Deadline approaching",
          "Ongoing dispute",
          "General advice"
        ]
      },
      {
        "name": "office",
        "label": "Legal Services Authority or clinic",
        "type": "text",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "Official legal aid or authority URL",
        "type": "url",
        "required": true
      },
      {
        "name": "summary",
        "label": "Brief non-sensitive issue summary",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Identify the District Legal Services Authority, State Legal Services Authority or recognised clinic for the jurisdiction.",
      "Check current eligibility and whether the matter falls within the authority's legal aid remit.",
      "Prepare a concise timeline and non-sensitive supporting document list for the first enquiry.",
      "Use official contact details and share sensitive case records only through an authorised channel."
    ]
  }
};