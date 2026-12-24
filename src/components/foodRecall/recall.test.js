import { expect, it } from 'vitest';
import { compareLabel, mergeHistory, normalizeNotice, noticeState, readArchive, saveArchive } from './recall';

const raw = {
  recall_number: 'F-001', product_description: 'Oat milk unsweetened',
  recalling_firm: 'Example', code_info: 'Lot AB-12', report_date: '20260103',
  status: 'Ongoing', reason_for_recall: 'Published reason',
};

it('normalizes published fields without inventing missing dates', () => {
  const notice = normalizeNotice(raw);
  expect(notice.published).toBe('2026-01-03');
  expect(notice.terminated).toBe('');
  expect(notice.source).toContain('recall_number');
  expect(normalizeNotice({})).toBeNull();
});

it('scores partial words and exact codes without confirming a recall', () => {
  const notice = normalizeNotice(raw);
  expect(compareLabel({ product: 'milk oat', batch: 'AB-12' }, notice)).toMatchObject({
    score: 100, possible: true, batchHit: true,
  });
  expect(compareLabel({ product: 'rice', batch: 'AB-123' }, notice)).toMatchObject({
    score: 0, possible: false, batchHit: false,
  });
  expect(compareLabel({ product: 'oat milk powder', batch: '' }, notice).score).toBe(33);
});

it('retains changed and terminated records when later feeds omit them', () => {
  const notice = normalizeNotice(raw);
  const first = mergeHistory({}, [notice], 'first');
  const changed = normalizeNotice({ ...raw, status: 'Terminated', termination_date: '20260201' });
  const next = mergeHistory(first, [changed], 'second');
  expect(next[notice.id].versions).toHaveLength(2);
  expect(noticeState(next[notice.id].notice)).toContain('Terminated');
  expect(mergeHistory(next, [], 'third')[notice.id].versions).toHaveLength(2);
  expect(mergeHistory(next, [changed], 'fourth')[notice.id].versions).toHaveLength(2);
});

it('archives only notice history and handles unavailable storage', () => {
  let saved = '';
  const storage = { setItem: (_, value) => { saved = value; }, getItem: () => saved };
  const history = mergeHistory({}, [normalizeNotice(raw)], 'first');
  expect(saveArchive(storage, history)).toBe(true);
  expect(readArchive(storage)).toEqual(history);
  expect(readArchive({ getItem: () => '{' })).toEqual({});
  expect(saveArchive({ setItem: () => { throw new Error(); } }, history)).toBe(false);
  expect(noticeState({ status: 'Withdrawn' })).toContain('Withdrawn');
});
