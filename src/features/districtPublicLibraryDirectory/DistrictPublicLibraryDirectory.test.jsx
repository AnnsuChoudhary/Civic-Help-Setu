// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DistrictPublicLibraryDirectory from './DistrictPublicLibraryDirectory.jsx';

afterEach(() => {
  cleanup();
});

function renderDirectory(props = {}) {
  return render(
    <MemoryRouter>
      <DistrictPublicLibraryDirectory {...props} />
    </MemoryRouter>,
  );
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('DistrictPublicLibraryDirectory UI & Accessibility', () => {
  it('renders a single h1, non-submission notice, privacy pledge, and library provenance details', () => {
    renderDirectory();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/does NOT submit membership applications/i)).toBeTruthy();
    expect(screen.getByText(/Privacy-first:/i)).toBeTruthy();
    expect(screen.getByText(/Official Source URL/i)).toBeTruthy();
    expect(screen.getByText(/Last Verified Date/i)).toBeTruthy();

    const externalLinks = document.querySelectorAll('a[target="_blank"]');
    expect(externalLinks.length).toBeGreaterThan(0);
    externalLinks.forEach((link) => {
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    });
  });

  it('shows empty state with reset action when filters match no libraries', () => {
    renderDirectory();
    fireEvent.change(screen.getByLabelText(/Search library/i), {
      target: { value: 'no-such-library-exists-xyz' },
    });

    expect(screen.getByText(/No matching public libraries found/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset All Filters/i }));
    expect(screen.getByRole('heading', { level: 2, name: /Delhi Public Library - Central Library/i })).toBeTruthy();
  });

  it('renders loading and error states with retry callback', () => {
    const onRetryLoad = vi.fn();
    const { rerender } = renderDirectory({ initialLoading: true });
    expect(screen.getByText(/Loading library directory/i)).toBeTruthy();

    rerender(
      <MemoryRouter>
        <DistrictPublicLibraryDirectory initialError="Upstream catalog offline" onRetryLoad={onRetryLoad} />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Unable to load library directory/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry Loading Directory/i }));
    expect(onRetryLoad).toHaveBeenCalledTimes(1);
  });

  it('displays stale and unavailable warnings cleanly', () => {
    renderDirectory();
    fireEvent.change(screen.getByLabelText(/Source Verification Status/i), {
      target: { value: 'unavailable' },
    });
    expect(screen.getAllByText(/Source Unavailable/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/No reachable official source URL is recorded/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Source Verification Status/i), {
      target: { value: 'stale_or_overdue' },
    });
    expect(screen.getAllByText(/Audit Overdue/i).length).toBeGreaterThanOrEqual(1);
  });

  it('supports keyboard tab switching and renders State & Dept rules and Source Audit tables', () => {
    renderDirectory();
    const directoryTab = screen.getByRole('tab', { name: /Directory & Details/i });
    directoryTab.focus();
    fireEvent.keyDown(directoryTab, { key: 'ArrowRight' });

    const deptTab = screen.getByRole('tab', { name: /State & Dept Rules/i });
    expect(deptTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/State, District & Department Variations/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Official Sources & Audit/i }));
    expect(screen.getByText(/Raja Rammohun Roy Library Foundation/i)).toBeTruthy();
  });

  it('validates feedback form, redacts sensitive values, saves draft with consent, edits, and wipes', () => {
    const storage = makeMemoryStorage();
    renderDirectory({ storage });

    fireEvent.click(screen.getByRole('tab', { name: /Accessibility & Feedback/i }));

    // Empty submit triggers focusable alert summary
    fireEvent.click(screen.getByRole('button', { name: /Prepare Redacted Feedback Slip/i }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Specify the affected area/i)).toBeTruthy();

    // Enable consent
    fireEvent.click(screen.getByLabelText(/Save redacted feedback drafts locally/i));

    fireEvent.change(screen.getByLabelText(/Affected Area/i), {
      target: { value: 'Main entrance ramp' },
    });
    fireEvent.change(screen.getByLabelText(/Plain-language description/i), {
      target: { value: 'Wheelchair ramp blocked by railing near gate. Call 9876543210 for proof.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prepare Redacted Feedback Slip/i }));

    expect(screen.getByText(/Generated Plain-Text Feedback Slip/i)).toBeTruthy();
    expect(screen.getByText(/automatically redacted/i)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.getByText(/Saved Local Drafts \(1\)/i)).toBeTruthy();

    // Edit & wipe
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: /Update Local Feedback Draft/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Wipe All Local Drafts/i }));
    expect(screen.getByText(/Saved Local Drafts \(0\)/i)).toBeTruthy();
  });
});
