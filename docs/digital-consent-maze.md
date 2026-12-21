# Digital Consent Maze (#3532)

Open Learn → Digital Consent Maze at `/learn/digital-consent-maze`.
The Learn registry loads `src/features/consentMaze/Maze.jsx`.
Journey shows the path, Decision presents a fictional prompt, and Review
explains the choice using evidence from that prompt. The debrief replays
the decisions in order. Both modes are untimed. Practice hides points.

The exercise uses invented apps and fixed choices. It never calls a device
permission API, opens a message link or collects a document, identity or code.

## Adding a scenario or level

1. In `scenarios.js`, add a case to the versioned pack. Give it a unique
   stable id, title, objective and ordered levels. Use a fictional app and
   a concrete task. Put all facts needed for the decision in the prompt.
2. Add a level like this one. Keep choice keys stable across translations.

```js
{
  id: 'pickup',
  title: 'Parcel updates',
  document: 'Town Post · Pickup desk',
  evidence: 'A claim number is enough to check collection times. Sharing contacts is optional.',
  hint: 'Which detail identifies the parcel?',
  reason: 'The claim number locates the parcel. Contacts add unrelated details.',
  preferred: 'number',
  options: {
    number: ['Use the sample number', 'The collection time appears.'],
    share: ['Share the sample contacts too', 'The desk receives unrelated names.', 'Extra data'],
  },
}
```

3. Each option contains action and consequence text. Add a third string
   naming the learning point for every non-preferred option. The preferred
   answer earns one point. Every other choice earns zero. The score describes
   task choices only and never determines entitlement or personal risk.
4. For a later branch add a variants array to the later level. A variant
   contains a condition such as `when: {pickup: 'share'}` plus evidence,
   hint, reason, preferred and options. The first variant matching all
   earlier decisions wins. Otherwise the original prompt applies.
5. Keep translated packs in the same shape, preserving ids, keys, conditions
   and ordering. Select the pack in loadCases and translate the interface
   labels and language attribute together. English is the current content.
6. Increment both pack version and engine VERSION for incompatible changes
   to ids, ordering, scoring or branch semantics. Update path counts and
   test fixtures. Run `npm test -- src/features/consentMaze src/learn/LearnRoutes.test.jsx`.
   Test both modes, review and resume mid-branch, and check phone and desktop
   layouts with keyboard, reduced motion and a screen reader.

## Storage and reset

Saving is off by default. After opt-in, localStorage key
`chs.digitalConsentMaze` holds version, scenario id, practice and review
booleans and an ordered answers array of choice keys. Resume validates the
version and replays the path. Invalid or unavailable saves show a warning.
Stop saving removes the copy while retaining the current session. Reset
clears the copy and returns to the start. Neither affects other app keys.
Offline play works once the scenario has loaded. Reload may need a connection.

## Source review

All prompts are synthetic. Review them for plain language, realistic options,
minimum disclosure and consistency between each prompt and explanation.
Keep real identifiers, credentials and clickable suspicious links out of fixtures.
No legal or scheme claims are included. Before introducing any, extend the
schema and display with issuing authority, official URL, jurisdiction, effective
date, last review and next review deadline. Have another contributor check
each claim and translation against the dated official source. Visibly flag
unverified and overdue claims and exclude them from scoring until reviewed.
