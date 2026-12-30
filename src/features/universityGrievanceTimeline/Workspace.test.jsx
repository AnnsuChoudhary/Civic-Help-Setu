// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Workspace from './Workspace';
import { SEED_SOURCES } from './model.js';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ sources: SEED_SOURCES }) })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
describe('timeline workspace', () => {
  it('supports routing, event entry, filters and reviewed export controls', async () => {
    render(<MemoryRouter><Workspace /></MemoryRouter>);
    await screen.findByText(/Published 2023-04-11/);
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
    screen.getByLabelText('Grievance category').focus();
    expect(document.activeElement).toBe(screen.getByLabelText('Grievance category'));
    expect(screen.getByRole('button', { name: 'Reset filters' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Grievance category'), { target: { value: 'hostel' } });
    expect(screen.getByText(/Check the published procedure with the Warden/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Event date'), { target: { value: '2026-07-01' } });
    fireEvent.click(screen.getByText('Add event'));
    expect(screen.getByText(/2026-07-01/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search sources'), { target: { value: 'unmatched' } });
    expect(screen.getByText(/No matching sources/)).toBeTruthy();
    fireEvent.click(screen.getByText('Reset filters'));
    fireEvent.click(screen.getByText('Generate dated summary'));
    expect(screen.getByText('Export reviewed summary').disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/I reviewed the summary/));
    expect(screen.getByText('Export reviewed summary').disabled).toBe(false);
    fireEvent.change(screen.getByLabelText('Editable summary'), { target: { value: 'Edited summary' } });
    expect(screen.getByText('Export reviewed summary').disabled).toBe(true);
  });
  it('shows unavailable state and permits explicit device recovery', async () => {
    fetch.mockRejectedValueOnce(new Error('offline'));
    render(<MemoryRouter><Workspace /></MemoryRouter>);
    await screen.findByText(/Source service unavailable or offline/);
    fireEvent.click(screen.getByText('Save timeline on device'));
    expect(localStorage.length).toBe(1);
    fireEvent.click(screen.getByText('Restore device timeline'));
    await waitFor(() => expect(screen.getByText('Device timeline restored.').textContent).toContain('restored'));
    fireEvent.click(screen.getByText('Remove device timeline'));
    expect(localStorage.length).toBe(0);
  });
});
