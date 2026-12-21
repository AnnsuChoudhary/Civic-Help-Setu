// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/disaster-resource-commander';
import { storageKey, loadCases } from './engine';
vi.mock('../../context/NetworkContext', () => ({ useNetwork: () => ({ isOnline: false }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function mount(loader) {
  if (root) act(() => root.unmount());
  const { default: Commander } = await route[0].load();
  root = createRoot(document.body);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Commander loader={loader} />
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
it.each([
  ['Flood', [['Accessible transport', 'Water'], ['Accessible messages'], ['Water', 'Shelter']]],
  ['Heat', [['Water', 'Shelter'], ['Shelter'], ['Accessible messages', 'Water']]],
  [
    'Cyclone',
    [
      ['Accessible messages', 'Accessible transport'],
      ['Accessible transport'],
      ['Shelter', 'Water'],
    ],
  ],
])('plays %s through debrief with focus, progress and labelled controls', async (title, moves) => {
  await mount();
  expect(content()).toContain('Offline');
  expect(document.querySelector('a').getAttribute('href')).toBe('/learn');
  click('Start ' + title);
  for (const [i, choices] of moves.entries()) {
    expect(document.activeElement.tagName).toBe('H2');
    expect(document.querySelector('progress[aria-label]').value).toBe(i);
    expect(document.querySelector('legend').textContent).toContain('Choose');
    expect(document.querySelectorAll('label input')).toHaveLength(4);
    for (const choice of choices) click(choice);
    expect(document.querySelectorAll('input:enabled:not(:checked)')).toHaveLength(0);
    click('Confirm dispatch');
    expect(document.activeElement.textContent).toContain('Dispatch review');
    expect(content()).toContain('Priority covered');
    click(i === 2 ? 'View debrief' : 'Next round');
  }
  expect(document.activeElement.textContent).toBe('Response debrief');
  expect(content()).toContain('8/8');
  click('Replay');
  expect(content()).toContain('0 of 3');
  expect(localStorage.length).toBe(0);
});
it('restores the altered practice branch and resets only this game', async () => {
  await mount();
  localStorage.setItem('other', 'keep');
  click('Practice');
  click('Save confirmed');
  click('Start Flood');
  click('Water');
  click('Confirm');
  await mount();
  click('Resume');
  expect(content()).toContain('Priority missed');
  expect(content()).not.toContain('1/3');
  click('Next round');
  expect(content()).toContain('Revised field report');
  expect(content()).toContain('shuttle window closed');
  click('Hold all');
  click('Next round');
  click('Hold all');
  click('View debrief');
  expect(content()).not.toContain('Learning score');
  click('Replay');
  click('Restart');
  click('Reset');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
});
