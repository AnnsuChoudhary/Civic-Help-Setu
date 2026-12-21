// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/climate-adaptation-town-planner';
import { loadWards } from './model';
vi.mock('../../context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('../../context/NetworkContext', () => ({ useNetwork: () => ({ isOnline: false }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function mount(loader) {
  if (root) act(() => root.unmount());
  const { default: Planner } = await route[0].load();
  root = createRoot(document.body);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Planner loader={loader} />
      </MemoryRouter>,
    ),
  );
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
  expect(el).toBeTruthy();
  act(() => el.click());
}
it('reaches debrief offline with named controls, current site and focus at each stage', async () => {
  await mount();
  expect(content()).toContain('Offline');
  expect(document.querySelector('a').getAttribute('href')).toBe('/learn');
  click('Plan Sunrise');
  for (const name of ['Shade', 'Step-free', 'Cooling']) {
    expect(document.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    expect(document.activeElement.tagName).toBe('H2');
    expect([...document.querySelectorAll('button')].every((b) => b.textContent.trim())).toBe(true);
    click(name);
    expect(document.activeElement.textContent).toContain('Placement review');
    expect(content()).toContain('Priority covered');
    click(name === 'Cooling' ? 'View debrief' : 'Next site');
  }
  expect(document.activeElement.textContent).toContain('Ward debrief');
  expect(content()).toContain('6/6');
  click('Replay');
  expect(content()).toContain('Site 1');
  expect(localStorage.length).toBe(0);
});
it('resumes only with consent, allows revisions and clears progress', async () => {
  await mount();
  click('Practice without');
  click('Save on');
  click('Plan Riverbend');
  click('Cooling');
  await mount();
  click('Resume');
  expect(content()).toContain('Neither need');
  expect(content()).not.toContain('+0/2');
  click('Change placement');
  click('Drainage');
  click('Next site');
  expect(document.querySelector('button:disabled').textContent).toContain('Over budget');
  click('Restart');
  click('Reset');
  expect(localStorage.length).toBe(0);
  expect(content()).not.toContain('Resume');
});
it('handles errors, retries, empty packs and stale progress', async () => {
  const loader = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce([])
    .mockImplementation(loadWards);
  await mount(loader);
  expect(document.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => click('Retry'));
  expect(content()).toContain('No wards');
  localStorage.setItem('chs.climatePlanner', '{}');
  await mount(loader);
  expect(content()).toContain('outdated');
});
