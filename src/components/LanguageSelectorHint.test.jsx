import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import LanguageSelectorHint from './LanguageSelectorHint';

describe('LanguageSelectorHint', () => {
  it('explains the scope of the language selector in plain language', () => {
    const html = renderToStaticMarkup(<LanguageSelectorHint />);
    expect(html).toContain('role="note"');
    expect(html).toContain('Changes the interface labels only.');
    expect(html).toContain('Service names, requirements, and official');
  });

  it('does not promise that every service document is translated', () => {
    const html = renderToStaticMarkup(<LanguageSelectorHint />);
    expect(html).toContain('remain in the language provided by their source');
    expect(html).not.toContain('all services are translated');
  });
});
