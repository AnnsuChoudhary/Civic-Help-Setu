// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SchoolMiddayMealTracker from './SchoolMiddayMealTracker.jsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function renderTracker(props = {}) {
  return render(
    <MemoryRouter>
      <SchoolMiddayMealTracker {...props} />
    </MemoryRouter>,
  );
}

describe('SchoolMiddayMealTracker UI & accessibility (#6490)', () => {
  it('renders a single h1, non-submission notice, emergency banner, and dated sample menus', () => {
    renderTracker();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toContain('Midday Meal Menu');
    expect(screen.getByText(/no government submission integration/i)).toBeTruthy();
    expect(screen.getByText(/112 or 108/i)).toBeTruthy();
    expect(screen.getAllByText(/Sample Demo Data/i).length).toBeGreaterThan(0);
  });

  it('supports keyboard tab navigation and separates official inspections from community observations', () => {
    renderTracker();
    const menusTab = screen.getByRole('tab', { name: /Published Menus/i });
    menusTab.focus();
    fireEvent.keyDown(menusTab, { key: 'ArrowRight' });

    const inspectionsTab = screen.getByRole('tab', { name: /Inspections & Observations/i });
    expect(inspectionsTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Official Inspection & Social Audit Summaries/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Community Observations — Unverified/i })).toBeTruthy();
  });

  it('shows loading, error with retry, offline notice, and empty filter recovery', () => {
    renderTracker({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading midday meal tracker/i)).toBeTruthy();
    cleanup();

    renderTracker({ initialLoadState: 'error' });
    expect(screen.getByText(/Unable to load meal tracker view/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /Published Menus/i })).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/Simulate offline view/i));
    expect(screen.getByText(/Offline mode:/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Search menus, notes, or sources/i), {
      target: { value: 'nonexistent-query-xyz-999' },
    });
    expect(screen.getByText(/No matching records found/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getAllByText(/Sample Demo Data/i).length).toBeGreaterThan(0);
  });

  it('switches between English and Hindi copy', () => {
    renderTracker();
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('मध्याह्न भोजन');
  });

  it('validates complaint drafts, redacts student info, and masks official references', () => {
    renderTracker();
    fireEvent.click(screen.getByRole('tab', { name: /Complaint Channels/i }));

    // Empty summary triggers validation error
    fireEvent.click(screen.getByRole('button', { name: /Save Privacy-Safe Local Draft/i }));
    expect(screen.getByText(/at least 15 characters/i)).toBeTruthy();

    // Fill valid draft with accidental student name + reference code
    fireEvent.change(screen.getByLabelText(/Official Complaint Reference Code/i), {
      target: { value: 'PGMS-2026-8472' },
    });
    expect(screen.getByText('**********8472')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Factual Summary/i), {
      target: { value: 'No meal served on Monday; student Rohan Kumar was absent.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Privacy-Safe Local Draft/i }));

    expect(screen.getByText(/Saved local drafts & Masked Reference Log \(1\)/i)).toBeTruthy();
    expect(screen.getByText(/\[REDACTED_CHILD_REF\]/i)).toBeTruthy();
    expect(screen.queryByText(/Rohan Kumar/i)).toBeNull();
    expect(screen.queryByText('PGMS-2026-8472')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Preview Redacted Summary/i }));
    expect(screen.getByText(/NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY/i)).toBeTruthy();
  });

  it('renders official source URLs, jurisdictions, dates, and state variations', () => {
    renderTracker();
    fireEvent.click(screen.getByRole('tab', { name: /Official Sources & Glossary/i }));
    expect(screen.getByRole('heading', { name: /State & Department Governance Variations/i })).toBeTruthy();
    expect(screen.getAllByText(/Last verified:/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /Plain-Language Glossary/i })).toBeTruthy();
  });
});
