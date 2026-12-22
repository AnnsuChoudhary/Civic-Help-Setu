import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentCareerFairRegistrationGuidePage from './StudentCareerFairRegistrationGuidePage';

describe('StudentCareerFairRegistrationGuidePage', () => {
  it('renders the issue-specific workflow and official source links', () => {
    const html = renderToStaticMarkup(<StudentCareerFairRegistrationGuidePage />);
    expect(html).toContain("Student Career Fair and Government Employment Exchange Registration Guide");
    expect(html).toContain('Registration and verification workflow');
    expect(html).toContain('https://www.ncs.gov.in/');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('provides accessible filtering, checklist and local follow-up controls', () => {
    const html = renderToStaticMarkup(<StudentCareerFairRegistrationGuidePage />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('authority-search');
    expect(html).toContain('application-stage');
    expect(html).toContain('followup-notes');
  });

  it('states the non-guarantee and privacy safeguards', () => {
    const html = renderToStaticMarkup(<StudentCareerFairRegistrationGuidePage />);
    expect(html.toLowerCase()).toContain('not a job offer');
    expect(html.toLowerCase()).toContain('passwords');
    expect(html).toContain('no application or complaint is submitted');
  });
});
