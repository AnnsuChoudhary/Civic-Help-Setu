import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceCategoryIcon from './ServiceCategoryIcon.jsx';

describe('ServiceCategoryIcon', () => {
  it('uses a consistent square icon frame at the default size', () => {
    const html = renderToStaticMarkup(<ServiceCategoryIcon category="Health" />);
    expect(html).toContain('width:16px');
    expect(html).toContain('height:16px');
    expect(html).toContain('justify-content:center');
    expect(html).toContain('aria-hidden="true"');
  });

  it('preserves an explicitly requested icon size', () => {
    const html = renderToStaticMarkup(<ServiceCategoryIcon category="Transport" size={20} />);
    expect(html).toContain('width:20px');
    expect(html).toContain('height:20px');
  });
});
