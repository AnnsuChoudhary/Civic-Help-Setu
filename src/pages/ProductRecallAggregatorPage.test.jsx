// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import ProductRecallAggregatorPage from './ProductRecallAggregatorPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;
const NOW_DEC_2026 = Date.parse('2026-12-22T00:00:00Z');

function mount(ui, initialUrl = '/product-recalls') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialUrl]}>
        <LanguageProvider>{ui}</LanguageProvider>
      </MemoryRouter>
    );
  });
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor.set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

function buttonByText(text) {
  return [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  if (root) act(() => root.unmount());
  host?.remove();
  vi.restoreAllMocks();
});

describe('ProductRecallAggregatorPage (#3823)', () => {
  it('renders safety boundary, data separation, step-by-step journey, and dated official cards', () => {
    mount(<ProductRecallAggregatorPage nowMs={NOW_DEC_2026} />);

    expect(host.querySelector('h1').textContent).toContain('Consumer Product Recall');
    expect(host.textContent).toContain('Not Legal Advice or Compensation Ruling');
    expect(host.textContent).toContain('Official Records vs. User Observations');
    expect(host.textContent).toContain('Step-by-Step Safety & Action Journey');
    expect(host.textContent).toContain('IKEA VARMFRONT E2038');
    expect(host.textContent).toContain('BIS licence 9512428117');
    expect(host.textContent).not.toContain('SurakshaChef');
    expect(host.querySelector('a[href*="issues/new"]').href).toContain('ikea-varmfront-e2038');
    expect(host.textContent).toContain('frbo@bis.gov.in');
    expect(host.textContent).toContain('free battery replacement');
  });

  it('flags notices more than 180 days past review', () => {
    mount(<ProductRecallAggregatorPage nowMs={Date.parse('2027-12-22')} />);
    expect(host.textContent).toContain('Verification > 180 days old');
  });

  it('filters by jurisdiction, brand and category and compares paired codes', () => {
    mount(<ProductRecallAggregatorPage nowMs={NOW_DEC_2026} />);
    const cards = host.querySelector('.recall-cards');
    expect(cards.textContent).toContain('Thyronorm');
    act(() => setInputValue(host.querySelector('#recall-state-select'), 'Maharashtra'));
    expect(cards.textContent).not.toContain('Thyronorm');
    act(() => buttonByText('Reset filters').click());
    expect(cards.textContent).toContain('Thyronorm');
    act(() => setInputValue(host.querySelector('#recall-category-select'), 'electronics_chargers'));
    expect(cards.textContent).not.toContain('Thyronorm');
    act(() => setInputValue(host.querySelector('#recall-brand-select'), 'IKEA'));
    expect(cards.querySelectorAll('article')).toHaveLength(2);
    const modelInput = host.querySelector('#recall-model-input');
    const batchInput = host.querySelector('#recall-batch-input');
    act(() => setInputValue(modelInput, 'E2037'));
    act(() => setInputValue(batchInput, '2322'));
    act(() => buttonByText('Check selected or all notices').click());

    expect(host.textContent).toContain('Selected notice (IKEA VARMFRONT E2037): exact_match');
    act(() => setInputValue(modelInput, 'E20'));
    expect(host.textContent).not.toContain('exact_match');
    act(() => buttonByText('Check selected or all notices').click());
    expect(host.textContent).not.toContain('exact_match');
  });

  it('toggles glossary, plain-language mode, low-bandwidth mode, and multilingual labels', () => {
    mount(<ProductRecallAggregatorPage nowMs={NOW_DEC_2026} />);

    act(() => buttonByText('Contextual Safety Glossary').click());
    expect(host.textContent).toContain('Batch / Lot Number');
    expect(host.textContent).toContain('Superseded Notice');

    act(() => buttonByText('Plain-language mode').click());
    expect(host.textContent).toContain('1. Pick your State / UT and product type');

    act(() => buttonByText('Low-bandwidth compact mode').click());
    expect(host.querySelector('[data-low-bandwidth="true"]')).not.toBeNull();

    const langSelect = host.querySelector('#recall-locale-select');
    act(() => setInputValue(langSelect, 'hi'));
    expect(host.querySelector('h1').textContent).toContain('उपभोक्ता उत्पाद रिकॉल');
  });

  it('saves private checklist/notes, blocks credentials, prints case summary, and separates user observations & human review', () => {
    const printSpy = vi.fn();
    vi.stubGlobal('open', vi.fn(() => ({ document: { title: '', body: { style: {}, textContent: '' } }, print: printSpy })));

    mount(<ProductRecallAggregatorPage nowMs={NOW_DEC_2026} />);

    // Attempt credential leak in private note
    const noteArea = host.querySelector('#recall-private-note');
    act(() => setInputValue(noteArea, 'password=mysecret123'));
    act(() => buttonByText('Save Local Note').click());
    expect(host.querySelector('[role="alert"]').textContent).toContain('Cannot save note');

    // Valid private note + checklist
    act(() => setInputValue(noteArea, 'Checked 2322 on power bank.'));
    act(() => buttonByText('Save Local Note').click());
    expect(host.textContent).toContain('saved locally on this device only');

    // Printable case summary
    act(() => buttonByText('Print Case Summary').click());
    expect(host.querySelector('.recall-printable-preview').textContent).toContain(
      'SECTION 1: OFFICIAL / DATED PUBLIC RECORD'
    );
    expect(printSpy).toHaveBeenCalled();

    // Submit separated unverified user observation
    act(() => setInputValue(host.querySelector('#obs-product-hint'), 'E2037 batch 2322'));
    act(() => setInputValue(host.querySelector('#obs-location'), 'Pune market'));
    act(() => setInputValue(host.querySelector('#obs-note'), 'Observed sealed box on clearance rack.'));
    act(() => buttonByText('Submit Unverified Observation').click());
    expect(host.textContent).toContain('Unverified User Observation');

    // Human review decision updates audit history
    act(() => setInputValue(host.querySelector('#rev-summary-input'), 'Please verify the listed week codes.'));
    act(() => buttonByText('Queue for Human Review').click());
    const firstRationale = host.querySelector('input[id^="rev-rationale-"]');
    act(() => setInputValue(firstRationale, 'Checked the manufacturer bulletin.'));
    act(() => buttonByText('Approve Review').click());
    expect(host.textContent).toContain('decision:approved');
  });

  it('handles loading, failed lookup retry recovery, and offline notice', async () => {
    let rejectLookup;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectLookup = reject;
          })
      )
      .mockResolvedValueOnce([]);

    mount(<ProductRecallAggregatorPage loadRecords={loader} initialOffline nowMs={NOW_DEC_2026} />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).toContain('Offline mode active');

    await act(async () => {
      rejectLookup(new Error('Portal timeout 504'));
    });

    expect(host.querySelector('[role="alert"]').textContent).toContain('Portal timeout 504');
    await act(async () => {
      buttonByText('Retry lookup').click();
      await Promise.resolve();
    });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('No official recall notices match your current filters.');
  });
});
