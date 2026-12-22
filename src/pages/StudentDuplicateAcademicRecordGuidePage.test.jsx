import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentDuplicateAcademicRecordGuidePage from './StudentDuplicateAcademicRecordGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentDuplicateAcademicRecordGuidePage />);

describe('StudentDuplicateAcademicRecordGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Duplicate Marksheet and Academic Transcript Public-Service Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Choose the document service");
    expect(html).toContain("Duplicate marksheet");
    expect(html).toContain("Official transcript");
    expect(html).toContain("Application stage");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("do not enter roll numbers");
    expect(html.toLowerCase()).toContain("requirements vary by issuer");
  });
});
