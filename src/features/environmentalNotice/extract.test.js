import { it, expect } from 'vitest';
import { extract } from './extract';
it('keeps the exact source and location of dates, cited provisions and directions', () => {
  const { rows, flags } = extract(
    'Issued by:State Pollution Control Board\nDated 03/04/2026\nSection 33A of the Water Act, 1974\nSubmit a reply within 15 days of receipt.',
    'Order dated April 7, 2026\nReview before the named officer.',
  );
  expect(rows.issuer[0]).toMatchObject({ source: 'Notice', number: 1 });
  expect(rows.dates.flatMap((r) => r.values)).toEqual([
    '03/04/2026',
    'within 15 days',
    'April 7, 2026',
  ]);
  expect(rows.law[0].line).toContain('33A');
  expect(rows.actions[0].number).toBe(4);
  expect(rows.route[0]).toMatchObject({ source: 'Order', number: 2 });
  expect(flags.join(' ')).toContain('numeric date');
  expect(flags.join(' ')).toContain('No deadline has been calculated');
});
it('preserves incompatible and negative wording without selecting a forum', () => {
  const { rows, flags } = extract(
    'Appeal to Office A on 21st May 2026',
    'No appeal to Office A is available.\nReview by Office B under Rule 8.',
  );
  expect(rows.route.map((r) => r.source)).toEqual(['Notice', 'Order', 'Order']);
  expect(rows.route[1].line).toMatch(/^No appeal/);
  expect(flags.join(' ')).toContain('Multiple review');
  expect(rows.dates[0].values).toEqual(['21st May 2026']);
});
it('flags missing sources rather than filling gaps from another document', () => {
  const { rows, flags } = extract('Incomplete scan', '');
  expect(Object.values(rows).flat()).toHaveLength(0);
  expect(flags.join(' ')).toMatch(
    /Governing order missing.*issuer unclear.*No date.*No cited provision.*Response action unclear.*No review clause/,
  );
  const orderOnly = extract(
    '',
    'Central Pollution Control Board\nDirection dated 2026-04-05\nFurnish report under section 5.',
  );
  expect(orderOnly.flags.join(' ')).toContain('Notice missing');
  expect(orderOnly.flags.join(' ')).toContain('Response action unclear');
});
it('does not treat a named appeal forum or copied office as the issuer', () => {
  const result = extract(
    'Copy to: State Pollution Control Board\nReply within 7 days',
    'Order dated 3 May 2026\nAppeal to National Green Tribunal',
  );
  expect(result.rows.issuer).toHaveLength(0);
  expect(result.flags.join(' ')).toContain('Notice date unclear');
});
