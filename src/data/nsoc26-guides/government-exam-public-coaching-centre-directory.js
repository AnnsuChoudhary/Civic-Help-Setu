export default {
  "id": "4861",
  "title": "Student Government Exam Preparation Resource and Public Coaching Centre Directory",
  "summary": "A jurisdiction-aware directory framework for government-supported coaching centres, entrance criteria, schedules and official intake notices.",
  "focus": "Helps students locate primary notices and compare programme details; it does not promise admission, free seats or selection.",
  "jurisdictionNote": "Centre availability, eligibility, seat counts, fees, selection and application dates are programme- and State/UT-specific.",
  "steps": [
    {
      "title": "Define the service need and jurisdiction",
      "detail": "Identify the target examination, subject, category of support and relevant academic or recruitment cycle."
    },
    {
      "title": "Locate the responsible public authority",
      "detail": "Find the State/UT department, university or public agency that operates or funds the coaching programme."
    },
    {
      "title": "Verify the current programme or service notice",
      "detail": "Check the latest official centre list and confirm whether each centre is active, paused, closed or not verified."
    },
    {
      "title": "Prepare relevant information and evidence",
      "detail": "Read the official intake notice for eligibility, selection method, documents, course schedule and any stated fee."
    },
    {
      "title": "Use the official channel and protect personal data",
      "detail": "Confirm the centre's address and contact details on the operator's own official website before travelling or sharing records."
    },
    {
      "title": "Record the response and follow-up route",
      "detail": "Retain the notice and acknowledgement; ask the programme nodal office about waitlists, changes or grievance routes."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Select the target examination, subject and State or UT",
      "detail": "Identify the target examination, subject, category of support and relevant academic or recruitment cycle."
    },
    {
      "id": "item-2",
      "label": "Locate the department or public agency funding the coaching centre",
      "detail": "Find the State/UT department, university or public agency that operates or funds the coaching programme."
    },
    {
      "id": "item-3",
      "label": "Verify centre status, intake eligibility and published seat information",
      "detail": "Check the latest official centre list and confirm whether each centre is active, paused, closed or not verified."
    },
    {
      "id": "item-4",
      "label": "Review the current intake notice, course schedule and document list",
      "detail": "Read the official intake notice for eligibility, selection method, documents, course schedule and any stated fee."
    },
    {
      "id": "item-5",
      "label": "Verify the centre address and official enrolment channel",
      "detail": "Confirm the centre's address and contact details on the operator's own official website before travelling or sharing records."
    },
    {
      "id": "item-6",
      "label": "Save the enrolment acknowledgement and programme grievance contact",
      "detail": "Retain the notice and acknowledgement; ask the programme nodal office about waitlists, changes or grievance routes."
    }
  ],
  "scenarios": [
    {
      "title": "A centre appears in an old directory",
      "response": "Check the latest operator notice and contact the centre through an official listing before relying on the entry."
    },
    {
      "title": "A coaching advertisement promises guaranteed selection",
      "response": "Treat the claim as promotional unless the public programme authority publishes an equivalent outcome and methodology."
    },
    {
      "title": "No current intake notice is available",
      "response": "Mark the intake as unverified and contact the responsible department; do not infer that applications are open."
    }
  ],
  "sourceHints": [
    "Ministry of Social Justice and Empowerment: https://socialjustice.gov.in/ — check current notified coaching support schemes where applicable.",
    "National Government Services Portal: https://services.india.gov.in/ — discover State/UT public programme channels.",
    "Use the official State/UT department, university or programme operator's current centre directory and intake notice. Check publication date, academic year and last-verified date."
  ]
,
  workflow:{heading:"Public coaching centre search and intake tracker",description:"Track public coaching options and published intake notices without assuming seats or open applications.",fields:[{name:"state",label:"State / UT",required:true},{name:"exam",label:"Target examination",required:true},{name:"subject",label:"Subject / course"},{name:"centre",label:"Centre / programme name"},{name:"authority",label:"Responsible department",type:"select",options:["State department","Central programme","Public university","Other","Not verified"],required:true},{name:"notice",label:"Official intake notice URL",type:"url"},{name:"status",label:"Published intake status",type:"select",options:["Open as notice states","Closed","Upcoming","No notice found","Unverified"],required:true}],nextSteps:["Check official notice for eligibility, dates, schedule and seats.","Confirm centre operation and enrolment channel with the responsible public institution.","Record notice date and recheck before travelling or submitting documents."]}
};
