// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { documents, filterIndex, publish, safeRecord, snapshot } from './index.js'
import AppealIndex from './AppealIndex.jsx'

afterEach(() => { cleanup(); vi.useRealTimers() })
const today = '2026-12-23'
const rule = documents[0]
const approval = { id: rule.id, decision: 'approve', author: 'editor-one', reviewer: 'editor-two', date: today, snapshot: snapshot(rule) }

it('pins unique original citations and rejects substituted links and impossible checks', () => {
  expect(new Set(documents.map(d => d.url)).size).toBe(5)
  for (const item of documents) {
    expect(publish(item, [], today)?.url).toBe(item.url)
    expect(publish({ ...item, url: rule.url + '?case=private' }, [], today)).toBeNull()
    expect(publish(item, [], '2026-12-22')).toBeNull()
  }
  expect(safeRecord({ ...rule, url: 'https://www.dgc.ac.in.example.org/a.pdf' })).toBe(false)
})

it.each(['private@example.org', '1234 5678 9012', 'ABCDE1234F', 'Mobile: 9876543210', 'Petitioner name: Example'])('rejects identifying text %s', text => {
  expect(safeRecord({ ...rule, scope: text })).toBe(false)
  expect(safeRecord({ ...rule, lesson: text })).toBe(false)
})

it('requires separate approval for exact content and honours withdrawal', () => {
  expect(publish(rule, [], today).lesson).toBeNull()
  expect(publish(rule, [approval], today).lesson).toBe(rule.lesson)
  for (const change of [{ reviewer: approval.author }, { decision: 'reject' }, { date: '2026-02-30' },
    { snapshot: snapshot({ ...rule, lesson: 'Edited' }) }]) {
    expect(publish(rule, [approval, { ...approval, ...change }], today).lesson).toBeNull()
  }
  expect(publish(rule, [approval, { ...approval, decision: 'withdraw' }], today)).toBeNull()
})

it('isolates historical notices and scopes decisions', () => {
  expect(filterIndex(documents, { authority: rule.authority, date: '2024-06-12' }).map(d => d.id)).toEqual(['fees-2024'])
  expect(filterIndex(documents, { issue: 'Course recognition', benefits: 'Fee refund' })[0].type).toBe('Individual decision')
})

it('renders safe PDF links, filters locally and resets empty results', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(today))
  render(<AppealIndex />)
  expect(screen.getByText(/Supersedes/)).toBeTruthy()
  expect(screen.getAllByRole('link').map(link => link.href).sort()).toEqual(documents.map(d => d.url).sort())
  for (const link of screen.getAllByRole('link')) expect(link.rel).toBe('noopener noreferrer')
  fireEvent.change(screen.getByLabelText('Benefit'), { target: { value: 'Scholarship or financial aid' } })
  expect(screen.getAllByRole('link')).toHaveLength(2)
  fireEvent.change(screen.getByLabelText('Authority'), { target: { value: 'Delhi High Court' } })
  expect(screen.getByRole('status').textContent).toContain('No matching')
  fireEvent.click(screen.getByText('Clear filters'))
  expect(screen.getAllByRole('link')).toHaveLength(5)
  expect(screen.queryByText(rule.lesson)).toBeNull()
})
