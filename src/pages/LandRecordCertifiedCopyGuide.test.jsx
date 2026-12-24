import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import LandRecordCertifiedCopyGuide from './LandRecordCertifiedCopyGuide';

describe('LandRecordCertifiedCopyGuide', () => {
  it('renders the issue-specific workflow and safeguards', () => {
    const html = renderToStaticMarkup(<LandRecordCertifiedCopyGuide />);
    expect(html).toContain("Public Land Record Certified Copy Application Preparation Guide");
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
    const html = renderToStaticMarkup(<LandRecordCertifiedCopyGuide />);
    expect(html).toContain("https://dolr.gov.in/");
    expect(html).toContain("https://upbhulekh.gov.in/");
    expect(html).toContain("https://www.indiacode.nic.in/");
  });
});
