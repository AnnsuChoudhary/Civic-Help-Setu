import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentInternshipAccommodationGuidePage from './StudentInternshipAccommodationGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentInternshipAccommodationGuidePage />);

describe('StudentInternshipAccommodationGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Internship Accessibility Accommodation Request Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Optional accommodation request draft");
    expect(html).toContain("Adjustment requested");
    expect(html).toContain("Draft preview");
    expect(html).toContain("Download draft");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("diagnosis");
    expect(html.toLowerCase()).toContain("not a legal form");
    expect(html.toLowerCase()).toContain("page session");
  });
});
