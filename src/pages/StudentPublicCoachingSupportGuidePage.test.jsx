import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentPublicCoachingSupportGuidePage from './StudentPublicCoachingSupportGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentPublicCoachingSupportGuidePage />);

describe('StudentPublicCoachingSupportGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Competitive-Exam Coaching Support and Fee Assistance Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Compare the type of support");
    expect(html).toContain("Free coaching delivered by approved centre");
    expect(html).toContain("Fee reimbursement after payment");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("archived notices");
    expect(html.toLowerCase()).toContain("no private coaching provider is endorsed");
  });
});
