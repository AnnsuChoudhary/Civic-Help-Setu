// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/public-procurement-integrity-simulator';
import { storageKey, loadCases } from './engine';
vi.mock('../../context/NetworkContext', () => ({ useNetwork: () => ({ isOnline: false }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function mount(loader) {
  if (root) act(() => root.unmount());
  const { default: Simulator } = await route[0].load();
  root = createRoot(document.body);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Simulator loader={loader} />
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
it('plays from the Learn entry to debrief with focus, progress and no storage by default', async () => {
  await mount();
  expect(content()).toContain('Offline');
  expect(document.querySelector('a').getAttribute('href')).toBe('/learn');
  click('Start tender');
  for (const [i, name] of [
    'Publish',
    'Shortlist',
    'Record the link and replace',
    'Verify',
    'Record 36',
    'Keep four',
  ].entries()) {
    expect(document.activeElement.tagName).toBe('H2');
    expect(document.querySelector('progress[aria-label]').value).toBe(i);
    expect([...document.querySelectorAll('button')].every((b) => b.textContent.trim())).toBe(true);
    click(name);
    expect(document.activeElement.textContent).toContain('Decision review');
    expect(content()).toContain('Supported by the file');
    click(i === 5 ? 'View audit' : 'Continue');
  }
  expect(document.activeElement.textContent).toBe('Audit debrief');
  expect(content()).toContain('6/6');
  click('Replay');
  expect(content()).toContain('0 of 6');
  expect(localStorage.length).toBe(0);
});
it('resumes a branched practice run at review and clears only its own file', async () => {
  await mount();
  localStorage.setItem('other', 'keep');
  click('Practice');
  click('Save on');
  click('Start tender');
  for (const name of ['Reply', 'Admit', 'Record the link but']) {
    click(name);
    if (name !== 'Record the link but') click('Continue');
  }
  await mount();
  click('Resume');
  expect(content()).toContain('Conflicted vote');
  expect(content()).not.toContain('0/1');
  click('Continue');
  click('Replace the reviewer');
  click('Continue');
  click('Approve all');
  click('Continue');
  click('Flag four');
  click('View audit');
  expect(content()).toContain('payment review');
  expect(content()).not.toContain('File score');
  click('Replay');
  click('Restart');
  click('Reset');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
});
it('shows loading, retry, empty and unavailable save states', async () => {
  await mount(() => new Promise(() => {}));
  expect(content()).toContain('Loading tender');
  const loader = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce([]);
  await mount(loader);
  expect(document.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => click('Retry'));
  expect(content()).toContain('No tenders');
  localStorage.setItem(storageKey, '{}');
  await mount(loadCases);
  expect(content()).toContain('outdated');
  expect(content()).not.toContain('Resume');
});
