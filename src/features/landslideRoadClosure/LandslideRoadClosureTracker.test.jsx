// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import LandslideRoadClosureTracker from './LandslideRoadClosureTracker.jsx';
import { clearTrackerState } from './storage.js';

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

function findByLabel(labelText) {
  const labels = [...container.querySelectorAll('label')];
  const match = labels.find((l) => labelText.test((l.textContent || '').trim()));
  if (!match) return null;
  const forId = match.getAttribute('for');
  if (forId) return container.querySelector(`#${forId}`);
  return match.querySelector('input, select, textarea');
}

function findButton(nameRe) {
  return [...container.querySelectorAll('button')].find((b) =>
    nameRe.test((b.textContent || b.getAttribute('aria-label') || '').trim()),
  );
}

function findTab(nameRe) {
  return [...container.querySelectorAll('[role="tab"]')].find((t) =>
    nameRe.test((t.textContent || '').trim()),
  );
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <LandslideRoadClosureTracker {...props} />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  clearTrackerState('default');
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  clearTrackerState('default');
});

describe('LandslideRoadClosureTracker UI & accessibility', () => {
  it('renders disclaimers, blocks stale alternate routes, and shows fresh advisory', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/Landslide-Prone Road Closure Notice/i);
    expect(container.textContent).toMatch(/No Live Feed Connected/i);
    expect(container.textContent).toMatch(/Alternate route blocked:/i);
    expect(container.textContent).toMatch(/Official Alternate Route Advisory \(Verify On-Site\)/i);
  });

  it('filters notices and displays EmptyState with reset recovery', async () => {
    await mount();
    const searchInput = findByLabel(/Search corridor, code, or authority/i);
    await act(async () => {
      setControlValue(searchInput, 'zzzz-no-such-road');
    });
    expect(container.textContent).toMatch(/No closure notices match your filters/i);

    await act(async () => {
      findButton(/Reset filters/i).click();
    });
    expect(container.textContent).toMatch(/DEMO-UK-CHM-2026-014/i);
  });

  it('supports keyboard ArrowRight tab switching and immutable history review guard', async () => {
    await mount();
    const firstTab = findTab(/Notices & Safe Routes/i);
    await act(async () => {
      firstTab.focus();
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const authorityTab = findTab(/Authority & Checklist/i);
    expect(authorityTab.getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      authorityTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const historyTab = findTab(/Notice History/i);
    expect(historyTab.getAttribute('aria-selected')).toBe('true');

    // Citizen cannot append official update
    const summaryInput = findByLabel(/Verification Summary/i);
    await act(async () => {
      setControlValue(summaryInput, 'Attempted unauthorized citizen status update.');
      findButton(/Append New Version/i).click();
    });
    expect(container.querySelector('[role="alert"]').textContent).toMatch(/Only verified reviewers/i);

    // Reviewer can append update and preserve history
    const roleSelect = findByLabel(/View role:/i);
    await act(async () => {
      setControlValue(roleSelect, 'reviewer');
    });
    await act(async () => {
      findButton(/Append New Version/i).click();
    });
    expect(container.textContent).toMatch(/Appended v4/i);
  });

  it('validates and redacts citizen local reference notes without claiming submission', async () => {
    await mount();
    await act(async () => {
      findTab(/Authority & Checklist/i).click();
    });

    await act(async () => {
      findButton(/Save Local Note/i).click();
    });
    expect(container.querySelector('[role="alert"]').textContent).toMatch(
      /Enter a road or corridor label/i,
    );

    await act(async () => {
      setControlValue(findByLabel(/Road \/ Corridor Label/i), 'Sample Ghat Km 6 turn');
      setControlValue(findByLabel(/Personal Observation Note/i), 'Call 9876543210 for details');
    });
    await act(async () => {
      findButton(/Save Local Note/i).click();
    });

    expect(container.textContent).toMatch(/automatically redacted/i);
    expect(container.textContent).toMatch(/Local unverified note/i);
    expect(container.textContent).not.toContain('9876543210');
  });

  it('renders loading and error/retry states cleanly', async () => {
    await mount({ initialLoadState: 'loading' });
    expect(container.textContent).toMatch(/Loading closure notices/i);
    act(() => root.unmount());
    container.remove();
    root = null;
    container = null;

    await mount({ initialLoadState: 'error' });
    expect(container.querySelector('[role="alert"]').textContent).toMatch(
      /Unable to refresh upstream notice feed/i,
    );
    await act(async () => {
      findButton(/Retry/i).click();
    });
    expect(container.querySelector('[role="tablist"]')).not.toBeNull();
  });
});
