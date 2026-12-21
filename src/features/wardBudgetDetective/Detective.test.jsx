// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/ward-budget-detective';
import { storageKey, loadCases } from './engine';
vi.mock('../../context/NetworkContext', () => ({ useNetwork: () => ({ isOnline: false }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function mount(loader) {
  if (root) act(() => root.unmount());
  const { default: Detective } = await route[0].load();
  root = createRoot(document.body);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Detective loader={loader} />
      </MemoryRouter>,
    ),
  );
  await act(async () => {
    await vi.dynamicImportSettled();
  });
}
afterEach(() => {
  act(() => root.unmount());
  root = null;
  localStorage.clear();
});
const content = () => document.body.textContent;
function click(name) {
  const el = [...document.querySelectorAll('button,label')].find((e) =>
    e.textContent.trim().startsWith(name),
  );
  expect(el, name).toBeTruthy();
  act(() => el.click());
}
it('shows loading, retry, empty and unavailable save states', async () => {
  await mount(() => new Promise(() => {}));
  expect(content()).toContain('Loading case');
  const loader = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce([]);
  await mount(loader);
  expect(document.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => click('Retry'));
  expect(content()).toContain('No cases');
  localStorage.setItem(storageKey, '{}');
  await mount(loadCases);
  expect(content()).toContain('outdated');
  expect(content()).not.toContain('Resume');
});
it.each([
  ['FP-14', '₹96,000', '₹12,000 above', 'signed variation'],
  ['PL-08', '₹1,56,000', '₹14,000 below', 'final measurement'],
])(
  'plays %s with named chart rows, progress and focus',
  async (ref, order, difference, attachment) => {
    await mount();
    expect(content()).toContain('Offline');
    expect(document.querySelector('a').getAttribute('href')).toBe('/learn');
    expect(document.querySelectorAll('aside a')).toHaveLength(2);
    click('Start ' + ref);
    for (const [i, name] of [
      order,
      difference,
      attachment,
      'Please provide',
      'Check the municipal',
    ].entries()) {
      expect(document.activeElement.tagName).toBe('H2');
      expect(document.querySelector('progress[aria-label]').value).toBe(i);
      expect(document.querySelector('caption').textContent).toContain(ref);
      expect(document.querySelectorAll('th[scope=row]')).toHaveLength(4);
      expect(
        [...document.querySelectorAll('td')].every((cell) => cell.textContent.includes('₹')),
      ).toBe(true);
      expect(document.querySelectorAll('.wbd-bar[aria-hidden=true]')).toHaveLength(4);
      click(name);
      expect(document.activeElement.textContent).toContain('Decision review');
      expect(content()).toContain('Supported by the records');
      click(i === 4 ? 'View debrief' : 'Continue');
    }
    expect(document.activeElement.textContent).toBe('Case debrief');
    expect(content()).toContain('5/5');
    expect(document.querySelector('blockquote').textContent).toContain(ref);
    click('Replay');
    expect(content()).toContain('0 of 5');
    expect(localStorage.length).toBe(0);
  },
);
it('resumes a practice investigation on the correction branch and clears only this save', async () => {
  await mount();
  localStorage.setItem('other', 'keep');
  click('Practice');
  click('Save on');
  click('Start FP');
  click('₹1,25,000');
  click('Continue');
  click('₹17,000 below');
  await mount();
  click('Resume');
  expect(content()).toContain('Wrong baseline');
  expect(content()).not.toContain('0/1');
  click('Continue');
  click('W3 and');
  click('Continue');
  click('Please provide');
  click('Continue');
  click('Check the municipal');
  click('View debrief');
  expect(content()).not.toContain('Learning score');
  click('Replay');
  click('Restart');
  click('Reset');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
});
