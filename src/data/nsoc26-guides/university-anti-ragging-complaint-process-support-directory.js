export default {
  "id": "4858",
  "title": "Student University Anti-Ragging Complaint Process and Support Directory",
  "summary": "A safe route to official anti-ragging reporting channels, institutional committees, support resources and follow-up steps.",
  "focus": "Provides official reporting links and preparation guidance; it does not collect a complaint, investigate allegations or replace emergency assistance.",
  "jurisdictionNote": "Applicable reporting routes, committee contacts and institutional procedures must be checked against current UGC regulations and the university's published anti-ragging policy.",
  "steps": [
    {
      "title": "Confirm immediate safety and the relevant campus",
      "detail": "If anyone is in immediate danger, contact local emergency services or the institution's designated emergency response first."
    },
    {
      "title": "Find the official reporting authority",
      "detail": "Locate the official National Anti-Ragging Helpline and confirm the currently published contact and online reporting options."
    },
    {
      "title": "Read the current procedure and safeguards",
      "detail": "Find the university's anti-ragging committee, squad, nodal officer and hostel-level contact details on its official website."
    },
    {
      "title": "Prepare a factual, private record",
      "detail": "Record a factual account privately, including dates, locations and relevant evidence; avoid public circulation of names or allegations."
    },
    {
      "title": "Use the verified official reporting channel",
      "detail": "Use the official reporting channel and request an acknowledgement or complaint reference for follow-up."
    },
    {
      "title": "Retain acknowledgement and follow the escalation route",
      "detail": "Check the published escalation route and seek support from the institution or competent authority if the first contact is unavailable."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Check immediate safety and identify the campus support contact",
      "detail": "If anyone is in immediate danger, contact local emergency services or the institution's designated emergency response first."
    },
    {
      "id": "item-2",
      "label": "Verify the National Anti-Ragging Helpline and campus committee contacts",
      "detail": "Locate the official National Anti-Ragging Helpline and confirm the currently published contact and online reporting options."
    },
    {
      "id": "item-3",
      "label": "Check complaint submission, confidentiality and protection procedures",
      "detail": "Find the university's anti-ragging committee, squad, nodal officer and hostel-level contact details on its official website."
    },
    {
      "id": "item-4",
      "label": "Prepare a factual incident record and preserve evidence privately",
      "detail": "Record a factual account privately, including dates, locations and relevant evidence; avoid public circulation of names or allegations."
    },
    {
      "id": "item-5",
      "label": "Submit through the verified national helpline or institutional channel",
      "detail": "Use the official reporting channel and request an acknowledgement or complaint reference for follow-up."
    },
    {
      "id": "item-6",
      "label": "Save the complaint acknowledgement and escalation contact",
      "detail": "Check the published escalation route and seek support from the institution or competent authority if the first contact is unavailable."
    }
  ],
  "scenarios": [
    {
      "title": "A student needs urgent protection",
      "response": "Prioritise immediate safety and contact emergency support or the institution's emergency officer; do not wait for an online form."
    },
    {
      "title": "A report has been submitted but no acknowledgement is visible",
      "response": "Use the official helpline or institutional nodal contact to ask how to confirm receipt, without reposting sensitive details."
    },
    {
      "title": "The institution's anti-ragging contact is missing",
      "response": "Use the national anti-ragging portal and ask the university registrar to identify the current designated officer."
    }
  ],
  "sourceHints": [
    "National Anti-Ragging Portal: https://www.antiragging.in/ — official reporting and helpline information; verify current contact details.",
    "University Grants Commission: https://www.ugc.gov.in/ — anti-ragging regulations and circulars.",
    "Use the university's official anti-ragging committee, squad and nodal-officer notices. Check the notice publication date, academic year and last-verified date."
  ]
,
  workflow:{heading:"Anti-ragging complaint preparation",description:"Prepare a safe report route. This workspace does not submit a complaint.",fields:[{name:"institution",label:"University / institution",required:true},{name:"urgency",label:"Immediate safety",type:"select",options:["Immediate danger — contact emergency support now","No immediate danger","Unsure"],required:true},{name:"route",label:"Verified reporting route",type:"select",options:["National Anti-Ragging Helpline","Institution committee","Nodal officer","Not verified"],required:true},{name:"date",label:"Incident date",type:"date"},{name:"summary",label:"Factual summary without unnecessary names",type:"textarea",required:true}],nextSteps:["For immediate danger, contact emergency services or campus emergency support first.","Verify current helpline and committee details on official websites.","Submit through the verified channel and retain acknowledgement privately."]}
};
