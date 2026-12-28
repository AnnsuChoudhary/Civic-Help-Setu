// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import PlasticWasteEprGuide from './PlasticWasteEprGuide.jsx';
import { clearDraft } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

function setControlValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

function findButton(nameRe) {
  return [...container.querySelectorAll('button')].find((btn) =>
    nameRe.test((btn.textContent || btn.getAttribute('aria-label') || '').trim()),
  );
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <PlasticWasteEprGuide {...props} />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  clearDraft();
});

afterEach(() => {
  if (root) {
    act(() => root.unmount());
  }
  if (container) container.remove();
  root = null;
  container = null;
});

describe('PlasticWasteEprGuide component', () => {
  it('renders accessible header, single h1, compliance disclaimer, and sample badge', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toContain('Does not certify legal compliance');
    expect(container.textContent).toContain('illustrative_demo');
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(5);
  });

  it('supports filtering sample records and shows empty state with reset action', async () => {
    await mount();
    const searchInput = container.querySelector('#epr-search');
    await act(async () => {
      setControlValue(searchInput, 'zzznomatch999');
    });
    expect(container.textContent).toContain('No matching sample records');

    const resetBtn = findButton(/Reset filters/i);
    await act(async () => {
      resetBtn.click();
    });
    expect(container.textContent).toContain('Showing 7 of 7 sample records');
  });

  it('displays loading and error states cleanly and allows retry', async () => {
    await mount({ initialLoadState: 'loading' });
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    act(() => root.unmount());
    container.remove();

    await mount({ initialLoadState: 'error' });
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.textContent).toContain('EPR_SAMPLE_UNAVAILABLE');

    const retryBtn = findButton(/Retry/i);
    await act(async () => {
      retryBtn.click();
    });
    expect(container.textContent).toContain('Sample Deccan PackCo');
  });

  it('handles offline simulation mode and switches language to Hindi', async () => {
    await mount();
    await act(async () => {
      findButton(/Simulate offline/i).click();
    });
    expect(container.textContent).toContain('Offline mode active');
    expect(container.textContent).toContain('Offline notice');

    await act(async () => {
      findButton(/हिन्दी/i).click();
    });
    expect(container.querySelector('h1').textContent).toContain('EPR');
    expect(container.textContent).toContain('अनुपालन प्रमाणित नहीं करता');
  });

  it('switches to Role Pathways tab, validates required fields, and auto-redacts sensitive notes', async () => {
    await mount();
    await act(async () => {
      findButton(/Role Pathways & Draft/i).click();
    });

    // Switch role button to PWP
    await act(async () => {
      findButton(/Plastic Waste Processor \(PWP\)/i).click();
    });
    expect(container.textContent).toContain('Consent to Establish / Operate (CTE/CTO)');

    // Try generating empty note -> triggers validation alerts
    await act(async () => {
      findButton(/Generate redacted note/i).click();
    });
    expect(container.querySelectorAll('[role="alert"]').length).toBeGreaterThanOrEqual(1);

    // Fill valid draft with sensitive values
    await act(async () => {
      setControlValue(container.querySelector('#epr-draft-ref'), 'EPR-MH-2026-55555');
      setControlValue(
        container.querySelector('#epr-draft-note'),
        'Observed missing period; GSTIN 27ABCDE1234F1Z5 and phone 9876543210 removed.',
      );
      container.querySelector('#epr-draft-privacy-ack').click();
    });
    await act(async () => {
      findButton(/Generate redacted note/i).click();
    });

    const preview = container.querySelector('.epr-note-preview');
    expect(preview).not.toBeNull();
    expect(preview.textContent).toContain('[REDACTED_EPR_REF]');
    expect(preview.textContent).toContain('[REDACTED_GSTIN]');
    expect(preview.textContent).toContain('[REDACTED_PHONE]');
    expect(preview.textContent).not.toContain('27ABCDE1234F1Z5');
    expect(preview.textContent).not.toContain('9876543210');

    // Save locally and clear draft
    await act(async () => {
      findButton(/Save locally/i).click();
    });
    expect(container.textContent).toContain('Saved locally in browser');

    await act(async () => {
      findButton(/Clear draft/i).click();
    });
    expect(container.textContent).toContain('Local verification note cleared');
  });

  it('renders Rules, Official Sources (including superseded legacy URL), and Glossary tabs', async () => {
    await mount();
    await act(async () => {
      findButton(/Rules & Jurisdictions/i).click();
    });
    expect(container.textContent).toContain('PWM Amendment Rules, 2025');

    await act(async () => {
      findButton(/Official Sources/i).click();
    });
    expect(container.textContent).toContain('https://epr.cpcb.gov.in/');
    expect(container.textContent).toContain('Superseded version');

    await act(async () => {
      findButton(/Plain-Language Glossary/i).click();
    });
    expect(container.textContent).toContain('Extended Producer Responsibility');
    expect(container.textContent).toContain('Environmental Compensation');
  });
});
