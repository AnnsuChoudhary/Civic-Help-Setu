import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import EligibilityFirstUseHint from './EligibilityFirstUseHint';

describe('EligibilityFirstUseHint', () => {
  it('explains what information a visitor may need', () => {
    const html = renderToStaticMarkup(<EligibilityFirstUseHint />);
    expect(html).toContain('Before you begin');
    expect(html).toContain('age, income, location, work, and documents');
  });

  it('clearly says results are not an official eligibility decision', () => {
    const html = renderToStaticMarkup(<EligibilityFirstUseHint />);
    expect(html).toContain('Results are indicative guidance, not an official decision.');
    expect(html).toContain('responsible authority');
  });

  it('uses a labelled region and decorative icons', () => {
    const html = renderToStaticMarkup(<EligibilityFirstUseHint />);
    expect(html).toContain('aria-labelledby="eligibility-first-use-title"');
    expect(html).toContain('aria-hidden="true"');
  });
});
