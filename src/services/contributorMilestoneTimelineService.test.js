import { describe, it, expect, vi } from 'vitest';
import { ContributorBadgeLedger } from './contributorBadgeService.js';
import {
  MILESTONE_TYPES,
  VERIFICATION_STATUS,
  EVENT_SOURCES,
  RECORD_AVAILABILITY,
  TIMELINE_VISIBILITY,
  DATE_PRESETS,
  buildContributorTimeline,
  buildShareableSummary,
  buildShareableTimelineUrl,
  filterTimelineByDate,
  loadPrivacyPreferences,
  savePrivacyPreferences,
  sanitizePublicWorkUrl,
  sortMilestoneEvents,
} from './contributorMilestoneTimelineService.js';

const NOW_MS = Date.parse('2026-12-27T12:00:00.000Z');

describe('contributorMilestoneTimelineService (#6562)', () => {
  describe('ordering and pagination deduplication', () => {
    it('deduplicates events across paginated API responses and delayed webhooks and orders chronologically', () => {
      const page1 = [
        {
          id: 'ev-release-2',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.RELEASE_PARTICIPATION,
          title: 'Contributed to v2.4.0 release',
          description: 'Shipped accessibility updates for district guide cards.',
          occurredAt: '2026-09-15T10:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_RELEASE,
          releaseTag: 'v2.4.0',
          workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/releases/tag/v2.4.0',
        },
        {
          id: 'ev-pr-1',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.FIRST_MERGED_PR,
          title: 'First merged pull request',
          occurredAt: '2026-06-10T08:30:00.000Z',
          source: EVENT_SOURCES.GITHUB_PR,
          prNumber: 120,
          workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/120',
        },
      ];

      // Page 2 repeats release event (different local id, same releaseTag) and adds first contribution
      const page2 = [
        {
          id: 'ev-release-dup',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.RELEASE_PARTICIPATION,
          title: 'Contributed to v2.4.0 release',
          occurredAt: '2026-09-15T10:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_RELEASE,
          releaseTag: 'v2.4.0',
        },
        {
          id: 'ev-first-contrib',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.FIRST_CONTRIBUTION,
          title: 'First contribution opened',
          occurredAt: '2026-06-08T14:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_COMMIT,
          commitSha: 'abc1234',
        },
      ];

      // Delayed webhook delivers an earlier review + replays the first PR with maintainer confirmation
      const webhookEvents = [
        {
          id: 'wh-pr-1-replay',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.FIRST_MERGED_PR,
          title: 'First merged pull request',
          occurredAt: '2026-06-10T08:30:00.000Z',
          receivedAt: '2026-09-20T09:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_PR,
          prNumber: 120,
          workLabel: 'View PR #120',
        },
        {
          id: 'wh-review-delayed',
          username: 'asha-dev',
          accountId: 4201,
          type: MILESTONE_TYPES.FIRST_REVIEW,
          title: 'First peer code review',
          occurredAt: '2026-07-02T12:00:00.000Z',
          receivedAt: '2026-10-01T18:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_REVIEW,
          reviewId: 8891,
          workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/145#pullrequestreview-8891',
        },
      ];

      const timeline = buildContributorTimeline({
        contributor: { currentHandle: 'asha-dev', accountId: 4201 },
        pages: [page1, page2],
        webhookEvents,
        sortOrder: 'asc',
        nowMs: NOW_MS,
      });

      expect(timeline.events).toHaveLength(4);
      expect(timeline.ingestStats.duplicatesMerged).toBe(2);
      expect(timeline.events.map((e) => e.type)).toEqual([
        MILESTONE_TYPES.FIRST_CONTRIBUTION,
        MILESTONE_TYPES.FIRST_MERGED_PR,
        MILESTONE_TYPES.FIRST_REVIEW,
        MILESTONE_TYPES.RELEASE_PARTICIPATION,
      ]);
      // Metadata from delayed replay enriched the merged record
      const firstPr = timeline.events.find((e) => e.type === MILESTONE_TYPES.FIRST_MERGED_PR);
      expect(firstPr.workLabel).toBe('View PR #120');
      expect(firstPr.workUrl).toBe('https://github.com/GoldRay19/Civic-Help-Setu/pull/120');
    });

    it('breaks identical-timestamp ties deterministically by milestone rank and supports descending order', () => {
      const sameTime = '2026-08-01T10:00:00.000Z';
      const timelineAsc = buildContributorTimeline({
        contributor: { currentHandle: 'ravi' },
        pages: [
          [
            {
              id: 'ev-review',
              username: 'ravi',
              type: MILESTONE_TYPES.FIRST_REVIEW,
              title: 'First review',
              occurredAt: sameTime,
              source: EVENT_SOURCES.GITHUB_REVIEW,
            },
            {
              id: 'ev-contrib',
              username: 'ravi',
              type: MILESTONE_TYPES.FIRST_CONTRIBUTION,
              title: 'First contribution',
              occurredAt: sameTime,
              source: EVENT_SOURCES.GITHUB_COMMIT,
            },
          ],
        ],
        sortOrder: 'asc',
      });

      expect(timelineAsc.events.map((e) => e.id)).toEqual(['ev-contrib', 'ev-review']);

      const desc = sortMilestoneEvents(timelineAsc.events, 'desc');
      expect(desc.map((e) => e.id)).toEqual(['ev-review', 'ev-contrib']);
    });

    it('keeps the earliest verified timestamp when duplicate singleton first_* events arrive out of order', () => {
      const timeline = buildContributorTimeline({
        contributor: { currentHandle: 'meera' },
        pages: [
          [
            {
              id: 'pr-later',
              username: 'meera',
              type: MILESTONE_TYPES.FIRST_MERGED_PR,
              title: 'Merged PR #55',
              occurredAt: '2026-05-10T10:00:00.000Z',
              prNumber: 55,
              source: EVENT_SOURCES.GITHUB_PR,
            },
          ],
        ],
        webhookEvents: [
          {
            id: 'pr-earlier',
            username: 'meera',
            type: MILESTONE_TYPES.FIRST_MERGED_PR,
            title: 'Merged PR #12',
            occurredAt: '2026-03-01T09:00:00.000Z',
            prNumber: 12,
            source: EVENT_SOURCES.GITHUB_PR,
          },
        ],
      });

      expect(timeline.events).toHaveLength(1);
      expect(timeline.events[0].title).toBe('Merged PR #12');
      expect(timeline.events[0].prNumber).toBe(12);
    });
  });

  describe('verification status, source clarity, and badge ledger integration', () => {
    it('distinguishes automatically verified events from maintainer-confirmed recognition', () => {
      const ledger = new ContributorBadgeLedger();
      ledger.awardBadge('kiran', 'FIRST_MERGED_PR', {
        prNumber: 77,
        commitSha: 'deadbeef',
        timestamp: Date.parse('2026-07-05T12:00:00.000Z'),
      });

      const timeline = buildContributorTimeline({
        contributor: { currentHandle: 'kiran' },
        badgeGrants: ledger.getBadgesForUser('kiran'),
        pages: [
          [
            {
              id: 'maint-1',
              username: 'kiran',
              type: MILESTONE_TYPES.MAINTAINER_RECOGNITION,
              title: 'Community mentor spotlight',
              description: 'Recognized for reviewing newcomer docs PRs.',
              occurredAt: '2026-08-12T10:00:00.000Z',
              source: EVENT_SOURCES.MAINTAINER_LEDGER,
              verificationStatus: VERIFICATION_STATUS.MAINTAINER_CONFIRMED,
              maintainerHandle: 'GoldRay19',
            },
          ],
        ],
      });

      expect(timeline.events).toHaveLength(2);
      const badgeEvent = timeline.events[0];
      const recognitionEvent = timeline.events[1];

      expect(badgeEvent.verificationStatus).toBe(VERIFICATION_STATUS.AUTO_VERIFIED);
      expect(badgeEvent.verificationLabel).toBe('Automatically verified');
      expect(badgeEvent.sourceLabel).toBe('Badge Ledger');
      expect(badgeEvent.evidenceDigest).toMatch(/^dig_/);
      expect(badgeEvent.workUrl).toBe('https://github.com/GoldRay19/Civic-Help-Setu/pull/77');

      expect(recognitionEvent.verificationStatus).toBe(VERIFICATION_STATUS.MAINTAINER_CONFIRMED);
      expect(recognitionEvent.verificationLabel).toBe('Maintainer-confirmed');
      expect(recognitionEvent.sourceLabel).toBe('Maintainer Record');
      expect(recognitionEvent.maintainerHandle).toBe('GoldRay19');
    });
  });

  describe('corrections and retractions', () => {
    it('applies explicit corrections while preserving audit snapshot and handles retractions cleanly', () => {
      const baseEvents = [
        {
          id: 'ev-1',
          username: 'neha',
          type: MILESTONE_TYPES.RELEASE_PARTICIPATION,
          title: 'Helped ship v2.1',
          description: 'Initial release attribution.',
          occurredAt: '2026-04-01T10:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_RELEASE,
          releaseTag: 'v2.1',
        },
        {
          id: 'ev-retract',
          username: 'neha',
          type: MILESTONE_TYPES.CUSTOM_MILESTONE,
          title: 'Duplicate release shoutout',
          occurredAt: '2026-04-05T10:00:00.000Z',
          source: EVENT_SOURCES.WEBHOOK,
        },
      ];

      const corrections = [
        {
          correctionOf: 'ev-1',
          title: 'Helped ship v2.1.1 patch release',
          description: 'Updated release tag after verification.',
          correctionNote: 'Release tag corrected by maintainer.',
          correctedBy: 'GoldRay19',
          correctedAt: '2026-04-06T12:00:00.000Z',
        },
        {
          correctionOf: 'ev-retract',
          retracted: true,
          correctionNote: 'Withdrawn after PR revert.',
          correctedBy: 'GoldRay19',
        },
      ];

      const timelineOwner = buildContributorTimeline({
        contributor: { currentHandle: 'neha' },
        pages: [baseEvents],
        corrections,
        viewerIsOwner: true,
      });

      expect(timelineOwner.events).toHaveLength(1);
      expect(timelineOwner.events[0].title).toBe('Helped ship v2.1.1 patch release');
      expect(timelineOwner.events[0].isCorrected).toBe(true);
      expect(timelineOwner.events[0].revision).toBe(2);
      expect(timelineOwner.events[0].correctionHistory[0].title).toBe('Helped ship v2.1');
      expect(timelineOwner.events[0].correctionNote).toBe('Release tag corrected by maintainer.');

      expect(timelineOwner.retractedEvents).toHaveLength(1);
      expect(timelineOwner.ingestStats.retractedCount).toBe(1);
      expect(timelineOwner.completeness.notices.some((n) => n.code === 'corrections_applied')).toBe(true);
    });
  });

  describe('renamed GitHub accounts and deleted/inaccessible records', () => {
    it('links historical activity across renamed GitHub accounts using accountId and alias history', () => {
      const timeline = buildContributorTimeline({
        contributor: {
          currentHandle: 'arjun-civic',
          accountId: 9001,
          previousHandles: [{ handle: 'arjun-old', renamedAt: '2026-08-01' }],
        },
        accountAliases: [
          { accountId: 9001, previousHandle: 'arjun-starter', currentHandle: 'arjun-civic' },
        ],
        pages: [
          [
            {
              id: 'e1',
              username: 'arjun-old',
              type: MILESTONE_TYPES.FIRST_CONTRIBUTION,
              title: 'First issue triage',
              occurredAt: '2026-05-01T10:00:00.000Z',
              source: EVENT_SOURCES.GITHUB_ISSUE,
            },
            {
              id: 'e2',
              username: 'arjun-brand-new-alias',
              accountId: 9001,
              type: MILESTONE_TYPES.FIRST_MERGED_PR,
              title: 'First merged PR',
              occurredAt: '2026-06-01T10:00:00.000Z',
              source: EVENT_SOURCES.GITHUB_PR,
            },
            {
              id: 'e3',
              username: 'someone-else',
              accountId: 9999,
              type: MILESTONE_TYPES.FIRST_REVIEW,
              title: 'Unrelated contributor review',
              occurredAt: '2026-06-02T10:00:00.000Z',
              source: EVENT_SOURCES.GITHUB_REVIEW,
            },
          ],
        ],
      });

      expect(timeline.events).toHaveLength(2);
      expect(timeline.ingestStats.unmatchedIdentity).toBe(1);
      expect(timeline.events[0].previousHandle).toBe('arjun-old');
      expect(timeline.events[1].previousHandle).toBe('arjun-brand-new-alias');
      expect(timeline.completeness.notices.some((n) => n.code === 'account_renamed')).toBe(true);
    });

    it('handles deleted and inaccessible records gracefully and strips unsafe URLs', () => {
      expect(sanitizePublicWorkUrl('javascript:alert(1)')).toBeNull();
      expect(sanitizePublicWorkUrl('data:text/html,hi')).toBeNull();
      expect(sanitizePublicWorkUrl('https://github.com/GoldRay19/Civic-Help-Setu/pull/1')).toBe(
        'https://github.com/GoldRay19/Civic-Help-Setu/pull/1',
      );

      const timeline = buildContributorTimeline({
        contributor: { currentHandle: 'dev-maya' },
        pages: [
          [
            {
              id: 'ev-del',
              username: 'dev-maya',
              type: MILESTONE_TYPES.FIRST_REVIEW,
              title: 'Review on archived PR',
              occurredAt: '2026-07-01T10:00:00.000Z',
              source: EVENT_SOURCES.GITHUB_REVIEW,
              workUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/999',
              recordAvailability: RECORD_AVAILABILITY.AVAILABLE,
              receivedAt: '2026-07-01T10:00:00.000Z',
            },
          ],
        ],
        webhookEvents: [
          {
            id: 'ev-del-update',
            username: 'dev-maya',
            type: MILESTONE_TYPES.FIRST_REVIEW,
            title: 'Review on archived PR',
            occurredAt: '2026-07-01T10:00:00.000Z',
            source: EVENT_SOURCES.GITHUB_REVIEW,
            recordAvailability: RECORD_AVAILABILITY.DELETED,
            receivedAt: '2026-08-01T10:00:00.000Z',
          },
          {
            id: 'ev-inaccessible',
            username: 'dev-maya',
            type: MILESTONE_TYPES.CUSTOM_MILESTONE,
            title: 'Private repo contribution',
            occurredAt: '2026-08-10T10:00:00.000Z',
            source: EVENT_SOURCES.GITHUB_PR,
            workUrl: 'javascript:alert(1)',
            recordAvailability: RECORD_AVAILABILITY.INACCESSIBLE,
          },
        ],
      });

      const del = timeline.events.find((e) => e.id === 'ev-del');
      expect(del.recordAvailability).toBe(RECORD_AVAILABILITY.DELETED);
      expect(del.workUrl).toBeNull();
      expect(timeline.completeness.state).toBe('partial');
      expect(timeline.completeness.notices.some((n) => n.code === 'records_unavailable')).toBe(true);
    });
  });

  describe('privacy preferences and shareable summary', () => {
    it('redacts private timelines for public viewers without leaking counts and hides selected events', () => {
      const sample = [
        {
          id: 'pub-1',
          username: 'priya',
          type: MILESTONE_TYPES.FIRST_CONTRIBUTION,
          title: 'First contribution',
          occurredAt: '2026-06-01T10:00:00.000Z',
          source: EVENT_SOURCES.GITHUB_COMMIT,
        },
        {
          id: 'priv-2',
          username: 'priya',
          type: MILESTONE_TYPES.BADGE_EARNED,
          title: 'Earned badge: Security Sentinel',
          occurredAt: '2026-09-01T10:00:00.000Z',
          source: EVENT_SOURCES.BADGE_LEDGER,
        },
      ];

      // Public viewer on private timeline
      const redacted = buildContributorTimeline({
        contributor: { currentHandle: 'priya' },
        pages: [sample],
        preferences: { visibility: TIMELINE_VISIBILITY.PRIVATE, hiddenEventIds: ['priv-2'] },
        viewerIsOwner: false,
      });

      expect(redacted.events).toEqual([]);
      expect(redacted.privacy.isRedacted).toBe(true);
      expect(redacted.privacy.hiddenCount).toBeNull();
      expect(redacted.stats.total).toBeNull();
      expect(redacted.completeness.state).toBe('private_redacted');
      expect(redacted.shareableSummary.isShareable).toBe(false);

      // Public viewer on public timeline with one hidden event
      const partialPublic = buildContributorTimeline({
        contributor: { currentHandle: 'priya' },
        pages: [sample],
        preferences: { visibility: TIMELINE_VISIBILITY.PUBLIC, hiddenEventIds: ['priv-2'] },
        viewerIsOwner: false,
      });

      expect(partialPublic.events.map((e) => e.id)).toEqual(['pub-1']);
      expect(partialPublic.shareableSummary.text).toContain('First contribution');
      expect(partialPublic.shareableSummary.text).not.toContain('Security Sentinel');

      // Owner inspecting hidden items can see and restore them
      const ownerView = buildContributorTimeline({
        contributor: { currentHandle: 'priya' },
        pages: [sample],
        preferences: { visibility: TIMELINE_VISIBILITY.PUBLIC, hiddenEventIds: ['priv-2'] },
        viewerIsOwner: true,
        includeHiddenForOwner: true,
      });

      expect(ownerView.events).toHaveLength(2);
      expect(ownerView.events[1].isHidden).toBe(true);
      expect(ownerView.privacy.hiddenCount).toBe(1);
      // Owner summary still excludes hidden events
      expect(buildShareableSummary(ownerView).text).not.toContain('Security Sentinel');
    });

    it('persists privacy preferences safely via storage', () => {
      const store = new Map();
      const mockStorage = {
        getItem: vi.fn((k) => store.get(k) ?? null),
        setItem: vi.fn((k, v) => store.set(k, v)),
      };

      expect(
        savePrivacyPreferences(
          '@Sita',
          { visibility: TIMELINE_VISIBILITY.PRIVATE, hiddenEventIds: ['e1', 'e1', '  e2  '] },
          mockStorage,
        ),
      ).toBe(true);

      expect(loadPrivacyPreferences('sita', mockStorage)).toEqual({
        visibility: TIMELINE_VISIBILITY.PRIVATE,
        hiddenEventIds: ['e1', 'e2'],
      });
    });

    it('builds safe shareable URLs without leaking hidden IDs', () => {
      const url = buildShareableTimelineUrl(
        '@asha-dev',
        { preset: DATE_PRESETS.CUSTOM, startDate: '2026-01-01', endDate: '2026-06-30', viewMode: 'compact' },
        'https://civichelpset.example/open-source',
      );
      expect(url).toBe(
        'https://civichelpset.example/open-source?contributor=asha-dev&range=custom&from=2026-01-01&to=2026-06-30&view=compact#milestone-timeline',
      );
    });
  });

  describe('date filters and empty/partial history explanations', () => {
    it('filters accurately by presets and custom date range and rejects inverted ranges', () => {
      const events = [
        { id: 'old', occurredAtMs: Date.parse('2025-01-10T00:00:00.000Z') },
        { id: 'mid', occurredAtMs: Date.parse('2026-10-15T00:00:00.000Z') },
        { id: 'recent', occurredAtMs: Date.parse('2026-12-20T00:00:00.000Z') },
      ];

      expect(filterTimelineByDate(events, { preset: DATE_PRESETS.LAST_30_DAYS, nowMs: NOW_MS }).events.map((e) => e.id)).toEqual(['recent']);
      expect(filterTimelineByDate(events, { preset: DATE_PRESETS.LAST_90_DAYS, nowMs: NOW_MS }).events.map((e) => e.id)).toEqual(['mid', 'recent']);
      expect(filterTimelineByDate(events, { preset: DATE_PRESETS.LAST_YEAR, nowMs: NOW_MS }).events.map((e) => e.id)).toEqual(['mid', 'recent']);

      const custom = filterTimelineByDate(events, {
        preset: DATE_PRESETS.CUSTOM,
        startDate: '2026-10-01',
        endDate: '2026-10-31',
      });
      expect(custom.events.map((e) => e.id)).toEqual(['mid']);

      const inverted = filterTimelineByDate(events, {
        preset: DATE_PRESETS.CUSTOM,
        startDate: '2026-12-01',
        endDate: '2026-01-01',
      });
      expect(inverted.isValidRange).toBe(false);
      expect(inverted.events).toEqual([]);
      expect(inverted.rangeError).toMatch(/Start date/);
    });

    it('explains empty and partially unavailable histories without inventing milestones', () => {
      const empty = buildContributorTimeline({ contributor: { currentHandle: 'newcomer' } });
      expect(empty.events).toEqual([]);
      expect(empty.completeness.state).toBe('empty');
      expect(empty.completeness.title).toContain('No verified milestones');

      const partialEmpty = buildContributorTimeline({
        contributor: { currentHandle: 'newcomer' },
        sourceStatus: { github_review: 'rate_limited' },
      });
      expect(partialEmpty.events).toEqual([]);
      expect(partialEmpty.completeness.state).toBe('partial');
      expect(partialEmpty.completeness.notices[0].text).toContain('GitHub Code Review');
      expect(partialEmpty.completeness.message).toContain('No placeholder milestones');
    });
  });
});
