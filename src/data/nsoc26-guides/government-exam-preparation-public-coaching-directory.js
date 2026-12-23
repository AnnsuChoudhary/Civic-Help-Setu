export default {
  "id": "4861",
  "title": "Student Government Exam Preparation Resource and Public Coaching Centre Directory",
  "summary": "A discovery and verification guide for public examination-preparation resources, government-supported coaching centres and official candidate learning material.",
  "focus": "Helps students distinguish public resources from private coaching advertisements; it does not guarantee admission, free seats, exam success or current batch availability.",
  "jurisdictionNote": "Centre eligibility, course availability, fee concessions, admission windows and examination syllabi vary by State/UT, department, category and exam cycle.",
  "steps": [
    {
      "title": "Identify the target examination",
      "detail": "Record the recruiting body, examination name, stage, subject areas and current syllabus version."
    },
    {
      "title": "Find official learning resources",
      "detail": "Check the examination authority's syllabus, previous papers, notices and candidate information before relying on coaching material."
    },
    {
      "title": "Locate public coaching programmes",
      "detail": "Search the relevant State/UT welfare department, university, employment office or government coaching scheme."
    },
    {
      "title": "Verify centre eligibility and terms",
      "detail": "Check applicant category, residence, income conditions, selection test, fees, batch dates and attendance rules in the current notice."
    },
    {
      "title": "Check the centre's legitimacy",
      "detail": "Confirm the centre through its government department or host institution and avoid unofficial agents promising guaranteed selection."
    },
    {
      "title": "Track application and batch updates",
      "detail": "Save the official application acknowledgement and verify any schedule change with the centre's published contact."
    }
  ],
  "checklist": [
    {
      "id": "government-exam-preparation-public-coaching-directory-1",
      "label": "Identify the target examination",
      "detail": "Record the recruiting body, examination name, stage, subject areas and current syllabus version."
    },
    {
      "id": "government-exam-preparation-public-coaching-directory-2",
      "label": "Find official learning resources",
      "detail": "Check the examination authority's syllabus, previous papers, notices and candidate information before relying on coaching material."
    },
    {
      "id": "government-exam-preparation-public-coaching-directory-3",
      "label": "Locate public coaching programmes",
      "detail": "Search the relevant State/UT welfare department, university, employment office or government coaching scheme."
    },
    {
      "id": "government-exam-preparation-public-coaching-directory-4",
      "label": "Verify centre eligibility and terms",
      "detail": "Check applicant category, residence, income conditions, selection test, fees, batch dates and attendance rules in the current notice."
    },
    {
      "id": "government-exam-preparation-public-coaching-directory-5",
      "label": "Check the centre's legitimacy",
      "detail": "Confirm the centre through its government department or host institution and avoid unofficial agents promising guaranteed selection."
    },
    {
      "id": "government-exam-preparation-public-coaching-directory-6",
      "label": "Track application and batch updates",
      "detail": "Save the official application acknowledgement and verify any schedule change with the centre's published contact."
    }
  ],
  "scenarios": [
    {
      "title": "A centre advertises free coaching",
      "response": "Verify whether the current batch is publicly funded and whether eligibility or selection conditions apply."
    },
    {
      "title": "The syllabus differs between websites",
      "response": "Use the recruiting authority's current notification and syllabus as the controlling source."
    },
    {
      "title": "A private agent promises a government job",
      "response": "Do not pay for a guaranteed appointment; recruitment decisions remain with the official recruiting authority."
    }
  ],
  "sourceHints": [
    "National Career Service: https://www.ncs.gov.in/ — public career and employment resources.",
    "Ministry of Social Justice and Empowerment: https://socialjustice.gov.in/ — public welfare and coaching scheme information.",
    "Use the relevant State/UT welfare department and recruiting authority's current notices."
  ],
  "workflow": {
    "heading": "Government exam preparation and public coaching search",
    "description": "Identify official exam resources and verify the terms of government-supported coaching programmes.",
    "fields": [
      {
        "name": "exam",
        "label": "Examination and recruiting authority",
        "type": "text",
        "required": true
      },
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "subject",
        "label": "Subject or exam stage",
        "type": "text",
        "required": true
      },
      {
        "name": "scheme",
        "label": "Public coaching scheme or centre",
        "type": "text",
        "required": false
      },
      {
        "name": "eligibility",
        "label": "Eligibility category or criteria to verify",
        "type": "textarea",
        "required": true
      },
      {
        "name": "noticeUrl",
        "label": "Official exam or coaching scheme URL",
        "type": "url",
        "required": true
      },
      {
        "name": "batch",
        "label": "Published batch or admission status",
        "type": "select",
        "required": true,
        "options": [
          "Open",
          "Upcoming",
          "Closed",
          "Not announced",
          "Unknown"
        ]
      }
    ],
    "nextSteps": [
      "Download the current syllabus and candidate notices from the examination authority.",
      "Locate coaching support through the relevant State/UT department or public institution.",
      "Verify residence, category, income, selection, fees and attendance criteria in the current notice.",
      "Apply only through the official centre or department channel and retain acknowledgement."
    ]
  }
};