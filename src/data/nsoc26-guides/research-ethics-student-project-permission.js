export default {
  "id": "4847",
  "title": "Student Public Research Ethics Approval and Student Project Permission Guide",
  "summary": "A pre-research checklist to help students identify the appropriate ethics review body, institutional permissions and official application materials.",
  "focus": "Explains how to prepare for institutional review; it does not grant ethics approval, assess a protocol or authorise data collection.",
  "jurisdictionNote": "Ethics review requirements depend on research design, participants, data sensitivity, institution, discipline and applicable regulatory guidance.",
  "steps": [
    {
      "title": "Define the facility or research activity",
      "detail": "Describe the project type, methods, participant groups, data sources and institution responsible for supervision."
    },
    {
      "title": "Locate the responsible institutional authority",
      "detail": "Ask the institution's research office or supervisor which ethics committee or review pathway applies before recruiting participants or collecting data."
    },
    {
      "title": "Review current safety or ethics requirements",
      "detail": "Locate the current committee SOP, submission calendar, application form and required attachments on the institution's official website."
    },
    {
      "title": "Prepare the required documents and safeguards",
      "detail": "Prepare the protocol, participant information, consent process, data-protection plan and risk mitigation materials as required by the committee."
    },
    {
      "title": "Confirm additional permissions and conditions",
      "detail": "Check whether additional permissions are needed from a hospital, school, public agency, laboratory or external data custodian."
    },
    {
      "title": "Submit and wait for official authorisation",
      "detail": "Submit through the official institutional process and wait for written approval or exemption confirmation before beginning activities that require it."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Identify the institution, facility and activity",
      "detail": "Describe the project type, methods, participant groups, data sources and institution responsible for supervision."
    },
    {
      "id": "item-2",
      "label": "Find the current official policy or SOP",
      "detail": "Ask the institution's research office or supervisor which ethics committee or review pathway applies before recruiting participants or collecting data."
    },
    {
      "id": "item-3",
      "label": "Confirm training or review requirements",
      "detail": "Locate the current committee SOP, submission calendar, application form and required attachments on the institution's official website."
    },
    {
      "id": "item-4",
      "label": "Prepare the required safety or ethics documents",
      "detail": "Prepare the protocol, participant information, consent process, data-protection plan and risk mitigation materials as required by the committee."
    },
    {
      "id": "item-5",
      "label": "Check additional permissions and supervisory approval",
      "detail": "Check whether additional permissions are needed from a hospital, school, public agency, laboratory or external data custodian."
    },
    {
      "id": "item-6",
      "label": "Save written confirmation before proceeding",
      "detail": "Submit through the official institutional process and wait for written approval or exemption confirmation before beginning activities that require it."
    }
  ],
  "scenarios": [
    {
      "title": "The project uses publicly available data only",
      "response": "Ask the institution whether its policy treats the project as exempt or still requires a documented determination; do not self-certify an exemption."
    },
    {
      "title": "The project involves human participants or sensitive data",
      "response": "Seek the appropriate committee's guidance and use the approved consent and data-handling process before collection."
    },
    {
      "title": "A project deadline is close but approval is pending",
      "response": "Do not start restricted research activities while awaiting approval; ask the committee about its official review schedule."
    }
  ],
  "sourceHints": [
    "Department of Health Research: https://dhr.gov.in/ — official health-research policy and ethics information.",
    "Indian Council of Medical Research: https://www.icmr.gov.in/ — national biomedical and health research ethics guidance.",
    "Use the institution's official research ethics committee, institutional review board and project-permission SOP."
  ],
  "workflow": {
    "heading": "Research ethics and project permission request",
    "description": "Organise the approvals and institutional permissions that may be required before a student project begins.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution and department",
        "type": "text",
        "required": true
      },
      {
        "name": "projectType",
        "label": "Project or research type",
        "type": "select",
        "required": true,
        "options": [
          "Human participants",
          "Human data or records",
          "Animal study",
          "Laboratory or field work",
          "Secondary/public data only",
          "Other"
        ]
      },
      {
        "name": "reviewStatus",
        "label": "Ethics review status",
        "type": "select",
        "required": true,
        "options": [
          "Not assessed",
          "Guidance requested",
          "Submitted for review",
          "Approval received",
          "Revision requested"
        ]
      },
      {
        "name": "supervisor",
        "label": "Faculty supervisor or project guide",
        "type": "text",
        "required": true
      },
      {
        "name": "approvalUrl",
        "label": "Official ethics committee or policy URL",
        "type": "url",
        "required": true
      },
      {
        "name": "questions",
        "label": "Questions about consent, data or permissions",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Ask the supervisor and institution to classify the project and identify the competent review body.",
      "Check current institutional ethics, safety, data-protection and external-site permission rules.",
      "Prepare only the documents requested by the review body, including consent materials where applicable.",
      "Do not begin regulated research or data collection until the required written approvals are in place."
    ]
  }
};