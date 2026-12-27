// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DistrictEmergencyShelterDirectory from './DistrictEmergencyShelterDirectory.jsx';
import { clearCorrectionDrafts } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <DistrictEmergencyShelterDirectory {...props} />
    </MemoryRouter>,
  );
}

describe('DistrictEmergencyShelterDirectory', () => {
  beforeEach(() => {
    clearCorrectionDrafts();
    window.HTMLElement.prototype.scrollIntoView = () => {};
  });

  afterEach(() => {
    cleanup();
  });

  it('renders heading, provenance disclaimer, freshness summary, and shelter cards', () => {
    renderWorkspace();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/does not confirm live bed availability/i)).toBeTruthy();
    expect(screen.getByText(/Ward 4 Multipurpose Cyclone Shelter/i)).toBeTruthy();
    expect(screen.getByText(/Source conflict detected:/i)).toBeTruthy();
    expect(screen.getByText(/Source feed unavailable:/i)).toBeTruthy();
    expect(screen.getAllByText(/Stale linked source:/i).length).toBeGreaterThanOrEqual(1);
  });

  it('filters shelters by accessibility, pet policy, and shows empty state with reset', () => {
    renderWorkspace();
    fireEvent.click(screen.getByLabelText(/Step-free ramp/i));
    fireEvent.click(screen.getByLabelText(/Accessible toilet/i));
    expect(screen.getByText(/Showing/i).textContent).toContain('2');

    fireEvent.change(screen.getByLabelText(/Search shelters/i), {
      target: { value: 'zzzz-no-such-shelter' },
    });
    expect(screen.getByText(/No shelter records match your filters/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear all filters/i }));
    expect(screen.getByText(/Ward 4 Multipurpose Cyclone Shelter/i)).toBeTruthy();
  });

  it('supports loading preview, feed error retry state, and official fallback links', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('button', { name: /Preview loading/i }));
    expect(screen.getByText(/Refreshing shelter directory status/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Preview feed error/i }));
    const alertEl = screen.getByRole('alert');
    expect(alertEl.textContent).toContain('Upstream shelter status feed unavailable');
    expect(within(alertEl).getByRole('link', { name: /SACHET/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry loading directory/i }));
    expect(screen.getByText(/Ward 4 Multipurpose Cyclone Shelter/i)).toBeTruthy();
  });

  it('supports keyboard arrow navigation across tabs and displays official sources & authority routing', () => {
    renderWorkspace();
    const dirTab = screen.getByRole('tab', { name: /Directory & Filters/i });
    dirTab.focus();
    fireEvent.keyDown(dirTab, { key: 'ArrowRight' });

    const authTab = screen.getByRole('tab', { name: /Authority & Steps/i });
    expect(authTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.change(screen.getByLabelText(/^State$/i), { target: { value: 'kerala' } });
    expect(screen.getByText(/Wayanad DEOC/i)).toBeTruthy();
    expect(screen.getByText(/Citizen step-by-step guide/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Official Sources/i }));
    expect(screen.getByText(/Archived Relief Camp Checklist Reference/i)).toBeTruthy();
    expect(screen.getByText(/Stale \(/i)).toBeTruthy();
  });

  it('validates correction draft, redacts PII live, saves locally, and allows deletion', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('tab', { name: /Correction Workflow/i }));

    fireEvent.click(screen.getByRole('button', { name: /Generate redacted local draft/i }));
    expect(screen.getByText(/Describe what is outdated or conflicting/i)).toBeTruthy();
    expect(
      screen.getByLabelText(/What is outdated, missing, or conflicting/i).getAttribute('aria-invalid'),
    ).toBe('true');

    fireEvent.change(screen.getByLabelText(/Local notice \/ memo reference/i), {
      target: { value: 'DDMA-2026-7788' },
    });
    expect(screen.getByText(/••••7788/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/What is outdated, missing, or conflicting/i), {
      target: { value: 'Notice lists old phone 9876543210 for west gate ramp repair status.' },
    });
    expect(screen.getByText(/Privacy redaction active:/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Proposed correction or verification note/i), {
      target: { value: 'Update west gate ramp status to operational per latest DDMA inspection.' },
    });
    fireEvent.click(screen.getByLabelText(/I confirm this draft contains no resident names/i));
    fireEvent.click(screen.getByRole('button', { name: /Generate redacted local draft/i }));

    expect(
      screen.getByRole('heading', { name: /Latest prepared draft \(NOT SUBMITTED\)/i }),
    ).toBeTruthy();
    expect(screen.getByText(/Saved local drafts \(1\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Delete draft/i }));
    expect(screen.getByText(/Saved local drafts \(0\)/i)).toBeTruthy();
  });
});
