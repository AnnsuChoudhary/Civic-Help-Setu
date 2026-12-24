import { expect, it } from 'vitest';
import { conflictingClaims, reviewPacket, route } from './rules';

const input = { recordType: 'birth', event: 'Delhi', registration: 'Delhi', residence: 'Other Indian state or UT',
  relationship: 'Self', category: 'spelling' };

it('routes by original registration and event, independently of residence', () => {
  expect(route(input)).toMatchObject({ state: 'scoped', source: 'delhi' });
  expect(route({ ...input, registration: 'Unknown' }).state).toBe('confirm');
  expect(route({ ...input, event: 'Other Indian state or UT' }).state).toBe('confirm');
  expect(route({ ...input, relationship: 'Other or unsure' }).state).toBe('confirm');
  expect(route({ ...input, recordType: 'death' }).state).toBe('confirm');
  expect(route({ ...input, conflict: true }).state).toBe('review');
});

it('compares like-scoped claims and validates editorial packets', () => {
  const claim = { jurisdiction: 'Delhi', category: 'parent', scope: 'registration', claim: 'required' };
  expect(conflictingClaims(claim, { ...claim, claim: 'not required' })).toBe(true);
  expect(conflictingClaims(claim, { ...claim, scope: 'hospital', claim: 'not required' })).toBe(false);
  expect(conflictingClaims(claim, { ...claim, claim: 'unclear' })).toBe(false);
  expect(reviewPacket('parent', ['act', 'act'])).toBeNull();
  expect(reviewPacket('parent', ['act', 'delhi'], ['required', 'not required'], 'Delhi').status).toBe('Needs editorial review');
});
