// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, it, expect } from 'vitest';
import route from '../../learn/routes/village-common-land';
import { regions, parcels, checks } from './records';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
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
function choose(index, value) {
  const select = document.querySelectorAll('select')[index];
  act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
const content = () => document.body.textContent;
it('starts with national discovery and separates records, local accounts and disputed title', () => {
  expect(document.querySelector('a[href="https://igod.gov.in/districts"]')).toBeTruthy();
  expect(content()).toContain('Community accounts');
  expect(content()).toContain('does not itself confer title');
  expect(content()).toContain('Do not enter the parcel');
  expect(content()).toContain('21 December 2026');
  expect(document.querySelector('form')).toBeNull();
});
it('switches the responsible offices, record links and correction channels together', () => {
  choose(0, 'mh');
  expect(content()).toContain('Talathi');
  expect(content()).toContain('e-Hakk');
  expect(document.querySelector('a[href*="mahabhunakasha"]')).toBeTruthy();
  choose(0, 'rj');
  choose(1, 'grazing');
  expect(content()).toContain('Charagah');
  expect(content()).toContain('section 136');
  expect(content()).toContain('reservation order');
  expect(content()).not.toContain('Talathi');
  expect(document.querySelector('a[href*="bhunaksha.rajasthan"]')).toBeTruthy();
  choose(1, 'community');
  expect(content()).toContain('asset register');
});
it('keeps all checklist outcomes non-conclusive and resets when the context changes', () => {
  const tick = () => act(() => document.querySelectorAll('input').forEach((box) => box.click()));
  const count = () => document.querySelector('fieldset [role=status]').textContent;
  tick();
  expect(count()).toContain(checks.length + ' of ' + checks.length);
  expect(content()).toContain('cannot establish a legal boundary');
  choose(1, 'grazing');
  expect(count()).toContain('0 of');
  tick();
  choose(0, 'rj');
  expect(count()).toContain('0 of');
  tick();
  act(() => document.querySelector('button').click());
  expect(count()).toContain('0 of');
  expect(localStorage.length).toBe(0);
});
it('provides labelled controls and government sources for each combination', () => {
  for (const area of Object.keys(regions)) {
    choose(0, area);
    for (const kind of Object.keys(parcels)) {
      choose(1, kind);
      expect(content()).toContain(parcels[kind].record);
      expect([...document.querySelectorAll('select,input')].every((el) => el.labels.length)).toBe(
        true,
      );
      for (const link of document.querySelectorAll('a[target]')) {
        expect(link.protocol).toBe('https:');
        expect(link.hostname).toMatch(/\.(gov|sci)\.in$/);
        expect(link.rel).toContain('noreferrer');
      }
    }
  }
});
