export default {
  "id": "4746",
  "title": "[NSOC26][level2][feature] Street Vendor Digital Payment and QR Grievance Route Directory",
  "summary": "Prepare a digital-payment or QR-code complaint by distinguishing bank, UPI app, acquiring provider, municipal fee and vendor-account issues.",
  "focus": "A routing and evidence checklist; it does not verify a payment, reverse a transaction or collect payment credentials.",
  "jurisdictionNote": "Payment disputes are generally handled by the relevant bank, payment app or payment-system participant; municipal licence and fee issues belong to the local body. The route depends on the transaction.",
  "steps": [
    {
      "title": "Identify the transaction type",
      "detail": "Separate customer-to-vendor UPI payment, municipal fee collection, QR replacement, settlement delay and suspected fraud."
    },
    {
      "title": "Check the payment status in the official app or bank",
      "detail": "Use the user's own official app; never share a UPI PIN, OTP, card number or screen-sharing access."
    },
    {
      "title": "Record only non-sensitive transaction facts",
      "detail": "Keep date, approximate amount, status and masked reference in a private record."
    },
    {
      "title": "Identify the responsible payment participant",
      "detail": "Check the bank, UPI app, acquiring provider or merchant support named in the official transaction details."
    },
    {
      "title": "Use the official dispute or fraud-reporting channel",
      "detail": "Follow the bank/app instructions and report suspected fraud promptly."
    },
    {
      "title": "Separate municipal fee disputes from payment disputes",
      "detail": "Contact the local body for fee receipt, QR authenticity or vending-account issues."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Classify payment, QR, settlement or municipal-fee issue",
      "detail": "One complaint route may not resolve all parts."
    },
    {
      "id": "item-2",
      "label": "Open the official bank or payment app",
      "detail": "Do not follow links in unsolicited SMS or QR stickers."
    },
    {
      "id": "item-3",
      "label": "Keep transaction reference masked in shared notes",
      "detail": "Never include UPI PIN, OTP, full account or card details."
    },
    {
      "id": "item-4",
      "label": "Check official payment participant support",
      "detail": "Use contact details from the app, bank website or receipt."
    },
    {
      "id": "item-5",
      "label": "For fraud, use the bank and official cybercrime reporting route",
      "detail": "Do not delay reporting while collecting unnecessary evidence."
    },
    {
      "id": "item-6",
      "label": "For municipal QR or fee issues, contact the local body",
      "detail": "Ask for a receipt and official verification of the QR destination."
    }
  ],
  "scenarios": [
    {
      "title": "Payment debited but vendor did not receive it",
      "response": "Raise a transaction dispute through the bank or payment app and retain the official ticket."
    },
    {
      "title": "A QR sticker appears replaced or suspicious",
      "response": "Do not scan or pay; report it to the merchant and relevant payment provider/local body."
    },
    {
      "title": "Municipal fee receipt is missing",
      "response": "Ask the local body to verify its collection record separately from the UPI transaction dispute."
    }
  ],
  "sourceHints": [
    "National Payments Corporation of India: https://www.npci.org.in/",
    "Department of Financial Services: https://financialservices.gov.in/",
    "For suspected cyber fraud, use the official National Cyber Crime Reporting Portal: https://cybercrime.gov.in/"
  ]
};
