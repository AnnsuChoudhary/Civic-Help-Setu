# Climate Adaptation Town Planner (#3534)

Open Learn → Climate Adaptation Town Planner at `/learn/climate-adaptation-town-planner`.
The Learn registry loads `src/features/climatePlanner/Planner.jsx`. Site presents one
location at a time. Reason compares each placement to the local observations and
lists remaining needs. Both modes are untimed. Practice hides scores.

## Content and scoring

The adapter in `model.js` accepts a pack with numeric `version` and a `wards` array.
Each ward has a unique lowercase `id`, display `name`, `climate`, integer credit
`budget` and ordered `levels`. Each level supplies a distinct site name, fictional
`evidence` and two different `needs` in priority order. For example,

```json
{
  "name": "Library",
  "evidence": "Steps block the only door. Readers also queue outside in direct sun.",
  "needs": ["access", "shade"]
}
```

Use keys from the project catalog (shade, drain, water, access, cool). Each
project supplies a cost, name and effect. The effect doubles as a hint. A site
holds one project. Matching the first need earns two points, the second earns
one, and an unrelated project earns zero. The game reserves the minimum project
cost for every future site. The score measures coverage in this exercise only.

## Adding a level

1. Append the site to an English ward or add a new ward with a stable ID.
   Write the most pressing barrier first and explain why it matters locally.
2. Add matching observations to `hindiEvidence` by ward ID and site order.
   For another language, register its table in `loadWards`. Missing text
   falls back to English. The interface and project catalog are in English.
3. Budget for all first choices. Check cheaper alternatives and blocked choices.
   Bump VERSION when changing order, IDs, costs or scoring semantics.
4. Run `npm test -- src/features/climatePlanner src/learn/LearnRoutes.test.jsx`.
   Check both modes, reload during a review, reset, and replay at phone and
   desktop widths. Use Tab and Enter, verify focus and heading announcements
   with a screen reader, and repeat with reduced motion enabled.

## Data and review

No real locations, forecasts, laws, schemes or official claims are included.
Review synthetic observations for accessibility barriers, realistic trade-offs
and translation accuracy. Keep personal information out of content and saves.
Before adding official material, extend the schema and UI with the issuing
authority, official URL, jurisdiction, effective date, last review date and
next review date. Have another contributor verify the primary source and
translation. Label overdue, missing or unconfirmed references visibly and
exclude those claims from scoring until verified.

Only opt-in saves write `chs.climatePlanner` to local storage. Fields are
`version`, ward `id`, boolean `practice` and `review`, and ordered project keys
in `moves`. Resume validates and replays choices to derive costs and results.
Reset removes this key alone. Loaded scenarios work offline in the current
tab. First load and reload may require connectivity.
