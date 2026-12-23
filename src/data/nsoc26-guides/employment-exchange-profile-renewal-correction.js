export default {
  "id": "4839",
  "title": "Student Public Employment Exchange Profile Renewal and Correction Guide",
  "summary": "A State/UT-aware guide to renewing an employment-exchange registration, correcting profile details and finding the responsible district office.",
  "focus": "Helps jobseekers identify official renewal and correction routes; it does not guarantee registration validity, job matching or placement.",
  "jurisdictionNote": "Renewal periods, correction rules, required documents and district employment-office contacts are administered by the relevant State/UT employment service.",
  "steps": [
    {
      "title": "Identify the responsible authority and record",
      "detail": "Identify the State/UT employment exchange where the registration is held and the district office responsible for the profile."
    },
    {
      "title": "Locate the current official portal or notice",
      "detail": "Find the official State/UT employment portal and confirm whether renewal is online, in person or supported by both routes."
    },
    {
      "title": "Check the applicable renewal or exemption rule",
      "detail": "Check the portal's current renewal period, grace or lapse instructions and whether a new registration is required after expiry."
    },
    {
      "title": "Prepare the required evidence safely",
      "detail": "Review the profile fields that need correction, such as qualification, experience, contact or district, and identify the proof requested by the authority."
    },
    {
      "title": "Use the official correction, renewal or payment route",
      "detail": "Use the official account recovery route if access is lost; never share passwords, OTPs or full identity numbers with an intermediary."
    },
    {
      "title": "Retain acknowledgement and verify the updated record",
      "detail": "Submit the renewal or correction request through the authorised portal or district office and retain the registration acknowledgement and updated profile confirmation."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the authority, district and current cycle",
      "detail": "Identify the State/UT employment exchange where the registration is held and the district office responsible for the profile."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or portal instructions",
      "detail": "Find the official State/UT employment portal and confirm whether renewal is online, in person or supported by both routes."
    },
    {
      "id": "item-3",
      "label": "Check the relevant eligibility, renewal or fee rule",
      "detail": "Check the portal's current renewal period, grace or lapse instructions and whether a new registration is required after expiry."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required supporting evidence",
      "detail": "Review the profile fields that need correction, such as qualification, experience, contact or district, and identify the proof requested by the authority."
    },
    {
      "id": "item-5",
      "label": "Submit through the authorised channel",
      "detail": "Use the official account recovery route if access is lost; never share passwords, OTPs or full identity numbers with an intermediary."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written confirmation",
      "detail": "Submit the renewal or correction request through the authorised portal or district office and retain the registration acknowledgement and updated profile confirmation."
    }
  ],
  "scenarios": [
    {
      "title": "Registration appears expired",
      "response": "Check the State/UT portal's current lapse and renewal policy; do not assume the old registration remains active."
    },
    {
      "title": "The district or qualification is incorrect",
      "response": "Use the portal's published correction route or ask the district employment exchange which supporting proof is required."
    },
    {
      "title": "The portal is unavailable",
      "response": "Use the State/UT department's official contact directory to ask about an in-person or alternate channel and record the enquiry."
    }
  ],
  "sourceHints": [
    "National Career Service: https://www.ncs.gov.in/ — Government of India employment services and career support.",
    "Ministry of Labour and Employment: https://labour.gov.in/ — official employment policy and department information.",
    "Use the relevant State/UT employment exchange portal and district employment office's current renewal/correction instructions."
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