import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import CivicFormGeneratorModal from './CivicFormGeneratorModal';

describe('CivicFormGeneratorModal form sections', () => {
  it('groups applicant, contact and application fields under clear section headings', () => {
    const html = renderToStaticMarkup(
      <CivicFormGeneratorModal isOpen onClose={vi.fn()} />
    );

    expect(html).toContain('Applicant details');
    expect(html).toContain('Contact and address');
    expect(html).toContain('Application and authority details');
    expect(html).toContain('<fieldset');
    expect(html).toContain('aria-labelledby="civic-form-section-0"');
  });

  it('keeps field labels and help text associated within each section', () => {
    const html = renderToStaticMarkup(
      <CivicFormGeneratorModal isOpen onClose={vi.fn()} />
    );

    expect(html).toContain('for="civic-form-field-applicantName"');
    expect(html).toContain('id="civic-form-field-pincode-help"');
    expect(html).toContain('aria-describedby="civic-form-field-pincode-help"');
  });
});
