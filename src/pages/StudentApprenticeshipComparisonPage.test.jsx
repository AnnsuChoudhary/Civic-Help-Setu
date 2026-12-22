import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentApprenticeshipComparisonPage from './StudentApprenticeshipComparisonPage';

describe('StudentApprenticeshipComparisonPage', () => {
  it('renders the issue-specific comparison and official source routes', () => {
    const html = renderToStaticMarkup(<StudentApprenticeshipComparisonPage />);
    expect(html).toContain("Student Apprenticeship Trade and Establishment Discovery Comparison");
    expect(html).toContain('Official discovery portals');
    expect(html).toContain('https://');
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it('includes accessible search, checklist and follow-up state controls', () => {
    const html = renderToStaticMarkup(<StudentApprenticeshipComparisonPage />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('portal-search');
    expect(html).toContain('progress');
    expect(html).toContain('reminder');
  });
  it('states issue-specific safeguards', () => {
    const html = renderToStaticMarkup(<StudentApprenticeshipComparisonPage />);
    expect(html.toLowerCase()).toContain('does not confirm a current vacancy');
    expect(html.toLowerCase()).toContain('passwords');
    expect(html).toContain('not sent to any portal');
  });
});
