// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import routes from '../../learn/routes/municipal-vector-control';
import { entry } from './history';
import { privateImage } from './files';
let root;
const actor = vi.hoisted(() => ({ user: null }));
vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => actor }));
afterEach(() => {
  if (root) act(() => root.unmount());
  actor.user = null;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
async function mount(fetcher = vi.fn(async () => ({ ok: false }))) {
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { default: Navigator } = await routes[0].load();
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Navigator />
      </MemoryRouter>,
    ),
  );
  return host;
}
function change(node, value) {
  act(() => {
    node.value = value;
    node.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
function click(host, text) {
  act(() => [...host.querySelectorAll('button')].find((b) => b.textContent === text).click());
}
it('isolates sites, announces duplicate entries and invalidates export approval on edit', async () => {
  const host = await mount();
  const city = host.querySelector('select');
  expect(city.labels[0].textContent).toContain('Municipality');
  change(city, 'TN');
  click(host, 'Add event');
  click(host, 'Add event');
  expect(host.querySelector('.vector-controls [role=status]').textContent).toContain(
    'already recorded',
  );
  const consent = host.querySelector('.vector-plan > label input[type=checkbox]');
  expect(consent.checked).toBe(false);
  act(() => consent.click());
  expect(host.querySelector('.vector-plan pre').textContent).toContain('chennaicorporation.gov.in');
  click(host, 'Reset filters');
  expect(host.querySelectorAll('article')).toHaveLength(6);
  expect(host.querySelector('.vector-plan h3').textContent).toContain('Chennai');
  expect(host.querySelector('.vector-plan pre').textContent).not.toContain('mcgm.gov.in');
  click(host, 'Edit');
  expect(document.activeElement.type).toBe('date');
  expect(consent.checked).toBe(false);
  click(host, 'Save correction');
  change(city, 'MH');
  expect(host.querySelector('pre')).toBeNull();
  change(city, 'TN');
  expect(host.querySelector('pre')).toBeTruthy();
  click(host, 'Clear all sites');
  expect(host.querySelector('pre')).toBeNull();
});
it('restores a validated draft without sending evidence, then clears on account change', async () => {
  const fetcher = vi.fn(async (_, options) =>
    options.method
      ? { ok: false, status: 429 }
      : { ok: true, json: async () => ({ 'tn-report': { state: 'approved', revision: 2 } }) },
  );
  const host = await mount(fetcher);
  const data = {
    version: 1,
    area: 'TN',
    site: 'Site B',
    note: 'Private observation',
    entries: [entry()],
  };
  const input = host.querySelector('input[type=file]');
  Object.defineProperty(input, 'files', {
    value: [
      {
        name: 'site.json',
        type: 'application/json',
        size: 450,
        text: async () => JSON.stringify(data),
      },
    ],
  });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(host.querySelector('pre').textContent).toContain('Private observation');
  await act(async () => host.querySelector('form button').click());
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({
    id: 'tn-report',
    action: 'report',
    revision: 2,
    reason: 'Broken link',
  });
  expect(host.textContent).toContain('Too many requests');
  actor.user = { id: 'second' };
  const { default: Navigator } = await routes[0].load();
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Navigator />
      </MemoryRouter>,
    ),
  );
  expect(host.textContent).not.toContain('Private observation');
  expect(host.querySelector('nav[aria-label="Recorded sites"]')).toBeNull();
});
it('handles unlisted cities, reset and failed access to reviews', async () => {
  const host = await mount(async () => {
    throw Error();
  });
  expect(host.textContent).toContain('unverified');
  expect(host.querySelector('form')).toBeNull();
  change(host.querySelector('select'), 'unavailable');
  expect(host.querySelector('article')).toBeNull();
  expect(host.textContent).toContain('No verified destination');
  click(host, 'Reset filters');
  expect(host.querySelectorAll('article')).toHaveLength(6);
});
it.each([
  { type: 'image/jpeg', name: 'photo.png', size: 64 },
  { type: 'image/png', name: 'photo.txt', size: 64 },
  { type: 'image/png', name: 'photo.png', size: 3000000 },
])('rejects unsafe evidence %o', async (file) => {
  await expect(privateImage(file)).rejects.toThrow();
});

it('exports a checklist before any event and requires review again after a change', async () => {
  const host = await mount();
  change(host.querySelector('select'), 'MH');
  const item = host.querySelector('.vector-plan fieldset input[type=checkbox]');
  act(() => item.click());
  const preview = host.querySelector('.vector-plan pre');
  expect(preview.textContent).toContain('[x] Check the dates');
  expect(preview.textContent).toContain('mcgm.gov.in');
  expect(preview.textContent).not.toContain('chennaicorporation.gov.in');
  const consent = host.querySelector('.vector-plan > label input[type=checkbox]');
  act(() => {
    expect(preview.dispatchEvent(new Event('copy', { bubbles: true, cancelable: true }))).toBe(false);
  });
  act(() => consent.click());
  expect(preview.dispatchEvent(new Event('copy', { bubbles: true, cancelable: true }))).toBe(true);
  const assessment = [...host.querySelectorAll('select')].find((s) => s.labels[0].textContent.includes('Your assessment'));
  change(assessment, 'Disputed by resident');
  expect(preview.textContent).toContain('Disputed by resident');
  expect(consent.checked).toBe(false);
});

it('withholds the published claim while its source is under review', async () => {
  const host = await mount(async () => ({
    ok: true,
    json: async () => ({ 'tn-report': { state: 'pending', revision: 1 } }),
  }));
  expect(host.textContent).toContain('Current guidance is unconfirmed');
  expect(host.textContent).not.toContain('The city grievance form provides a complaint number on submission.');
  expect(host.querySelector('a[href*="BeforeReg.do"]')).toBeTruthy();
});
