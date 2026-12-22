import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import OfficialSourcesList from './OfficialSourcesList.jsx';

vi.mock('../../services/sourceVerificationService', () => ({
  getServiceSourceMetadata: () => ({
    sources: [{
      name: 'National Service Portal',
      cleanUrl: 'https://services.example.gov.in',
      domain: 'services.example.gov.in',
      isGovDomain: true,
      lastVerified: '2026-12-01',
    }],
    formattedLastVerified: '1 Dec 2026',
    freshness: {
      label: 'Recently verified',
      badgeBg: 'rgba(16, 185, 129, 0.1)',
      color: '#10b981',
    },
    hasSources: true,
  }),
}));

describe('OfficialSourcesList action wording', () => {
  it('uses the canonical official portal label while preserving external-link context', () => {
    const html = renderToStaticMarkup(<OfficialSourcesList service={{ id: 'sample' }} />);
    expect(html).toContain('Visit official portal');
    expect(html).toContain('aria-label="Visit official source: National Service Portal on services.example.gov.in (opens in new tab)"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('keeps the linked source name and domain visible beside the action', () => {
    const html = renderToStaticMarkup(<OfficialSourcesList service={{ id: 'sample' }} />);
    expect(html).toContain('National Service Portal');
    expect(html).toContain('services.example.gov.in');
  });
});
