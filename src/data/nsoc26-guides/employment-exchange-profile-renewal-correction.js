export default {
  "id": "4839",
  "title": "Student Public Employment Exchange Profile Renewal and Correction Guide",
  "summary": "A practical guide for students to verify public employment-exchange registration, update profile details and check renewal requirements.",
  "focus": "Helps users locate the correct State/UT employment service and prepare profile updates; it does not renew a registration or guarantee job referrals.",
  "jurisdictionNote": "Registration validity, renewal intervals, profile fields, required documents and job-matching services vary by State/UT employment department and portal.",
  "steps": [
    {
      "title": "Identify the registration authority",
      "detail": "Check whether the employment exchange is operated by the State/UT employment department or another authorised public body."
    },
    {
      "title": "Retrieve the official registration record",
      "detail": "Use the official portal's secure login or the local exchange office to locate the registration reference."
    },
    {
      "title": "Check renewal and validity rules",
      "detail": "Read the current State/UT instructions for renewal windows, late renewal, inactivity and re-registration."
    },
    {
      "title": "Review profile information",
      "detail": "Check education, skills, contact details and employment preferences; update only through the official authenticated channel."
    },
    {
      "title": "Prepare correction evidence",
      "detail": "Use the documents requested by the portal or exchange office and avoid sharing passwords, OTPs or full identity numbers."
    },
    {
      "title": "Save the renewed or corrected acknowledgement",
      "detail": "Retain the reference and verify the updated status; separately check whether the portal offers vacancies or referrals."
    }
  ],
  "checklist": [
    {
      "id": "employment-exchange-profile-renewal-correction-1",
      "label": "Identify the registration authority",
      "detail": "Check whether the employment exchange is operated by the State/UT employment department or another authorised public body."
    },
    {
      "id": "employment-exchange-profile-renewal-correction-2",
      "label": "Retrieve the official registration record",
      "detail": "Use the official portal's secure login or the local exchange office to locate the registration reference."
    },
    {
      "id": "employment-exchange-profile-renewal-correction-3",
      "label": "Check renewal and validity rules",
      "detail": "Read the current State/UT instructions for renewal windows, late renewal, inactivity and re-registration."
    },
    {
      "id": "employment-exchange-profile-renewal-correction-4",
      "label": "Review profile information",
      "detail": "Check education, skills, contact details and employment preferences; update only through the official authenticated channel."
    },
    {
      "id": "employment-exchange-profile-renewal-correction-5",
      "label": "Prepare correction evidence",
      "detail": "Use the documents requested by the portal or exchange office and avoid sharing passwords, OTPs or full identity numbers."
    },
    {
      "id": "employment-exchange-profile-renewal-correction-6",
      "label": "Save the renewed or corrected acknowledgement",
      "detail": "Retain the reference and verify the updated status; separately check whether the portal offers vacancies or referrals."
    }
  ],
  "scenarios": [
    {
      "title": "Registration appears expired",
      "response": "Check the State/UT rule for renewal or fresh registration before creating a second account."
    },
    {
      "title": "Education details cannot be edited online",
      "response": "Contact the official employment exchange and ask which supporting certificate or in-person verification is required."
    },
    {
      "title": "A profile update is complete but no vacancy appears",
      "response": "Profile registration is not a job offer; check the portal's vacancy and referral process separately."
    }
  ],
  "sourceHints": [
    "National Career Service: https://www.ncs.gov.in/ — Government of India's career and employment services portal.",
    "National Government Services Portal: https://services.india.gov.in/ — discover State/UT employment exchange services.",
    "Use the relevant State/UT employment department and employment exchange's current registration rules."
  ],
  "workflow": {
    "heading": "Employment exchange profile renewal and correction planner",
    "description": "Prepare a State/UT-specific renewal or correction enquiry for an employment exchange registration.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "district",
        "label": "District employment exchange",
        "type": "text",
        "required": true
      },
      {
        "name": "registration",
        "label": "Registration reference (masked)",
        "type": "text",
        "required": true
      },
      {
        "name": "task",
        "label": "Service needed",
        "type": "select",
        "required": true,
        "options": [
          "Renewal",
          "Qualification update",
          "Experience correction",
          "Contact detail correction",
          "District or exchange transfer",
          "Account recovery"
        ]
      },
      {
        "name": "expiry",
        "label": "Registration expiry date if known",
        "type": "date",
        "required": false
      },
      {
        "name": "portalUrl",
        "label": "Official State/UT employment portal URL",
        "type": "url",
        "required": true
      },
      {
        "name": "details",
        "label": "Profile fields to correct or renew",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Identify the State/UT exchange and district office holding the registration.",
      "Check the portal's current renewal window, lapse rule and correction evidence requirements.",
      "Use the official account recovery or profile update process; never share OTPs or passwords.",
      "Save the acknowledgement and verify the updated registration record."
    ]
  }
};