import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentFeeWaiverRenewalGuidePage from './StudentFeeWaiverRenewalGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentFeeWaiverRenewalGuidePage />);

describe('StudentFeeWaiverRenewalGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public University Fee Waiver Renewal and Continuation Guide");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Renewal, suspension and appeal scenario planner");
    expect(html).toContain("Waiver suspended / discontinued");
    expect(html).toContain("Deadline may have been missed");
  });

  it('exposes labelled controls and an accessible progress announcement', () => {
    const html = renderPage();
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('Print checklist');
    expect(html).toContain('id="guide-search"');
  });

  it('communicates the issue-specific safeguards and limitations', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("no universal attendance");
    expect(html.toLowerCase()).toContain("does not decide eligibility");
  });
});
