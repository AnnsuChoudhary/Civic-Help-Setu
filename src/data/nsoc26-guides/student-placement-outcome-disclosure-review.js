export default {
  "id": "4862",
  "title": "Student Public Career Placement Cell Outcome Disclosure Viewer",
  "summary": "A transparent review workspace for institution-published placement outcomes, definitions, reporting periods and source documents.",
  "focus": "Separates published institutional statistics from promotional claims; it does not rank colleges or guarantee employment outcomes.",
  "jurisdictionNote": "Placement definitions, eligible-student denominators, reporting windows and disclosure obligations differ by institution, programme and reporting year.",
  "steps": [
    {
      "title": "Identify the applicable authority and reporting period",
      "detail": "Select the institution, campus, programme and graduating cohort named in the published report."
    },
    {
      "title": "Retrieve the primary record",
      "detail": "Find the institution's official placement or annual disclosure report and record its publication date."
    },
    {
      "title": "Classify the discrepancy or information need",
      "detail": "Check the reporting period and definitions for eligible students, participating students, offers, unique offers and placed students."
    },
    {
      "title": "Check the current published procedure",
      "detail": "Review median and average figures separately and check whether the report explains exclusions or multiple offers."
    },
    {
      "title": "Prepare a minimal, evidence-based request",
      "detail": "Compare claims only when the cohort, programme, period and calculation method are comparable."
    },
    {
      "title": "Submit or follow up through the official channel",
      "detail": "Save the source link and note any missing methodology; direct clarification requests to the placement cell or disclosure office."
    }
  ],
  "checklist": [
    {
      "id": "step-1",
      "label": "Select institution, campus, programme and graduating cohort",
      "detail": "Select the institution, campus, programme and graduating cohort named in the published report."
    },
    {
      "id": "step-2",
      "label": "Open the institution's original placement report and note its publication date",
      "detail": "Find the institution's official placement or annual disclosure report and record its publication date."
    },
    {
      "id": "step-3",
      "label": "Capture reporting period, denominator and placement definitions",
      "detail": "Check the reporting period and definitions for eligible students, participating students, offers, unique offers and placed students."
    },
    {
      "id": "step-4",
      "label": "Compare median, average, unique offers and placed-student counts",
      "detail": "Review median and average figures separately and check whether the report explains exclusions or multiple offers."
    },
    {
      "id": "step-5",
      "label": "Check cohort comparability and identify unsupported promotional claims",
      "detail": "Compare claims only when the cohort, programme, period and calculation method are comparable."
    },
    {
      "id": "step-6",
      "label": "Save report citations and send methodology questions to the placement cell",
      "detail": "Save the source link and note any missing methodology; direct clarification requests to the placement cell or disclosure office."
    }
  ],
  "scenarios": [
    {
      "title": "A brochure reports a high placement percentage",
      "response": "Check the denominator, graduating cohort, programme coverage and date before interpreting the percentage."
    },
    {
      "title": "Average package is shown without median",
      "response": "Treat the average as incomplete context and request the median and calculation method from the institution."
    },
    {
      "title": "Two reports show different outcomes",
      "response": "Compare their cohorts and reporting cut-off dates; do not assume either figure is current without source confirmation."
    }
  ],
  "sourceHints": [
    "AICTE: https://www.aicte-india.org/ — official technical-education regulator information and disclosures.",
    "AISHE: https://aishe.gov.in/ — official higher-education data portal.",
    "Use the institution's own annual report, placement report and statutory disclosure page as primary sources. Record each report's publication date, reporting year and last-verified date."
  ]
,
  workflow:{heading:"Placement report comparison and methodology review",description:"Record comparable published placement figures and distinguish reported metrics from promotional claims.",fields:[{name:"institution",label:"Institution / campus",required:true},{name:"programme",label:"Programme / cohort",required:true},{name:"period",label:"Reporting period / academic year",required:true},{name:"report",label:"Official placement report URL",type:"url",required:true},{name:"placed",label:"Number placed as published",type:"number"},{name:"cohort",label:"Eligible / participating cohort denominator",type:"number"},{name:"metric",label:"Metric definition",type:"select",options:["Unique students placed","Offers made","Median salary","Average salary","Placement percentage","Not disclosed"],required:true},{name:"method",label:"Methodology caveats",type:"textarea"}],nextSteps:["Record publication date, cohort denominator and metric definitions.","Keep median, average, offers and unique students as separate measures.","Ask the institution for methodology clarification where definitions are missing."]}
};
