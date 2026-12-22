import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentFeeWaiverRenewalGuidePage from './StudentFeeWaiverRenewalGuidePage';
describe('StudentFeeWaiverRenewalGuidePage',()=>{it('renders the issue-specific guide, checklist and official sources',()=>{const html=renderToStaticMarkup(<StudentFeeWaiverRenewalGuidePage/>);expect(html).toContain("Student Public University Fee Waiver Renewal and Continuation Guide");expect(html).toContain('Preparation checklist');expect(html).toContain('Official starting points');expect(html).toContain('rel="noopener noreferrer"');expect(html).toContain('Renewal, suspension and appeal scenario planner');expect(html).toContain('No universal attendance');expect(html).toContain('fee waiver');});});
