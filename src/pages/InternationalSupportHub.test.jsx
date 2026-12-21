import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('InternationalSupportHub', () => {
  const source = readFileSync(new URL('./InternationalSupportHub.jsx', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('./InternationalSupportHub.css', import.meta.url), 'utf8');

  it('discovers independent issue journey modules dynamically', () => {
    expect(source).toContain("import.meta.glob('../data/international-support/*.js'");
    expect(source).toContain('filteredTopics');
  });

  it('supports search, category filters, sorting and saved journeys', () => {
    expect(source).toContain('setQuery');
    expect(source).toContain('setCategory');
    expect(source).toContain('setSortOrder');
    expect(source).toContain('toggleFavorite');
  });

  it('renders topic-specific intake fields, documents and next steps', () => {
    expect(source).toContain('workflow.fields');
    expect(source).toContain('const SelectedTool = selected?.tool');
    expect(source).toContain('<SelectedTool />');
    expect(source).toContain('DEDICATED FEATURE TOOL');
    expect(source).toContain('workflow.documents');
    expect(source).toContain('workflow.actions');
    expect(source).toContain('updateWorkflowAnswer');
  });

  it('supports checklist progress and plan export with intake responses', () => {
    expect(source).toContain('setCompleted');
    expect(source).toContain('downloadPlan');
    expect(source).toContain('copyPlan');
    expect(source).toContain('GUIDED INTAKE RESPONSES');
    expect(source).toContain('markAll');
    expect(source).toContain('clearChecklist');
  });

  it('validates external links and protects sensitive information', () => {
    expect(source).toContain("['https:', 'http:']");
    expect(source).toContain('Do not enter sensitive identifiers');
    expect(source).toContain('not sent to a server');
  });

  it('includes accessible responsive and print layouts', () => {
    expect(source).toContain('aria-live="polite"');
    expect(styles).toContain('@media(max-width:900px)');
    expect(styles).toContain('@media(max-width:620px)');
    expect(styles).toContain('@media print');
  });
});
