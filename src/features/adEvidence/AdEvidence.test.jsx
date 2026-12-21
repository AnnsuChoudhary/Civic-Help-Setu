// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/misleading-ad-evidence';
import { storageKey } from './evidence';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
async function render() {
  if (root) act(() => root.unmount());
  const { default: Guide } = await route[0].load();
  root = createRoot(document.body);
  act(() =>
    root.render(
      <MemoryRouter>
        <Guide />
      </MemoryRouter>,
    ),
  );
}
afterEach(() => {
  act(() => root.unmount());
  root = null;
  localStorage.clear();
  vi.restoreAllMocks();
});
const find = (selector) => document.querySelector(selector);
function input(name, value) {
  const el = find('[name=' + name + ']');
  const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
  act(() => {
    set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
function click(prefix) {
  const button = [...document.querySelectorAll('button')].find((b) =>
    b.textContent.startsWith(prefix),
  );
  act(() => button.click());
}
it('keeps evidence inert, persists only by choice and clears only this guide', async () => {
  await render();
  input('url', 'https://example.org/ad');
  input('date', '2025-04-01');
  input('claim', '<b>Free item</b>');
  input('references', 'Photo B');
  act(() => find('[type=checkbox]').click());
  expect(find('textarea[readonly]').value).toContain('<b>Free item</b>');
  expect(find('a[href*="example.org"],b,input[type=file],form')).toBeNull();
  expect(localStorage.length).toBe(0);
  click('Save');
  await render();
  expect(find('textarea[readonly]')).toBeNull();
  click('Load');
  expect(find('textarea[readonly]').value).toContain('Photo B');
  expect(find('[type=checkbox]').checked).toBe(true);
  localStorage.setItem('other', 'keep');
  click('Clear');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
  expect(find('textarea[readonly]')).toBeNull();
});
it('shows separate official routes, labelled fields and safe error states', async () => {
  await render();
  expect([...document.querySelectorAll('input,textarea')].every((el) => el.labels.length)).toBe(
    true,
  );
  for (const url of [
    '/dark-patterns-workspace',
    'https://www.ccpa.doca.gov.in/contact-us.php',
    'https://consumerhelpline.gov.in/public/',
  ])
    expect(find('a[href="' + url + '"]')).toBeTruthy();
  input('url', 'invalid');
  expect(find('[role=alert]')).toBeTruthy();
  expect(find('button').disabled).toBe(true);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw Error();
  });
  click('Load');
  expect(find('[role=status]').textContent).toContain('unavailable');
  expect(find('[name=url]').value).toBe('invalid');
});
