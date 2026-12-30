export default {
  "id": "public-toilet-accessibility-maintenance",
  "title": "Public Toilet Accessibility and Maintenance Reporting",
  "summary": "Prepare a clear, privacy-conscious report about public toilet accessibility, cleanliness, safety or maintenance and identify the local authority responsible for follow-up.",
  "focus": "Facility ownership, maintenance responsibility, accessibility standards, complaint channels and response times vary by municipality, development authority, cantonment board and facility operator. This guide helps prepare a report; it does not inspect a facility or guarantee repair.",
  "jurisdictionNote": "Select the State/UT, district and local body responsible for the facility. Confirm whether the toilet is managed by a municipal body, development authority, railway, bus operator, market committee or another public agency before submitting a complaint.",
  "steps": [
    {
      "title": "Identify the facility and responsible operator",
      "detail": "Record the facility name or public landmark, the nearest public entrance and the type of facility. Check the signboard or local authority website to identify whether the municipality or another public agency operates it. Avoid posting personal details or precise information about vulnerable users."
    },
    {
      "title": "Describe the accessibility or maintenance concern",
      "detail": "Choose the issue that best describes what you observed: inaccessible approach, missing ramp or handrail, blocked accessible cubicle, broken door or latch, non-functional water supply, poor lighting, unsafe floor, missing signage, sanitation concern or closure."
    },
    {
      "title": "Check the relevant local standard and reporting channel",
      "detail": "Review the responsible local body's public grievance, sanitation or accessibility information. Requirements may differ by facility type and jurisdiction; do not assume one national form or response deadline applies everywhere."
    },
    {
      "title": "Prepare a factual report",
      "detail": "Include the facility type, non-sensitive location description, date observed, issue category and a concise description of the barrier or defect. Add a photograph only if permitted and ensure no identifiable people, faces, vehicle plates or private information are visible."
    },
    {
      "title": "Submit through the verified official channel",
      "detail": "Use the official municipal or facility-operator portal, helpline or office identified for the selected jurisdiction. Do not pay an intermediary or use an unsolicited payment link. Keep the acknowledgement privately."
    },
    {
      "title": "Track the report and escalate if needed",
      "detail": "Use the reference number only on the authority's official tracking channel. If the report is not addressed, follow the local body's published escalation or grievance process and retain dates and responses for your records."
    }
  ],
  "checklist": [
    {
      "id": "facility-owner",
      "label": "Facility operator or responsible local authority identified",
      "detail": "Confirm the operator from an official signboard or government source."
    },
    {
      "id": "facility-type",
      "label": "Facility type and public location description recorded",
      "detail": "Use a public landmark or facility name; avoid sharing private residential or personal details."
    },
    {
      "id": "issue-category",
      "label": "Accessibility or maintenance issue category selected",
      "detail": "Describe what was observed without guessing the cause."
    },
    {
      "id": "observation-date",
      "label": "Date of observation recorded",
      "detail": "Use the actual date; do not estimate a date if it is unknown."
    },
    {
      "id": "safe-evidence",
      "label": "Any permitted evidence checked for privacy",
      "detail": "Do not include identifiable people, faces, vehicle plates or sensitive personal information."
    },
    {
      "id": "official-channel",
      "label": "Official complaint channel verified for this jurisdiction",
      "detail": "Check the authority's own website or published contact details."
    },
    {
      "id": "acknowledgement",
      "label": "Acknowledgement retained privately after submission",
      "detail": "Do not publish complaint references or personal contact information."
    }
  ],
  "scenarios": [
    {
      "title": "The complaint is returned because the authority is incorrect",
      "response": "Check the facility signboard, local-body directory or responsible agency website. Re-submit only after confirming which body operates the facility; some public toilets are managed by agencies other than the municipality."
    },
    {
      "title": "The report is marked incomplete",
      "response": "Review the authority's stated requirements and add only the missing non-sensitive details. Do not upload identity documents unless the official process clearly requires them."
    },
    {
      "title": "No response or repair is recorded",
      "response": "Use the official grievance tracking and escalation route for the same authority. Keep the acknowledgement and a dated record of follow-up attempts."
    },
    {
      "title": "The facility is managed by a different public agency",
      "response": "Use the operator's own official grievance channel, such as the relevant transport, railway, market or development authority. Do not assume the municipal portal can route every report."
    }
  ],
  "sourceHints": [
    "Ministry of Housing and Urban Affairs: https://mohua.gov.in/ — central urban development and sanitation policy information.",
    "Swachh Bharat Mission–Urban: https://sbmurban.org/ — official urban sanitation programme information and relevant city links.",
    "Relevant State/UT municipal administration department and local urban body website — primary source for facility ownership, grievance routes and local service standards.",
    "Facility operator's official website or published signboard — confirm the agency responsible for a specific public toilet."
  ],
  "workflow": {
    "heading": "Prepare a public toilet accessibility or maintenance report",
    "description": "This preparation form stays in the current browser view and does not submit a complaint. Do not enter names, phone numbers, identity numbers, home addresses, medical details or information identifying facility users.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter State / UT"
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true,
        "placeholder": "Enter district"
      },
      {
        "name": "localBody",
        "label": "Municipal body / responsible agency",
        "type": "text",
        "required": true,
        "placeholder": "Enter the verified local body or operator"
      },
      {
        "name": "facilityType",
        "label": "Facility type",
        "type": "select",
        "required": true,
        "options": [
          "Municipal public toilet",
          "Community toilet",
          "Public market toilet",
          "Transport hub toilet",
          "Park or recreation facility",
          "Other / confirm operator"
        ]
      },
      {
        "name": "issueCategory",
        "label": "Issue category",
        "type": "select",
        "required": true,
        "options": [
          "Step-free access or ramp",
          "Accessible cubicle or grab rail",
          "Door, latch or privacy",
          "Water supply or handwashing",
          "Cleanliness or sanitation",
          "Lighting or electrical safety",
          "Signage or wayfinding",
          "Unsafe floor or drainage",
          "Facility closed or unavailable",
          "Other / describe to authority"
        ]
      },
      {
        "name": "observedDate",
        "label": "Date observed",
        "type": "date",
        "required": true
      },
      {
        "name": "locationDescription",
        "label": "Public facility / landmark description (no private address)",
        "type": "textarea",
        "required": true,
        "placeholder": "Describe the public facility or nearby landmark only"
      },
      {
        "name": "description",
        "label": "What did you observe?",
        "type": "textarea",
        "required": true,
        "placeholder": "Describe the barrier or maintenance issue factually"
      }
    ],
    "nextSteps": [
      "Confirm the facility operator and local jurisdiction from an official source.",
      "Review the authority's current public grievance and evidence requirements.",
      "Submit the report only through the verified official channel.",
      "Keep the acknowledgement privately and use the authority's official tracking or escalation process."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Verify each local grievance route against the responsible municipal body or facility operator. Record the exact jurisdiction, source URL, publication/effective date and last-verified date. Do not invent response timelines, facility status, accessibility compliance or complaint outcomes.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect personal identity details, phone numbers, home addresses, medical information or identifiable images of facility users. Preparation entries must not be published or sent to a government authority by this guide."
  }
};
