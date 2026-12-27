import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ContributorRecognitionDashboard from './ContributorRecognitionDashboard.jsx';
import { CONTRIBUTION_STATUSES, CONTRIBUTION_TYPES } from '../../data/contributorRankingConfig.js';

const sampleEvents = [
  {
    id: 'github:civic:pr:1',
    source: 'github',
    sourceType: 'pull_request',
    externalId: '1',
    username: 'asha-a11y',
    category: CONTRIBUTION_TYPES.ACCESSIBILITY,
    status: CONTRIBUTION_STATUSES.MERGED,
    title: 'Improve screen reader labels on checklist',
    htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/1',
    timestamp: '2026-03-01T10:00:00Z'
  },
  {
    id: 'github:civic:doc:2',
    source: 'github',
    sourceType: 'pull_request',
    externalId: '2',
    username: 'asha-a11y',
    category: CONTRIBUTION_TYPES.DOCUMENTATION,
    status: CONTRIBUTION_STATUSES.MERGED,
    title: 'Add plain-language RTI guide',
    htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/2',
    timestamp: '2026-03-05T10:00:00Z'
  },
  {
    id: 'github:civic:pr:3',
    source: 'github',
    sourceType: 'pull_request',
    externalId: '3',
    username: 'rohan-dev',
    category: CONTRIBUTION_TYPES.MERGED_CODE,
    subType: 'feature',
    status: CONTRIBUTION_STATUSES.MERGED,
    title: 'Add offline export helper',
    htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/3',
    timestamp: '2026-03-02T10:00:00Z'
  },
  {
    id: 'github:civic:spam:4',
    source: 'github',
    sourceType: 'pull_request',
    externalId: '4',
    username: 'rohan-dev',
    category: CONTRIBUTION_TYPES.MERGED_CODE,
    status: CONTRIBUTION_STATUSES.SPAM,
    title: 'Unrelated spam PR',
    htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/4',
    timestamp: '2026-03-04T10:00:00Z'
  }
];

describe('ContributorRecognitionDashboard (#6559)', () => {
  it('renders transparent disclaimers, all 9 categories, and plain-language rules', () => {
    const html = renderToStaticMarkup(<ContributorRecognitionDashboard events={sampleEvents} />);

    expect(html).toContain('Contributor Recognition Dashboard');
    expect(html).toContain('do not measure anyone’s personal worth');
    expect(html).toContain('never calculated from raw commit counts alone');
    expect(html).toContain('Merged Code');
    expect(html).toContain('Issue Resolution');
    expect(html).toContain('Documentation');
    expect(html).toContain('Testing &amp; QA');
    expect(html).toContain('Accessibility');
    expect(html).toContain('Design &amp; UX');
    expect(html).toContain('Research &amp; Verification');
    expect(html).toContain('Reviews &amp; Critique');
    expect(html).toContain('Community Support');
    expect(html).toContain('How Ties Are Handled');
    expect(html).toContain('@asha-a11y');
    expect(html).toContain('@rohan-dev');
  });

  it('honors custom configurable thresholds instead of hard-coded UI values', () => {
    const customConfig = {
      version: '9.9.9',
      tiers: [
        { id: 'STARTER', label: 'Starter', minScore: 0, certificateTitle: null, summary: 'Entry' },
        { id: 'CHAMP', label: 'Champion', minScore: 25, certificateTitle: 'Champion Cert', summary: 'Top' }
      ]
    };

    const html = renderToStaticMarkup(
      <ContributorRecognitionDashboard events={sampleEvents} config={customConfig} />
    );

    expect(html).toContain('Policy v9.9.9');
    expect(html).toContain('Champion');
    expect(html).toContain('25 pts');
  });

  it('renders personal progress view with qualifying vs excluded activity and attribution form', () => {
    const html = renderToStaticMarkup(
      <ContributorRecognitionDashboard
        events={sampleEvents}
        initialTab="progress"
        selectedContributor="rohan-dev"
      />
    );

    expect(html).toContain('role="progressbar"');
    expect(html).toContain('Qualifying Activity');
    expect(html).toContain('Add offline export helper');
    expect(html).toContain('Excluded Activity');
    expect(html).toContain('Unrelated spam PR');
    expect(html).toContain('Report an Attribution Error');
  });

  it('gates maintainer review tools and audit trail behind maintainer/admin roles', () => {
    const nonMaintainerHtml = renderToStaticMarkup(
      <ContributorRecognitionDashboard
        events={sampleEvents}
        initialTab="maintainer"
        currentUser={{ username: 'rohan-dev', role: 'contributor' }}
      />
    );

    expect(nonMaintainerHtml).toContain('Maintainer or admin permission required.');
    expect(nonMaintainerHtml).not.toContain('Apply Audited Adjustment');

    const maintainerHtml = renderToStaticMarkup(
      <ContributorRecognitionDashboard
        events={sampleEvents}
        initialTab="maintainer"
        currentUser={{ username: 'GoldRay19', role: 'maintainer' }}
      />
    );

    expect(maintainerHtml).toContain('Apply Audited Adjustment');
    expect(maintainerHtml).toContain('Immutable Maintainer Audit Trail');
    expect(maintainerHtml).toContain('Sync Badges &amp; Certificates');
  });

  it('renders positive, privacy-safe annual recap without exposing spam or demotions', () => {
    const html = renderToStaticMarkup(
      <ContributorRecognitionDashboard
        events={sampleEvents}
        initialTab="recap"
        periodLabel="2026 Annual Recap"
      />
    );

    expect(html).toContain('2026 Annual Recap');
    expect(html).toContain('Improve screen reader labels on checklist');
    expect(html).toContain('Add plain-language RTI guide');
    expect(html).toContain('Export Markdown');
    expect(html).not.toContain('Unrelated spam PR');
    expect(html).toContain('never exposed');
  });
});
