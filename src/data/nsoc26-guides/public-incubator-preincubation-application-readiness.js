export default {
  "id": "4850",
  "title": "Student Public Incubator Pre-Incubation Application Readiness Guide",
  "summary": "A preparation workflow for students applying to public incubators and pre-incubation programmes, covering notices, pitch materials and official selection follow-up.",
  "focus": "Helps applicants prepare and verify requirements; it does not score ventures, predict selection or promise incubation support.",
  "jurisdictionNote": "Programme eligibility, application windows, intellectual-property terms, facilities, grants and selection criteria vary by incubator and cohort.",
  "steps": [
    {
      "title": "Identify the hub and support objective",
      "detail": "Identify the public incubator, host institution, programme cohort and application cycle."
    },
    {
      "title": "Verify the current official programme or centre listing",
      "detail": "Find the incubator's official pre-incubation call and record its publication date and application channel."
    },
    {
      "title": "Review membership and programme requirements",
      "detail": "Check the published eligibility, team composition, problem area, stage of idea, selection criteria and any participation charges."
    },
    {
      "title": "Check mentor access and published schedules",
      "detail": "Review the application questions and prepare a concise problem statement, proposed solution, team profile and evidence of user need."
    },
    {
      "title": "Prepare a safe, relevant enquiry",
      "detail": "Check the programme's published confidentiality, intellectual-property, equity, funding and participation terms before accepting an offer."
    },
    {
      "title": "Submit through the official channel and retain terms",
      "detail": "Submit through the official channel and retain the acknowledgement; direct questions about selection or terms to the incubator's named programme office."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm hub name, location and programme",
      "detail": "Identify the public incubator, host institution, programme cohort and application cycle."
    },
    {
      "id": "item-2",
      "label": "Find the current official hub page",
      "detail": "Find the incubator's official pre-incubation call and record its publication date and application channel."
    },
    {
      "id": "item-3",
      "label": "Check membership eligibility and conditions",
      "detail": "Check the published eligibility, team composition, problem area, stage of idea, selection criteria and any participation charges."
    },
    {
      "id": "item-4",
      "label": "Verify mentor access and booking details",
      "detail": "Review the application questions and prepare a concise problem statement, proposed solution, team profile and evidence of user need."
    },
    {
      "id": "item-5",
      "label": "Prepare non-confidential project information",
      "detail": "Check the programme's published confidentiality, intellectual-property, equity, funding and participation terms before accepting an offer."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written membership terms",
      "detail": "Submit through the official channel and retain the acknowledgement; direct questions about selection or terms to the incubator's named programme office."
    }
  ],
  "scenarios": [
    {
      "title": "A call for applications is not currently published",
      "response": "Mark the cohort as not announced and contact the incubator through its official channel rather than relying on an old call."
    },
    {
      "title": "The form asks for confidential technical details",
      "response": "Review the incubator's confidentiality and IP terms first and seek appropriate advice before disclosing sensitive material."
    },
    {
      "title": "A third party promises guaranteed incubation for a fee",
      "response": "Verify the programme with the public incubator; payment is not evidence of official selection."
    }
  ],
  "sourceHints": [
    "Startup India: https://www.startupindia.gov.in/ — public startup ecosystem and programme information.",
    "Atal Innovation Mission: https://aim.gov.in/ — public innovation and incubation initiatives.",
    "Use the host institution or incubator's official cohort call, application form and programme terms."
  ],
  "workflow": {
    "heading": "Pre-incubation application readiness",
    "description": "Build a practical readiness record for a named public incubator and programme cohort.",
    "fields": [
      {
        "name": "incubator",
        "label": "Public incubator and host institution",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Programme or cohort name",
        "type": "text",
        "required": true
      },
      {
        "name": "cycle",
        "label": "Application cycle",
        "type": "text",
        "required": true
      },
      {
        "name": "ventureStage",
        "label": "Current venture stage",
        "type": "select",
        "required": true,
        "options": [
          "Problem exploration",
          "Idea validation",
          "Prototype",
          "Early pilot"
        ]
      },
      {
        "name": "applicationUrl",
        "label": "Official programme call URL",
        "type": "url",
        "required": true
      },
      {
        "name": "terms",
        "label": "Questions about IP, fees, equity or confidentiality",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Verify the current programme call and application deadline on the incubator's official website.",
      "Check eligibility, team rules, selection stages and any published charges.",
      "Review confidentiality, intellectual-property, equity and funding terms before accepting an offer.",
      "Submit only through the official channel and retain the acknowledgement."
    ]
  }
};