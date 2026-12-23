# Student programme simulations · #4606

Open Admin → Eligibility Test Bench → Student programme simulations. Choose the programme, inspect the clause list, filter results and expand a synthetic trace. Matches and outside describe only the clauses tested. Needs-review means an adjudicator must check the gap. No student inputs, storage or network submission are used.

## Historical sources

- [IIT Delhi Summer Research Fellowship](https://srfp.iitd.ac.in/srf/) · 2026 UG and MTech/ME sections, documents and application period. A day alone cannot establish whether the final 17:00 cutoff was met. A conflicting pair of grades is escalated for review.
- [IIT Hyderabad SURE](https://iith.ac.in/news/2026/03/10/Summer-Undergraduate-Research-Exposure/) · 2026 sections 5 and 6 and extended schedule. The simulation begins on the dated revision. Top percent describes certified standing across previous years, not the student's marks.

Version 1 checked 2026-12-23. The inclusive windows describe the notices being tested. No extrapolation to later cycles. Unmodelled disciplines and special circumstances require review.

## Editorial workflow

In src/components/educationRules, catalogue entries specify source, scope, dates, evidence, exclusion predicates and course branches. Add synthetic cases only. Increment version when replacing a rule and preserve earlier records in Git. Use the traces to investigate mismatches. The initial expected results are maintainer proposals. No human sign-off has been claimed.

An independent domain expert should verify each expected result against the linked sections. A separate editor reviews the plain-language draft. Append a record in reviews.js with id, version, author, expert and editor aliases, decision approved, date (YYYY-MM-DD), expectedReviewed and explanationReviewed true, and the literal string produced by snapshot(rule, cases) at review time. Use protected pull requests to verify reviewer identity. Alias checks alone cannot authenticate people. Append a withdrawn decision for that version to revoke approval.

After review regenerate approved.json from the repository root using:

```sh
node --input-type=module <<'JS'
import { writeFileSync } from 'node:fs'
import { rules, cases } from './src/components/educationRules/catalog.js'
import { reviews } from './src/components/educationRules/reviews.js'
import { release } from './src/components/educationRules/publication.js'
writeFileSync('src/components/educationRules/approved.json', JSON.stringify(release(rules, cases, reviews, new Date().toISOString().slice(0, 10)), null, 2) + '\n')
JS
```

The student research internship guide checks the release again before rendering. Only approved explanations appear. All fixtures and drafts are non-sensitive source code. Run npm test -- src/components/educationRules src/components/admin/EligibilityTestBenchPanel.test.jsx src/pages/StudentResearchInternshipGuidePage.test.jsx src/services/eligibilityTestBench before merging.
