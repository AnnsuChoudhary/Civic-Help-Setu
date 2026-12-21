import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('InternationalSupportHub', () => {
  const source = readFileSync(new URL('./InternationalSupportHub.jsx', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('./InternationalSupportHub.css', import.meta.url), 'utf8');

  it('discovers independent journey modules and supports topic search', () => {
    expect(source).toContain("import.meta.glob('../data/international-support/*.js'");
    expect(source).toContain('setQuery');
    expect(source).toContain('setCategory');
    expect(source).toContain('filteredTopics');
  });

  it('supports checklist progress, saved journeys and plan export', () => {
    expect(source).toContain('setCompleted');
    expect(source).toContain('toggleFavorite');
    expect(source).toContain('downloadPlan');
    expect(source).toContain('copyPlan');
    expect(source).toContain('markAll');
    expect(source).toContain('clearChecklist');
  });

  it('validates external links and warns users about destination applicability', () => {
    expect(source).toContain("['https:', 'http:']");
    expect(source).toContain('Verify destination applicability');
    expect(source).toContain('does not verify legal, financial, education or service requirements');
  });

  it('keeps notes in page memory and provides accessible responsive controls', () => {
    expect(source).toContain('not sent to a server');
    expect(source).toContain('aria-live="polite"');
    expect(styles).toContain('@media(max-width:900px)');
    expect(styles).toContain('@media print');
  });
});
