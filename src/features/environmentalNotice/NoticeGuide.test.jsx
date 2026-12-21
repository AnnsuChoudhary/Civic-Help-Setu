// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, afterEach, it, expect } from 'vitest';
import route from '../../learn/routes/environmental-compensation-notice';
import { maxLength } from './extract';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
beforeEach(async () => {
  const { default: Guide } = await route[0].load();
  root = createRoot(document.body);
  act(() =>
    root.render(
      <MemoryRouter>
        <Guide />
      </MemoryRouter>,
    ),
  );
});
afterEach(() => act(() => root.unmount()));
function enter(index, value) {
  const el = all('textarea')[index];
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
function click(label) {
  act(() =>
    all('button')
      .find((b) => b.textContent === label)
      .click(),
  );
}
it('reviews redacted text locally, invalidates results on edit and clears both documents', () => {
  expect(find('button').disabled).toBe(true);
  enter(
    0,
    'Issued by: Example Office\nSubmit <a href="https://example.org">notes</a> by 21.11.2026',
  );
  click('Find passages');
  expect(find('.ec-flags').textContent).toContain('Governing order missing');
  expect(find('a[href*="example.org"]')).toBeNull();
  expect(document.body.textContent).toContain('Notice · line 2');
  enter(1, 'Appeal to the fictional panel');
  expect(find('#ec-results')).toBeNull();
  click('Find passages');
  expect(document.body.textContent).toContain('Order · line 1');
  click('Clear both documents');
  expect(all('textarea').every((t) => !t.value)).toBe(true);
  expect(find('#ec-results')).toBeNull();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});
it('labels controls, rejects overly long extracts and resets the checklist', () => {
  expect(all('input,textarea').every((el) => el.labels.length)).toBe(true);
  enter(0, 'a'.repeat(maxLength + 1));
  expect(find('[role=alert]')).toBeTruthy();
  expect(find('button').disabled).toBe(true);
  act(() => find('input').click());
  expect(find('fieldset [role=status]').textContent).toContain('1 of');
  click('Reset checklist');
  expect(find('input').checked).toBe(false);
  expect(all('a[target]').map((a) => a.hostname)).toEqual([
    'www.greentribunal.gov.in',
    'www.greentribunal.gov.in',
    'ngtonline.nic.in',
  ]);
});
