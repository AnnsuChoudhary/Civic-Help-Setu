// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AccessMap from './AccessMap';
import { band, calculate, distance, reviewText } from './metrics';
import { notices, towns } from './snapshot';

afterEach(cleanup);

it('rejects swapped, nonfinite and unsupported coordinates, radius and unknown sites', () => {
  for (const lat of [78, NaN, Infinity, 0]) expect(() => distance({ lat, lon: 79 }, towns[0])).toThrow();
  expect(() => calculate(0)).toThrow();
  expect(() => calculate(50, [{ ...notices[0], town: 'Unknown' }])).toThrow();
  expect(() => calculate(50, notices, [...towns, towns[0]])).toThrow();
});

it('reproduces geographic distances and includes band boundaries', () => {
  expect(distance(towns[0], towns[0])).toBe(0);
  expect(distance(towns[1], towns[2])).toBeCloseTo(44.043, 2);
  expect(distance(towns[3], towns[1])).toBeCloseTo(78.746, 2);
  expect([25, 50, 100, 100.01].map(band)).toEqual(['0–25 km', 'Over 25–50 km', 'Over 50–100 km', 'Over 100 km']);
});

it('deduplicates site URLs and recalculates density without counting training centres', () => {
  const duplicate = { ...notices[0], url: notices[0].url + '#page=1' };
  const rows = calculate(50, [...notices, duplicate]);
  expect(rows.map(row => row.nearby.length)).toEqual([1, 1, 1, 0]);
  expect(rows[0].density).toBeCloseTo(4 / Math.PI);
  expect(calculate(25)[2].nearby).toEqual([]);
  expect(calculate(100)[3].nearby).toHaveLength(1);
  expect(calculate(50, [])[0].nearest).toBeUndefined();
});

it('omits all participant cells and identifiers from results and worksheets', () => {
  const rows = calculate(50, [{ ...notices[0], participantCount: 1, student: 'private' }],
    [{ ...towns[0], disabilityCount: 2, contact: 'private' }]);
  expect(JSON.stringify(rows) + reviewText(rows, 50)).not.toMatch(/participantCount|disabilityCount|private/);
});

it('shows limited coverage without inferring lack of opportunities and updates the worksheet', () => {
  render(<AccessMap />);
  fireEvent.click(screen.getByRole('button', { name: /Pithoragarh/ }));
  expect(screen.getByText(/No sites listed/)).toBeTruthy();
  expect(screen.getByText(/Cannot assess language/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Search radius/), { target: { value: '100' } });
  expect(screen.getByText(/Remote participation — Unverified/)).toBeTruthy();
  const text = decodeURIComponent(screen.getByText('Download review worksheet').href);
  expect(text).toContain('Radius 100 km');
  expect(text).toContain(notices[1].url);
});
