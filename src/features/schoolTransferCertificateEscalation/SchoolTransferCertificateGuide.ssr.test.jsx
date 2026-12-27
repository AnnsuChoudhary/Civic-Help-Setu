import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SchoolTransferCertificateGuide from './SchoolTransferCertificateGuide.jsx';

describe('SchoolTransferCertificateGuide SSR', () => {
  it('renders cleanly to HTML string without window/localStorage crashes', () => {
    const html = renderToString(
      <StaticRouter location="/school-transfer-certificate-follow-up">
        <SchoolTransferCertificateGuide referenceDate="2026-12-27" />
      </StaticRouter>
    );
    expect(html).toContain('Public School Transfer Certificate Delay Resolution Guide');
    expect(html).toContain('Independent Civic-Information Platform');
    expect(html).toContain('RTE Act 2009');
    expect(html).toContain('Required preparation items');
    expect(html).toContain('Optional supporting items');
    expect(html).toContain('Checklist completion');
    expect(html).toContain('School management type');
  });

  it('renders error, loading, and empty states safely in SSR', () => {
    const html = renderToString(
      <StaticRouter location="/school-transfer-certificate-follow-up">
        <SchoolTransferCertificateGuide
          referenceDate="2026-12-27"
          initialRecords={[]}
          initialLoading={true}
          initialError="Simulated timeout"
        />
      </StaticRouter>
    );
    expect(html).toContain('Loading jurisdiction rules');
    expect(html).toContain('Simulated timeout');
    expect(html).toContain('No source records match the selected filter');
  });
});
