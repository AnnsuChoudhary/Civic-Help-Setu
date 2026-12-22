import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentDeviceAccessGuidePage from './StudentDeviceAccessGuidePage';

describe('StudentDeviceAccessGuidePage', () => {
  it('renders accessible device access guidance and official links', () => {
    const html = renderToStaticMarkup(<StudentDeviceAccessGuidePage />);
    expect(html).toContain('Student Digital Device Lending and Public Computer-Lab Access Guide');
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
