import { describe, it, expect } from 'vitest';
import { checklist, sources } from './orders';
describe('CAQM Stage III archive', () => {
  const review = (date, place = 'NCT of Delhi', role = 'Residents') => checklist(date, place, role);
  it.each(['2026-11-05', '2026-11-18', '2026-11-31', '', '2027-11-10'])(
    'gives no checklist outside the order on %s',
    (date) => {
      expect(review(date).items).toEqual([]);
    },
  );
  it('labels both changes during the day', () => {
    expect(review('2026-11-06').status).toMatch(/began on issue/);
    expect(review('2026-11-17').status).toMatch(/ended on issue/);
  });
  it('distinguishes school districts from traffic zones', () => {
    const day = '2026-11-10';
    expect(review(day, 'Sonipat', 'Schools').items.flat().join(' ')).toMatch(
      /could consider.*personal use/,
    );
    expect(review(day, 'Faridabad', 'Schools').items[0][1]).toContain('Arrange hybrid');
    expect(review(day, 'Elsewhere within NCR').items[0][1]).toContain('outside');
    expect(review(day, '').items).toEqual([]);
  });
  it('limits freight restrictions to Delhi', () => {
    const business = (place) => review('2026-11-12', place, 'Businesses').items.flat().join(' ');
    expect(business('NCT of Delhi')).toMatch(/Freight.*minor indoor/);
    expect(business('Sonipat')).not.toContain('Freight');
  });
  it('preserves the original PDFs', async () => {
    const { readFileSync } = await import('node:fs');
    for (const { id } of sources)
      expect(
        readFileSync('public/air-pollution-orders/' + id + '.pdf').toString('ascii', 0, 5),
      ).toBe('%PDF-');
  });
});
