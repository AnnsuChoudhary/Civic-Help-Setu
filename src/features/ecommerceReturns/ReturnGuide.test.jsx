// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, it, expect, vi } from 'vitest';
import route from '../../learn/routes/ecommerce-return-rights';
import { storageKey } from './complaint';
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
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}
function click(prefix) {
  const button = [...document.querySelectorAll('button')].find((b) =>
    b.textContent.startsWith(prefix),
  );
  act(() => button.click());
}
it('saves only on request, restores by choice and clears only this guide', async () => {
  await render();
  input('ordered', '2025-01-01');
  input('delivered', '2025-01-02');
  input('reason', 'defect');
  input('reply', 'processing');
  input('promise', 'refund');
  input('due', '2025-02-01');
  input('amount', '420');
  act(() => find('[type=checkbox]').click());
  const text = find('textarea').value;
  expect(text).toContain('₹420');
  expect(text).toContain('Order confirmation');
  expect(localStorage.length).toBe(0);
  click('Save');
  expect(localStorage.getItem(storageKey)).toBeTruthy();
  await render();
  expect(find('textarea')).toBeNull();
  click('Load');
  expect(find('textarea').value).toBe(text);
  input('promise', 'replacement');
  expect(find('textarea').value).not.toContain('₹420');
  expect(find('[name=due]').value).toBe('');
  localStorage.setItem('other', 'keep');
  click('Clear');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(localStorage.getItem('other')).toBe('keep');
  expect(find('textarea')).toBeNull();
});
it('labels controls, keeps official links independent of notes and handles blocked storage', async () => {
  await render();
  expect(find('input[type=password],input[type=file],form')).toBeNull();
  expect([...document.querySelectorAll('input,select')].every((el) => el.labels.length)).toBe(true);
  expect(find('a[href^="https://consumerhelpline.gov.in"]')).toBeTruthy();
  expect(find('a[href="https://e-jagriti.gov.in/"]')).toBeTruthy();
  input('ordered', '2025-03-03');
  input('delivered', '2025-02-01');
  expect(find('[role=alert]').textContent).toContain('before');
  expect(find('button').disabled).toBe(true);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw Error();
  });
  click('Load');
  expect(find('[role=status]').textContent).toContain('unavailable');
});
