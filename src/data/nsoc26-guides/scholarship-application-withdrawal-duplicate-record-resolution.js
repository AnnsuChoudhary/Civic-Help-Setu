export default {
  id: "4864",
  title: "Student Public Scholarship Application Withdrawal and Duplicate Record Resolution",
  summary: "A safe, source-led workflow for withdrawing a public scholarship application, identifying duplicate student or application records, and requesting correction through the responsible scheme authority.",
  focus: "Helps applicants distinguish draft, submitted, verified, sanctioned and paid records. It does not cancel an application, merge profiles or determine scholarship eligibility.",
  jurisdictionNote: "Withdrawal permissions, duplicate-record rules, correction windows and grievance offices depend on the scholarship scheme, portal, State/UT and academic year. The current scheme notice and portal instructions control.",
  steps: [
    { title: "Identify the exact scheme and application cycle", detail: "Record the scheme name, implementing authority, academic year and portal shown on the official acknowledgement. Similar scheme names may have different rules." },
    { title: "Check the application stage before requesting withdrawal", detail: "Distinguish a saved draft from a submitted, institution-verified, department-verified, sanctioned or payment-processed application. The available action may change at each stage." },
    { title: "Check whether the duplicate is an application or a profile", detail: "Compare the portal's own reference numbers and masked identifiers. Do not paste Aadhaar, bank details, passwords or OTPs into this guide or a public report." },
    { title: "Read the scheme's correction and withdrawal instructions", detail: "Use the current official notice, portal help section or written instruction from the scheme nodal office. Do not assume that deleting a draft withdraws a submitted application." },
    { title: "Prepare a minimal correction request", detail: "State the issue, relevant application reference, academic year and requested action. Attach only documents explicitly required by the authority and redact unrelated details." },
    { title: "Submit through the authorised channel and retain proof", detail: "Use the official portal or designated nodal officer. Save the acknowledgement, date, reference number and written response for follow-up." }
  ],
  checklist: [
    { id: "scheme", label: "Identify the scholarship scheme, implementing authority and academic year", detail: "Use the scheme name and cycle printed on the official notice." },
    { id: "stage", label: "Check whether the application is draft, submitted, verified, sanctioned or paid", detail: "Use the portal's displayed status; do not infer approval or payment." },
    { id: "references", label: "Distinguish duplicate profile records from duplicate applications", detail: "Keep full identifiers private; use masked values in notes." },
    { id: "rules", label: "Verify withdrawal permissions and duplicate-correction rules for this scheme stage", detail: "Check whether institution or district verification is already complete." },
    { id: "request", label: "Prepare the official withdrawal or duplicate-record correction request", detail: "Do not include passwords, OTPs, bank credentials or unrelated personal records." },
    { id: "receipt", label: "Retain the portal acknowledgement and scholarship nodal-officer escalation details", detail: "Record the date and official reference for any follow-up." }
  ],
  scenarios: [
    { title: "Duplicate application is still a draft", response: "Check whether the portal permits the applicant to remove or abandon the draft. Confirm the effect in the scheme instructions before taking action." },
    { title: "Duplicate record is already verified", response: "Do not create further applications. Contact the institution or scheme nodal officer using the official correction route and request written guidance." },
    { title: "Withdrawal option is unavailable", response: "The application stage may restrict self-service changes. Ask the responsible authority which formal request or grievance channel applies; no cancellation is assumed." }
  ],
  sourceHints: [
    "National Scholarship Portal: https://scholarships.gov.in/ — use the current scheme notice and portal help instructions.",
    "Ministry of Education: https://www.education.gov.in/ — confirm the responsible programme authority where applicable.",
    "For State/UT schemes, use the official State/UT scholarship department or the institution's published nodal-officer contact. Record the notice publication date, academic year and last-verified date."
  ]
,
  workflow:{heading:"Scholarship withdrawal and duplicate-record resolution",description:"Identify the scheme stage and prepare a correction or withdrawal enquiry without sharing credentials or bank details.",fields:[{name:"scheme",label:"Scholarship scheme",required:true},{name:"authority",label:"Responsible scheme authority",required:true},{name:"year",label:"Application academic year",required:true},{name:"status",label:"Current application stage",type:"select",options:["Draft","Submitted","Under verification","Approved","Payment processing","Payment completed","Unclear"],required:true},{name:"problem",label:"Record issue",type:"select",options:["Duplicate profile","Duplicate application","Wrong details","Withdrawal requested","Unsure which record is active"],required:true},{name:"portal",label:"Official scheme portal URL",type:"url"},{name:"reference",label:"Masked application reference"}],nextSteps:["Check scheme rules for whether withdrawal or correction is allowed at this stage.","Distinguish duplicate profiles from duplicate applications before requesting a change.","Submit through the official portal or helpdesk and retain acknowledgement."]}
};