// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WetlandEncroachmentRoutingGuide from './WetlandEncroachmentRoutingGuide.jsx';
import { STORAGE_KEY } from './storage.js';

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <WetlandEncroachmentRoutingGuide {...props} />
    </MemoryRouter>,
  );
}

describe('WetlandEncroachmentRoutingGuide UI & accessibility (#6482)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders single h1, non-impersonation notice, emergency callout, and routes state alerts', () => {
    renderGuide();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/Not a Government Portal/i)).toBeTruthy();
    expect(screen.getByText(/112 \(National Emergency\)/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ UT variation/i), {
      target: { value: 'UP' },
    });
    expect(screen.getByText(/Source freshness \/ availability alert for Uttar Pradesh/i)).toBeTruthy();
    expect(screen.getByText(/Stale \(>180 days\)/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Wetland legal status \/ category/i), {
      target: { value: 'forest_or_protected' },
    });
    expect(screen.getByText(/Recommended Primary Authority: State Forest & Wildlife Department/i)).toBeTruthy();
  });

  it('supports keyboard tablist navigation and Hindi language switch', () => {
    renderGuide();
    const tab1 = screen.getByRole('tab', { name: /1\. Authority Router/i });
    const tab2 = screen.getByRole('tab', { name: /2\. Boundary & Official Sources/i });
    const tab5 = screen.getByRole('tab', { name: /5\. Plain-Language Glossary/i });

    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab2, { key: 'End' });
    expect(tab5.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab5, { key: 'Home' });
    expect(tab1.getAttribute('aria-selected')).toBe('true');

    fireEvent.change(screen.getByLabelText(/Language/i), {
      target: { value: 'hi' },
    });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('आर्द्रभूमि');
  });

  it('shows empty state on unmatched source filter and recovers via reset', () => {
    renderGuide({ initialTab: 'sources' });
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'no-such-portal-xyz' },
    });
    expect(screen.getByText(/No matching source records found/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset source filters/i }));
    expect(screen.getByText(/Wetlands of India Portal/i)).toBeTruthy();
  });

  it('validates tracker input, redacts landholder/complainant data, and persists sample cases', () => {
    renderGuide({ initialTab: 'tracker' });
    expect(screen.getByText(/No local case entries saved yet/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Masked reference code/i), {
      target: { value: '1234 5678 9012' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save local tracking note/i }));
    expect(screen.getByText(/Remove sensitive details before saving/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Masked reference code/i), {
      target: { value: 'SWAK-****-305' },
    });
    fireEvent.change(screen.getByLabelText(/Short factual title/i), {
      target: { value: 'Debris dumped near culvert' },
    });
    fireEvent.change(screen.getByLabelText(/Factual progress notes/i), {
      target: { value: 'landholder: Private Owner, complainant: Test User, phone 9876543210.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save local tracking note/i }));

    expect(screen.getByText(/SWAK-\*\*\*\*-305/)).toBeTruthy();
    expect(screen.getByText(/User-entered · Not officially confirmed/i)).toBeTruthy();
    expect(screen.queryByText(/Private Owner/)).toBeNull();
    expect(screen.queryByText(/9876543210/)).toBeNull();
  });

  it('recovers cleanly from corrupt localStorage and renders error retry state', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    renderGuide();
    expect(screen.getByText(/Corrupted local tracker data cleared safely/i)).toBeTruthy();

    cleanup();
    renderGuide({ simulateLoadError: true });
    expect(screen.getByText(/Could not load wetland routing catalog/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry loading catalog/i }));
    expect(screen.getByText(/Select jurisdiction and issue type/i)).toBeTruthy();
  });
});
