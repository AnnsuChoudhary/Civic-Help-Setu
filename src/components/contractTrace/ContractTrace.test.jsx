// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ContractTrace from './ContractTrace';
import { timeline, records, sources } from './records';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('orders sourced events and compares only linked versions', () => {
  const result = timeline([...records].reverse());
  expect(result.map(item => item.id)).toEqual(records.map(item => item.id));
  expect(result.flatMap(row => row.changes.map(change => change.key))).toEqual(['scope']);
  expect(result.at(-1).link).toBe('inferred');
  for (const item of result) expect(sources[item.source].sha256).toMatch(/^[a-f0-9]{64}$/);
});

it('compares like amounts, dates, scope and identifiers without treating absence as change', () => {
  const first = { ...records[0], basis: 'contract', fields: { amount: 0, deadline: '2020-05-01', scope: 'A', contractorId: '1' } };
  const next = { ...records[3], basis: 'contract', fields: { amount: 4, deadline: '2021-02-01', scope: 'B', contractorId: '2' } };
  expect(timeline([first,next])[1].changes).toHaveLength(4);
  expect(timeline([first,{ ...next, basis: 'estimate', fields: { amount: 4 } }])[1].changes).toEqual([]);
  expect(() => timeline([next])).toThrow();
  expect(() => timeline([first,first])).toThrow();
});

it('exports sources, distinctions and local review choices', () => {
  const createObjectURL = vi.fn(() => 'blob:test');
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(() => {});
  render(<ContractTrace />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Clarification needed' } });
  fireEvent.click(screen.getByRole('button'));
  expect(createObjectURL).toHaveBeenCalled();
  expect(screen.getAllByText(/Ministry of Road Transport/)).toHaveLength(4);
});
