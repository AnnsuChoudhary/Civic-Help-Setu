export default {
  "id": "4809",
  "title": "Student Public Research Fellowship Joining and Non-Joining Reporting Guide",
  "summary": "Guide selected fellowship candidates through award acceptance, host-institution joining formalities, supervisor or institute confirmation and formal non-joining reporting.",
  "focus": "Joining deadlines, acceptance formats, supervisor requirements, extensions, fellowship commencement and relinquishment procedures are set by each funding scheme and award letter. Do not assume a fellowship starts automatically on selection or that non-joining can be left unreported.",
  "jurisdictionNote": "The funding agency issues the award while the host institution verifies joining and may forward documents. The scheme's current award letter and official candidate instructions take precedence.",
  "steps": [
    {
      "title": "Identify the award and current joining instructions",
      "detail": "Confirm the funding agency, fellowship scheme, award reference, validity period and candidate category."
    },
    {
      "title": "Read acceptance and joining conditions",
      "detail": "Check the acceptance deadline, host eligibility, supervisor requirements, documents and commencement rules."
    },
    {
      "title": "Coordinate with the proposed host institution",
      "detail": "Ask the research or fellowship office about admission, supervisor consent, joining report and institutional certification."
    },
    {
      "title": "Submit the joining documents officially",
      "detail": "Use the agency's or institution's required format and retain dated acknowledgements."
    },
    {
      "title": "Request an extension or report non-joining promptly",
      "detail": "Follow the scheme's written process if joining is delayed, declined or the candidate chooses another path."
    },
    {
      "title": "Confirm the agency's recorded status",
      "detail": "Ask for written confirmation of joining, deferment, relinquishment or closure; keep private copies of the decision."
    }
  ],
  "checklist": [
    {
      "id": "award",
      "label": "Save the official award letter and candidate instructions",
      "detail": "Check issue date, validity and any conditions."
    },
    {
      "id": "deadline",
      "label": "Record the joining or acceptance deadline from the letter",
      "detail": "Do not rely on an unofficial expected date."
    },
    {
      "id": "host",
      "label": "Confirm host institution and supervisor acceptance",
      "detail": "Check whether the institution is eligible under the scheme."
    },
    {
      "id": "documents",
      "label": "Use the scheme's prescribed joining format",
      "detail": "Do not substitute a generic template without approval."
    },
    {
      "id": "change",
      "label": "Check the formal extension or non-joining process",
      "detail": "Notify the agency within the stated procedure."
    },
    {
      "id": "status",
      "label": "Keep agency and institution acknowledgements",
      "detail": "Selection alone does not confirm fellowship commencement."
    }
  ],
  "scenarios": [
    {
      "title": "Host institution cannot complete joining before the stated date",
      "response": "Ask the funding agency whether an extension or alternate joining process is available before the deadline."
    },
    {
      "title": "Candidate decides not to join",
      "response": "Use the scheme's formal relinquishment or non-joining route and retain confirmation."
    },
    {
      "title": "Joining report was submitted but status is unchanged",
      "response": "Ask the host office whether it forwarded the report and request the agency's acknowledgement."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "Council of Scientific and Industrial Research: https://www.csir.res.in/",
    "Prime Minister's Research Fellowship: https://pmrf.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected funding scheme, host institution, state and award year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Public Research Fellowship Joining and Non-Joining Reporting Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an approval, expense claim or fellowship report.",
    "fields": [
      {
        "name": "scheme",
        "label": "Fellowship scheme / funding agency",
        "type": "text",
        "required": true
      },
      {
        "name": "awardDate",
        "label": "Award letter date",
        "type": "date",
        "required": false
      },
      {
        "name": "host",
        "label": "Proposed host institution",
        "type": "text",
        "required": true
      },
      {
        "name": "status",
        "label": "Joining status",
        "type": "select",
        "required": true,
        "options": [
          "Award received",
          "Acceptance pending",
          "Host confirmation pending",
          "Joining documents prepared",
          "Joining submitted",
          "Extension requested",
          "Non-joining / relinquishment submitted",
          "Agency confirmation pending"
        ]
      },
      {
        "name": "deadline",
        "label": "Joining deadline as printed in award letter",
        "type": "date",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "Official award instructions or candidate portal URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Read the award letter and current scheme instructions for joining and non-joining.",
      "Confirm host and supervisor requirements before submitting documents.",
      "Use the formal extension or relinquishment procedure if plans change.",
      "Obtain written confirmation of the status recorded by the funding agency."
    ]
  }
};
