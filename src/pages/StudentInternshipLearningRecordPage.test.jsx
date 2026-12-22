import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentInternshipLearningRecordPage from './StudentInternshipLearningRecordPage';

const renderPage = () => renderToStaticMarkup(<StudentInternshipLearningRecordPage />);

describe('StudentInternshipLearningRecordPage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Internship Learning-Plan and Supervisor Feedback Record Template");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Learning objectives");
    expect(html).toContain("Task and learning log");
    expect(html).toContain("Supervisor feedback");
    expect(html).toContain("Export learning record");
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
    expect(html.toLowerCase()).toContain("non-official template");
    expect(html.toLowerCase()).toContain("nothing is uploaded");
  });
});
