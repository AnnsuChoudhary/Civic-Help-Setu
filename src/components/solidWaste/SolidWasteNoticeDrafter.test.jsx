import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SolidWasteNoticeDrafter from './SolidWasteNoticeDrafter.jsx';

describe('SolidWasteNoticeDrafter field guidance', () => {
  it('explains the purpose and safe use of jurisdiction and location fields', () => {
    const html = renderToStaticMarkup(<SolidWasteNoticeDrafter />);
    expect(html).toContain('Describe the public dump site using a landmark or survey reference');
    expect(html).toContain('responsible urban local body');
    expect(html).toContain('published territorial jurisdiction');
    expect(html).toContain('official name and regional office');
  });
});
