import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import GovernmentResponsibilityExplainer from './GovernmentResponsibilityExplainer';

describe('GovernmentResponsibilityExplainer', () => {
  it('renders a collapsed accessible explainer control', () => {
    const html = renderToStaticMarkup(<GovernmentResponsibilityExplainer />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Central, State and Local Government');
    expect(html).not.toContain('Central Government</h3>');
  });

  it('exposes the content region and cautions when expanded state is rendered through its initial state', () => {
    const html = renderToStaticMarkup(<GovernmentResponsibilityExplainer />);
    expect(html).toContain('aria-controls="government-responsibility-content"');
    expect(html).toContain('A quick guide to the levels shown in service records');
  });
});
