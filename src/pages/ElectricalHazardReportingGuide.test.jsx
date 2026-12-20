import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ElectricalHazardReportingGuide from './ElectricalHazardReportingGuide';

describe('ElectricalHazardReportingGuide', () => {
  it('renders urgent safety guidance before the report preparation form', () => {
    const html = renderToStaticMarkup(<ElectricalHazardReportingGuide />);
    expect(html).toContain('Immediate danger');
    expect(html).toContain('Do not touch');
    expect(html).toContain('Prepare a safe report from a distance');
  });

  it('does not request photograph upload or close-up evidence', () => {
    const html = renderToStaticMarkup(<ElectricalHazardReportingGuide />);
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('upload photograph');
  });
});
