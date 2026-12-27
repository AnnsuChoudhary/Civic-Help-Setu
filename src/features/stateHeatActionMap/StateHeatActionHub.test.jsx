// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StateHeatActionHub from './StateHeatActionHub.jsx';
import { HEAT_CATALOG } from './catalog.js';
import { clearReferenceNotes } from './storage.js';

afterEach(() => {
  cleanup();
  clearReferenceNotes();
});

function renderHub(props = {}) {
  return render(
    <MemoryRouter>
      <StateHeatActionHub today="2026-12-27" {...props} />
    </MemoryRouter>,
  );
}

describe('StateHeatActionHub', () => {
  it('renders single h1, transparency notice, schematic map, and official vs sample badges', async () => {
    renderHub();
    await waitFor(() =>
      expect(screen.getAllByText(/Community Hall Cooling Room/i).length).toBeGreaterThan(0),
    );
    expect(document.querySelectorAll('h1').length).toBe(1);
    expect(screen.getByRole('note', { name: /Important transparency notice/i })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Schematic Map/i })).toBeTruthy();
    expect(screen.getAllByText(/Official published reference/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sample demo/i).length).toBeGreaterThan(0);
  });

  it('switches between schematic map + list and list-only views', async () => {
    renderHub();
    await waitFor(() => expect(screen.getByRole('button', { name: 'List Only' })).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'List Only' }));
    expect(screen.queryByRole('img', { name: /Schematic Map/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Schematic Map + List' }));
    expect(screen.getByRole('img', { name: /Schematic Map/i })).toBeTruthy();
  });

  it('filters to empty state when no records match and resets cleanly', async () => {
    renderHub();
    await waitFor(() => expect(screen.getByLabelText(/Search ward, measure, or centre/i)).toBeTruthy());

    fireEvent.change(screen.getByLabelText(/Search ward, measure, or centre/i), {
      target: { value: 'zzzz-nonexistent' },
    });
    expect(screen.getByText(/No matching heat plan records/i)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /Reset filters/i })[0]);
    expect(screen.getAllByText(/Delhi Heat Action Plan/i).length).toBeGreaterThan(0);
  });

  it('shows accessible error state when loader fails and succeeds on retry', async () => {
    let calls = 0;
    const flakyLoader = async () => {
      calls += 1;
      if (calls === 1) throw new Error('Simulated source outage');
      return HEAT_CATALOG;
    };

    renderHub({ loadData: flakyLoader });
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText(/Unable to load ward heat action index/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry loading/i }));
    await waitFor(() =>
      expect(screen.getAllByText(/Community Hall Cooling Room/i).length).toBeGreaterThan(0),
    );
    expect(calls).toBe(2);
  });

  it('supports Hindi toggle and Authority & Steps national fallback', async () => {
    renderHub();
    await waitFor(() => expect(screen.getByLabelText(/Language/i)).toBeTruthy());

    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'hi' } });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('हीट एक्शन प्लान');

    fireEvent.click(screen.getByRole('button', { name: /प्राधिकरण व चरण/i }));
    fireEvent.change(screen.getByLabelText(/राज्य/i), { target: { value: 'OTHER' } });
    expect(screen.getByText(/National fallback active/i)).toBeTruthy();
  });

  it('validates reference tracker inputs and redacts PII + masks reference codes', async () => {
    renderHub();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reference Tracker' })).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Reference Tracker' }));
    fireEvent.click(screen.getByRole('button', { name: /Save redacted note locally/i }));
    expect(screen.getByRole('alert').textContent).toContain('Enter a reference code');

    fireEvent.change(screen.getByLabelText(/Reference \/ ticket code/i), {
      target: { value: 'LMC-2026-8472' },
    });
    fireEvent.change(screen.getByLabelText(/Short ward \/ location landmark note/i), {
      target: { value: 'Water empty near bus stand call 9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save redacted note locally/i }));

    expect(screen.getByText('*********8472')).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.getByText(/\[REDACTED_PHONE\]/)).toBeTruthy();
  });

  it('allows selecting a non-step-free site and jumping to its accessible alternative', async () => {
    renderHub();
    await waitFor(() =>
      expect(screen.getByText(/Market Shaded Canopy & Seating Stop/i)).toBeTruthy(),
    );

    const cardBtn = screen
      .getByText(/Market Shaded Canopy & Seating Stop/i)
      .closest('article')
      .querySelector('button');
    fireEvent.click(cardBtn);

    expect(screen.getByText(/Suggested accessible alternative/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));
    expect(document.getElementById('heat-selected-entry-title')?.textContent).toContain(
      'Accessible Step-Free Entry',
    );
  });
});
