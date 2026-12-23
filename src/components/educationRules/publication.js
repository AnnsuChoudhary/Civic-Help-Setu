import { diagnostics, run, validDate } from './engine.js'

// The snapshot is a literal captured at review time, never derived inside a sign-off record.
export function snapshot(rule, tests) {
  return JSON.stringify([rule, tests.filter(test => test.programme === rule.id)])
}

export function release(catalog, tests, log, today) {
  if (diagnostics(catalog).length) return []
  const rows = run(catalog, tests)
  return catalog.flatMap(rule => {
    const review = log.filter(item => item.id === rule.id && item.version === rule.version).at(-1)
    const suite = rows.filter(row => row.programme === rule.id)
    if (review?.decision !== 'approved' || !validDate(review.date) || review.date < rule.checked ||
        !validDate(today) || review.date > today || !review.author || !review.expert || !review.editor ||
        new Set([review.author, review.expert, review.editor]).size !== 3 ||
        review.snapshot !== snapshot(rule, tests) || review.expectedReviewed !== true || review.explanationReviewed !== true ||
        !suite.every(row => row.pass) || !['matches', 'outside', 'needs-review'].every(outcome =>
          suite.some(row => row.outcome === outcome)) ||
        catalog.some(other => other !== rule && other.id === rule.id && other.from <= rule.through && rule.from <= other.through) ||
        rule.branches.some(branch => !suite.some(row => branch.tracks.includes(row.profile.track) && row.outcome === 'matches'))) return []
    return [{ id: rule.id, version: rule.version, title: rule.title, explanation: rule.draft,
      source: rule.source, reviewed: review.date, from: rule.from, through: rule.through }]
  })
}
