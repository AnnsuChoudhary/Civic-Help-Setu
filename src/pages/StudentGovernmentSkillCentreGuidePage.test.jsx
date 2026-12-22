import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentGovernmentSkillCentreGuidePage from './StudentGovernmentSkillCentreGuidePage';

describe('StudentGovernmentSkillCentreGuidePage', () => {
  it('renders the issue-specific comparison and official source routes', () => {
    const html = renderToStaticMarkup(<StudentGovernmentSkillCentreGuidePage />);
    expect(html).toContain("Student Government Skill Training Centre Discovery and Enrolment Guide");
    expect(html).toContain('Official discovery portals');
    expect(html).toContain('https://');
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it('includes accessible search, checklist and follow-up state controls', () => {
    const html = renderToStaticMarkup(<StudentGovernmentSkillCentreGuidePage />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('portal-search');
    expect(html).toContain('progress');
    expect(html).toContain('reminder');
  });
  it('states issue-specific safeguards', () => {
    const html = renderToStaticMarkup(<StudentGovernmentSkillCentreGuidePage />);
    expect(html.toLowerCase()).toContain('not a guarantee');
    expect(html.toLowerCase()).toContain('passwords');
    expect(html).toContain('not sent to any portal');
  });
});
