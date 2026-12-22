import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentMenstrualSupportGuidePage from './StudentMenstrualSupportGuidePage';

describe('StudentMenstrualSupportGuidePage', () => {
  it('renders the issue-specific guide with accessible sections and official starting points', () => {
    const html = renderToStaticMarkup(<StudentMenstrualSupportGuidePage />);
    expect(html).toContain("Student Menstrual Hygiene Support and Public Facility Access Navigator");
    expect(html).toContain('Your preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('role="note"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('does not present an unverified listing as currently available', () => {
    const html = renderToStaticMarkup(<StudentMenstrualSupportGuidePage />);
    expect(html).toContain('general guidance only');
    expect(html).toContain('not yet recorded');
    expect(html).toContain('does not infer local availability');
  });
});
