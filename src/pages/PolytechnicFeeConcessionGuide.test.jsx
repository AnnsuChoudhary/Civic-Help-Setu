import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PolytechnicFeeConcessionGuide from './PolytechnicFeeConcessionGuide';

describe('PolytechnicFeeConcessionGuide', () => {
  it('renders the issue-specific workflow and safeguards', () => {
    const html = renderToStaticMarkup(<PolytechnicFeeConcessionGuide />);
    expect(html).toContain("Government Polytechnic Fee Concession and Refund Enquiry Checklist");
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
    const html = renderToStaticMarkup(<PolytechnicFeeConcessionGuide />);
    expect(html).toContain("https://www.aicte-india.org/");
    expect(html).toContain("https://scholarships.gov.in/");
    expect(html).toContain("https://www.india.gov.in/official-website-states-and-union-territories");
  });
});
