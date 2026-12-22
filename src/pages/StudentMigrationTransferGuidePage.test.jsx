import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentMigrationTransferGuidePage from './StudentMigrationTransferGuidePage';

const renderPage = () => renderToStaticMarkup(<StudentMigrationTransferGuidePage />);

describe('StudentMigrationTransferGuidePage', () => {
  it('renders the requested student workflow and official sources', () => {
    const html = renderPage();
    expect(html).toContain("Student University Migration and Inter-State Transfer Certificate Process Guide");
    expect(html).toContain('Official starting points');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Identify your transfer scenario");
    expect(html).toContain("One university to another university");
    expect(html).toContain("Eligibility certificate");
  });

  it('exposes accessible search or input controls', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('label');
  });

  it('communicates issue-specific safety limits', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("no single document is universally required");
    expect(html.toLowerCase()).toContain("not interchangeable");
  });
});
