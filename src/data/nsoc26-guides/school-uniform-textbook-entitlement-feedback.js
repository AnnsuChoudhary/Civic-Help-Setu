export default {
  "id": "4823",
  "title": "Student School Uniform and Textbook Entitlement Delivery Feedback",
  "summary": "A practical route to verify published school-supply entitlements and report missing, delayed, incomplete or incorrect uniform and textbook delivery.",
  "focus": "Uniform and textbook entitlements, quantities, timing and funding differ by state, school type, class and academic year. This guide separates a family's report from verified delivery or inspection data.",
  "jurisdictionNote": "Check the current state education department, Samagra Shiksha and school-level circulars; local implementation and procurement schedules may differ.",
  "steps": [
    {
      "title": "Identify the applicable scheme and school",
      "detail": "Confirm the school category, class, academic year and state scheme before treating a supply as an entitlement."
    },
    {
      "title": "Read the current supply circular",
      "detail": "Check which items, beneficiaries, delivery period and exceptions are actually published for the current year."
    },
    {
      "title": "Compare the notice with the delivery",
      "detail": "Record which item is missing, delayed, incomplete or incorrect without assuming a cash alternative is available."
    },
    {
      "title": "Ask the school for clarification",
      "detail": "Contact the head teacher or designated school management committee member and request a dated acknowledgement."
    },
    {
      "title": "Escalate through the education authority",
      "detail": "Use the block or district education office and the state's official grievance channel if the issue remains unresolved."
    },
    {
      "title": "Track correction and close the feedback",
      "detail": "Record the authority response and whether the item was supplied; do not publish another student's personal details."
    }
  ],
  "checklist": [
    {
      "id": "coverage",
      "label": "Confirm class, school type, scheme and academic year",
      "detail": "Entitlements can change between years and categories."
    },
    {
      "id": "notice",
      "label": "Save the latest official circular or school notice",
      "detail": "Record its publication date and applicable period."
    },
    {
      "id": "item",
      "label": "List the exact missing or incorrect item",
      "detail": "Separate uniform, textbook, size, language and quantity issues."
    },
    {
      "id": "school",
      "label": "Request a written explanation from the school",
      "detail": "Keep the date and acknowledgement."
    },
    {
      "id": "escalation",
      "label": "Identify the block or district education officer",
      "detail": "Use the state portal only if it is the published route."
    },
    {
      "id": "privacy",
      "label": "Remove student names, photos and identity details from public feedback",
      "detail": "Label family-submitted reports as unverified."
    }
  ],
  "scenarios": [
    {
      "title": "A textbook is missing from the school distribution",
      "response": "Ask whether it is pending supply, out of stock or excluded by the current official list."
    },
    {
      "title": "Uniform size is incorrect",
      "response": "Ask the school about its documented exchange or correction procedure."
    },
    {
      "title": "The notice does not mention a cash benefit",
      "response": "Do not assume reimbursement; ask the education authority to confirm the applicable provision."
    }
  ],
  "sourceHints": [
    "Samagra Shiksha: https://samagra.education.gov.in/",
    "Ministry of Education: https://www.education.gov.in/",
    "National Council of Educational Research and Training: https://ncert.nic.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, school, board and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "School Uniform and Textbook Entitlement Delivery Feedback planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "schoolType",
        "label": "School type",
        "type": "select",
        "required": true,
        "options": [
          "Government",
          "Government-aided",
          "Other / not sure"
        ]
      },
      {
        "name": "academicYear",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "item",
        "label": "Supply concern",
        "type": "select",
        "required": true,
        "options": [
          "Uniform not received",
          "Textbook not received",
          "Wrong size / language / edition",
          "Incomplete quantity",
          "Delivery delay",
          "Other"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official circular or grievance URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the school and student category covered by the current circular.",
      "Record the item-level issue and date without publishing student identifiers.",
      "Ask the school for acknowledgement and expected corrective action.",
      "Escalate to the published block or district authority if unresolved."
    ]
  }
};
