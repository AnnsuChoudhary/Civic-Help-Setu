/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes.jsx';
import Explorer from './Explorer.jsx';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url, options) => ({
    ok: true,
    json: async () => options.method === 'POST' ? { id: 'receipt' } : {
      checks: [
        { sourceId: 'tn-minutes', state: 'reachable', checkedAt: '2026-12-29T12:00:00Z' },
        { sourceId: 'coal-minutes', state: 'unavailable', checkedAt: '2026-12-29T12:00:00Z' },
      ],
    },
  })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('restoration disclosure explorer', () => {
  it('shows source references, distinguishes recommendations and filters timelines', async () => {
    render(<Explorer />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Restoration Bond');
    expect(screen.getAllByText('No authority release order indexed')).toHaveLength(3);
    await waitFor(() => expect(screen.getByText('Source checks completed.')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('State'), { target: { value: 'Telangana' } });
    expect(screen.getByRole('heading', { name: /Godavarikhani/ })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Tamil Nadu Minerals/ })).toBeNull();
    expect(screen.getAllByRole('link', { name: /29th EAC Coal/ })[0].getAttribute('href')).toContain('environmentclearance.nic.in');
    fireEvent.click(screen.getByLabelText('Compact reading view'));
    expect(screen.getByRole('checkbox', { name: 'Compact reading view' }).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByRole('heading', { name: /Tamil Nadu Minerals/ })).toBeTruthy();
  });

  it('submits only a catalog ID and reason and shows a receipt', async () => {
    render(<Explorer />);
    fireEvent.change(screen.getByLabelText('Catalog record'), { target: { value: 'tn-ec-reference' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send source concern for review' }));
    await waitFor(() => expect(screen.getByText('Source concern recorded for editorial review.')).toBeTruthy());
    const call = fetch.mock.calls.find(([, options]) => options.method === 'POST');
    expect(JSON.parse(call[1].body)).toEqual({ documentId: 'tn-ec-reference', reason: 'broken-link' });
  });

  it('reveals and focuses related records hidden by filters', () => {
    render(<Explorer />);
    fireEvent.change(screen.getByLabelText('Document type'), { target: { value: 'recommendation' } });
    fireEvent.click(screen.getByRole('link', { name: 'Regional office report referenced in minutes' }));
    expect(document.activeElement?.id).toBe('erb-doc-tn-ccr-reference');
    expect(screen.getByLabelText('Document type').value).toBe('');
  });

  it('renders an accessible recovery message when the source service fails', async () => {
    fetch.mockRejectedValue(Error('offline'));
    render(<Explorer />);
    await waitFor(() => expect(screen.getByText(/Source checking is unavailable/)).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Check source links again' })).toBeTruthy();
  });

  it('registers the feature through the existing Learn route', async () => {
    render(<MemoryRouter initialEntries={['/learn/environmental-restoration-bond-explorer']}>
      <Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes>
    </MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /Public Environmental Restoration Bond/ })).toBeTruthy();
  });
});
