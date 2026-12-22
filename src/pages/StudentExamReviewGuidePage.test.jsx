import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentExamReviewGuidePage from './StudentExamReviewGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentExamReviewGuidePage />);

describe('StudentExamReviewGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Examination Revaluation and Answer-Script Inspection Guide");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Authority-specific deadline check");
    expect(html).toContain("Marks verification / recounting");
    expect(html).toContain("Answer-script inspection");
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
    expect(html.toLowerCase()).toContain("marks may remain unchanged");
    expect(html.toLowerCase()).toContain("deadline status");
  });
});
