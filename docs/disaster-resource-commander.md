# Disaster Resource Commander (#3531)

Open Learn → Disaster Resource Commander at `/learn/disaster-resource-commander`.
The registry loads `src/features/disasterCommander/Commander.jsx`. Journey tracks
rounds, Dispatch displays the inventory and Review explains the allocation
against the fictional field report. Both modes are untimed. Practice hides
points. This exercise provides no live alerts or real emergency instructions.

## Rules and authoring

In `scenarios.js`, the pack contains a version and a cases array. Give each
case a stable unique id, title, fictional place, objective, stock and ordered
levels. Stock holds nonnegative integer counts for shelter, water, transport
and messages. Each represents one abstract team assignment per unit.

1. Add a case or append a level like the example below. On the first level,
   omit fallback. Use a clear deadline and explain the competing request.

```js
{
  title: 'Shift change',
  slots: 1,
  requests: ['messages', 'water'],
  evidence: 'The audio schedule lacks a text copy due now. A refill is due tomorrow.',
  hint: 'Which format is missing?',
  fallback: {
    requests: ['shelter', 'water'],
    evidence: 'The missed shuttle leaves a waiting room request due now. Water is due later.',
    hint: 'Which request cannot wait until the next shift?'
  }
}
```

2. Each distinct request adds one open unit. The first key is the priority.
   Display order follows the inventory. If the previous priority was missed,
   fallback replaces the report, hint and new requests for this round.
   Earlier open requests remain. Missing a deadline loses the bonus even
   when the underlying need is filled later.
3. Players may assign at most one unit per type per round, up to the slot
   limit. A dispatch requires both stock and an open request. Holding all
   resources is legal. Unused slots expire. Each filled request earns one
   point and covering the priority earns one extra. Maximum points equal
   the sum of slots plus one per round. Check a perfect route is achievable.
4. Keep resource keys, ordering and case ids stable across translations.
   Translate the case text, resource labels and interface together. The
   initial pack is English. Increment pack version and engine VERSION when
   changing decision semantics, level order or stock incompatibly.
5. Run `npm test -- src/features/disasterCommander src/learn/LearnRoutes.test.jsx`.
   Update the perfect-route fixtures and maximum for new content. Test missed
   deadlines, depleted stock, resume during review, reset and replay. Check
   phone and desktop layouts, reduced motion, keyboard and screen-reader focus.

## Storage and offline use

Saving is optional. The localStorage key `chs.disasterCommander` stores version,
scenario id, practice and review flags and an answers array of confirmed
resource-key arrays. Replay reconstructs all stock, branches and scores.
Invalid or outdated saves display a warning. Stop saving removes the copy
without ending play. Reset clears this game and returns to selection.
An already loaded scenario works offline. Initial load or refresh may need
connectivity.

## Source review

Use fictional locations, deadlines and inventory. Review each report for
internal consistency, plain language and accessibility. Do not present game
priorities as real emergency advice or personal assessments. No official
claims or scheme rules are included. Before adding any, extend the schema
and display with issuing authority, official URL, jurisdiction, effective
date, review date and next review deadline. Have a second contributor verify
the dated source and translation. Visibly flag overdue or unverified material
and exclude it from scoring until reviewed.
