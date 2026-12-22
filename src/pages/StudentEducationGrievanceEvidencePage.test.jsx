import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentEducationGrievanceEvidencePage from './StudentEducationGrievanceEvidencePage';

const renderPage = () => renderToStaticMarkup(<StudentEducationGrievanceEvidencePage />);

describe('StudentEducationGrievanceEvidencePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Education Grievance Evidence and Acknowledgement Checklist");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Private grievance chronology");
    expect(html).toContain("Export chronology");
    expect(html).toContain("Delete all entries");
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
    expect(html.toLowerCase()).toContain("not saved after leaving");
    expect(html.toLowerCase()).toContain("do not enter aadhaar numbers");
  });
});
