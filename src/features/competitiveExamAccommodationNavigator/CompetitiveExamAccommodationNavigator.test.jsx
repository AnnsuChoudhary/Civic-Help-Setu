// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CompetitiveExamAccommodationNavigator from './CompetitiveExamAccommodationNavigator.jsx';
import { clearTrackerState } from './storage.js';

afterEach(() => {
  cleanup();
  clearTrackerState();
});

function mount(props = {}) {
  return render(
    <MemoryRouter>
      <CompetitiveExamAccommodationNavigator {...props} />
    </MemoryRouter>,
  );
}

describe('CompetitiveExamAccommodationNavigator UI (#6939)', () => {
  it('supports keyboard tablist navigation and language switching', () => {
    mount();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const firstTab = screen.getByRole('tab', { name: /1\. Pathway Finder/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: /2\. Documents & Stages/i }).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');

    fireEvent.keyDown(
      screen.getByRole('tab', { name: /2\. Documents & Stages/i }),
      { key: 'End' },
    );
    expect(
      screen.getByRole('tab', { name: /5\. Escalation & Glossary/i }).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(
      screen.getByRole('heading', { level: 1 }).textContent,
    ).toContain('प्रतियोगी परीक्षा सुविधा');
  });

  it('updates warnings when switching across jurisdictions and pathways', () => {
    mount();
    fireEvent.change(screen.getByLabelText('State'), {
      target: { value: 'KA' },
    });
    expect(screen.getAllByText(/Incomplete/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByLabelText('Examination family'), {
      target: { value: 'central_entrance' },
    });
    expect(screen.getAllByText(/Conflicting/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(
      screen.getByLabelText('Disability certification pathway'),
      { target: { value: 'temporary_or_unsure' } },
    );
    expect(
      screen.getByText(/Temporary injury or short-term medical/i),
    ).toBeTruthy();
  });

  it('filters official sources and renders empty state with reset action', () => {
    mount({ initialTab: 'sources' });
    const search = screen.getByLabelText('Search authority or state');
    fireEvent.change(search, { target: { value: 'does-not-exist-999' } });
    expect(screen.getByText('No matching official sources')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText(/Showing \d+ of \d+ sources/i)).toBeTruthy();
  });

  it('validates, redacts, tracks, and clears local reminders plus builds redacted correction draft', () => {
    mount({ initialTab: 'tracker' });
    expect(screen.getByText('No preparation items saved yet')).toBeTruthy();

    // Validation error on raw phone in masked ref
    fireEvent.change(screen.getByLabelText('Masked label (required)'), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save local reminder' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Remove personal identifiers',
    );

    // Valid masked ref with sensitive note auto-redacted
    fireEvent.change(screen.getByLabelText('Masked label (required)'), {
      target: { value: 'UPSC-MH-26-XX' },
    });
    fireEvent.change(
      screen.getByLabelText(/Privacy-safe notes/i),
      { target: { value: 'Email me@example.com for scribe check' } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save local reminder' }));
    expect(screen.getByText(/automatic privacy redaction applied/i)).toBeTruthy();
    expect(screen.getByText('UPSC-MH-26-XX')).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-EMAIL\]/)).toBeTruthy();

    // Correction draft
    fireEvent.change(screen.getByLabelText('Factual correction summary'), {
      target: { value: 'Circular updated; candidate: John Doe phone 9876543210.' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Prepare redacted correction draft' }),
    );
    expect(screen.getByText(/transmitted: false/i)).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-NAME\]/)).toBeTruthy();

    // Clear all
    fireEvent.click(screen.getByRole('button', { name: 'Clear local tracker' }));
    expect(screen.getByText('No preparation items saved yet')).toBeTruthy();
  });

  it('handles loading, error retry, and offline states cleanly', () => {
    const { unmount } = mount({ initialLoadState: 'loading' });
    expect(
      screen.getByText('Loading accommodation navigator'),
    ).toBeTruthy();
    unmount();

    const errView = mount({ simulateLoadError: true, simulateOffline: true });
    expect(screen.getByText('You are currently offline')).toBeTruthy();
    expect(screen.getByText('Could not load accommodation catalog')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading navigator' }),
    );
    expect(
      screen.getByRole('heading', {
        name: 'Guided Jurisdiction & Authority Finder',
      }),
    ).toBeTruthy();
    errView.unmount();
  });
});
