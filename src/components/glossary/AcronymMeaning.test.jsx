import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AcronymMeaning from './AcronymMeaning';

describe('AcronymMeaning', () => {
  it('separates a plain-language meaning from the expanded form', () => {
    const html = renderToStaticMarkup(<AcronymMeaning entry={{
      acronym: 'NOC',
      expandedForm: 'No Objection Certificate',
      plainLanguageExplanation: 'A letter confirming that an authority has no objection.',
    }} />);
    expect(html).toContain('In everyday language:');
    expect(html).toContain('A letter confirming that an authority has no objection.');
  });

  it('renders optional examples and related terms only when supplied', () => {
    const html = renderToStaticMarkup(<AcronymMeaning entry={{
      plainLanguageExplanation: 'A short explanation.',
      examples: ['A bank letter'],
      relatedTerms: ['NOC'],
    }} />);
    expect(html).toContain('Example');
    expect(html).toContain('A bank letter');
    expect(html).toContain('Related terms:');
  });

  it('does not invent missing examples or meanings', () => {
    expect(renderToStaticMarkup(<AcronymMeaning entry={{ acronym: 'XYZ' }} />)).toBe('');
    const html = renderToStaticMarkup(<AcronymMeaning entry={{ plainLanguageExplanation: 'Only supplied meaning.' }} />);
    expect(html).not.toContain('Example');
    expect(html).not.toContain('Related terms');
  });
});
