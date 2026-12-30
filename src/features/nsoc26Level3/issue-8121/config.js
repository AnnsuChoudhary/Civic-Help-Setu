export const config = {
  "slug": "transport-fare-overcharge-grievance",
  "title": "Emergency public transport fare overcharging and stranded passenger grievance workflow",
  "intro": "Prepare passenger complaints about emergency fare irregularities, cancelled journeys, inaccessible replacement transport and refund delays using verified operator and regulator channels.",
  "caution": "Temporary fare changes must be checked against the operator's current published notice. Do not post ticket barcodes, full payment identifiers or passenger personal details.",
  "formTitle": "Prepare a passenger fare or disruption grievance",
  "formDescription": "Use route and operator details; redact names, booking references and payment identifiers from any supporting material.",
  "recordsTitle": "Local passenger grievance drafts",
  "recordLabel": "Passenger grievance",
  "primaryField": "issueCategory",
  "secondaryFields": [
    "operator",
    "route",
    "journeyDate"
  ],
  "duplicateFields": [
    "issueCategory",
    "operator",
    "route"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 30,
  "fields": [
    {
      "name": "operator",
      "label": "Transport operator",
      "type": "text",
      "required": true
    },
    {
      "name": "route",
      "label": "Route / service number",
      "type": "text",
      "required": true
    },
    {
      "name": "issueCategory",
      "label": "Grievance category",
      "type": "select",
      "required": true,
      "options": [
        "Fare overcharging",
        "Cancelled journey",
        "Refund delay",
        "Inaccessible replacement transport",
        "Unclear temporary fare notice"
      ]
    },
    {
      "name": "journeyDate",
      "label": "Journey / incident date",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date fare notice checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official operator / regulator URL",
      "type": "url",
      "required": true
    },
    {
      "name": "fareNotice",
      "label": "Published fare or disruption notice reference",
      "type": "text",
      "required": false
    },
    {
      "name": "summary",
      "label": "Non-sensitive grievance summary",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Check the operator's published fare notice for the relevant date.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-2",
      "label": "Record route, service and incident date accurately.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-3",
      "label": "Keep passenger names, payment IDs and ticket barcodes private.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-4",
      "label": "Distinguish an official temporary fare from a suspected overcharge.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-5",
      "label": "Check the operator refund and complaint process.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-6",
      "label": "Escalate through the appropriate transport regulator if unresolved.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    },
    {
      "id": "check-7",
      "label": "Retain the official complaint docket privately.",
      "detail": "Use current operator fare notices and remove personal travel/payment data."
    }
  ],
  "steps": [
    "Confirm the transport operator and route jurisdiction.",
    "Compare the charged amount with the current official fare notice.",
    "Submit a redacted complaint through the operator's grievance channel.",
    "Use the regulator or consumer grievance route where appropriate.",
    "Track the refund or response using the official reference."
  ],
  "sourcePolicy": "No ticketing, fare collection or operator API is connected. Fare comparisons require a current official tariff or temporary fare notice; the tool does not determine liability.",
  "emptyMessage": "No passenger grievance drafts are saved in this browser.",
  "exportName": "transport-fare-grievance",
  "storageKey": "civic-help-setu-8121",
  "issue": 8121,
  "reviewMode": false,
  "sources": []
};
