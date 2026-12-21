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

  it('does not imply that the checker submits an application', () => {
    const html = renderToStaticMarkup(<EligibilityFirstUseHint />);
    expect(html).not.toContain('submit your application');
    expect(html).not.toContain('guaranteed approval');
  });

  it('keeps the guidance concise and avoids collecting personal values in the hint', () => {
    const html = renderToStaticMarkup(<EligibilityFirstUseHint />);
    expect(html).not.toContain('Enter your Aadhaar number');
    expect(html).not.toContain('Enter your bank account');
    expect(html).toContain('review your answers');
  });

});