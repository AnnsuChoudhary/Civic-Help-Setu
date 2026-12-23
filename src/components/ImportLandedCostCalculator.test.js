import { describe, expect, it } from 'vitest';
import { calculateImportLandedCost } from './ImportLandedCostCalculator.jsx';

describe('calculateImportLandedCost', () => {
  it('calculates the illustrative duty stack and per-unit landed cost', () => {
    const result = calculateImportLandedCost({
      goods: '100000', freight: '8000', insurance: '1000', additions: '0',
      bcdRate: '10', swsRate: '10', otherLevy: '0', igstRate: '18',
      localCharges: '2500', quantity: '2',
    });
    expect(result.valid).toBe(true);
    expect(result.totals.assessableValue).toBe(109000);
    expect(result.totals.basicCustomsDuty).toBe(10900);
    expect(result.totals.socialWelfareSurcharge).toBe(1090);
    expect(result.totals.illustrativeIgstBase).toBe(120990);
    expect(result.totals.importIgst).toBeCloseTo(21778.2);
    expect(result.totals.landedCost).toBeCloseTo(145268.2);
    expect(result.totals.perUnitLandedCost).toBeCloseTo(72634.1);
  });

  it('rejects negative values, non-numeric values and zero quantity', () => {
    expect(calculateImportLandedCost({ ...base, goods: '-1' }).valid).toBe(false);
    expect(calculateImportLandedCost({ ...base, freight: 'not-a-number' }).valid).toBe(false);
    expect(calculateImportLandedCost({ ...base, quantity: '0' }).valid).toBe(false);
  });

  it('rejects rates above 100 percent', () => {
    const result = calculateImportLandedCost({ ...base, igstRate: '101' });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Rates');
  });
});

const base = {
  goods: '1000', freight: '100', insurance: '10', additions: '0',
  bcdRate: '10', swsRate: '10', otherLevy: '0', igstRate: '18',
  localCharges: '0', quantity: '1',
};
