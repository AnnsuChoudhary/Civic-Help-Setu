import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentTransportSafetyGuidePage from './StudentTransportSafetyGuidePage';

describe('StudentTransportSafetyGuidePage', () => {
  it('puts emergency help before the reporting checklist', () => {
    const html = renderToStaticMarkup(<StudentTransportSafetyGuidePage />);
    expect(html.indexOf('Immediate danger?')).toBeLessThan(html.indexOf('Private evidence checklist'));
    expect(html).toContain('112 emergency response');
    expect(html).toContain('No complaint is sent by this guide');
    expect(html).toContain('role="alert"');
  });
});
