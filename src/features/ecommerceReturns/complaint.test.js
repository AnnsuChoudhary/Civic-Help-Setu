import { it, expect } from 'vitest';
import { empty, draft, validate, restore } from './complaint';
const order = {
  ...empty,
  ordered: '2025-04-01',
  delivered: '2025-04-03',
  reason: 'mismatch',
  reply: 'accepted',
  promise: 'partial',
  amount: '350.50',
  due: '2025-04-12',
  checked: ['pickup'],
};
it('includes the timeline, actual promise and selected evidence without presuming the outcome', () => {
  const text = draft(order, '2025-04-13');
  for (const value of [
    '2025-04-01',
    '2025-04-03',
    'Accepted',
    'Partial refund',
    '₹350.50',
    '2025-04-12',
    'has passed',
    'Pickup receipt',
  ])
    expect(text).toContain(value);
  expect(text).not.toContain('payment history');
  expect(draft(order, order.due)).not.toContain('has passed');
  expect(draft(order, '2025-04-05')).not.toContain('has passed');
});
it('does not invent a promise or include an old refund amount for a replacement', () => {
  const text = draft({ ...order, promise: 'replacement' });
  expect(text).toContain('dispatch tracking');
  expect(text).not.toContain('350');
  const noPromise = draft({ ...order, promise: 'unknown' });
  expect(noPromise).not.toContain(order.due);
  expect(noPromise).not.toContain('has passed');
  expect(draft(empty)).toBe('');
});
it('rejects bad data and impossible dates', () => {
  for (const patch of [
    { ordered: '2025-02-30' },
    { delivered: '2025-03-01' },
    { due: '2024-12-31' },
    { ordered: '2099-01-01' },
    { amount: '0' },
    { amount: '1.111' },
    { checked: ['bad'] },
    { reply: 'unknown' },
  ]) {
    expect(validate({ ...order, ...patch })).toBeTruthy();
    expect(() => restore(JSON.stringify({ ...order, ...patch }))).toThrow();
  }
  expect(restore(JSON.stringify({ ...order, extra: 'ignore' }))).toEqual(order);
});
