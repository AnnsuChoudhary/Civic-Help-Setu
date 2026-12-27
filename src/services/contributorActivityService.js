/**
 * Contributor Activity Ingestion & Reconciliation Service (#6559)
 *
 * Complements githubContributorsService.js (which serves LiveContributorsSection)
 * with full multi-signal activity ingestion and lifecycle handling:
 * - Multi-page GitHub pagination (`Link: rel="next"` header + page fallback)
 * - Rate limit detection (403/429, x-ratelimit-remaining/reset, Retry-After)
 * - TTL caching with stale-cache fallback during rate limits/transient failures
 * - Canonical event deduplication across overlapping pages or repeated fetches
 * - Changed / removed GitHub data reconciliation (preserving audit history and
 *   flagging maintainer-exception records for re-review instead of clobbering)
 * - Privacy sanitization (strips emails, tokens, private notes, IPs)
 * - Category inference across all 9 recognized contribution types
 */

import { REPO_OWNER, REPO_NAME } from './githubContributorsService.js';
import {
  CONTRIBUTION_TYPES,
  CONTRIBUTION_STATUSES,
  DEFAULT_REVIEW_RULES
} from '../data/contributorRankingConfig.js';

export const ACTIVITY_CACHE_KEY = 'civic_help_setu_activity_cache_v2';
export const ACTIVITY_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const DEFAULT_PER_PAGE = 50;
export const DEFAULT_MAX_PAGES = 10;

const PRIVATE_FIELD_NAMES = new Set([
  'email',
  'authorEmail',
  'reporterEmail',
  'reviewerEmail',
  'userEmail',
  'privateNotes',
  'privateNote',
  'internalNote',
  'internalNotes',
  'ip',
  'ipAddress',
  'token',
  'accessToken',
  'secret',
  'password',
  'phone',
  'phoneNumber',
  'address',
  'sessionId',
  'rawHeaders'
]);

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/**
 * Strips known private/PII fields and redacts embedded emails from public strings.
 * @param {string} value
 * @returns {string}
 */
export function redactPrivateText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(EMAIL_PATTERN, '[redacted-email]');
}

/**
 * Ensures links are safe public HTTPS URLs (rejects javascript:, data:, http:).
 * @param {string} rawUrl
 * @returns {string|null}
 */
export function sanitizePublicUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Removes private/PII fields from an event object before export or display.
 * @param {Object} event
 * @returns {Object}
 */
export function sanitizePublicEvent(event = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(event)) {
    if (PRIVATE_FIELD_NAMES.has(key)) continue;
    if (key === 'htmlUrl' || key === 'url' || key === 'documentedUrl' || key === 'publicEvidenceUrl') {
      clean[key] = sanitizePublicUrl(value);
      continue;
    }
    if (typeof value === 'string') {
      clean[key] = redactPrivateText(value);
    } else if (Array.isArray(value)) {
      clean[key] = value.map((item) =>
        typeof item === 'string'
          ? redactPrivateText(item)
          : item && typeof item === 'object'
            ? sanitizePublicEvent(item)
            : item
      );
    } else if (value && typeof value === 'object') {
      clean[key] = sanitizePublicEvent(value);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Parses GitHub RFC 5988 Link header and returns the `rel="next"` URL if present.
 * @param {string|null|undefined} linkHeader
 * @returns {string|null}
 */
export function parseNextPageUrl(linkHeader) {
  if (!linkHeader || typeof linkHeader !== 'string') return null;
  const segments = linkHeader.split(',');
  for (const segment of segments) {
    const match = segment.match(/<([^>]+)>\s*;\s*rel="([^"]+)"/i);
    if (match && match[2].toLowerCase() === 'next') {
      return sanitizePublicUrl(match[1]);
    }
  }
  return null;
}

/**
 * Deterministic lightweight digest for event content change detection.
 * @param {Object} event
 * @returns {string}
 */
export function computeEventFingerprint(event = {}) {
  const canonical = JSON.stringify({
    username: String(event.username || '').toLowerCase(),
    category: event.category || '',
    subType: event.subType || '',
    status: event.status || '',
    title: event.title || '',
    htmlUrl: event.htmlUrl || '',
    labels: Array.isArray(event.labels) ? [...event.labels].map(String).sort() : [],
    commentBodyLength: typeof event.commentBody === 'string' ? event.commentBody.trim().length : 0,
    isReverted: Boolean(event.isReverted),
    timestamp: event.timestamp || ''
  });

  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `evt_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Constructs canonical deduplication key for any activity event.
 * @param {Object} event
 * @returns {string}
 */
export function buildCanonicalEventKey(event = {}) {
  if (event.id && typeof event.id === 'string' && event.id.includes(':')) {
    return event.id.trim().toLowerCase();
  }
  const source = String(event.source || 'github').trim().toLowerCase();
  const repo = String(event.repo || `${REPO_OWNER}/${REPO_NAME}`).trim().toLowerCase();
  const kind = String(event.sourceType || event.category || 'event').trim().toLowerCase();
  const externalId = String(event.externalId || event.id || event.prNumber || event.issueNumber || '').trim().toLowerCase();
  return `${source}:${repo}:${kind}:${externalId}`;
}

/**
 * Determines if a PR review comment is too generic / low-signal to qualify.
 * @param {string} body
 * @param {Object} [reviewRules]
 * @returns {boolean}
 */
export function isLowSignalReviewComment(body, reviewRules = DEFAULT_REVIEW_RULES) {
  const trimmed = typeof body === 'string' ? body.trim() : '';
  const minLength = Number.isFinite(reviewRules?.minReviewCommentLength)
    ? reviewRules.minReviewCommentLength
    : DEFAULT_REVIEW_RULES.minReviewCommentLength;

  if (trimmed.length < minLength) return true;
  const patterns = Array.isArray(reviewRules?.lowSignalPatterns)
    ? reviewRules.lowSignalPatterns
    : DEFAULT_REVIEW_RULES.lowSignalPatterns;

  return patterns.some((pattern) => pattern.test(trimmed));
}

/**
 * Maps raw GitHub labels / source type / title into one of the 9 contribution categories.
 * @param {Object} raw
 * @returns {{ category: string, subType: string | null }}
 */
export function inferContributionCategory(raw = {}) {
  if (raw.category && Object.values(CONTRIBUTION_TYPES).includes(raw.category)) {
    return { category: raw.category, subType: raw.subType || null };
  }

  const labels = (Array.isArray(raw.labels) ? raw.labels : [])
    .map((l) => (typeof l === 'string' ? l : l?.name || ''))
    .map((l) => l.toLowerCase().trim());

  const title = String(raw.title || '').toLowerCase();
  const sourceType = String(raw.sourceType || raw.type || '').toLowerCase();

  if (sourceType === 'review' || sourceType === 'pull_request_review') {
    return { category: CONTRIBUTION_TYPES.REVIEWS, subType: null };
  }

  if (sourceType === 'discussion' || labels.some((l) => /community|support|mentorship|onboarding|good-first-help|q&a/.test(l))) {
    return { category: CONTRIBUTION_TYPES.COMMUNITY_SUPPORT, subType: null };
  }

  if (labels.some((l) => /a11y|accessibility|wcag|screen-?reader|aria/.test(l))) {
    return { category: CONTRIBUTION_TYPES.ACCESSIBILITY, subType: null };
  }

  if (labels.some((l) => /design|ux|ui\/ux|figma|wireframe|visual/.test(l))) {
    return { category: CONTRIBUTION_TYPES.DESIGN, subType: null };
  }

  if (labels.some((l) => /research|verification|policy|civic-data|source-review|audit/.test(l))) {
    return { category: CONTRIBUTION_TYPES.RESEARCH, subType: null };
  }

  if (labels.some((l) => /\btest(s|ing)?\b|qa|e2e|vitest|regression/.test(l))) {
    return { category: CONTRIBUTION_TYPES.TESTING, subType: null };
  }

  if (labels.some((l) => /doc(s|umentation)?|translation|i18n|l10n|glossary/.test(l)) || title.startsWith('docs:')) {
    return { category: CONTRIBUTION_TYPES.DOCUMENTATION, subType: null };
  }

  if (sourceType === 'issue' || sourceType === 'issue_resolution') {
    return { category: CONTRIBUTION_TYPES.ISSUE_RESOLUTION, subType: null };
  }

  const subType = labels.some((l) => /bug|fix|hotfix|regression/.test(l)) || title.startsWith('fix')
    ? 'bugfix'
    : labels.some((l) => /refactor|cleanup|perf/.test(l)) || title.startsWith('refactor')
      ? 'refactor'
      : labels.some((l) => /chore|ci|build|deps/.test(l)) || title.startsWith('chore')
        ? 'chore'
        : 'feature';

  return { category: CONTRIBUTION_TYPES.MERGED_CODE, subType };
}

/**
 * Infers event qualification status from raw GitHub state/labels.
 * @param {Object} raw
 * @returns {string}
 */
export function inferEventStatus(raw = {}) {
  const labels = (Array.isArray(raw.labels) ? raw.labels : [])
    .map((l) => (typeof l === 'string' ? l : l?.name || ''))
    .map((l) => l.toLowerCase().trim());

  if (raw.removed || raw.status === CONTRIBUTION_STATUSES.REMOVED) {
    return CONTRIBUTION_STATUSES.REMOVED;
  }
  if (raw.isReverted) {
    return CONTRIBUTION_STATUSES.UNMERGED;
  }
  if (raw.status === CONTRIBUTION_STATUSES.SPAM || labels.some((l) => /\bspam\b|invalid|abusive/.test(l))) {
    return CONTRIBUTION_STATUSES.SPAM;
  }
  if (raw.status === CONTRIBUTION_STATUSES.DUPLICATE || labels.some((l) => /\bduplicate\b/.test(l))) {
    return CONTRIBUTION_STATUSES.DUPLICATE;
  }
  if (raw.status === CONTRIBUTION_STATUSES.ABANDONED || labels.some((l) => /\babandoned\b|stale|wontfix/.test(l))) {
    return CONTRIBUTION_STATUSES.ABANDONED;
  }
  if (raw.status === CONTRIBUTION_STATUSES.UNMERGED) {
    return CONTRIBUTION_STATUSES.UNMERGED;
  }
  if (raw.state === 'closed' && raw.sourceType === 'pull_request' && !raw.merged_at && !raw.merged) {
    return CONTRIBUTION_STATUSES.UNMERGED;
  }
  if (raw.state === 'open' && raw.sourceType === 'pull_request') {
    return CONTRIBUTION_STATUSES.UNMERGED;
  }
  if (raw.merged_at || raw.merged || raw.status === CONTRIBUTION_STATUSES.MERGED) {
    return CONTRIBUTION_STATUSES.MERGED;
  }
  if (raw.status === CONTRIBUTION_STATUSES.APPROVED || raw.reviewState === 'APPROVED' || raw.reviewState === 'CHANGES_REQUESTED') {
    return CONTRIBUTION_STATUSES.APPROVED;
  }
  if (raw.status === CONTRIBUTION_STATUSES.RESOLVED || raw.state === 'closed') {
    return CONTRIBUTION_STATUSES.RESOLVED;
  }
  if (raw.status === CONTRIBUTION_STATUSES.QUALIFIED) {
    return CONTRIBUTION_STATUSES.QUALIFIED;
  }

  return CONTRIBUTION_STATUSES.UNMERGED;
}

/**
 * Normalizes a raw GitHub event payload into a canonical sanitized record.
 * @param {Object} raw
 * @param {Object} [options]
 * @returns {Object}
 */
export function normalizeActivityEvent(raw = {}, options = {}) {
  const repo = options.repo || raw.repo || `${REPO_OWNER}/${REPO_NAME}`;
  const username = String(raw.username || raw.user?.login || raw.author || '').trim();
  const labels = (Array.isArray(raw.labels) ? raw.labels : [])
    .map((l) => (typeof l === 'string' ? l : l?.name || ''))
    .filter(Boolean);

  const sourceType = raw.sourceType || (raw.pull_request ? 'pull_request' : raw.reviewState ? 'review' : 'issue');
  const { category, subType } = inferContributionCategory({ ...raw, labels, sourceType });
  const status = inferEventStatus({ ...raw, labels, sourceType });
  const externalId = raw.externalId ?? raw.number ?? raw.id ?? '';
  const canonicalId = buildCanonicalEventKey({
    id: raw.canonicalId || (typeof raw.id === 'string' && raw.id.includes(':') ? raw.id : null),
    source: raw.source || 'github',
    repo,
    sourceType,
    externalId
  });

  const normalized = sanitizePublicEvent({
    id: canonicalId,
    source: raw.source || 'github',
    repo,
    sourceType,
    externalId: String(externalId),
    username,
    category,
    subType,
    status,
    title: raw.title || `${category} #${externalId}`,
    htmlUrl: raw.htmlUrl || raw.html_url || null,
    labels,
    timestamp: raw.timestamp || raw.merged_at || raw.closed_at || raw.submitted_at || raw.created_at || null,
    commentBody: raw.commentBody || raw.body || '',
    isReverted: Boolean(raw.isReverted),
    exception: raw.exception || null,
    needsReview: Boolean(raw.needsReview),
    removedAt: raw.removedAt || null,
    changeNote: raw.changeNote || null
  });

  normalized.fingerprint = computeEventFingerprint(normalized);
  return normalized;
}

/**
 * Deduplicates normalized activity events by canonical event ID.
 * If duplicates appear, the record with the later timestamp (or last seen) wins.
 * @param {Array<Object>} events
 * @returns {{ events: Array<Object>, duplicatesDropped: number }}
 */
export function deduplicateEvents(events = []) {
  const byId = new Map();
  let duplicatesDropped = 0;

  for (const raw of events) {
    if (!raw || typeof raw !== 'object') continue;
    const key = buildCanonicalEventKey(raw);
    if (byId.has(key)) {
      duplicatesDropped += 1;
      const existing = byId.get(key);
      const existingTime = existing.timestamp ? Date.parse(existing.timestamp) : 0;
      const incomingTime = raw.timestamp ? Date.parse(raw.timestamp) : 0;
      if (Number.isFinite(incomingTime) && incomingTime >= (Number.isFinite(existingTime) ? existingTime : 0)) {
        byId.set(key, { ...existing, ...raw, id: key });
      }
    } else {
      byId.set(key, { ...raw, id: key });
    }
  }

  return {
    events: Array.from(byId.values()),
    duplicatesDropped
  };
}

/**
 * Reconciles a previous canonical event snapshot with a freshly fetched snapshot.
 * - Detects added, updated (re-labeled/reverted/reclassified), and removed items.
 * - Preserves documented maintainer exceptions while flagging `needsReview: true`
 *   if upstream GitHub data changed or disappeared.
 * - Marks missing events as `status: 'removed'` with `removedAt` when
 *   `authoritativeSnapshot` is true (never deletes history silently).
 *
 * @param {Array<Object>} previousEvents
 * @param {Array<Object>} nextEvents
 * @param {Object} [options]
 * @param {boolean} [options.authoritativeSnapshot=true]
 * @param {string} [options.nowIso]
 * @returns {{
 *   events: Array<Object>,
 *   added: Array<Object>,
 *   updated: Array<Object>,
 *   removed: Array<Object>,
 *   unchanged: Array<Object>,
 *   flaggedForReview: Array<Object>,
 *   duplicatesDropped: number
 * }}
 */
export function reconcileActivitySnapshot(previousEvents = [], nextEvents = [], options = {}) {
  const authoritativeSnapshot = options.authoritativeSnapshot !== false;
  const nowIso = options.nowIso || new Date().toISOString();

  const { events: prevDeduped } = deduplicateEvents(previousEvents);
  const { events: nextDeduped, duplicatesDropped } = deduplicateEvents(nextEvents);

  const prevMap = new Map(prevDeduped.map((e) => [e.id, e]));
  const nextMap = new Map(nextDeduped.map((e) => [e.id, e]));

  const merged = [];
  const added = [];
  const updated = [];
  const removed = [];
  const unchanged = [];
  const flaggedForReview = [];

  for (const nextEvent of nextDeduped) {
    const prev = prevMap.get(nextEvent.id);
    const nextFp = nextEvent.fingerprint || computeEventFingerprint(nextEvent);

    if (!prev) {
      const created = { ...nextEvent, fingerprint: nextFp };
      merged.push(created);
      added.push(created);
      continue;
    }

    const prevFp = prev.fingerprint || computeEventFingerprint(prev);
    if (prevFp === nextFp) {
      const kept = { ...prev, fingerprint: prevFp };
      merged.push(kept);
      unchanged.push(kept);
      continue;
    }

    // Preserve any documented exception / attribution lock, flag for maintainer re-review.
    const hasLockedDecision = Boolean(prev.exception || prev.attributionLocked);
    const updatedRecord = {
      ...prev,
      ...nextEvent,
      username: prev.attributionLocked ? prev.username : nextEvent.username,
      exception: prev.exception || nextEvent.exception || null,
      attributionLocked: Boolean(prev.attributionLocked),
      needsReview: hasLockedDecision ? true : Boolean(nextEvent.needsReview),
      changeNote: `Upstream data changed (${prev.status} -> ${nextEvent.status}) at ${nowIso}`,
      updatedAt: nowIso
    };
    updatedRecord.fingerprint = computeEventFingerprint(updatedRecord);

    merged.push(updatedRecord);
    updated.push({
      id: updatedRecord.id,
      before: prev,
      after: updatedRecord
    });
    if (updatedRecord.needsReview) {
      flaggedForReview.push(updatedRecord);
    }
  }

  for (const prev of prevDeduped) {
    if (nextMap.has(prev.id)) continue;

    if (!authoritativeSnapshot || prev.source === 'manual') {
      merged.push(prev);
      unchanged.push(prev);
      continue;
    }

    if (prev.status === CONTRIBUTION_STATUSES.REMOVED) {
      merged.push(prev);
      unchanged.push(prev);
      continue;
    }

    const removedRecord = {
      ...prev,
      status: CONTRIBUTION_STATUSES.REMOVED,
      removedAt: nowIso,
      needsReview: Boolean(prev.exception || prev.attributionLocked),
      changeNote: `Removed or no longer returned by upstream GitHub snapshot at ${nowIso}`
    };
    removedRecord.fingerprint = computeEventFingerprint(removedRecord);

    merged.push(removedRecord);
    removed.push(removedRecord);
    if (removedRecord.needsReview) {
      flaggedForReview.push(removedRecord);
    }
  }

  merged.sort((a, b) => a.id.localeCompare(b.id));

  return {
    events: merged,
    added,
    updated,
    removed,
    unchanged,
    flaggedForReview,
    duplicatesDropped
  };
}

/**
 * Fetches paginated JSON arrays from GitHub API with Link header support,
 * rate limit detection, deduplication, and stale-cache fallback.
 *
 * @param {string} initialUrl
 * @param {Object} [options]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {Storage} [options.storage]
 * @param {string} [options.cacheKey]
 * @param {number} [options.cacheTtlMs]
 * @param {number} [options.maxPages]
 * @param {number} [options.perPage]
 * @param {boolean} [options.forceRefresh]
 * @param {number} [options.nowMs]
 * @param {string} [options.token]
 * @returns {Promise<{
 *   status: 'success' | 'empty' | 'rate_limited' | 'partial' | 'error',
 *   items: Array<Object>,
 *   pagesFetched: number,
 *   truncated: boolean,
 *   duplicatesDropped: number,
 *   rateLimitRemaining?: number,
 *   rateLimitResetAt?: string,
 *   retryAfterSeconds?: number,
 *   isCached?: boolean,
 *   isStale?: boolean,
 *   errorMessage?: string
 * }>}
 */
export async function fetchPaginatedGitHubActivity(initialUrl, options = {}) {
  const fetchFn = options.fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch : null);
  const storage = options.storage || (typeof window !== 'undefined' ? window.localStorage : null);
  const cacheKey = options.cacheKey || `${ACTIVITY_CACHE_KEY}:${initialUrl}`;
  const cacheTtlMs = Number.isFinite(options.cacheTtlMs) ? options.cacheTtlMs : ACTIVITY_CACHE_TTL_MS;
  const maxPages = Math.max(1, Number.isFinite(options.maxPages) ? options.maxPages : DEFAULT_MAX_PAGES);
  const perPage = Math.max(1, Math.min(100, Number.isFinite(options.perPage) ? options.perPage : DEFAULT_PER_PAGE));
  const forceRefresh = Boolean(options.forceRefresh);
  const nowMs = Number.isFinite(options.nowMs) ? options.nowMs : Date.now();
  const token = options.token || null;

  let cachedEntry = null;
  if (storage) {
    try {
      const raw = storage.getItem(cacheKey);
      if (raw) {
        cachedEntry = JSON.parse(raw);
      }
    } catch {
      cachedEntry = null;
    }
  }

  if (!forceRefresh && cachedEntry?.timestamp && (nowMs - cachedEntry.timestamp) < cacheTtlMs) {
    const cachedItems = Array.isArray(cachedEntry.items) ? cachedEntry.items : [];
    return {
      status: cachedItems.length > 0 ? 'success' : 'empty',
      items: cachedItems,
      pagesFetched: 0,
      truncated: Boolean(cachedEntry.truncated),
      duplicatesDropped: 0,
      isCached: true,
      isStale: false
    };
  }

  if (!fetchFn) {
    return {
      status: 'error',
      items: [],
      pagesFetched: 0,
      truncated: false,
      duplicatesDropped: 0,
      errorMessage: 'Fetch client is unavailable'
    };
  }

  const collected = [];
  const seenKeys = new Set();
  let duplicatesDropped = 0;
  let pagesFetched = 0;
  let sawLinkHeader = false;
  let nextUrl;
  let rateLimitRemaining;
  let rateLimitResetAt;
  let retryAfterSeconds;

  try {
    const parsedInitial = new URL(initialUrl);
    if (!parsedInitial.searchParams.has('per_page')) {
      parsedInitial.searchParams.set('per_page', String(perPage));
    }
    if (!parsedInitial.searchParams.has('page')) {
      parsedInitial.searchParams.set('page', '1');
    }
    nextUrl = parsedInitial.href;
  } catch {
    return {
      status: 'error',
      items: [],
      pagesFetched: 0,
      truncated: false,
      duplicatesDropped: 0,
      errorMessage: 'Invalid GitHub API URL'
    };
  }

  while (nextUrl && pagesFetched < maxPages) {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    let response;
    try {
      response = await fetchFn(nextUrl, { headers });
    } catch (err) {
      if (collected.length > 0) {
        return {
          status: 'partial',
          items: collected,
          pagesFetched,
          truncated: true,
          duplicatesDropped,
          rateLimitRemaining,
          rateLimitResetAt,
          errorMessage: err?.message || 'Network interrupted mid-pagination'
        };
      }
      if (cachedEntry && Array.isArray(cachedEntry.items)) {
        return {
          status: cachedEntry.items.length > 0 ? 'success' : 'empty',
          items: cachedEntry.items,
          pagesFetched: 0,
          truncated: Boolean(cachedEntry.truncated),
          duplicatesDropped: 0,
          isCached: true,
          isStale: true,
          errorMessage: err?.message || 'Serving cached snapshot after network failure'
        };
      }
      return {
        status: 'error',
        items: [],
        pagesFetched,
        truncated: false,
        duplicatesDropped,
        errorMessage: err?.message || 'Network connection failed while querying GitHub'
      };
    }

    const remainingRaw = response.headers?.get?.('x-ratelimit-remaining');
    if (remainingRaw !== undefined && remainingRaw !== null) {
      const parsed = parseInt(remainingRaw, 10);
      if (Number.isFinite(parsed)) rateLimitRemaining = parsed;
    }

    const resetRaw = response.headers?.get?.('x-ratelimit-reset');
    if (resetRaw !== undefined && resetRaw !== null) {
      const parsed = parseInt(resetRaw, 10);
      if (Number.isFinite(parsed)) {
        rateLimitResetAt = new Date(parsed * 1000).toISOString();
      }
    }

    const retryRaw = response.headers?.get?.('retry-after');
    if (retryRaw !== undefined && retryRaw !== null) {
      const parsed = parseInt(retryRaw, 10);
      if (Number.isFinite(parsed)) retryAfterSeconds = parsed;
    }

    const isRateLimited = response.status === 429 || (response.status === 403 && rateLimitRemaining === 0);
    if (isRateLimited) {
      const errorMessage = 'GitHub API rate limit exceeded. Showing preserved data when available.';
      if (collected.length > 0) {
        return {
          status: 'partial',
          items: collected,
          pagesFetched,
          truncated: true,
          duplicatesDropped,
          rateLimitRemaining: rateLimitRemaining ?? 0,
          rateLimitResetAt,
          retryAfterSeconds,
          errorMessage
        };
      }
      if (cachedEntry && Array.isArray(cachedEntry.items)) {
        return {
          status: 'rate_limited',
          items: cachedEntry.items,
          pagesFetched: 0,
          truncated: Boolean(cachedEntry.truncated),
          duplicatesDropped: 0,
          rateLimitRemaining: rateLimitRemaining ?? 0,
          rateLimitResetAt,
          retryAfterSeconds,
          isCached: true,
          isStale: true,
          errorMessage
        };
      }
      return {
        status: 'rate_limited',
        items: [],
        pagesFetched,
        truncated: false,
        duplicatesDropped,
        rateLimitRemaining: rateLimitRemaining ?? 0,
        rateLimitResetAt,
        retryAfterSeconds,
        errorMessage
      };
    }

    if (!response.ok) {
      return {
        status: collected.length > 0 ? 'partial' : 'error',
        items: collected,
        pagesFetched,
        truncated: collected.length > 0,
        duplicatesDropped,
        rateLimitRemaining,
        rateLimitResetAt,
        errorMessage: `GitHub API error: HTTP ${response.status}`
      };
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      return {
        status: collected.length > 0 ? 'partial' : 'error',
        items: collected,
        pagesFetched,
        truncated: collected.length > 0,
        duplicatesDropped,
        errorMessage: 'Malformed JSON received from GitHub API'
      };
    }

    if (!Array.isArray(payload)) {
      return {
        status: collected.length > 0 ? 'partial' : 'error',
        items: collected,
        pagesFetched,
        truncated: collected.length > 0,
        duplicatesDropped,
        errorMessage: 'Unexpected response format from GitHub API'
      };
    }

    pagesFetched += 1;
    for (const item of payload) {
      const key = item && typeof item === 'object'
        ? String(item.id ?? item.node_id ?? item.number ?? JSON.stringify(item))
        : String(item);
      if (seenKeys.has(key)) {
        duplicatesDropped += 1;
        continue;
      }
      seenKeys.add(key);
      collected.push(item);
    }

    const rawLinkHeader = response.headers?.get?.('link');
    if (rawLinkHeader) {
      sawLinkHeader = true;
    }
    const linkNext = parseNextPageUrl(rawLinkHeader);
    if (linkNext) {
      nextUrl = linkNext;
    } else if (!sawLinkHeader && payload.length === perPage) {
      const current = new URL(nextUrl);
      const nextPageNum = (parseInt(current.searchParams.get('page') || '1', 10) || 1) + 1;
      current.searchParams.set('page', String(nextPageNum));
      nextUrl = current.href;
    } else {
      nextUrl = null;
    }
  }

  const truncated = Boolean(nextUrl && pagesFetched >= maxPages);

  if (storage) {
    try {
      storage.setItem(
        cacheKey,
        JSON.stringify({
          timestamp: nowMs,
          items: collected,
          truncated
        })
      );
    } catch {
      // Storage full or disabled; non-fatal.
    }
  }

  return {
    status: collected.length > 0 ? 'success' : 'empty',
    items: collected,
    pagesFetched,
    truncated,
    duplicatesDropped,
    rateLimitRemaining,
    rateLimitResetAt,
    isCached: false,
    isStale: false
  };
}
