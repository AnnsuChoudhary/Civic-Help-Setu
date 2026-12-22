import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentFeeReimbursementGuidePage from './StudentFeeReimbursementGuidePage';

describe('StudentFeeReimbursementGuidePage', () => {
  it('renders the claim workflow, document checklist and official sources', () => {
    const html = renderToStaticMarkup(<StudentFeeReimbursementGuidePage />);
    expect(html).toContain('Student State Fee-Reimbursement Claim Checklist');
    expect(html).toContain('Document readiness checklist');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('National Scholarship Portal');
    expect(html).toContain('no payment or eligibility guarantee');
  });
});
