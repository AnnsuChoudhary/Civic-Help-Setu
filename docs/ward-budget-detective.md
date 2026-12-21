# Ward Budget Detective (#3530)

Open Learn → Ward Budget Detective at `/learn/ward-budget-detective`.
The Learn registry loads `src/features/wardBudgetDetective/Detective.jsx`.
Records renders a table with a common zero baseline and decorative bars.
The caption, row headers and rupee values convey the chart without colour.
Journey shows progress, Decision presents a prompt, Review explains the
evidence, and Sources displays the dated RTI references.

## Adding a fictional case

1. Add a row to the versioned cases array in `cases.js`. Use invented places,
   project references and documents. A sample row follows.

```js
{
  id: 'pond', title: 'Fern Ward · Pond path', ref: 'PP-23',
  period: 'January–March 2025',
  budget: 95000, award: 80000, order: 80000, completion: 85000,
  attachment: 'approved change note',
  purpose: 'describes the extra work',
  included: 'inspection log'
}
```

2. Use positive integer rupees. These exercises assume the tender award
   matches the order, the budget exceeds both order and reported amount,
   and the reported amount differs from the order. Avoid equal distances
   from the report to the budget and order so the options stay distinct.
   The cited attachment must differ from the document already indexed.
3. In `levels.js`, buildCase derives the answer key, chart data references,
   explanations and neutral sample request. A level has a stable id, title,
   document label, evidence, hint, reason, preferred key and options.
   An option contains answer text and consequence. Add a third string
   describing the mistake for a non-preferred option. One point is awarded
   for the preferred key. Practice hides scores. Both modes are untimed.
4. To add a branch, supply a variants array on a later level. The first
   matching when map wins. For example, `{difference: 'ceiling'}` checks an
   earlier answer. Supply replacement evidence, hint, reason, preferred key
   and options. The existing branch asks players to recover the correct
   baseline before requesting the missing record.
5. Keep keys stable in translations. Translate case text, prompts, resource
   labels, interface and source notes together. English with en-IN currency
   formatting is the current release. Increment both pack version and engine
   VERSION when changing answer semantics, identifiers or order.
6. Update expected scores and path counts. Run
   `npm test -- src/features/wardBudgetDetective src/learn/LearnRoutes.test.jsx`.
   Check both directions, wrong-baseline recovery, review and resume, source
   labels, keyboard focus, screen-reader table navigation, reduced motion
   and narrow phone widths.

## Source review

All spending records are synthetic. A missing attachment or a difference
in amounts does not establish misuse. The game accepts no personal details
and submits no requests.

Review the following official sources before updating `guidance.js`.

- [India Code, RTI Act section 6](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_26_36_00004_200522_1517807322955&filename=a2005-22.pdf&type=actfile#page=9)
  covers requests and identifying the records sought.
- [Government RTI commencement FAQ](https://www.wbtetsd.gov.in/files/public/rti_and_rtps/rti/rti_faq.pdf#page=1)
  gives the commencement date. Section 6 took effect on 12 October 2005.
- [RTI Online FAQ](https://www.rtionline.gov.in/faq.php) describes the central
  portal's scope. No separate effective date is listed for this FAQ.

Record title, official URL, jurisdiction, effective date when published,
checked date, next review date and verification status. Dates for review
use YYYY-MM-DD in UTC. The initial review was 21 December 2026, with
a six-month review interval. Check the current primary text and portal
scope, compare translations and record any changes. Set verified to false
when evidence is uncertain. The UI flags unverified and overdue entries.
Recheck the municipality's published procedures before any actual filing.

## Progress and offline use

Opt-in localStorage key `chs.wardBudgetDetective` stores version, case id,
practice and review flags, and answer keys in order. Resume validates and
replays them to derive the score. Reset removes only that key. Loaded
cases work offline in the current tab. First load or reload may require
connectivity.
