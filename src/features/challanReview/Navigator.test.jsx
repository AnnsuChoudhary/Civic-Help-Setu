// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import routes from '../../learn/routes/traffic-echallan-review';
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
it('labels filters, keeps notes private and revokes approval after edits', async () => {
  const fetcher = vi.fn(async () => ({ ok: false }));
  const host = await mount(fetcher);
  const area = host.querySelector('select');
  expect(area.labels[0].textContent).toContain('Issuing jurisdiction');
  expect(host.querySelector('[role=status]').textContent).toContain('unavailable');
  change(area, 'TN');
  const plan = host.querySelector('.challan-plan');
  for (const field of plan.querySelectorAll('input,select,textarea'))
    expect(field.labels.length).toBeGreaterThan(0);
  const check = plan.querySelectorAll('input[type=checkbox]');
  const download = [...plan.querySelectorAll('button')].find(
    (b) => b.textContent === 'Download summary',
  );
  expect(download.disabled).toBe(true);
  act(() => check[0].click());
  act(() => check[check.length - 1].click());
  expect(download.disabled).toBe(false);
  act(() => check[1].click());
  expect(download.disabled).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(plan.querySelector('pre').textContent).toContain('parivahan.gov.in');
  change(area, 'DL');
  expect(check[0].checked).toBe(false);
  change(area, 'TN');
  expect(check[0].checked).toBe(true);
  click(host, 'Clear all drafts');
  expect(check[0].checked).toBe(false);
  change(area, 'unavailable');
  expect(host.textContent).toContain('No verified destination');
  click(host, 'Reset filters');
  expect(host.querySelectorAll('article')).toHaveLength(9);
});
it('loads partial review records and links the Delhi issuer', async () => {
  const host = await mount(async () => ({
    ok: true,
    json: async () => ({ 'dl-grievance': { state: 'approved', revision: 1 } }),
  }));
  expect(host.textContent).toContain('Partial review');
  expect(host.querySelector('a[href="https://traffic.delhipolice.gov.in/"]').rel).toContain(
    'noreferrer',
  );
});
it('rejects disguised images', async () => {
  await expect(privateImage(new File(['x'], 'test.png', { type: 'text/plain' }))).rejects.toThrow();
});
it('restores a validated inventory without trusting imported links or approval', async () => {
  const { blank } = await import('./plan');
  const host = await mount();
  change(host.querySelector('select'), 'MH');
  const input = host.querySelector('input[accept=".json"]');
  const data = {
    ...blank,
    area: 'MH',
    items: ['Payment receipt'],
    references: ['https://example.com'],
  };
  const file = {
    name: 'review.json',
    size: 900,
    type: 'application/json',
    text: async () => JSON.stringify(data),
  };
  Object.defineProperty(input, 'files', { value: [file] });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(host.querySelector('pre').textContent).toContain('[x] Payment receipt');
  expect(host.querySelector('pre').textContent).not.toContain('example.com');
  expect(host.querySelector('.challan-plan button').disabled).toBe(true);
  data.area = 'TN';
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(host.textContent).toContain('Cannot restore');
});
