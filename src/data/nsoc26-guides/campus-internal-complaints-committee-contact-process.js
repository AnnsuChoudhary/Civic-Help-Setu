export default {
  "id": "4859",
  "title": "Student Campus Internal Complaints Committee Contact and Process Directory",
  "summary": "A confidential, safety-aware guide to locating an institution's Internal Committee, understanding its published procedure and identifying alternate support where the committee is unavailable.",
  "focus": "Provides process navigation only; it does not investigate complaints or determine facts. Do not enter names or allegations in this public guide.",
  "jurisdictionNote": "Committee constitution, jurisdiction, filing procedure, time limits, interim measures and appeal routes must be checked against current law and institution policy.",
  "steps": [
    {
      "title": "Find the institution's Internal Committee",
      "detail": "Check the official university or college website for the Internal Committee or Internal Complaints Committee contact and current composition."
    },
    {
      "title": "Review the applicable policy",
      "detail": "Read the institution's published policy and applicable workplace sexual-harassment law and rules."
    },
    {
      "title": "Check safe and confidential contact options",
      "detail": "Confirm whether the committee accepts written, electronic or assisted submissions and how confidentiality is handled."
    },
    {
      "title": "Understand procedure and time limits",
      "detail": "Use the current official policy to verify filing requirements, inquiry steps, interim relief and appeal information."
    },
    {
      "title": "Seek support before sharing sensitive details",
      "detail": "Consider a trusted support person or qualified adviser; do not enter names, allegations or identifying details into this public guide."
    },
    {
      "title": "Use the competent alternate authority if needed",
      "detail": "If the committee is absent, inaccessible or conflicted, consult the appropriate district or statutory authority using official guidance."
    }
  ],
  "checklist": [
    {
      "id": "campus-internal-complaints-committee-contact-process-1",
      "label": "Find the institution's Internal Committee",
      "detail": "Check the official university or college website for the Internal Committee or Internal Complaints Committee contact and current composition."
    },
    {
      "id": "campus-internal-complaints-committee-contact-process-2",
      "label": "Review the applicable policy",
      "detail": "Read the institution's published policy and applicable workplace sexual-harassment law and rules."
    },
    {
      "id": "campus-internal-complaints-committee-contact-process-3",
      "label": "Check safe and confidential contact options",
      "detail": "Confirm whether the committee accepts written, electronic or assisted submissions and how confidentiality is handled."
    },
    {
      "id": "campus-internal-complaints-committee-contact-process-4",
      "label": "Understand procedure and time limits",
      "detail": "Use the current official policy to verify filing requirements, inquiry steps, interim relief and appeal information."
    },
    {
      "id": "campus-internal-complaints-committee-contact-process-5",
      "label": "Seek support before sharing sensitive details",
      "detail": "Consider a trusted support person or qualified adviser; do not enter names, allegations or identifying details into this public guide."
    },
    {
      "id": "campus-internal-complaints-committee-contact-process-6",
      "label": "Use the competent alternate authority if needed",
      "detail": "If the committee is absent, inaccessible or conflicted, consult the appropriate district or statutory authority using official guidance."
    }
  ],
  "scenarios": [
    {
      "title": "The institution does not list an Internal Committee",
      "response": "Ask the registrar or competent authority for the official committee contact and seek advice on the statutory alternate route."
    },
    {
      "title": "The complainant is concerned about retaliation",
      "response": "Review confidentiality and interim-measure provisions and seek confidential guidance from the competent authority."
    },
    {
      "title": "The complaint concerns a committee member",
      "response": "Ask the competent statutory or institutional authority how conflict-of-interest and alternate arrangements are handled."
    }
  ],
  "sourceHints": [
    "Ministry of Women and Child Development: https://wcd.gov.in/ — official policy information.",
    "National Commission for Women: https://ncw.nic.in/ — public complaint and support information.",
    "Use the institution's current Internal Committee policy and applicable statutory authority guidance."
  ],
  "workflow": {
    "heading": "Campus Internal Complaints Committee contact and process",
    "description": "Prepare a safe enquiry about the institution's Internal Complaints Committee (ICC), reporting route and support arrangements.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution and campus",
        "type": "text",
        "required": true
      },
      {
        "name": "committee",
        "label": "ICC or designated contact",
        "type": "text",
        "required": false
      },
      {
        "name": "issueType",
        "label": "Enquiry type",
        "type": "select",
        "required": true,
        "options": [
          "How to contact ICC",
          "Confidentiality and process",
          "Interim support measures",
          "Accessibility arrangement",
          "Status or next step"
        ]
      },
      {
        "name": "preferredChannel",
        "label": "Safe contact channel",
        "type": "select",
        "required": true,
        "options": [
          "Official email",
          "In-person appointment",
          "Institution portal",
          "Other published route"
        ]
      },
      {
        "name": "officialUrl",
        "label": "Official institution ICC page or policy URL",
        "type": "url",
        "required": true
      },
      {
        "name": "support",
        "label": "Non-sensitive support or accessibility request",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Locate the institution's official ICC page, policy and currently published contact details.",
      "Ask about confidentiality, complaint format, support person, interim measures and expected process.",
      "Use a safe official channel and share sensitive details only with the authorised committee.",
      "Keep acknowledgements and seek emergency or specialist support where immediate safety is at risk."
    ]
  }
};