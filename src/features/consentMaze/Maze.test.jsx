// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/digital-consent-maze';
import { storageKey, loadCases } from './engine';
vi.mock('../../context/NetworkContext', () => ({ useNetwork: () => ({ isOnline: false }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function mount(loader) {
  if (root) act(() => root.unmount());
  const { default: Maze } = await route[0].load();
  root = createRoot(document.body);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Maze loader={loader} />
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
  click('Start maze');
  for (const [i, name] of [
    'Pick Lake',
    'Send L4',
    'Enable only',
    'Ignore the link',
    'Turn off reminders',
    'Leave location',
  ].entries()) {
    expect(document.activeElement.tagName).toBe('H2');
    expect(document.querySelector('progress[aria-label]').value).toBe(i);
    expect([...document.querySelectorAll('button')].every((b) => b.textContent.trim())).toBe(true);
    click(name);
    expect(document.activeElement.textContent).toContain('Decision review');
    expect(content()).toContain('Preferred choice');
    click(i === 5 ? 'View debrief' : 'Continue');
  }
  expect(document.activeElement.textContent).toBe('Maze debrief');
  expect(content()).toContain('6/6');
  click('Replay');
  expect(content()).toContain('0 of 6');
  expect(localStorage.length).toBe(0);
});
it('resumes a branched practice run at review and clears only its own file', async () => {
  await mount();
  localStorage.setItem('other', 'keep');
  click('Practice');
  click('Save game');
  click('Start maze');
  for (const name of ['Allow precise', 'Include the sample', 'Enable reminders and']) {
    click(name);
    if (name !== 'Enable reminders and') click('Continue');
  }
  await mount();
  click('Resume');
  expect(content()).toContain('Extra sharing');
  expect(content()).not.toContain('0/1');
  click('Continue');
  click('Ignore the link');
  click('Continue');
  click('Turn both off');
  click('Continue');
  click('Revoke location');
  click('View debrief');
  expect(content()).toContain('device panel now shows');
  expect(content()).not.toContain('Learning score');
  click('Replay');
  click('Restart');
  click('Reset');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
});
it('shows loading, retry, empty and unavailable save states', async () => {
  await mount(() => new Promise(() => {}));
  expect(content()).toContain('Loading scenarios');
  const loader = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce([]);
  await mount(loader);
  expect(document.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => click('Retry'));
  expect(content()).toContain('No scenarios');
  localStorage.setItem(storageKey, '{}');
  await mount(loadCases);
  expect(content()).toContain('outdated');
  expect(content()).not.toContain('Resume');
});
it('can withdraw real storage consent mid-game without losing the session', async () => {
  await mount();
  click('Save game');
  click('Start maze');
  click('Share location');
  expect(localStorage.getItem(storageKey)).toBeTruthy();
  click('Stop saving');
  click('Continue');
  expect(document.querySelector('[aria-current=step]').textContent).toContain('Minimum data');
  click('Send L4');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(content()).toContain('Session only');
});
