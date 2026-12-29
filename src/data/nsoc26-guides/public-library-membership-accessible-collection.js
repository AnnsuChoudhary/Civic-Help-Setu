export default {
  "id": "public-library-membership-accessible-collection",
  "title": "Public-Library Membership, Accessible Collection and Book-Request Service Guide",
  "summary": "Understand public-library membership, discover accessible collection formats, prepare a title request and find the right library authority without exposing a reader's borrowing history.",
  "focus": "Membership categories, proof, fees, renewals, borrowing limits, accessible-format availability and title-request procedures differ by library authority and branch. Availability is shown only when an official catalogue record confirms it; this guide does not reserve or borrow books.",
  "jurisdictionNote": "Identify the public library authority and branch serving the reader's area. State/UT library departments, municipal libraries, universities and other public institutions may use different membership and catalogue systems.",
  "steps": [
    {
      "title": "Identify the responsible library authority and branch",
      "detail": "Use the State/UT public library directorate, municipal library service or official library directory to identify the authority and branch. Confirm opening hours, membership desk and whether the branch accepts applications from the reader's area."
    },
    {
      "title": "Check membership categories and eligibility",
      "detail": "Ask the library which categories it currently offers, such as general, student, child, senior or institutional membership. Do not assume every library offers each category or accepts the same proof."
    },
    {
      "title": "Confirm proof, fees and renewal rules",
      "detail": "Review the branch's current membership notice for accepted identity or address proof, age or student evidence, fees, deposits, borrowing limits, renewal period and late-return rules. Treat unpublished details as unconfirmed."
    },
    {
      "title": "Search the official catalogue for a title or format",
      "detail": "Use the library's published catalogue and check the record for branch location, edition, format and availability status. A title appearing in a catalogue does not by itself confirm that a copy is currently available to borrow."
    },
    {
      "title": "Check accessible collection availability",
      "detail": "Look for catalogue-confirmed large-print, braille, audio, DAISY, screen-reader-compatible or other accessible formats. If the catalogue does not identify the format or current availability, contact the library before travelling."
    },
    {
      "title": "Request a title or accessible format",
      "detail": "Follow the library's published reservation, inter-library loan or book-request process. Ask whether the request can be made in person, by phone or through an official account; do not share reading history in public."
    },
    {
      "title": "Report inaccurate catalogue information",
      "detail": "Use the library authority's official correction or feedback channel. Include the catalogue record or public title details and describe the discrepancy, but do not disclose another reader's account, borrowing history or personal data."
    }
  ],
  "checklist": [
    {
      "id": "authority",
      "label": "Library authority and branch identified",
      "detail": "Confirm service area and membership desk through an official source."
    },
    {
      "id": "membership",
      "label": "Membership category and eligibility checked",
      "detail": "Confirm the categories actually offered by the selected library."
    },
    {
      "id": "proof",
      "label": "Current proof requirements reviewed",
      "detail": "Check accepted documents and alternatives directly with the library."
    },
    {
      "id": "fees",
      "label": "Fees, deposits, borrowing limits and renewal rules confirmed",
      "detail": "Do not rely on an outdated or unofficial fee list."
    },
    {
      "id": "catalogue",
      "label": "Official catalogue and branch record checked",
      "detail": "Confirm format, edition, location and current availability."
    },
    {
      "id": "accessibility",
      "label": "Accessible format availability confirmed by catalogue or library staff",
      "detail": "Do not assume a format is available unless the record or library confirms it."
    },
    {
      "id": "request",
      "label": "Title-request or reservation process reviewed",
      "detail": "Use the library's official request route."
    },
    {
      "id": "correction",
      "label": "Correction route identified for inaccurate catalogue data",
      "detail": "Report only public catalogue information; never include another reader's history."
    }
  ],
  "scenarios": [
    {
      "title": "The catalogue lists a title but does not show current availability",
      "response": "Contact the branch or use its official account system to confirm whether a copy is on shelf, on loan, reserved or withdrawn. A catalogue listing alone is not a live availability guarantee."
    },
    {
      "title": "An accessible format is not listed",
      "response": "Ask the library whether the format is held at another branch, can be requested through an inter-library service or can be provided through an authorized accessible collection programme. Do not assume the format exists."
    },
    {
      "title": "Membership proof or fees are unclear",
      "response": "Request the current membership notice from the responsible library authority. Ask about accepted alternatives before sharing documents or paying a deposit."
    },
    {
      "title": "A catalogue entry is inaccurate",
      "response": "Use the authority's official correction channel and include the public catalogue title or record reference plus a factual description of the issue. Do not include private borrowing or reader-account details."
    }
  ],
  "sourceHints": [
    "National Government Services Portal: https://services.india.gov.in/ — starting point to discover State/UT and local public-library services.",
    "Relevant State/UT Directorate of Public Libraries or Department of Culture — primary source for library locations, membership categories, fees and service rules.",
    "Municipal or district public-library authority's official website — branch-level membership, renewal, borrowing and title-request rules.",
    "The library's published catalogue — primary source for title records, format labels, branch location and availability status; confirm live status with the branch."
  ],
  "pageComponent": "PublicLibraryServiceGuide",
  "catalogueEntries": [],
  "workflow": {
    "heading": "Prepare a public-library membership or title request",
    "description": "This workspace is for planning only. It does not create a membership, reserve a title or access library accounts. Do not enter passwords, membership numbers, home addresses or a reader's borrowing history.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter State / UT"
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true,
        "placeholder": "Enter district"
      },
      {
        "name": "libraryAuthority",
        "label": "Library authority / branch",
        "type": "text",
        "required": true,
        "placeholder": "Enter the official library name"
      },
      {
        "name": "membershipCategory",
        "label": "Membership category to confirm",
        "type": "select",
        "required": true,
        "options": [
          "General / adult",
          "Student",
          "Child / young reader",
          "Senior reader",
          "Institutional",
          "Other / ask the library"
        ]
      },
      {
        "name": "requestType",
        "label": "Service needed",
        "type": "select",
        "required": true,
        "options": [
          "New membership",
          "Renew membership",
          "Search catalogue",
          "Request or reserve a title",
          "Ask about accessible format",
          "Report catalogue correction"
        ]
      },
      {
        "name": "format",
        "label": "Preferred format (if relevant)",
        "type": "select",
        "required": false,
        "options": [
          "Print",
          "Large print",
          "Braille",
          "Audio",
          "DAISY",
          "Digital / screen-reader compatible",
          "No preference / ask library"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the branch's current membership, fee and renewal notice.",
      "Search the official catalogue and verify the branch and format status.",
      "Submit membership or title requests only through the library's published channel.",
      "Use the authority's correction route for inaccurate catalogue records without sharing reader history."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use State/UT public-library directorates, municipal library authorities and official library catalogues. Record the authority, branch, catalogue URL, source date and last-verified date. Never claim real-time availability unless a live catalogue source confirms it.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect or expose passwords, membership numbers, home addresses, reading history, borrowed titles or another reader's account details."
  }
};
