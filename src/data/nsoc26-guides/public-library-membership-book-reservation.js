export default {
  "id": "4826",
  "title": "Student Public Library Membership and Book Reservation Directory",
  "summary": "Help students identify public library membership routes, prepare application evidence and use official catalogue or reservation channels where a library offers them.",
  "focus": "Membership categories, fees, lending limits, reservation rules and opening hours are library-specific. Do not infer them from another branch or publish live seat, queue, stock or reservation availability without an authoritative live source.",
  "jurisdictionNote": "National repositories, state library directorates, municipal libraries and individual branches publish different services. Verify the exact library and branch before relying on a rule.",
  "steps": [
    {
      "title": "Identify the responsible library",
      "detail": "Choose the national, state, municipal, district or institutional library and confirm the branch's official website."
    },
    {
      "title": "Check student membership conditions",
      "detail": "Read the current membership notice for residence, age, student-status evidence, guarantor and renewal requirements."
    },
    {
      "title": "Confirm fees and lending rules",
      "detail": "Use the branch's published schedule for charges, deposits, loan periods, renewals and overdue rules; record unknown items as unavailable."
    },
    {
      "title": "Register through the official channel",
      "detail": "Follow the branch's stated online or in-person process and keep the acknowledgement without sharing credentials."
    },
    {
      "title": "Search the official catalogue",
      "detail": "Use the library's OPAC or catalogue to identify the edition, call number and holding branch."
    },
    {
      "title": "Request a reservation and follow up",
      "detail": "Use the reservation function only if the catalogue explicitly supports it; ask staff about collection windows and cancellation rules."
    }
  ],
  "checklist": [
    {
      "id": "library",
      "label": "Record library authority, branch and official contact",
      "detail": "Do not rely on third-party directory details."
    },
    {
      "id": "notice",
      "label": "Save the current membership notice and its publication date",
      "detail": "Check whether it applies to the selected branch."
    },
    {
      "id": "student",
      "label": "Confirm which student-status evidence is accepted",
      "detail": "Do not upload identity documents to an unofficial site."
    },
    {
      "id": "charges",
      "label": "Verify fee, deposit, lending and renewal rules",
      "detail": "Do not assume a listed fee is current."
    },
    {
      "id": "catalogue",
      "label": "Locate the item in the official catalogue",
      "detail": "A catalogue listing does not prove that a copy is available now."
    },
    {
      "id": "reservation",
      "label": "Confirm reservation eligibility and collection instructions",
      "detail": "Never share a library account password or OTP."
    }
  ],
  "scenarios": [
    {
      "title": "Catalogue lists a book but no copy status",
      "response": "Contact the branch to confirm the holding and current lending status."
    },
    {
      "title": "Student concession is not visible",
      "response": "Ask the membership desk which current student proof and category rules apply."
    },
    {
      "title": "Reservation button is unavailable",
      "response": "Treat reservations as unsupported for that catalogue and ask about the official request process."
    }
  ],
  "sourceHints": [
    "National Library of India: https://www.nationallibrary.gov.in/",
    "Delhi Public Library: https://dpl.gov.in/",
    "National Digital Library of India: https://ndl.iitkgp.ac.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record the date a maintainer actually checked the linked source. Do not prefill an assumed verification date.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Public Library Membership and Book Reservation Directory planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit a report or verify an authority's decision.",
    "fields": [
      {
        "name": "library",
        "label": "Library / branch",
        "type": "text",
        "required": true
      },
      {
        "name": "state",
        "label": "State or UT",
        "type": "text",
        "required": false
      },
      {
        "name": "membership",
        "label": "Membership or renewal question",
        "type": "select",
        "required": true,
        "options": [
          "New student membership",
          "Renewal",
          "Fee or deposit clarification",
          "Borrowing or return rules",
          "Reservation / catalogue help"
        ]
      },
      {
        "name": "catalogueUrl",
        "label": "Official library or catalogue URL",
        "type": "url",
        "required": false
      },
      {
        "name": "checkedOn",
        "label": "Date official information was checked",
        "type": "date",
        "required": true
      }
    ],
    "nextSteps": [
      "Open the selected library's own membership and lending notice.",
      "Record the notice date and the date you checked it; flag missing dates as unverified.",
      "Use only the branch's official catalogue and reservation controls.",
      "Contact the branch directly when a fee, stock status or reservation rule is not published."
    ]
  }
};
