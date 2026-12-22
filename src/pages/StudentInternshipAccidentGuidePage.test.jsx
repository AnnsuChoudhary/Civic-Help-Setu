import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentInternshipAccidentGuidePage from './StudentInternshipAccidentGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentInternshipAccidentGuidePage />);

describe('StudentInternshipAccidentGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Internship Workplace Accident Reporting and Support Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Private, non-medical incident note");
    expect(html).toContain("Internship arrangement");
    expect(html).toContain("Download incident note");
    expect(html).toContain("Delete note");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('role="status"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("112");
    expect(html.toLowerCase()).toContain("no medical details");
    expect(html.toLowerCase()).toContain("no legal conclusion");
  });
});
