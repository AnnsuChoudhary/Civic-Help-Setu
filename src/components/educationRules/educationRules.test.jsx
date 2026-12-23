// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { rules, cases } from './catalog'
import { diagnostics, run, simulate } from './engine'
import { reviews } from './reviews'
import { release, snapshot } from './publication'
import approved from './approved.json'
import EducationLab from './EducationLab'
import ApprovedExplanations from './ApprovedExplanations'

afterEach(cleanup)
const [rule] = rules
const [example] = cases
const today = '2026-12-23'
const sign = { id: rule.id, version: rule.version, decision: 'approved', date: today,
  author: 'fixture-author', expert: 'fixture-expert', editor: 'fixture-editor',
  expectedReviewed: true, explanationReviewed: true, snapshot: snapshot(rule, cases) }

it.each(cases)('$programme · $label', test => {
  expect(simulate(rules, test).outcome).toBe(test.expected)
  expect(Object.keys(test.profile).every(key => [
    'track', 'homeInstitute', 'years', 'rank', 'evidence', 'semesters', 'percentage', 'cgpa',
    'year', 'topPercent', 'regularThroughout', 'fullTimeOnSiteMonth', 'exception',
  ].includes(key))).toBe(true)
})

it('reports missing and overlapping versions or branches', () => {
  for (const catalog of [[], [rule, { ...rule, version: 2 }],
    [{ ...rule, branches: [...rule.branches, rule.branches[0]] }],
    [{ ...rule, branches: [] }], [{ ...rule, evidence: [] }], [{ ...rule, exceptions: [] }]]) {
    expect(simulate(catalog, example).outcome).toBe('needs-review')
  }
  expect(diagnostics(rules)).toEqual([])
  expect(diagnostics([rule, { ...rule, version: 2 }])).toContain('delhi · overlapping versions')
})

it('checks window boundaries, malformed dates and invalid grades', () => {
  for (const date of ['2026-02-29', '2026-03-15', '2026-04-04']) {
    expect(simulate(rules, { ...example, date }).outcome).toBe('needs-review')
  }
  expect(simulate(rules, { ...example, date: rule.from }).outcome).toBe('matches')
  expect(simulate(rules, { ...example, profile: { ...example.profile, rank: 0 } }).outcome).toBe('needs-review')
})

it('fails publication on edited content, self review, withdrawal or regression', () => {
  expect(release(rules, cases, [sign], today)).toHaveLength(1)
  for (const change of [{ expert: sign.author }, { decision: 'withdrawn' }, { expectedReviewed: false },
    { explanationReviewed: false }, { date: '2026-12-24' }]) {
    expect(release(rules, cases, [sign, { ...sign, ...change }], today)).toEqual([])
  }
  expect(release([{ ...rule, version: 2 }], cases, [sign], today)).toEqual([])
  expect(release(rules, cases, [{ ...sign, version: 2 }], today)).toEqual([])
  expect(release([{ ...rule, draft: 'Edited' }], cases, [sign], today)).toEqual([])
  const altered = [{ ...example, expected: 'outside' }, ...cases.slice(1)]
  expect(run(rules, altered)[0].pass).toBe(false)
  expect(release(rules, altered, [{ ...sign, snapshot: snapshot(rule, altered) }], today)).toEqual([])
})

it('keeps the student artifact equal to the approved release', () => {
  expect(approved).toEqual(release(rules, cases, reviews, new Date().toISOString().slice(0, 10)))
  const { container } = render(<ApprovedExplanations />)
  if (!approved.length) expect(container.innerHTML).toBe('')
})

it('filters review cases and displays traces', () => {
  render(<EducationLab />)
  fireEvent.change(screen.getByLabelText('Results'), { target: { value: 'review' } })
  expect(screen.queryByText(/Rank eleven/)).toBeNull()
  expect(screen.getByText(/Unhandled exception/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Programme'), { target: { value: 'sure' } })
  fireEvent.click(screen.getByText('Run regression suite'))
  expect(screen.getByText(/Fourth year integrated/)).toBeTruthy()
})

it('escalates partially missing and duplicate predicates', () => {
  const branch = rule.branches[0]
  for (const clauses of [branch.clauses.slice(1), [...branch.clauses, branch.clauses[0]]]) {
    expect(simulate([{ ...rule, branches: [{ ...branch, clauses }] }], example).outcome).toBe('needs-review')
  }
})
