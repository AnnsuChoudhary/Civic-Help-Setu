import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ReraPetitionDrafter from './ReraPetitionDrafter.jsx';

describe('ReraPetitionDrafter authority details', () => {
  it('renders aligned official authority, portal and rules references', () => {
    const html = renderToStaticMarkup(<ReraPetitionDrafter />);
    expect(html).toContain('Official RERA authority details');
    expect(html).toContain('Responsible authority');
    expect(html).toContain('Official portal');
    expect(html).toContain('Applicable rules reference');
    expect(html).toContain('mahaonline.gov.in');
  });
});
