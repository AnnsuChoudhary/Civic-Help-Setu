// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DisclosurePortal from './DisclosurePortal.jsx';
import { STORAGE_KEY } from './storage.js';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('DisclosurePortal UI & workflows (#5607)', () => {
  it('renders disclaimer, accessible table, separated projected vs measured savings, and stale/withheld states', () => {
    render(
      <MemoryRouter>
        <DisclosurePortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Public Building Energy Retrofit Grants & Verified Savings Disclosures/i,
      }),
    ).toBeTruthy();

    expect(screen.getByRole('note').textContent).toMatch(/no automatic grant approval/i);

    const table = screen.getByRole('table', {
      name: /Public Building Energy Retrofit Grants, Projected Audit Estimates & Measured Savings/i,
    });
    expect(within(table).getAllByText(/WITHHELD/).length).toBeGreaterThanOrEqual(3);
    expect(within(table).getByText(/3,64,800 kWh \(19%\)/)).toBeTruthy();

    // Verify provenance inspector exposes source URL and lastVerifiedDate
    fireEvent.click(screen.getByRole('button', { name: /Audit source \(2026-12-24\)/i }));
    expect(screen.getAllByText(/2026-12-24/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /beeindia\.gov\.in/i }).length).toBeGreaterThan(0);
  });

  it('filters projects, switches to low-bandwidth digest, and handles public submissions & role-gated moderation', () => {
    render(
      <MemoryRouter>
        <DisclosurePortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );

    // Filter to Tamil Nadu (stale >90d)
    fireEvent.change(screen.getByLabelText('State / Jurisdiction'), {
      target: { value: 'Tamil Nadu' },
    });
    expect(screen.getByText(/Showing 1 of 5 public building retrofit projects/i)).toBeTruthy();

    // Toggle Low-Bandwidth mode
    fireEvent.click(screen.getByRole('button', { name: /Enable Low-Bandwidth Mode/i }));
    expect(screen.getByRole('heading', { name: /Low-Bandwidth Text Digest/i })).toBeTruthy();

    // Switch to Moderation tab and submit an observation with sensitive phone number
    fireEvent.click(screen.getByRole('tab', { name: /3\. Moderation & Public Input/i }));
    fireEvent.change(screen.getByLabelText(/Public observation note/i), {
      target: { value: 'Noticeboard meter reading posted; call 9876543210 for copy.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save unverified public submission/i }));
    expect(screen.getByRole('status').textContent).toMatch(/moderation hold/i);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).publicSubmissions).toHaveLength(1);

    // Public viewer cannot transition moderation queue
    fireEvent.click(screen.getAllByRole('button', { name: /Move to Under Review/i })[0]);
    expect(screen.getByRole('alert').textContent).toMatch(/Permission denied/i);

    // Editor can transition non-sensitive conflict item
    fireEvent.change(screen.getByLabelText('Workspace role preview'), {
      target: { value: 'editor' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Move to Under Review/i })[0]);
    expect(screen.getByRole('status').textContent).toMatch(/under_review/i);

    // Tab 2: Ingestion, deduplication, and sensitive PII quarantine
    fireEvent.click(screen.getByRole('tab', { name: /2\. Ingestion & Source Health/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ingest valid Bengaluru M&V report/i }));
    expect(screen.getByText(/1 accepted/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Test duplicate & conflict batch/i }));
    expect(screen.getByText(/1 deduplicated, 1 conflict/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Test sensitive PII hold/i }));
    expect(screen.getByText(/1 sensitive hold/)).toBeTruthy();

    // Tab 4: Exports & Workflows
    fireEvent.click(screen.getByRole('tab', { name: /4\. Exports & Workflows/i }));
    expect(screen.getByRole('heading', { name: /Retention, Correction & Update Workflows/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download JSON disclosure bundle/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download CSV summary/i })).toBeTruthy();
  });
});
