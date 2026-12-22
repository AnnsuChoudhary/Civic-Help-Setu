import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentPublicFellowshipGuidePage from './StudentPublicFellowshipGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentPublicFellowshipGuidePage />);

describe('StudentPublicFellowshipGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student Public Fellowship Joining, Renewal and Exit Checklist");
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Fellowship stage planner");
    expect(html).toContain("Joining");
    expect(html).toContain("Renewal / continuation");
    expect(html).toContain("Exit / completion");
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
    expect(html.toLowerCase()).toContain("icmr");
    expect(html.toLowerCase()).toContain("no stipend, renewal or employment benefit is guaranteed");
  });
});
