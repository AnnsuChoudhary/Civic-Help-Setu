import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ContributorMilestoneTimeline from './ContributorMilestoneTimeline';
import {
  EVENT_SOURCES,
  MILESTONE_TYPES,
  RECORD_AVAILABILITY,
  TIMELINE_VISIBILITY,
  VERIFICATION_STATUS,
} from '../../services/contributorMilestoneTimelineService';

const NOW_MS = Date.parse('2026-12-27T12:00:00.000Z');

const SAMPLE_PAGES = [
  [
    {
      id: 'm-1',
      username: 'ananya-old',
      accountId: 501,
      type: MILESTONE_TYPES.FIRST_CONTRIBUTION,
      title: 'First documentation fix',
      description: 'Clarified ration card portal instructions.',
      occurredAt: '2026-06-15T09:00:00.000Z',
      source: EVENT_SOURCES.GITHUB_COMMIT,
      workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/commit/abc123',
      workLabel: 'View commit',
    },
    {
      id: 'm-2',
      username: 'ananya-dev',
      accountId: 501,
      type: MILESTONE_TYPES.FIRST_MERGED_PR,
      title: 'First merged pull request',
      description: 'Improved keyboard focus on search filters.',
      occurredAt: '2026-10-20T10:00:00.000Z',
      source: EVENT_SOURCES.GITHUB_PR,
      prNumber: 320,
      evidenceDigest: 'dig_1a2b3c4d',
      workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/320',
      workLabel: 'View PR #320',
    },
    {
      id: 'm-3',
      username: 'ananya-dev',
      accountId: 501,
      type: MILESTONE_TYPES.MAINTAINER_RECOGNITION,
      title: 'Accessibility steward recognition',
      description: 'Confirmed by maintainers for thorough ARIA reviews.',
      occurredAt: '2026-12-10T11:00:00.000Z',
      source: EVENT_SOURCES.MAINTAINER_LEDGER,
      verificationStatus: VERIFICATION_STATUS.MAINTAINER_CONFIRMED,
      maintainerHandle: 'GoldRay19',
      recordAvailability: RECORD_AVAILABILITY.DELETED,
    },
  ],
];

const SAMPLE_CORRECTIONS = [
  {
    correctionOf: 'm-2',
    title: 'First merged pull request (a11y)',
    correctionNote: 'Clarified PR scope after audit.',
    correctedBy: 'GoldRay19',
  },
];

describe('ContributorMilestoneTimeline Component (#6562)', () => {
  it('renders an honest empty state without inventing milestones', () => {
    const html = renderToStaticMarkup(<ContributorMilestoneTimeline />);

    expect(html).toContain('Contributor Milestone Timeline');
    expect(html).toContain('No verified milestones recorded yet');
    expect(html).toContain('Automatically verified');
    expect(html).toContain('Maintainer-confirmed');
    expect(html).not.toContain('cmt-list');
  });

  it('renders chronological events with sources, verification status, rename attribution, and corrections', () => {
    const html = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{
          currentHandle: 'ananya-dev',
          accountId: 501,
          previousHandles: ['ananya-old'],
        }}
        pages={SAMPLE_PAGES}
        corrections={SAMPLE_CORRECTIONS}
        nowMs={NOW_MS}
      />,
    );

    expect(html).toContain('@ananya-dev&#x27;s Milestone Timeline');
    expect(html).toContain('Previously @ananya-old');
    expect(html).toContain('Recorded under <strong>@ananya-old</strong>');

    // Chronological order in rendered markup
    const idxFirst = html.indexOf('First documentation fix');
    const idxPr = html.indexOf('First merged pull request (a11y)');
    const idxMaint = html.indexOf('Accessibility steward recognition');
    expect(idxFirst).toBeGreaterThan(-1);
    expect(idxPr).toBeGreaterThan(idxFirst);
    expect(idxMaint).toBeGreaterThan(idxPr);

    // Source and verification labels
    expect(html).toContain('GitHub Commit');
    expect(html).toContain('GitHub Pull Request');
    expect(html).toContain('Maintainer Record');
    expect(html).toContain('Automatically verified');
    expect(html).toContain('Maintainer-confirmed');
    expect(html).toContain('Confirmed by <strong>@GoldRay19</strong>');
    expect(html).toContain('dig_1a2b3c4d');

    // Correction metadata
    expect(html).toContain('Corrected (v2)');
    expect(html).toContain('Clarified PR scope after audit.');
    expect(html).toContain('View prior version');

    // Safe external links
    expect(html).toContain('href="https://github.com/GoldRay19/Civic-Help-Setu/pull/320"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');

    // Deleted record explains missing link and omits dead URL
    expect(html).toContain('Record deleted — public link removed');
    expect(html).toContain('deleted or inaccessible public work');
  });

  it('renders interactive controls for date filtering, view modes, sort order, and sharing', () => {
    const html = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{ currentHandle: 'ananya-dev', accountId: 501 }}
        pages={SAMPLE_PAGES}
        nowMs={NOW_MS}
      />,
    );

    expect(html).toContain('id="cmt-date-preset"');
    expect(html).toContain('All time');
    expect(html).toContain('Last 30 days');
    expect(html).toContain('Last 90 days');
    expect(html).toContain('Last 12 months');
    expect(html).toContain('Custom range');
    expect(html).toContain('Expanded');
    expect(html).toContain('Compact');
    expect(html).toContain('Oldest first');
    expect(html).toContain('Share summary');
  });

  it('renders owner privacy controls and respects hidden events for owner vs public view', () => {
    const ownerHtml = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{ currentHandle: 'ananya-dev', accountId: 501 }}
        pages={SAMPLE_PAGES}
        initialPreferences={{ visibility: TIMELINE_VISIBILITY.PUBLIC, hiddenEventIds: ['m-1'] }}
        isOwner
        nowMs={NOW_MS}
      />,
    );

    expect(ownerHtml).toContain('Visibility: Public');
    expect(ownerHtml).toContain('Make private');
    expect(ownerHtml).toContain('Preview as public');
    expect(ownerHtml).toContain('Show hidden (1)');
    expect(ownerHtml).not.toContain('First documentation fix');
    expect(ownerHtml).toContain('First merged pull request');

    const publicHtml = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{ currentHandle: 'ananya-dev', accountId: 501 }}
        pages={SAMPLE_PAGES}
        initialPreferences={{ visibility: TIMELINE_VISIBILITY.PUBLIC, hiddenEventIds: ['m-1'] }}
        isOwner={false}
        nowMs={NOW_MS}
      />,
    );

    expect(publicHtml).not.toContain('Timeline privacy controls');
    expect(publicHtml).not.toContain('First documentation fix');
    expect(publicHtml).not.toContain('Show hidden');
    expect(publicHtml).toContain('First merged pull request');
  });

  it('redacts private timelines completely for non-owner public visitors', () => {
    const html = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{
          currentHandle: 'ananya-dev',
          accountId: 501,
          previousHandles: ['ananya-old'],
        }}
        pages={SAMPLE_PAGES}
        initialPreferences={{ visibility: TIMELINE_VISIBILITY.PRIVATE, hiddenEventIds: ['m-1'] }}
        isOwner={false}
        nowMs={NOW_MS}
      />,
    );

    expect(html).toContain('This milestone timeline is private');
    expect(html).not.toContain('First documentation fix');
    expect(html).not.toContain('First merged pull request');
    expect(html).not.toContain('Accessibility steward recognition');
    expect(html).not.toContain('Previously @ananya-old');
    expect(html).not.toContain('Visible milestones');
    expect(html).not.toContain('Share summary');
  });

  it('explains partially available histories when upstream sources fail without inventing data', () => {
    const html = renderToStaticMarkup(
      <ContributorMilestoneTimeline
        contributor={{ currentHandle: 'newcomer' }}
        pages={[]}
        sourceStatus={{ github_review: 'rate_limited' }}
        nowMs={NOW_MS}
      />,
    );

    expect(html).toContain('Milestone history could not be fully loaded');
    expect(html).toContain('GitHub Code Review');
    expect(html).toContain('No placeholder milestones have been invented');
  });
});
