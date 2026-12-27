import { describe, it, expect, vi } from 'vitest';
import {
  parseNextPageUrl,
  fetchPaginatedGitHubActivity,
  deduplicateEvents,
  reconcileActivitySnapshot,
  normalizeActivityEvent,
  sanitizePublicEvent,
  isLowSignalReviewComment,
  inferContributionCategory
} from './contributorActivityService.js';
import { CONTRIBUTION_STATUSES, CONTRIBUTION_TYPES } from '../data/contributorRankingConfig.js';

function makeResponse({ status = 200, ok = true, headers = {}, body = [] }) {
  return {
    status,
    ok,
    headers: {
      get: (name) => headers[String(name).toLowerCase()] ?? null
    },
    json: async () => body
  };
}

describe('contributorActivityService (#6559)', () => {
  describe('pagination & rate limits', () => {
    it('follows GitHub Link rel="next" headers across multiple pages and deduplicates overlapping records', async () => {
      const page1Url = 'https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls?state=all&per_page=2&page=1';
      const page2Url = 'https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls?state=all&per_page=2&page=2';

      const mockFetch = vi.fn(async (url) => {
        if (url === page1Url) {
          return makeResponse({
            headers: {
              link: `<${page2Url}>; rel="next", <${page2Url}>; rel="last"`,
              'x-ratelimit-remaining': '55'
            },
            body: [
              { id: 101, title: 'feat: add a11y landmarks' },
              { id: 102, title: 'docs: update contributing' }
            ]
          });
        }
        return makeResponse({
          headers: { 'x-ratelimit-remaining': '54' },
          body: [
            { id: 102, title: 'docs: update contributing' }, // duplicate across pages
            { id: 103, title: 'test: cover pagination' }
          ]
        });
      });

      const result = await fetchPaginatedGitHubActivity(page1Url, {
        fetchImpl: mockFetch,
        perPage: 2,
        maxPages: 5,
        forceRefresh: true,
        storage: null
      });

      expect(result.status).toBe('success');
      expect(result.pagesFetched).toBe(2);
      expect(result.truncated).toBe(false);
      expect(result.duplicatesDropped).toBe(1);
      expect(result.items.map((i) => i.id)).toEqual([101, 102, 103]);
      expect(result.rateLimitRemaining).toBe(54);
    });

    it('stops safely at maxPages and marks truncated=true', async () => {
      const mockFetch = vi.fn(async () =>
        makeResponse({
          headers: {
            link: '<https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls?page=99>; rel="next"'
          },
          body: [{ id: Math.random(), title: 'item' }]
        })
      );

      const res = await fetchPaginatedGitHubActivity(
        'https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls?state=all',
        { fetchImpl: mockFetch, maxPages: 2, forceRefresh: true, storage: null }
      );

      expect(res.pagesFetched).toBe(2);
      expect(res.truncated).toBe(true);
    });

    it('handles 403/429 rate limits and preserves stale cache when available', async () => {
      const cacheKey = 'test_rate_limit_cache';
      const storage = {
        getItem: vi.fn().mockReturnValue(
          JSON.stringify({
            timestamp: Date.now() - 60 * 60 * 1000, // expired
            items: [{ id: 1, title: 'cached PR' }],
            truncated: false
          })
        ),
        setItem: vi.fn()
      };

      const mockFetch = vi.fn().mockResolvedValue(
        makeResponse({
          status: 429,
          ok: false,
          headers: {
            'x-ratelimit-remaining': '0',
            'retry-after': '120',
            'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 120)
          },
          body: { message: 'rate limit exceeded' }
        })
      );

      const res = await fetchPaginatedGitHubActivity(
        'https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls',
        { fetchImpl: mockFetch, storage, cacheKey, forceRefresh: true }
      );

      expect(res.status).toBe('rate_limited');
      expect(res.isCached).toBe(true);
      expect(res.isStale).toBe(true);
      expect(res.retryAfterSeconds).toBe(120);
      expect(res.items).toHaveLength(1);
    });

    it('returns partial items when rate limited mid-pagination', async () => {
      let calls = 0;
      const mockFetch = vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return makeResponse({
            headers: {
              link: '<https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls?page=2>; rel="next"',
              'x-ratelimit-remaining': '1'
            },
            body: [{ id: 10, title: 'PR 10' }]
          });
        }
        return makeResponse({
          status: 403,
          ok: false,
          headers: { 'x-ratelimit-remaining': '0' },
          body: { message: 'API rate limit exceeded' }
        });
      });

      const res = await fetchPaginatedGitHubActivity(
        'https://api.github.com/repos/GoldRay19/Civic-Help-Setu/pulls',
        { fetchImpl: mockFetch, forceRefresh: true, storage: null }
      );

      expect(res.status).toBe('partial');
      expect(res.truncated).toBe(true);
      expect(res.items).toHaveLength(1);
      expect(res.rateLimitRemaining).toBe(0);
    });

    it('rejects unsafe Link header URLs', () => {
      expect(parseNextPageUrl('<javascript:alert(1)>; rel="next"')).toBeNull();
      expect(parseNextPageUrl('<http://insecure.example.com>; rel="next"')).toBeNull();
      expect(parseNextPageUrl('<https://api.github.com/items?page=2>; rel="next"')).toBe(
        'https://api.github.com/items?page=2'
      );
    });
  });

  describe('normalization, privacy & low-signal filtering', () => {
    it('maps GitHub metadata across all 9 contribution categories', () => {
      expect(inferContributionCategory({ sourceType: 'review' }).category).toBe(CONTRIBUTION_TYPES.REVIEWS);
      expect(inferContributionCategory({ labels: ['accessibility'] }).category).toBe(CONTRIBUTION_TYPES.ACCESSIBILITY);
      expect(inferContributionCategory({ labels: ['figma', 'ux'] }).category).toBe(CONTRIBUTION_TYPES.DESIGN);
      expect(inferContributionCategory({ labels: ['civic-data', 'research'] }).category).toBe(CONTRIBUTION_TYPES.RESEARCH);
      expect(inferContributionCategory({ labels: ['testing'] }).category).toBe(CONTRIBUTION_TYPES.TESTING);
      expect(inferContributionCategory({ labels: ['documentation'] }).category).toBe(CONTRIBUTION_TYPES.DOCUMENTATION);
      expect(inferContributionCategory({ sourceType: 'discussion' }).category).toBe(CONTRIBUTION_TYPES.COMMUNITY_SUPPORT);
      expect(inferContributionCategory({ sourceType: 'issue' }).category).toBe(CONTRIBUTION_TYPES.ISSUE_RESOLUTION);
      expect(inferContributionCategory({ sourceType: 'pull_request', title: 'feat: new tool' }).category).toBe(
        CONTRIBUTION_TYPES.MERGED_CODE
      );
    });

    it('strips private PII fields and redacts emails', () => {
      const clean = sanitizePublicEvent({
        username: 'asha-dev',
        email: 'asha@private.org',
        privateNotes: 'internal HR note',
        token: 'ghp_secret123',
        title: 'Fixed issue reported by user@example.com',
        htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/42'
      });

      expect(clean).not.toHaveProperty('email');
      expect(clean).not.toHaveProperty('privateNotes');
      expect(clean).not.toHaveProperty('token');
      expect(clean.title).not.toContain('user@example.com');
      expect(clean.title).toContain('[redacted-email]');
      expect(clean.htmlUrl).toBe('https://github.com/GoldRay19/Civic-Help-Setu/pull/42');
    });

    it('filters low-signal review comments', () => {
      expect(isLowSignalReviewComment('LGTM!')).toBe(true);
      expect(isLowSignalReviewComment('+1')).toBe(true);
      expect(isLowSignalReviewComment('Looks good to me')).toBe(true);
      expect(isLowSignalReviewComment('Great work adding aria-label and keyboard escape handling.')).toBe(false);
    });
  });

  describe('deduplication & changed/removed GitHub data reconciliation', () => {
    it('deduplicates repeated canonical events and prefers the latest timestamp', () => {
      const e1 = normalizeActivityEvent({
        id: 50,
        sourceType: 'pull_request',
        user: { login: 'dev-a' },
        title: 'Initial title',
        merged_at: '2026-01-01T00:00:00Z'
      });
      const e2 = normalizeActivityEvent({
        id: 50,
        sourceType: 'pull_request',
        user: { login: 'dev-a' },
        title: 'Updated title',
        merged_at: '2026-01-02T00:00:00Z'
      });

      const { events, duplicatesDropped } = deduplicateEvents([e1, e2]);
      expect(duplicatesDropped).toBe(1);
      expect(events).toHaveLength(1);
      expect(events[0].title).toBe('Updated title');
    });

    it('detects updated (reverted/reclassified) and removed GitHub items without losing audit history', () => {
      const prevA = normalizeActivityEvent({
        id: 1,
        sourceType: 'pull_request',
        user: { login: 'asha' },
        title: 'Add ration guide',
        merged_at: '2026-02-01T00:00:00Z'
      });
      const prevB = normalizeActivityEvent({
        id: 2,
        sourceType: 'pull_request',
        user: { login: 'vikram' },
        title: 'Deleted spam PR',
        merged_at: '2026-02-02T00:00:00Z',
        exception: {
          approvedBy: 'GoldRay19',
          reason: 'Original work was cherry-picked into main'
        }
      });

      // Next snapshot reverts PR #1 and omits PR #2 completely
      const nextA = normalizeActivityEvent({
        id: 1,
        sourceType: 'pull_request',
        user: { login: 'asha' },
        title: 'Add ration guide',
        isReverted: true,
        merged_at: '2026-02-01T00:00:00Z'
      });

      const rec = reconcileActivitySnapshot([prevA, prevB], [nextA], {
        authoritativeSnapshot: true,
        nowIso: '2026-02-10T00:00:00Z'
      });

      expect(rec.updated).toHaveLength(1);
      expect(rec.updated[0].after.status).toBe(CONTRIBUTION_STATUSES.UNMERGED);
      expect(rec.removed).toHaveLength(1);
      expect(rec.removed[0].status).toBe(CONTRIBUTION_STATUSES.REMOVED);
      expect(rec.removed[0].removedAt).toBe('2026-02-10T00:00:00Z');
      // Exception preserved and flagged for maintainer review
      expect(rec.removed[0].exception.approvedBy).toBe('GoldRay19');
      expect(rec.flaggedForReview).toHaveLength(1);
    });
  });
});
