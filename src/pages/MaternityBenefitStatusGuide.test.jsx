import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import MaternityBenefitStatusGuide from './MaternityBenefitStatusGuide';

describe('MaternityBenefitStatusGuide', () => {
  it('renders the issue-specific workflow and safeguards', () => {
    const html = renderToStaticMarkup(<MaternityBenefitStatusGuide />);
    expect(html).toContain("Government Maternity Benefit Application Status and Escalation Guide");
    expect(html).toContain('Who is responsible?');
    expect(html).toContain('Step-by-step process');
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Last verified locally: not yet verified');
    expect(html).toContain('Live source status is not connected');
    expect(html).toContain('never disclose passwords or OTPs');
    expect(html).toContain('Print this guide');
    expect(html).toContain('role="status"');
  });

  it('includes official programme or authority source links', () => {
    const html = renderToStaticMarkup(<MaternityBenefitStatusGuide />);
    expect(html).toContain("https://wcd.gov.in/");
    expect(html).toContain("https://pmmvy.wcd.gov.in/");
  });
});
