import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentCareerCounsellingCentreGuidePage from './StudentCareerCounsellingCentreGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentCareerCounsellingCentreGuidePage />);

describe('StudentCareerCounsellingCentreGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Career Counselling and Guidance Centre Appointment Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Model Career Centre Anantapur");
    expect(html).toContain("District Employment Exchange");
    expect(html).toContain("career-district");
    expect(html).toContain("career-mode");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("guarantee recruitment");
    expect(html.toLowerCase()).toContain("appointment availability is not checked");
  });
});
