export default {
  "id": "4862",
  "title": "Student Public Career Placement Cell Outcome Disclosure Viewer",
  "summary": "A structured viewer for reviewing published placement-cell outcomes, cohort definitions, reporting periods and disclosure limitations.",
  "focus": "Supports transparent reading of institution-published aggregate outcomes; it does not verify individual offers, rank students or infer missing placement figures.",
  "jurisdictionNote": "Disclosure practices, cohort coverage, placement definitions, salary metrics and publication obligations vary by institution and reporting year.",
  "steps": [
    {
      "title": "Identify the institution and reporting period",
      "detail": "Select the university or college, campus, academic year and graduating cohort covered by the disclosure."
    },
    {
      "title": "Locate the official placement disclosure",
      "detail": "Use the institution's placement cell, annual report, accreditation disclosure or official notice."
    },
    {
      "title": "Check cohort and metric definitions",
      "detail": "Distinguish eligible students, registered students, placed students, offers, unique employers and median or average compensation."
    },
    {
      "title": "Review exclusions and methodology",
      "detail": "Check whether higher studies, self-employment, multiple offers, off-campus jobs or incomplete surveys are excluded."
    },
    {
      "title": "Record the source and publication date",
      "detail": "Capture the official URL, document title, reporting period and date checked so figures are not presented without context."
    },
    {
      "title": "Raise a factual disclosure query",
      "detail": "Ask the placement cell for clarification when definitions or totals are missing; do not publish personal student information."
    }
  ],
  "checklist": [
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-1",
      "label": "Identify the institution and reporting period",
      "detail": "Select the university or college, campus, academic year and graduating cohort covered by the disclosure."
    },
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-2",
      "label": "Locate the official placement disclosure",
      "detail": "Use the institution's placement cell, annual report, accreditation disclosure or official notice."
    },
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-3",
      "label": "Check cohort and metric definitions",
      "detail": "Distinguish eligible students, registered students, placed students, offers, unique employers and median or average compensation."
    },
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-4",
      "label": "Review exclusions and methodology",
      "detail": "Check whether higher studies, self-employment, multiple offers, off-campus jobs or incomplete surveys are excluded."
    },
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-5",
      "label": "Record the source and publication date",
      "detail": "Capture the official URL, document title, reporting period and date checked so figures are not presented without context."
    },
    {
      "id": "public-placement-cell-outcome-disclosure-viewer-6",
      "label": "Raise a factual disclosure query",
      "detail": "Ask the placement cell for clarification when definitions or totals are missing; do not publish personal student information."
    }
  ],
  "scenarios": [
    {
      "title": "A headline claims a high placement percentage",
      "response": "Check the denominator and eligibility definition before comparing it with another institution."
    },
    {
      "title": "Average salary is published without median",
      "response": "Record the metric exactly as stated and do not treat average and median as interchangeable."
    },
    {
      "title": "Only selected employer logos are displayed",
      "response": "Treat logos as employer participation claims, not proof that every student received an offer."
    }
  ],
  "sourceHints": [
    "National Institutional Ranking Framework: https://www.nirfindia.org/ — institutional data and methodology.",
    "University Grants Commission: https://www.ugc.gov.in/ — higher-education information.",
    "Use the institution's official placement report, annual report and accreditation disclosures."
  ],
  "workflow": {
    "heading": "Placement outcome disclosure review",
    "description": "Review institution-published placement outcomes with clear cohort, period and metric definitions.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution and campus",
        "type": "text",
        "required": true
      },
      {
        "name": "programme",
        "label": "Programme or graduating cohort",
        "type": "text",
        "required": true
      },
      {
        "name": "period",
        "label": "Reporting academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "reportUrl",
        "label": "Official placement report URL",
        "type": "url",
        "required": true
      },
      {
        "name": "placedCount",
        "label": "Published placed-student count",
        "type": "number",
        "required": false
      },
      {
        "name": "cohortCount",
        "label": "Published eligible cohort denominator",
        "type": "number",
        "required": false
      },
      {
        "name": "metric",
        "label": "Metric definition and exclusions",
        "type": "textarea",
        "required": true
      },
      {
        "name": "query",
        "label": "Clarification needed from placement cell",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Locate the institution's official placement disclosure or annual report.",
      "Check the reporting period, eligible cohort and definitions for placed students, offers and compensation.",
      "Record exclusions, off-campus outcomes and methodology caveats before comparing figures.",
      "Ask the placement cell for clarification when denominators or definitions are missing; do not infer individual outcomes."
    ]
  }
};