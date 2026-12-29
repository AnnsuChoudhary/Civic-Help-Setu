// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GroundwaterExtractionPermissionGuide from './GroundwaterExtractionPermissionGuide.jsx';
import { STORAGE_KEY } from './storage.js';

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <GroundwaterExtractionPermissionGuide {...props} />
    </MemoryRouter>,
  );
}

describe('GroundwaterExtractionPermissionGuide workspace', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders safeguards, switches jurisdictions, and surfaces hazard 112 alert', () => {
    renderGuide();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /Groundwater Extraction Permission and Borewell Compliance Guide/i,
    );
    expect(screen.getByText(/Independent informational platform/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'TG' },
    });
    expect(screen.getByText(/Missing verified URL/i)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/Open\/abandoned borewell safety hazard/i));
    expect(
      screen.getAllByRole('alert').some((el) => /112/.test(el.textContent)),
    ).toBe(true);
  });

  it('supports keyboard tab navigation and source filtering empty state', () => {
    renderGuide({ initialTab: 'sources' });
    const sourcesTab = screen.getByRole('tab', { name: /Official Sources & Dates/i });
    sourcesTab.focus();
    fireEvent.keyDown(sourcesTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: /Glossary & Updates/i }).getAttribute('aria-selected'),
    ).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: /Glossary & Updates/i }), {
      key: 'ArrowLeft',
    });
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzz-no-match-xyz' },
    });
    expect(screen.getByText(/No official sources match your filters/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/CGWA Bhu-Neer NOC Portal/i)).toBeTruthy();
  });

  it('validates complaint drafts, auto-redacts PII, saves locally, loads samples, and clears storage', () => {
    renderGuide({ initialTab: 'complaint' });
    fireEvent.click(screen.getByRole('button', { name: /Save local note/i }));
    expect(
      screen.getAllByRole('alert').some((el) => /validation issue/i.test(el.textContent)),
    ).toBe(true);

    fireEvent.change(screen.getByLabelText(/Masked reference label/i), {
      target: { value: 'GW-KA-2026-07' },
    });
    fireEvent.change(screen.getByLabelText(/Public landmark \/ road label/i), {
      target: { value: 'Main Road Junction Tanker Point' },
    });
    fireEvent.change(screen.getByLabelText(/Approx\. rounded coords/i), {
      target: { value: '12.97, 77.59' },
    });
    fireEvent.change(screen.getByLabelText(/Factual public-vantage observation notes/i), {
      target: { value: 'Phone 9876543210 noted repeated commercial loading on public street.' },
    });
    fireEvent.click(screen.getByLabelText(/confirm this note was recorded safely/i));
    fireEvent.click(screen.getByRole('button', { name: /Save local note/i }));

    expect(screen.getByText(/Saved local note GW-KA-2026-07/i)).toBeTruthy();
    expect(screen.getByLabelText(/Redacted draft summary/i).value).toContain(
      'DRAFT ONLY — NOT SUBMITTED',
    );
    expect(screen.getByLabelText(/Redacted draft summary/i).value).not.toContain('9876543210');

    fireEvent.click(screen.getByRole('tab', { name: /Local Case Log/i }));
    expect(screen.getByText(/GW-KA-2026-07/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Load illustrative sample entries/i }));
    expect(screen.getAllByText(/Illustrative sample/i).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole('button', { name: /Clear local data/i }));
    expect(screen.getByText(/No local case notes yet/i)).toBeTruthy();
  });

  it('handles loading, error/retry, offline notice, corrupt storage recovery, and Hindi copy', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupt-json');
    const { unmount } = renderGuide({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading groundwater guide/i)).toBeTruthy();
    expect(screen.getByText(/could not be parsed/i)).toBeTruthy();
    unmount();

    renderGuide({ simulateLoadError: true, simulateOffline: true });
    expect(screen.getByText(/Offline mode detected/i)).toBeTruthy();
    expect(screen.getByText(/Could not load groundwater guide/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /Authority & Rule Guide/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/भूजल निकासी अनुमति/);
  });
});
