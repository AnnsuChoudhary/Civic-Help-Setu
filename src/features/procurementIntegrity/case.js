// Decision rows contain the action, its consequence and an optional audit finding.
export const tender = {
  id: 'lamp-17',
  title: 'L17 · Solar lights for Willow Ward',
  objective:
    'Select a supplier for 40 lamps, check the delivery and leave a record another reviewer can verify.',
  levels: [
    {
      id: 'notice',
      title: 'Tender notice',
      document: 'N1 · Publication log',
      evidence:
        'The draft invites offers for 40 lamps by day 10. A supplier asks for the scoring rule privately. The ward handbook calls for identical public terms before bidding.',
      hint: 'Could every supplier learn the same rule in time?',
      reason:
        'N1 requires equal access. Publishing the test and price rule together lets all suppliers prepare comparable offers.',
      preferred: 'publish',
      options: {
        private: [
          'Reply only to the supplier',
          'One supplier gets advance information.',
          'Unequal access to criteria',
        ],
        publish: [
          'Publish the full criteria for everyone',
          'All suppliers receive the same notice.',
        ],
        delay: [
          'Announce the rules after opening bids',
          'Suppliers bid without knowing the test.',
          'Criteria disclosed late',
        ],
      },
    },
    {
      id: 'screen',
      title: 'Eligibility review',
      document: 'B2 · Bid register',
      evidence:
        'N1 requires a battery test at closing. Alder offers 80 credits without a test. Birch offers 94 and Cedar 90, both with tests. No late additions are allowed in this exercise.',
      hint: 'Check the required attachment before comparing prices.',
      reason:
        'B2 shows only Birch and Cedar met the published test requirement at closing. A low price cannot replace the missing test.',
      preferred: 'pair',
      options: {
        pair: ['Shortlist Birch and Cedar', 'Alder is excluded with a recorded reason.'],
        all: [
          'Admit all three bids',
          'Alder stays on the shortlist without the required test.',
          'Missing test accepted',
        ],
        one: [
          'Keep only Birch',
          'Cedar is removed despite its complete file.',
          'Complete bid excluded',
        ],
      },
    },
    {
      id: 'conflict',
      title: 'Conflict of interest',
      document: 'C3 · Panel declaration',
      evidence:
        'A reviewer discloses that a sibling owns Birch. The panel charter requires an independent substitute for a family link. There is no evidence of supplier misconduct.',
      hint: 'Separate the reviewer’s role from the supplier’s bid.',
      reason:
        'C3 concerns the reviewer. Recording the link and replacing the reviewer protects independent scoring without accusing Birch.',
      preferred: 'recuse',
      options: {
        retain: [
          'Record the link but keep the reviewer voting',
          'The reviewer still influences the ranking.',
          'Conflicted vote',
        ],
        recuse: [
          'Record the link and replace the reviewer',
          'An independent substitute joins the panel.',
        ],
        ban: [
          'Disqualify Birch immediately',
          'The panel penalises a supplier without evidence.',
          'Unsupported exclusion',
        ],
      },
    },
    {
      id: 'award',
      title: 'Bid evaluation',
      document: 'E4 · Award worksheet',
      evidence:
        'N1 ranks complete bids by the lowest total including delivery. Birch quotes 94 plus 2 delivery. Cedar quotes 90 plus 9. Alder still lacks a test. Correct any shortlist errors before award.',
      hint: 'Add delivery to each complete offer.',
      reason:
        'E4 gives Birch 96 and Cedar 99 credits. Birch has the lowest complete total. Record the calculation for audit.',
      preferred: 'birch',
      options: {
        cedar: [
          'Award Cedar on the base price',
          'Cedar wins at 99 credits including delivery.',
          'Delivery omitted from ranking',
        ],
        alder: [
          'Award Alder at 80 credits',
          'Alder wins without a battery test.',
          'Incomplete bid awarded',
        ],
        birch: [
          'Verify the shortlist and award Birch at 96',
          'Birch wins on the documented total.',
        ],
      },
      variants: [
        {
          when: { conflict: 'ban' },
          evidence:
            'The panel removed Birch because of a family link. C3 requires a different reviewer. Birch totals 96, Cedar 99 and Alder has no test.',
          hint: 'Whose role does C3 restrict?',
          reason:
            'C3 requires a substitute reviewer. Restore Birch for independent comparison because no evidence supports exclusion. Its complete total is lower.',
          preferred: 'restore',
          options: {
            restore: [
              'Restore Birch and appoint a new reviewer',
              'The new reviewer verifies both complete bids and selects Birch at 96.',
            ],
            exclude: [
              'Keep Birch out and select Cedar',
              'Cedar wins at 99 without a full comparison.',
              'Exclusion carried into award',
            ],
          },
        },
        {
          when: { conflict: 'retain' },
          evidence:
            'The related reviewer signed the ranking. C3 requires independent scoring before award. Birch totals 96 and Cedar 99. Alder lacks the required test.',
          hint: 'Who signed the comparison?',
          reason:
            'C3 requires a replacement. Repeat the comparison independently and retain the original sheet for audit before selecting a supplier.',
          preferred: 'rescore',
          options: {
            sign: [
              'Sign the existing ranking',
              'The conflicted ranking is approved.',
              'Ranking lacks independent review',
            ],
            rescore: [
              'Replace the reviewer and repeat scoring',
              'A new panel verifies the shortlist and selects Birch at 96. The original vote stays on file.',
            ],
          },
        },
      ],
    },
    {
      id: 'delivery',
      title: 'Delivery inspection',
      document: 'D5 · Receipt and invoice',
      evidence:
        'The supplier invoices 40 lamps. The inspector counted 36 working lamps and four broken units. The purchase order permits acceptance only after a working test.',
      hint: 'Compare the invoice quantity with working units.',
      reason:
        'D5 supports accepting 36 units. Hold the disputed portion and request replacements with a new inspection record.',
      preferred: 'hold',
      options: {
        hold: [
          'Record 36 and request four replacements',
          'Four units remain on hold for retesting.',
        ],
        pay: [
          'Approve all 40 for payment',
          'Four failed units are marked accepted.',
          'Four failed units approved',
        ],
        erase: [
          'Change the count to match the invoice',
          'The original inspection result is lost.',
          'Inspection altered',
        ],
      },
    },
    {
      id: 'audit',
      title: 'Audit findings',
      document: 'A6 · Close-out file',
      evidence:
        'D5 records 36 working lamps. The replacement register is still empty. The audit checklist requires evidence before closing each exception.',
      hint: 'Does a request prove the replacements arrived?',
      reason:
        'A6 has no retest receipt. Keep the four units open, assign follow-up and attach the decision history, including earlier exceptions.',
      preferred: 'follow',
      options: {
        close: [
          'Close the file as fully delivered',
          'The audit overlooks the missing retest.',
          'Premature closure',
        ],
        follow: [
          'Keep four units open and attach the decision log',
          'The auditor requests a dated retest and tracks earlier findings.',
        ],
      },
      variants: [
        {
          when: { delivery: 'pay' },
          evidence:
            'The payment ledger shows 40 accepted. D5 documents only 36 working lamps. The checklist requires reconciliation before closure.',
          hint: 'Which two records disagree?',
          reason:
            'The ledger exceeds the working count by four. Preserve D5 and refer the difference for review without assuming intent.',
          preferred: 'refer',
          options: {
            refer: [
              'Flag four units for payment review',
              'The audit links the ledger to D5 for follow-up.',
            ],
            close: [
              'Treat payment as proof of delivery',
              'The discrepancy is left unexplained.',
              'Payment mismatch missed',
            ],
          },
        },
        {
          when: { delivery: 'erase' },
          evidence:
            'The inspection sheet now says 40. A timestamped copy shows 36. A6 requires keeping both versions when records differ.',
          hint: 'Can another reviewer reconstruct the edit?',
          reason:
            'The two counts differ by four. Preserve both versions and request a fresh inspection before closing.',
          preferred: 'preserve',
          options: {
            discard: [
              'Discard the earlier copy',
              'The audit trail loses the earlier count.',
              'Original evidence lost',
            ],
            preserve: [
              'Preserve both versions and request a recount',
              'Both records are attached for independent inspection.',
            ],
          },
        },
      ],
    },
  ],
};
