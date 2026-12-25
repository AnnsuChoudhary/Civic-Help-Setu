// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { VERIFIED_LIBRARY_FACILITIES } from '../../data/libraryFacilities';
import { formatLibraryInstructions } from '../../services/libraryService';
import AccessComparison from './AccessComparison';
import { citations, freshness, readList, records } from '../../data/libraryAccessRecords';

afterEach(cleanup);

function openComparison() {
  render(<AccessComparison />);
  fireEvent.click(screen.getByText(/Compare library memberships/));
}

it('filters on documented services and distinguishes member access', () => {
  openComparison();
  expect(screen.getByRole('region').tabIndex).toBe(0);
  fireEvent.change(screen.getByLabelText('Published details required'), { target: { value: 'restricted' } });
  expect(screen.getByText(/Member login/)).toBeTruthy();
  expect(screen.getByText(/Most resources/)).toBeTruthy();
  expect(screen.queryByText(/₹250/)).toBeNull();
  fireEvent.change(screen.getByLabelText('Published details required'), { target: { value: 'reciprocal' } });
  expect(screen.getByText(/No matching/)).toBeTruthy();
  fireEvent.click(screen.getByText('Reset filters'));
  expect(screen.getByRole('link', { name: 'Anna Centenary Library — Fees source' }).href).toBe(records[0].sources.membership);
});

it('rejects unsupported list content and keeps the existing selection', async () => {
  openComparison();
  fireEvent.click(screen.getByRole('button', { name: 'Save Anna Centenary Library' }));
  const input = screen.getByLabelText('Open saved list');
  const importFile = raw => fireEvent.change(input, { target: { files: [{ size: raw.length, text: async () => raw }] } });
  importFile('["unknown"]');
  await screen.findByText(/Cannot open/);
  expect(screen.getByText('Saved')).toBeTruthy();
  importFile('["ndli"]');
  await screen.findByText(/Saved list opened/);
  expect(screen.queryByText(/₹250/)).toBeNull();
  fireEvent.click(screen.getByText('Clear saved list'));
  expect(screen.getByText('Download saved list').disabled).toBe(true);
  expect(() => readList('["du","du"]')).toThrow();
  expect(() => readList('{"name":"private"}')).toThrow();
});

it('exports dated citations and correction history for the chosen records only', () => {
  const item = { ...records[0], corrections: [{ id: 'fixture', date: '2026-01-01', summary: 'Test update', url: records[0].sources.catalogue }] };
  const output = citations([item]);
  expect(output).toContain('Test update');
  expect(output).toContain('Reciprocal borrowing — Unconfirmed');
  expect(output).not.toContain(records[1].name);
  for (const record of records) {
    expect(citations([record])).toContain(record.checked);
    for (const [, key] of Object.values(record.facts)) {
      expect(record.sources[key]).toMatch(/^https:\/\//);
      expect(citations([record])).toContain(record.sources[key]);
    }
  }
});

it('flags future, stale and invalid checks', () => {
  expect(freshness('2026-01-01', '2026-04-01')).toBe('Checked');
  for (const date of ['2025-12-31', '2027-01-01', '']) {
    expect(freshness(date, '2026-04-01')).toMatch(/Recheck/);
  }
});

it('keeps the original directory text export aligned with individual membership terms', () => {
  const library = VERIFIED_LIBRARY_FACILITIES.find(item => item.id === 'anna-centenary-library-chennai');
  const text = formatLibraryInstructions(library);
  expect(text).toContain(records[0].facts.fees[0]);
  expect(text).toContain(records[0].facts.borrowing[0]);
  expect(text).not.toContain('₹300');
});
