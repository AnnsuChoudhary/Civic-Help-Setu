import { expect, it } from 'vitest';
import { addVersion, authorities, buildDraft, likelyAuthorities, splitScope, suggestStatus } from './records';

it('maps separate records to likely custodians without asserting ownership', () => {
  expect(splitScope('Contract copy\n\nInspection report')).toEqual(['Contract copy', 'Inspection report']);
  expect(likelyAuthorities('Contracts and expenditure')).toHaveLength(2);
  const items = [{ text: 'Contract copy', authority: 'nhai' }, { text: 'Inspection report', authority: 'pwd' }];
  const draft = buildDraft(items);
  expect(draft).toContain(authorities[0].name);
  expect(draft).toContain(authorities[1].name);
  expect(suggestStatus('Contract copy is transferred', items[0])).toBe('Partially answered');
  expect(suggestStatus('No records', items[0])).toBe('Unanswered');
});

it('preserves original text and snapshots across edits', () => {
  const items = [{ text: 'Original item', authority: 'nhai' }];
  const versions = addVersion([], '  Original item\n', items, 'Draft one');
  items[0].text = 'Changed';
  const next = addVersion(versions, 'Changed', items, 'Draft two');
  expect(next[0].original).toBe('  Original item\n');
  expect(next[0].items[0].text).toBe('Original item');
  expect(next[1].version).toBe(2);
  expect(() => addVersion([], '', [], '')).toThrow();
});
