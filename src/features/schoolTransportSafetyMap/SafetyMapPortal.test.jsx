// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SafetyMapPortal from './SafetyMapPortal.jsx';
import { STORAGE_KEY } from './storage.js';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('SafetyMapPortal UI, provenance, low-bandwidth & moderation (#5608)', () => {
  it('renders out-of-scope & student-privacy notices, accessible table, issuer/timestamp disruptions, and stale/missing states', () => {
    render(
      <MemoryRouter>
        <SafetyMapPortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Public School Transport Route Safety & Service Reliability Coordination Map/i,
      }),
    ).toBeTruthy();

    const notes = screen.getAllByRole('note');
    expect(notes.map((n) => n.textContent).join(' ')).toMatch(/no automatic approval/i);
    expect(notes.map((n) => n.textContent).join(' ')).toMatch(/NO student-level location data/i);

    const table = screen.getByRole('table', {
      name: /Public School Transport Routes, Operator Responsibility, Derived Stop Coverage/i,
    });
    expect(within(table).getByText(/Delhi Transport Corporation \(DTC\) — North Zone Control Cell/)).toBeTruthy();
    expect(within(table).getByText(/2026-12-27T06:45:00\+05:30/)).toBeTruthy();
    expect(within(table).getAllByText(/WITHHELD/).length).toBeGreaterThanOrEqual(2);
    expect(within(table).getByText(/Stale \(>90d/)).toBeTruthy();
    expect(within(table).getByText(/Source Unavailable \/ Withdrawn/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Inspect DL-SCH-104 \(2026-12-27\)/i }));
    expect(screen.getByRole('heading', { name: /Corridor Stop Map & Safety Attributes: DL-SCH-104/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Notice Timeline & Provenance Inspector/i })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /transport\.delhi\.gov\.in/i }).length).toBeGreaterThan(0);
  });

  it('filters routes, switches to low-bandwidth digest, and enforces RBAC on moderation & ingestion', () => {
    render(
      <MemoryRouter>
        <SafetyMapPortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('State / Jurisdiction'), {
      target: { value: 'Tamil Nadu' },
    });
    expect(screen.getByText(/Showing 1 of 5 school transport routes/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Data layer'), {
      target: { value: 'public_submission' },
    });
    expect(screen.getByText(/No school transport routes match the selected filters/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/Showing 5 of 5 school transport routes/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Enable Low-Bandwidth Mode/i }));
    expect(screen.getByRole('heading', { name: /Low-Bandwidth Text Digest/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /3\. Moderation & Public Input/i }));
    fireEvent.change(screen.getByLabelText(/Public observation note/i), {
      target: { value: 'Stop tactile tile damaged; Parent: Asha 9876543210.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save unverified public observation/i }));
    expect(screen.getByRole('status').textContent).toMatch(/sensitive moderation hold/i);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).publicSubmissions).toHaveLength(1);

    // Public viewer blocked from moderation transitions
    fireEvent.click(screen.getAllByRole('button', { name: /Move to Under Review/i })[0]);
    expect(screen.getByRole('alert').textContent).toMatch(/Permission denied/i);

    // Switch to editor and transition conflict item
    fireEvent.change(screen.getByLabelText('Workspace role preview'), {
      target: { value: 'editor' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Move to Under Review/i })[0]);
    expect(screen.getByRole('status').textContent).toMatch(/under_review/i);

    // Ingestion tab: valid disruption, duplicate/collision, and student-location PII quarantine
    fireEvent.click(screen.getByRole('tab', { name: /2\. Ingestion & Source Health/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ingest valid Bengaluru diversion notice/i }));
    expect(screen.getByText(/Accepted: 1/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Test duplicate & version-collision batch/i }));
    expect(screen.getByText(/Deduplicated: 1 · Conflicts quarantined: 1/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Test student-location PII quarantine/i }));
    expect(screen.getByText(/Sensitive holds: 1/)).toBeTruthy();

    // Exports & workflows tab
    fireEvent.click(screen.getByRole('tab', { name: /4\. Exports & Workflows/i }));
    expect(screen.getByRole('heading', { name: /Retention, Correction & Update Workflows/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download JSON directory bundle/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download CSV summary/i })).toBeTruthy();
  });
});
