// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import EwasteProducerTakebackNavigator from './EwasteProducerTakebackNavigator.jsx';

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

function findByLabel(labelRe) {
  const label = [...container.querySelectorAll('label')].find((el) => labelRe.test(el.textContent || ''));
  return label ? container.querySelector(`#${label.getAttribute('for')}`) : null;
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator {...props} />
      </MemoryRouter>,
    );
  });
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  window.localStorage.clear();
});

describe('EwasteProducerTakebackNavigator UI & accessibility', () => {
  it('renders single h1, disclaimer, audience selector, and jumps to filtered routes', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/NOT a government submission portal/i);

    await act(async () => {
      setControlValue(findByLabel(/Who is handing over e-waste/i), 'bulk_consumer');
      setControlValue(findByLabel(/State \/ Union Territory/i), 'Karnataka');
    });
    expect(container.textContent).toMatch(/EPR Portal Registration Required:\s*No/i);
    expect(container.textContent).toMatch(/Karnataka State Pollution Control Board/i);

    await act(async () => {
      findButton(/View sample routes for Bulk Consumer/i).click();
    });
    expect(container.textContent).toMatch(/Sample Authorized IT Asset Recycler/i);
  });

  it('supports keyboard navigation across accessible tabs', async () => {
    await mount();
    const firstTab = findButton(/Authority & Take-Back Guide/i);
    firstTab.focus();
    await act(async () => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });

    const secondTab = findButton(/Collection Routes/i);
    expect(secondTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(secondTab);
  });

  it('shows empty, loading, error states and stale/unavailable warnings cleanly', async () => {
    await mount({ initialTab: 'routes' });
    expect(container.textContent).toMatch(/\[STALE\]/i);
    expect(container.textContent).toMatch(/\[OFFLINE\]/i);
    expect(container.textContent).toMatch(/\[CONFLICT\]/i);

    await act(async () => {
      setControlValue(findByLabel(/Search/i), 'no-such-locality-zzz');
    });
    expect(container.textContent).toMatch(/No matching collection route entries/i);

    await act(async () => {
      findButton(/Reset filters/i).click();
    });
    expect(container.textContent).toMatch(/Sample Brand EPR Drop-Off Counter/i);

    act(() => root.unmount());
    container.remove();
    await mount({ initialTab: 'routes', initialState: 'loading' });
    expect(container.querySelector('[role="status"]').getAttribute('aria-busy')).toBe('true');

    act(() => root.unmount());
    container.remove();
    await mount({ initialTab: 'routes', initialState: 'error' });
    expect(container.querySelector('[role="alert"]')).toBeTruthy();

    await act(async () => {
      findButton(/Reload sample directory/i).click();
    });
    expect(container.textContent).toMatch(/Sample Brand EPR Drop-Off Counter/i);
  });

  it('tracks receipt checklist readiness and validates misleading-claim report drafts', async () => {
    await mount({ initialTab: 'receipt' });
    const checkbox = container.querySelector('input[type="checkbox"]');
    await act(async () => {
      checkbox.click();
    });
    expect(container.textContent).toMatch(/1\/5 required/i);

    await act(async () => {
      findButton(/Save checklist locally/i).click();
    });
    expect(container.textContent).toMatch(/Saved locally/i);

    await act(async () => {
      findButton(/Report Misleading Claim/i).click();
    });
    await act(async () => {
      findButton(/Generate & save local draft/i).click();
    });
    expect(container.textContent).toMatch(/Choose the type of misleading collection claim/i);

    await act(async () => {
      setControlValue(findByLabel(/Claim Category/i), 'fake_cpcb_badge');
      setControlValue(findByLabel(/State \/ UT/i), 'Maharashtra');
      setControlValue(findByLabel(/District \/ City/i), 'Pune');
      setControlValue(findByLabel(/Claimed Organisation/i), 'Sample Collector Flyer');
      setControlValue(
        findByLabel(/What Happened/i),
        'Claimed CPCB approval and demanded OTP: 445566 with no receipt.',
      );
    });
    expect(container.textContent).toMatch(/Privacy protection warning/i);

    await act(async () => {
      findButton(/Generate & save local draft/i).click();
    });
    expect(container.textContent).toMatch(/LOCAL DRAFT — NOT SUBMITTED TO GOVERNMENT/i);
    expect(container.textContent).not.toContain('445566');
  });

  it('switches UI language to Hindi and displays official sources and glossary', async () => {
    await mount();
    await act(async () => {
      setControlValue(findByLabel(/Language/i), 'hi');
    });
    expect(container.textContent).toMatch(/सार्वजनिक ई-कचरा उत्पादक टेक-बैक दायित्व/i);

    await act(async () => {
      findButton(/आधिकारिक स्रोत/i).click();
    });
    expect(container.textContent).toContain('https://eprewastecpcb.in/');

    await act(async () => {
      findButton(/शब्दावली/i).click();
    });
    expect(container.textContent).toContain('EPR (Extended Producer Responsibility)');
  });
});
