export default {
  "id": "4857",
  "title": "Student Campus Accessibility Barrier Reporting and Resolution Guide",
  "summary": "An accessible, privacy-aware workflow for reporting campus access barriers such as broken lifts, inaccessible toilets, missing ramps and blocked routes.",
  "focus": "Helps users prepare a non-sensitive facilities report and track its acknowledgement; it does not promise repair timelines or store medical details.",
  "jurisdictionNote": "Facilities responsibility, reporting contacts, accessibility standards and response processes vary by institution, campus and public authority.",
  "steps": [
    {
      "title": "Identify the affected facility and access barrier",
      "detail": "Identify the campus building or public facility and describe the access barrier in functional terms without disclosing a diagnosis."
    },
    {
      "title": "Find the official accessibility reporting channel",
      "detail": "Locate the institution's accessibility office, disability support cell, facilities desk or grievance channel."
    },
    {
      "title": "Document the barrier without exposing private information",
      "detail": "If the online form is inaccessible, use the institution's published phone, email or in-person alternative. Record the barrier location and date without photographing identifiable people."
    },
    {
      "title": "Review the applicable accessibility policy",
      "detail": "Review the institution's published accessibility policy and official complaint or maintenance workflow."
    },
    {
      "title": "Prepare only the required evidence",
      "detail": "Submit a concise report through the verified official channel and request a reference number or accessible alternative if the form is unusable."
    },
    {
      "title": "Submit the request and retain proof",
      "detail": "Follow up using the published escalation route and record status updates without assuming a service-level deadline."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the affected facility and access barrier",
      "detail": "Identify the campus building or public facility and describe the barrier in functional terms without disclosing a diagnosis."
    },
    {
      "id": "item-2",
      "label": "Find the current accessibility reporting instructions",
      "detail": "Check whether the institution publishes an accessibility office, disability support cell, facilities desk or grievance channel."
    },
    {
      "id": "item-3",
      "label": "Choose an accessible reporting channel or alternative",
      "detail": "Record the location, type of barrier, impact on access and date observed; avoid photographing identifiable people or private records."
    },
    {
      "id": "item-4",
      "label": "Review the applicable accessibility policy",
      "detail": "Review the institution's published accessibility policy and any official complaint or maintenance workflow."
    },
    {
      "id": "item-5",
      "label": "Prepare a barrier description and non-sensitive supporting evidence",
      "detail": "Submit a concise report through the verified official channel and request a reference number or accessible alternative if the form is unusable."
    },
    {
      "id": "item-6",
      "label": "Record the facilities report reference and published escalation route",
      "detail": "Follow up using the published escalation route and record status updates without assuming a service-level deadline."
    }
  ],
  "scenarios": [
    {
      "title": "The online form is inaccessible",
      "response": "Use the institution's published phone, email or in-person alternative and explain the accessibility barrier in the form itself."
    },
    {
      "title": "A lift or route is unsafe or unusable",
      "response": "Notify campus facilities or security promptly and ask about an accessible temporary route; do not assume an estimated repair date."
    },
    {
      "title": "The report contains personal health details",
      "response": "Remove diagnoses and unnecessary identifiers; describe the access barrier and requested accommodation instead."
    }
  ],
  "sourceHints": [
    "Department of Empowerment of Persons with Disabilities: https://depwd.gov.in/ — official disability-rights and accessibility information.",
    "Accessible India Campaign: https://accessibleindia.gov.in/ — government accessibility initiative information.",
    "Use the institution's official accessibility policy, disability support cell and facilities grievance channel. Check each source's publication date, applicable academic year and last-verified date."
  ]
,
  workflow:{heading:"Campus accessibility barrier report",description:"Prepare a facilities report without disclosing diagnoses or sensitive health information.",fields:[{name:"campus",label:"Institution / campus",required:true},{name:"facility",label:"Building or facility",required:true},{name:"barrier",label:"Barrier type",type:"select",options:["Lift unavailable","No step-free route","Accessible toilet unavailable","Blocked pathway","Signage issue","Digital access barrier","Other"],required:true},{name:"date",label:"Date observed",type:"date",required:true},{name:"impact",label:"Functional impact and requested change",type:"textarea",required:true},{name:"channel",label:"Accessible reporting channel",type:"select",options:["Accessibility office","Facilities desk","Phone / email","In-person","Not known"],required:true}],nextSteps:["Use an accessible official reporting channel or request an alternative format.","Avoid identifying people or including diagnoses in supporting evidence.","Record the report acknowledgement and published escalation route."]}
};
