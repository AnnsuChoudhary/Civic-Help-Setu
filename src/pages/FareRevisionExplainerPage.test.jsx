import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import FareRevisionExplainerPage from './FareRevisionExplainerPage';
import {
  FARE_REVISION_DUPLICATE_FIXTURES,
  FARE_REVISION_RECORDS,
} from '../data/fareRevisionRecords';

function mockBrowserGlobals(lang = 'en') {
  const store = new Map([['civicbridge_lang', lang]]);
  vi.stubGlobal('localStorage', {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  });
}

function renderPage(props = {}, lang = 'en') {
  mockBrowserGlobals(lang);
  return renderToStaticMarkup(
    <MemoryRouter>
      <NetworkProvider>
        <LanguageProvider>
          <FareRevisionExplainerPage
            nowMs={Date.parse('2026-12-19T00:00:00.000Z')}
            {...props}
          />
        </LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

describe('FareRevisionExplainerPage (#3824)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders accessible stepper, official provenance, fare comparison, supersession timeline, and checklist controls', () => {
    const html = renderPage();
    expect(html).toContain('<h1');
    expect(html).toContain('aria-label="Fare revision journey steps"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Non-Determination Guarantee');
    expect(html).toContain('Official vs. Unverified Separation');
    expect(html).toContain('DMRC/OP-TRF/2026/14-REV');
    expect(html).toContain('Effective Date &amp; Supersession History');
    expect(html).toContain('Extracted Notice Clauses &amp; Human Review Status');
    expect(html).toContain('Contextual Plain-Language Glossary');
    expect(html).toContain('Allow Local Saving');
    expect(html).toContain('Print Case Summary');
    expect(html).toContain('Submit for Human Review');
  });

  it('renders deduplication count, stale/conflicting/unverified warnings, and offline banner', () => {
    const html = renderPage({
      initialRecords: FARE_REVISION_DUPLICATE_FIXTURES,
      isOnlineOverride: false,
    });
    expect(html).toContain('1 duplicate record(s) filtered');
    expect(html).toContain('You are offline');
    expect(html).toContain('Not inferred');

    const conflictHtml = renderPage({
      initialRecords: [FARE_REVISION_RECORDS.find((r) => r.id === 'maharashtra-best-mumbai-zone-conflict')],
    });
    expect(conflictHtml).toContain('CONFLICTING NOTICES · HUMAN REVIEW REQUIRED');
    expect(conflictHtml).toContain('Conflicting circular — delta withheld pending human review');

    const staleHtml = renderPage({
      initialRecords: [FARE_REVISION_RECORDS.find((r) => r.id === 'tamil-nadu-mtc-chennai-stale')],
    });
    expect(staleHtml).toContain('STALE (&gt;180 DAYS)');

    const unverifiedHtml = renderPage({
      initialRecords: [FARE_REVISION_RECORDS.find((r) => r.id === 'uttar-pradesh-lucknow-metro-unverified')],
    });
    expect(unverifiedHtml).toContain('UNVERIFIED · OFFICIAL RULES UNAVAILABLE');
    expect(unverifiedHtml).toContain('Unavailable');
  });

  it('renders empty/failed lookup state safely without inventing rules', () => {
    const emptyHtml = renderPage({ initialRecords: [] });
    expect(emptyHtml).toContain('No verified fare revision record found for this selection');
    expect(emptyHtml).toContain('Reset filters');

    const failedHtml = renderPage({ initialRecords: null });
    expect(failedHtml).toContain('Fare revision records could not be loaded.');
  });

  it('renders multilingual Hindi labels and transparent English fallback notice', () => {
    const hiHtml = renderPage({}, 'hi');
    expect(hiHtml).toContain('सार्वजनिक परिवहन किराया संशोधन और यात्री पात्रता मार्गदर्शिका');
    expect(hiHtml).toContain('चयनित भाषा में सत्यापित अनुवाद उपलब्ध न होने के कारण');
  });
});
