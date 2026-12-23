export default {
  "id": "4859",
  "title": "Student Campus Internal Complaints Committee Contact and Process Directory",
  "summary": "A privacy-conscious guide to finding the institution's official Internal Committee, understanding published procedures and preparing a safe request for support.",
  "focus": "Explains where to find official committee information and procedural notices; it does not collect a complaint or provide legal findings.",
  "jurisdictionNote": "Committee names, contact channels, complaint procedures, time limits and support arrangements must be verified against the institution's current policy and applicable law.",
  "steps": [
    {
      "title": "Confirm immediate safety and the relevant campus",
      "detail": "Identify the institution and campus where the concern arose; different campuses may publish separate committee contacts."
    },
    {
      "title": "Find the official reporting authority",
      "detail": "Find the institution's official Internal Committee or equivalent statutory committee page and verify the listed contact details."
    },
    {
      "title": "Read the current procedure and safeguards",
      "detail": "Read the current policy for complaint channels, confidentiality, support persons, interim measures and procedural stages."
    },
    {
      "title": "Prepare a factual, private record",
      "detail": "Prepare a private chronology of relevant events and preserve original communications without editing or publicly posting them."
    },
    {
      "title": "Use the verified official reporting channel",
      "detail": "Contact the committee through its verified official channel and ask how to submit information securely."
    },
    {
      "title": "Retain acknowledgement and follow the escalation route",
      "detail": "Retain the acknowledgement and use the institution's published escalation or external authority route if the committee contact is unavailable."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Identify the institution, campus and committee jurisdiction",
      "detail": "Identify the institution and campus where the concern arose; different campuses may publish separate committee contacts."
    },
    {
      "id": "item-2",
      "label": "Verify the Internal Committee membership and official contact details",
      "detail": "Find the institution's official Internal Committee or equivalent statutory committee page and verify the listed contact details."
    },
    {
      "id": "item-3",
      "label": "Review complaint submission, confidentiality and interim-support procedures",
      "detail": "Read the current policy for complaint channels, confidentiality, support persons, interim measures and procedural stages."
    },
    {
      "id": "item-4",
      "label": "Prepare a private chronology and preserve original communications",
      "detail": "Prepare a private chronology of relevant events and preserve original communications without editing or publicly posting them."
    },
    {
      "id": "item-5",
      "label": "Ask the committee how to submit information securely",
      "detail": "Contact the committee through its verified official channel and ask how to submit information securely."
    },
    {
      "id": "item-6",
      "label": "Save the committee acknowledgement and applicable escalation route",
      "detail": "Retain the acknowledgement and use the institution's published escalation or external authority route if the committee contact is unavailable."
    }
  ],
  "scenarios": [
    {
      "title": "Committee contact details appear outdated",
      "response": "Verify the contact through the institution's official directory or registrar and request the current designated contact."
    },
    {
      "title": "A student is unsure whether to make a formal complaint",
      "response": "Ask the committee about its confidential information and support process; this guide does not require disclosure here."
    },
    {
      "title": "There is an immediate safety concern",
      "response": "Use the institution's emergency or safeguarding process and appropriate local emergency support rather than waiting for a directory response."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/ — higher-education regulations and institutional guidance.",
    "SHe-Box: https://shebox.wcd.gov.in/ — Government of India workplace sexual-harassment complaint portal; check scope and applicability.",
    "Ministry of Women and Child Development: https://wcd.gov.in/ — official policy information.",
    "National Commission for Women: https://ncw.nic.in/ — public complaint and support information.",
    "Use the institution's official Internal Committee policy, contact directory and current procedural notice. Check publication date, applicable academic year and last-verified date."
  ],
  "workflow": {
    "heading": "Institutional complaints committee contact workspace",
    "description": "Identify the correct committee and prepare a confidential contact request.",
    "fields": [
      { "name": "institution", "label": "Institution / campus", "required": true },
      {
        "name": "committee",
        "label": "Committee sought",
        "type": "select",
        "options": [
          "Internal Complaints Committee",
          "Student grievance committee",
          "Equal opportunity cell",
          "Other",
          "Not identified"
        ],
        "required": true
      },
      { "name": "source", "label": "Official contact page URL", "type": "url", "required": true },
      {
        "name": "request",
        "label": "Type of enquiry",
        "type": "select",
        "options": [
          "Procedure information",
          "Appointment request",
          "Confidentiality / support",
          "Follow-up",
          "Other"
        ],
        "required": true
      },
      { "name": "access", "label": "Accessible or confidential contact arrangement", "type": "textarea" }
    ],
    "nextSteps": [
      "Confirm committee membership and contact details on the official institution site.",
      "Review confidentiality and interim support procedures before sharing details.",
      "Retain acknowledgement and use the published escalation route."
    ]
  }
};