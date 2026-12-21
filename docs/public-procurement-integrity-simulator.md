# Public Procurement Integrity Simulator (#3533)

Open Learn → Public Procurement Integrity Simulator at
`/learn/public-procurement-integrity-simulator`. The Learn registry loads
`Simulator.jsx` under `src/features/procurementIntegrity`. Decision displays
a document and hint, Review explains the recorded action, and Journey
manages the stage sequence and final audit log.

The Willow Ward exercise follows 40 fictional lamps through publication,
screening, panel declarations, award, delivery and audit. The panel decision
changes the award worksheet. Delivery changes the evidence available to
the auditor. A later correction preserves the original finding for discussion.

## Authoring cases

1. In `case.js`, create a case with a unique stable `id`, a `title`, an
   `objective` and an ordered `levels` array. Register it in the cases array
   returned by `loadCases` in `engine.js`. The pack shape is
   `{version, cases}`. An empty cases array shows the empty state.
2. Add a level using the example below. Give each document a short reference
   so players can trace the preferred answer. Explain why each alternative
   changes the file. Use invented prices and organisations only.

```js
{
  id: 'receipt',
  title: 'Check receipt',
  document: 'R7 · Warehouse note',
  evidence: 'The note lists two boxes. Only one arrived.',
  hint: 'Compare the physical count with the note.',
  reason: 'R7 lists one more box than arrived. Keep the difference open.',
  preferred: 'check',
  options: {
    check: ['Record one and ask for a recount', 'The difference stays open.'],
    accept: ['Accept both', 'One missing box is marked received.', 'Receipt overstated'],
  },
}
```

3. Options map stable keys to action and outcome text. Add a third string
   naming the audit finding for every non-preferred option. The preferred
   action earns one point. All others earn zero. Practice hides points.
   The score concerns only decisions in the fictional file.
4. To branch, add ordered `variants` with `when: {receipt: 'accept'}` on a
   later level. Supply evidence, hint, reason, preferred and options for each
   variant. The first variant matching all earlier keys wins. Otherwise the
   base level applies. Keep identifiers and conditions stable across translations.
   Only English content ships today.
5. Increment VERSION for incompatible changes to level order, keys, scoring
   or conditions. Update expected paths and test every new outcome with
   `npm test -- src/features/procurementIntegrity src/learn/LearnRoutes.test.jsx`.
   Check focus after each action, review headings with a screen reader and
   complete both modes at desktop and phone widths with reduced motion.

## Privacy and storage

Saving is opt-in. The local key `chs.procurementIntegrity` holds version,
case id, practice and review booleans, and an ordered answers array.
Resume replays valid decisions and recomputes findings. Old or impossible
files show a warning. Reset removes only this key. A loaded case works
offline in the current tab. Loading the app again may require connectivity.

## Source review

All rules and evidence here are synthetic. No legal, scheme or real tender
claims are included. Review each document for consistent arithmetic, clear
wording and impartial treatment of suppliers. Before introducing official
material, extend the schema and display with issuing authority, official URL,
jurisdiction, effective date, review date and next review deadline. Have a
second contributor verify each claim and translation against the dated
primary source. Visibly flag missing or overdue checks and exclude unverified
claims from scored decisions until reviewed.
