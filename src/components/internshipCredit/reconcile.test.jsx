// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { owners, record, reconcile, report } from './reconcile'
import CreditPlanner from './CreditPlanner.jsx'

afterEach(cleanup)
const input = {}
for (const id of ['plan', ...Object.keys(owners)]) {
  for (const [key, value] of Object.entries({
    Start: '2026-06-01', End: '2026-06-30', Ref: 'Private-' + id,
    Unit: 'Clock hours', Total: '80', Approval: id === 'plan' ? 'Recorded' : 'Required',
    Mode: 'Remote', Load: 'Part-time', Task2: '2026-06-30',
  })) input[id + key] = value
}
const first = record(input)
const check = changes => reconcile(record({ ...input, ...changes }))

it('supports a matching remote part-time agreement without awarding credit', () => {
  expect(reconcile(first)).toEqual([])
  expect(report([first])).toContain('Only the institution decides')
  expect(first).not.toHaveProperty('credit')
})

it('attributes workload, location and approval discrepancies', () => {
  const rows = check({ hostLoad: 'Full-time', programmeMode: 'On site', planApproval: 'Pending' })
  expect(rows.filter(x => x.issue === 'Approval unresolved')).toHaveLength(3)
  expect(rows.find(x => x.issue === 'Different load').key).toBe('host')
  expect(rows.find(x => x.issue === 'Different mode').key).toBe('programme')
})

it('compares zero attendance but never converts academic periods', () => {
  const rows = check({ planTotal: '0', hostUnit: 'Academic periods' })
  expect(rows.filter(x => x.issue.includes('below')).map(x => x.key)).toEqual(['institution', 'programme'])
  expect(rows.some(x => x.issue.includes('definitions'))).toBe(true)
  expect(check({ hostTotal: '99' }).some(x => x.issue.includes('minimums'))).toBe(true)
})

it('retains earlier agreements after an extension', () => {
  const second = record({ ...input, reason: 'Extension', planEnd: '2026-07-15', hostEnd: '2026-07-15' }, [first])
  expect(second.version).toBe(2)
  expect(first.plan.end).toBe('2026-06-30')
  expect(reconcile(second).map(x => x.key)).toEqual(['institution', 'programme'])
  expect(() => record({ ...input, reason: 'Extension' }, [first])).toThrow()
})

it('handles interruptions, inclusive academic overlap and delayed milestones', () => {
  const second = record({ ...input, reason: 'Interruption', pauseStart: '2026-06-29',
    pauseEnd: '2026-06-30', academicStart: '2026-06-30', academicEnd: '2026-07-01', planTask2: '2026-07-02' }, [first])
  const issues = reconcile(second).map(x => x.issue)
  expect(issues).toContain('Academic overlap')
  expect(issues).toContain('Final report during break')
  expect(issues).toContain('Final report missing or late')
  expect(issues.filter(x => x === 'Interrupted placement')).toHaveLength(3)
})

it.each([{ planEnd: '2026-06-31' }, { planEnd: '2025-01-01' }, { pauseStart: '2026-06-10' },
  { hostRef: ' ' }, { hostTotal: '-1' }, { planUnit: 'fake' }])('rejects invalid evidence %o', changes => {
  expect(() => check(changes)).toThrow()
})

it('excludes private references and values by default', () => {
  expect(report([first])).not.toMatch(/Private-host|2026|80|Remote/)
  expect(report([first], true)).toContain('Private-host')
})

it('submits revisions, resets export consent and clears history', () => {
  const { container } = render(<CreditPlanner />)
  const form = container.querySelector('form')
  for (const element of form.elements) {
    if (input[element.name]) fireEvent.change(element, { target: { value: input[element.name] } })
  }
  fireEvent.submit(form)
  expect(screen.getByRole('status').textContent).toMatch(/Version 1/)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.change(screen.getByLabelText('Amendment reason'), { target: { value: 'Evidence update' } })
  fireEvent.submit(form)
  expect(screen.getByRole('status').textContent).toMatch(/Version 2/)
  expect(screen.getByRole('checkbox').checked).toBe(false)
  fireEvent.click(screen.getByText('Clear worksheet and history'))
  expect(screen.queryByRole('status')).toBeNull()
})
