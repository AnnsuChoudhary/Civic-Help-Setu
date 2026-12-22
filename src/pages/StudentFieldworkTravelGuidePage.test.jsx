import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentFieldworkTravelGuidePage from './StudentFieldworkTravelGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentFieldworkTravelGuidePage />);

describe('StudentFieldworkTravelGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Education Travel Concession for Fieldwork and Study Visits Guide");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Record the official funding terms");
    expect(html).toContain("Funding type");
    expect(html).toContain("Notice date");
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
    expect(html.toLowerCase()).toContain("no general student reimbursement entitlement is assumed");
    expect(html.toLowerCase()).toContain("institution-specific example");
  });
});
