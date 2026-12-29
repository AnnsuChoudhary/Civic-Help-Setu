// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicHealthSchemeClaimDispute from './PublicHealthSchemeClaimDispute.jsx';
import { clearGuideState } from './storage.js';

afterEach(() => {
  cleanup();
  clearGuideState();
});

function renderPage(props = {}) {
  return render(
    <MemoryRouter>
      <PublicHealthSchemeClaimDispute {...props} />
    </MemoryRouter>
  );
}

describe('PublicHealthSchemeClaimDispute workspace', () => {
  it('renders disclaimers, rule version, official HTTPS links, and supports bilingual toggle', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /Public Health Scheme Claim Rejection/i
    );
    expect(screen.getByText(/does not verify eligibility/i)).toBeTruthy();
    expect(screen.getAllByText(/Rule v2026\.12\.1/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Official Sources at Point of Use/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/सार्वजनिक स्वास्थ्य योजना/);
  });

  it('supports keyboard navigation across ARIA tabs (ArrowRight, ArrowLeft, End, Home)', () => {
    renderPage();
    const firstTab = screen.getByRole('tab', { name: /1\. Find Authority/i });
    firstTab.focus();

    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: /2\. Status Explainer/i }).getAttribute('aria-selected')
    ).toBe('true');

    const statusTab = screen.getByRole('tab', { name: /2\. Status Explainer/i });
    fireEvent.keyDown(statusTab, { key: 'End' });
    expect(
      screen.getByRole('tab', { name: /8\. Glossary/i }).getAttribute('aria-selected')
    ).toBe('true');

    const glossaryTab = screen.getByRole('tab', { name: /8\. Glossary/i });
    fireEvent.keyDown(glossaryTab, { key: 'Home' });
    expect(
      screen.getByRole('tab', { name: /1\. Find Authority/i }).getAttribute('aria-selected')
    ).toBe('true');

    fireEvent.keyDown(firstTab, { key: 'ArrowLeft' });
    expect(
      screen.getByRole('tab', { name: /8\. Glossary/i }).getAttribute('aria-selected')
    ).toBe('true');
  });

  it('shows emergency banner and state-only conflict warnings dynamically', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'west_bengal' },
    });
    expect(screen.getByText(/Jurisdiction Conflict: State-Only Scheme vs PM-JAY/i)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/Active medical emergency/i));
    expect(screen.getByText(/Call 112/i)).toBeTruthy();
  });

  it('handles loading, empty, error + retry, and offline states', () => {
    const { unmount: unmountLoad } = renderPage({ initialViewState: 'loading' });
    expect(screen.getByText(/Loading health scheme dispute guide/i)).toBeTruthy();
    unmountLoad();

    const { unmount: unmountEmpty } = renderPage({ initialViewState: 'empty' });
    expect(screen.getByText(/No jurisdiction profile selected/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open Jurisdiction Finder/i }));
    expect(screen.getByRole('tab', { name: /1\. Find Authority/i })).toBeTruthy();
    unmountEmpty();

    renderPage({ initialViewState: 'error' });
    expect(screen.getByRole('alert').textContent).toMatch(/HCD_LOAD/);
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /1\. Find Authority/i })).toBeTruthy();

    fireEvent(window, new Event('offline'));
    expect(screen.getByText(/You are offline/i)).toBeTruthy();
  });

  it('protects privacy in draft builder and validates/persists local follow-up log CRUD', () => {
    renderPage({ initialTab: 'checklist' });
    const summaryInput = screen.getByLabelText(/Brief Issue Summary/i);
    fireEvent.change(summaryInput, {
      target: { value: 'Aadhaar 1234 5678 9012 phone 9876543210' },
    });
    expect(screen.getByText(/Privacy shield active/i)).toBeTruthy();
    const preview = screen.getByLabelText(/Sanitized grievance draft preview/i);
    expect(preview.textContent).not.toContain('1234 5678 9012');
    expect(preview.textContent).not.toContain('9876543210');

    // Switch to Follow-Up Log tab
    fireEvent.click(screen.getByRole('tab', { name: /4\. Local Log/i }));
    expect(screen.getByText(/No local follow-up notes yet/i)).toBeTruthy();

    // Validation error on blank submit
    fireEvent.click(screen.getByRole('button', { name: /Save Local Follow-Up Note/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Short label must be at least 3 characters/i);

    // Valid save
    fireEvent.change(screen.getByLabelText(/Short Label/i), {
      target: { value: 'Query Memo #1' },
    });
    fireEvent.change(screen.getByLabelText(/Non-PII Notes/i), {
      target: { value: 'Raised at desk; do not keep 9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Follow-Up Note/i }));
    expect(screen.getByRole('heading', { level: 4, name: /Query Memo #1/i })).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();

    // Delete entry
    fireEvent.click(screen.getByRole('button', { name: /Delete local note Query Memo #1/i }));
    expect(screen.getByText(/No local follow-up notes yet/i)).toBeTruthy();
  });

  it('filters official sources directory and validates correction report form', () => {
    renderPage({ initialTab: 'sources' });
    expect(screen.getAllByText(/Illustrative Edge Case/i).length).toBeGreaterThanOrEqual(2);

    fireEvent.change(screen.getByLabelText(/Search authority \/ state \/ portal/i), {
      target: { value: 'no-matching-portal-xyz' },
    });
    expect(screen.getByText(/No sources match your filters/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset Source Filters/i }));
    expect(screen.getByText(/Uttar Pradesh SACHIS/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /7\. Report Gap/i }));
    fireEvent.change(screen.getByLabelText(/Suggested Official HTTPS URL/i), {
      target: { value: 'http://insecure.example.gov.in' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Sanitized Correction Draft/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/must start with https:\/\//i);

    fireEvent.change(screen.getByLabelText(/Suggested Official HTTPS URL/i), {
      target: { value: 'https://www.sachis.in/' },
    });
    fireEvent.change(screen.getByLabelText(/What changed or conflicts/i), {
      target: { value: 'Confirmed active SACHIS portal circular update; contact test@example.org' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Sanitized Correction Draft/i }));
    const corrPre = document.querySelector('pre.hcd-pre');
    expect(corrPre).toBeTruthy();
    expect(corrPre.textContent).toMatch(/Source Correction Report — Issue #6934 Guide/i);
    expect(corrPre.textContent).not.toMatch(/test@example\.org/i);
  });
});
