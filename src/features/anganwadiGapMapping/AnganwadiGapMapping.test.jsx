// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AnganwadiGapMapping from './AnganwadiGapMapping.jsx';
import { resetMemoryStoreForTests } from './storage.js';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  resetMemoryStoreForTests();
});

function renderPage(props = {}) {
  return render(
    <MemoryRouter>
      <AnganwadiGapMapping {...props} />
    </MemoryRouter>,
  );
}

describe('AnganwadiGapMapping UI & accessibility', () => {
  it('renders single h1, non-government scope notice, official links, and freshness metadata', () => {
    renderPage();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toContain(
      'Anganwadi Infrastructure & Nutrition Service Gap Mapping',
    );
    expect(screen.getByRole('note').textContent).toContain(
      'not a government service',
    );
    expect(screen.getAllByText(/Rule version:/i).length).toBeGreaterThanOrEqual(4);
    const links = screen.getAllByRole('link');
    const externalLinks = links.filter((l) =>
      l.getAttribute('href')?.startsWith('https://'),
    );
    expect(externalLinks.length).toBeGreaterThanOrEqual(3);
    for (const link of externalLinks) {
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('target')).toBe('_blank');
    }
  });

  it('supports keyboard arrow navigation across WAI-ARIA tabs', () => {
    renderPage();
    const firstTab = screen.getByRole('tab', { name: /1\. Authority Mapper/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    const secondTab = screen.getByRole('tab', { name: /2\. Evidence & Stages/i });
    expect(secondTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(secondTab);

    fireEvent.keyDown(secondTab, { key: 'End' });
    const lastTab = screen.getByRole('tab', { name: /5\. Safe Escalation/i });
    expect(lastTab.getAttribute('aria-selected')).toBe('true');
  });

  it('updates authority chain and shows outdated/conflicting notices when jurisdiction changes', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'DL' },
    });
    fireEvent.change(screen.getByLabelText(/Local body type/i), {
      target: { value: 'urban_local_body' },
    });
    expect(
      screen.getByText(/Urban Local Body \(ULB\) Water Supply/i),
    ).toBeTruthy();
    expect(screen.getAllByText(/Outdated — re-verify/i).length).toBeGreaterThan(0);

    fireEvent.click(
      screen.getByLabelText(/immediate safety\/medical danger/i),
    );
    expect(screen.getByRole('alert').textContent).toContain(
      'NOT an emergency dispatch system',
    );
  });

  it('validates notebook form, shows empty state, loads samples, and auto-redacts PII on save', () => {
    renderPage({ initialTab: 'register' });
    expect(
      screen.getByText(/No gaps mapped in your local notebook yet/i),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Add to local notebook/i }));
    expect(
      screen.getByText(/at least 4 characters/i),
    ).toBeTruthy();
    expect(
      screen.getByText(/exclude children’s faces/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Short gap title/i), {
      target: { value: 'Broken roof sheet near veranda' },
    });
    fireEvent.change(screen.getByLabelText(/Public AWC code/i), {
      target: { value: 'AWC-204' },
    });
    fireEvent.change(screen.getByLabelText(/Notes \(auto-redacts/i), {
      target: { value: 'Phone 9876543210 reported leak during rain' },
    });
    fireEvent.click(screen.getByLabelText(/I confirm this entry contains NO/i));
    fireEvent.click(screen.getByRole('button', { name: /Add to local notebook/i }));

    expect(screen.getByText('Broken roof sheet near veranda')).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-PHONE\]/)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
  });

  it('supports loading samples, deleting entries, and filtering sources with correction drafts', () => {
    renderPage({ initialTab: 'register' });
    fireEvent.click(
      screen.getByRole('button', { name: /Load illustrative samples/i }),
    );
    expect(
      screen.getAllByText(/Non-functional drinking water tap/i).length,
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /4\. Sources & Corrections/i }));
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzzz-no-such-source' },
    });
    expect(screen.getByText(/No sources match your filters/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.change(screen.getByLabelText(/What should be corrected/i), {
      target: { value: 'Updated URL notice verified for state portal' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Create Correction Draft/i }),
    );
    expect(screen.getByText(/Saved Local Correction Drafts \(1\)/i)).toBeTruthy();
  });

  it('renders loading, error with retry, offline banner, and Hindi language toggle', () => {
    const loadingView = renderPage({ initialLoadState: 'loading' });
    expect(
      screen
        .getAllByRole('status')
        .some((el) => el.textContent.includes('Loading gap-mapping guide')),
    ).toBe(true);
    loadingView.unmount();

    const errorView = renderPage({ simulateLoadError: true });
    expect(screen.getByRole('alert').textContent).toContain('AGM-LOAD-01');
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(
      screen.getByRole('tab', { name: /1\. Authority Mapper/i }),
    ).toBeTruthy();
    errorView.unmount();

    renderPage({ simulateOffline: true, initialLanguage: 'hi' });
    expect(screen.getByText(/आप ऑफ़लाइन हैं/)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'आंगनवाड़ी अवसंरचना एवं पोषण सेवा अंतर मानचित्रण',
    );
  });
});
