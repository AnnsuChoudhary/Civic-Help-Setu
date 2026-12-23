// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CrzReview from './CrzReview';
import { blank, freshness, lookup, queue, regions, restore, safeDraft } from './model';
import { resetConsultationStorageForTesting } from '../../services/environmentalConsultationStorage';
import { getHumanReviewQueue } from '../../services/environmentalConsultationService';

afterEach(() => {
  cleanup();
  resetConsultationStorageForTesting(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const raigad = lookup('Maharashtra', 'Raigad');

it('rejects ambiguous locations, wrong districts, broken mappings and failed lookups', () => {
  expect(lookup('Kerala', '').error).toBe('ambiguous');
  expect(lookup('Kerala', 'Raigad').error).toBe('missing');
  expect(lookup('Unknown', 'Other').error).toBe('missing');
  const region = regions.Kerala;
  for (const patch of [{ districts: ['Ernakulam', 'Ernakulam'] }, { maps: 'https://unverified.org/' },
    { plan: null }, { plan: { ...region.plan, date: '2024-02-30' } }]) {
    expect(lookup('Kerala', 'Ernakulam', { Kerala: { ...region, ...patch } }).error).toBeTruthy();
  }
});

it('scopes notices to districts, separates approval from validity and flags stale checks', () => {
  expect(raigad.sources.map(s => s.date)).toEqual(['2019-01-18', '2020-03-11', '2022-11-24', '2023-08-25']);
  expect(lookup('Maharashtra', 'Ratnagiri').sources.some(s => s.url.includes('5534'))).toBe(false);
  expect(lookup('Kerala', 'Alappuzha').validity).toEqual({ approval: '2024-10-16', end: null, commentDeadline: null });
  expect(freshness(raigad, '2027-12-23')).toBe('stale');
  expect(freshness({ checked: null })).toBe('unknown');
});

it('restores offline notes for the same area and reopens checks on amendment changes', () => {
  const draft = { ...blank, notes: 'private', checks: [1], stage: 'draft', uncertainty: 'compared' };
  const text = JSON.stringify({ schema: 1, state: 'Maharashtra', district: 'Raigad', version: raigad.version, draft });
  expect(restore(text, raigad).draft).toEqual(draft);
  const revised = lookup('Maharashtra', 'Raigad', { Maharashtra: { ...regions.Maharashtra,
    plan: { ...regions.Maharashtra.plan, date: '2025-01-01' } } });
  expect(restore(text, revised).draft).toMatchObject({ checks: [], stage: 'compare', notes: 'private', uncertainty: 'unknown' });
  expect(() => restore(text, lookup('Kerala', 'Ernakulam'))).toThrow();
  expect(() => restore('invalid', raigad)).toThrow();
  expect(safeDraft({ ...draft, notes: '1234 5678 9012' })).toBe(false);
});

it('deduplicates local reports while separating corrections from conflicts', () => {
  expect(queue(raigad, 'source_conflict', null).ok).toBe(true);
  expect(queue(raigad, 'source_conflict', null).errorCode).toBe('DUPLICATE_REVIEW_ITEM');
  expect(queue(raigad, 'correction', null).ok).toBe(true);
  expect(queue(raigad, 'incomplete_record', null).ok).toBe(true);
  const rows = getHumanReviewQueue({ jurisdictionCode: 'CRZ-Maharashtra-Raigad' }, null);
  expect(rows).toHaveLength(3);
  expect(rows[0].officialSourceUrl).toBe(regions.Maharashtra.plan.url);
});

it('requires evidence before export and excludes private notes from the public-facing summary', async () => {
  const blobs = [];
  const NativeURL = URL;
  class FakeURL extends NativeURL {
    static createObjectURL(blob) { blobs.push(blob); return 'blob:local'; }
    static revokeObjectURL() {}
  }
  vi.stubGlobal('URL', FakeURL);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<CrzReview onQueue={vi.fn()} />);
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change('Coastal state', 'Maharashtra');
  fireEvent.click(screen.getByRole('button', { name: 'Raigad' }));
  const button = screen.getByText('Download summary');
  expect(button.disabled).toBe(true);
  change('Observed impact', 'Path narrowed at high tide');
  change('Requested action', 'Check alternative access');
  change('Private notes', 'Private example');
  change(/Evidence reference/, 'Sheet A');
  fireEvent.click(button);
  const output = await new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsText(blobs[0]);
  });
  expect(output).toContain('Sheet A');
  expect(output).toContain(raigad.checked);
  expect(output).toContain(regions.Maharashtra.plan.url);
  expect(output).not.toContain('Private example');
  change('Coastal state', 'Kerala');
  expect(screen.queryByDisplayValue('Private example')).toBeNull();
});
