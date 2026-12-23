// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import RuleConsole from './RuleConsole.jsx'
import { graph, sample } from './graph.js'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
const session = async () => 'private-token'
const response = groups => ({ ok: true, json: async () => ({ revision: 0, groups }) })

it('shows labelled read-only data offline and supports Hindi', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('sensitive')))
  render(<RuleConsole getToken={session} />)
  await screen.findByText(/Review unavailable/)
  expect(screen.queryByText(/sensitive/)).toBeNull()
  expect(screen.getByRole('group').disabled).toBe(true)
  fireEvent(window, new Event('offline'))
  await screen.findByText(/Offline/)
  fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } })
  expect(screen.getByText('योजना नियम समीक्षा')).toBeTruthy()
})

it('sends only structured selections and handles a concurrent update', async () => {
  const group = graph(sample, Date.parse('2026-12-22'))[0]
  const fetch = vi.fn().mockResolvedValueOnce(response([{ ...group, key: 'test', records: group.history, history: [] }]))
    .mockResolvedValueOnce({ ok: false, status: 409 })
  vi.stubGlobal('fetch', fetch)
  render(<RuleConsole getToken={session} />)
  const field = await screen.findByRole('group')
  await vi.waitFor(() => expect(screen.getByRole('group').disabled).toBe(false))
  expect(field).toBeTruthy()
  fireEvent.change(screen.getByLabelText(/Choose a source/), { target: { value: 'demo-b' } })
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'correction' } })
  fireEvent.click(screen.getByText('Record decision'))
  await screen.findByText(/Record changed/)
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ key: 'test', revision: 0, selected: 'demo-b', reason: 'correction' })
  expect(localStorage.length).toBe(0)
})

it('explains an empty response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))
  render(<RuleConsole getToken={session} />)
  await screen.findByText(/No matching rules/)
})
