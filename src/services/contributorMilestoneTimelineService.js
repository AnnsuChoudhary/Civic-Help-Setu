/**
 * Contributor Milestone Timeline & Personal Achievement Journey Service (#6562)
 *
 * Pure, deterministic domain engine that turns scattered repository activity
 * (paginated GitHub responses, delayed webhooks, badge grants, and maintainer
 * confirmations) into a deduplicated, chronologically ordered, privacy-aware
 * contributor milestone timeline.
 *
 * Key guarantees:
 * - Deduplicates across pagination pages and delayed/replayed webhooks.
 * - Orders deterministically regardless of arrival order.
 * - Distinguishes automatically verified events from maintainer-confirmed recognition.
 * - Tracks explicit corrections & retractions with original audit metadata.
 * - Resolves renamed GitHub accounts via stable accountId and alias history.
 * - Handles deleted/inaccessible records gracefully (strips broken links, explains state).
 * - Enforces contributor privacy controls (private timeline & hidden events).
 * - Never invents milestones for empty or partially available histories.
 */

import { BADGE_DEFINITIONS } from './contributorBadgeService.js';

export const DEFAULT_REPO_URL = 'https://github.com/GoldRay19/Civic-Help-Setu';
export const PRIVACY_STORAGE_PREFIX = 'civic_help_setu_timeline_privacy_v1_';

export const MILESTONE_TYPES = Object.freeze({
  FIRST_CONTRIBUTION: 'FIRST_CONTRIBUTION',
  FIRST_MERGED_PR: 'FIRST_MERGED_PR',
  FIRST_REVIEW: 'FIRST_REVIEW',
  RELEASE_PARTICIPATION: 'RELEASE_PARTICIPATION',
  BADGE_EARNED: 'BADGE_EARNED',
  MAINTAINER_RECOGNITION: 'MAINTAINER_RECOGNITION',
  CUSTOM_MILESTONE: 'CUSTOM_MILESTONE',
});

export const MILESTONE_TYPE_META = Object.freeze({
  [MILESTONE_TYPES.FIRST_CONTRIBUTION]: {
    label: 'First contribution',
    rank: 10,
  },
  [MILESTONE_TYPES.FIRST_MERGED_PR]: {
    label: 'First merged PR',
    rank: 20,
  },
  [MILESTONE_TYPES.FIRST_REVIEW]: {
    label: 'First review',
    rank: 30,
  },
  [MILESTONE_TYPES.RELEASE_PARTICIPATION]: {
    label: 'Release participation',
    rank: 40,
  },
  [MILESTONE_TYPES.BADGE_EARNED]: {
    label: 'Badge earned',
    rank: 50,
  },
  [MILESTONE_TYPES.MAINTAINER_RECOGNITION]: {
    label: 'Maintainer recognition',
    rank: 60,
  },
  [MILESTONE_TYPES.CUSTOM_MILESTONE]: {
    label: 'Milestone',
    rank: 70,
  },
});

export const VERIFICATION_STATUS = Object.freeze({
  AUTO_VERIFIED: 'auto_verified',
  MAINTAINER_CONFIRMED: 'maintainer_confirmed',
});

export const VERIFICATION_META = Object.freeze({
  [VERIFICATION_STATUS.AUTO_VERIFIED]: {
    label: 'Automatically verified',
    shortLabel: 'Auto-verified',
    description: 'Verified directly from public repository records or automated ledgers.',
  },
  [VERIFICATION_STATUS.MAINTAINER_CONFIRMED]: {
    label: 'Maintainer-confirmed',
    shortLabel: 'Maintainer-confirmed',
    description: 'Explicitly reviewed and confirmed by a Civic Help Setu maintainer.',
  },
});

export const EVENT_SOURCES = Object.freeze({
  GITHUB_COMMIT: 'github_commit',
  GITHUB_PR: 'github_pr',
  GITHUB_REVIEW: 'github_review',
  GITHUB_RELEASE: 'github_release',
  GITHUB_ISSUE: 'github_issue',
  BADGE_LEDGER: 'badge_ledger',
  MAINTAINER_LEDGER: 'maintainer_ledger',
  WEBHOOK: 'webhook',
});

export const SOURCE_LABELS = Object.freeze({
  [EVENT_SOURCES.GITHUB_COMMIT]: 'GitHub Commit',
  [EVENT_SOURCES.GITHUB_PR]: 'GitHub Pull Request',
  [EVENT_SOURCES.GITHUB_REVIEW]: 'GitHub Code Review',
  [EVENT_SOURCES.GITHUB_RELEASE]: 'GitHub Release',
  [EVENT_SOURCES.GITHUB_ISSUE]: 'GitHub Issue',
  [EVENT_SOURCES.BADGE_LEDGER]: 'Badge Ledger',
  [EVENT_SOURCES.MAINTAINER_LEDGER]: 'Maintainer Record',
  [EVENT_SOURCES.WEBHOOK]: 'GitHub Webhook',
});

export const RECORD_AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  DELETED: 'deleted',
  INACCESSIBLE: 'inaccessible',
});

export const TIMELINE_VISIBILITY = Object.freeze({
  PUBLIC: 'public',
  PRIVATE: 'private',
});

export const DATE_PRESETS = Object.freeze({
  ALL: 'all',
  LAST_30_DAYS: '30d',
  LAST_90_DAYS: '90d',
  LAST_YEAR: '1y',
  CUSTOM: 'custom',
});

export const DEFAULT_PRIVACY_PREFERENCES = Object.freeze({
  visibility: TIMELINE_VISIBILITY.PUBLIC,
  hiddenEventIds: [],
});

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Normalizes a GitHub handle for canonical comparison while keeping empty safe.
 * @param {string} handle
 * @returns {string}
 */
export function normalizeHandle(handle) {
  if (typeof handle !== 'string') return '';
  return handle.trim().replace(/^@+/, '').toLowerCase();
}

/**
 * Displays a clean GitHub handle without duplicate leading "@".
 * @param {string} handle
 * @returns {string}
 */
export function formatDisplayHandle(handle) {
  if (typeof handle !== 'string') return '';
  return handle.trim().replace(/^@+/, '');
}

/**
 * Validates public work URLs and blocks unsafe schemes such as javascript:/data:.
 * @param {string} url
 * @returns {string|null}
 */
export function sanitizePublicWorkUrl(url) {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Parses ISO strings, Date objects, or numeric timestamps into epoch milliseconds.
 * Returns null if invalid so timestamps are never invented.
 * @param {string|number|Date|null|undefined} value
 * @returns {number|null}
 */
export function parseTimestampMs(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

/**
 * Formats an epoch timestamp into a concise UTC date string (e.g. "12 Mar 2026").
 * @param {number|string|null|undefined} value
 * @returns {string}
 */
export function formatMilestoneDate(value) {
  const ms = parseTimestampMs(value);
  if (ms === null) return 'Date unavailable';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

/**
 * Normalizes a milestone type string into a known MILESTONE_TYPES constant.
 * @param {string} type
 * @returns {string}
 */
export function normalizeMilestoneType(type) {
  if (typeof type !== 'string') return MILESTONE_TYPES.CUSTOM_MILESTONE;
  const upper = type.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(MILESTONE_TYPES, upper)
    ? upper
    : MILESTONE_TYPES.CUSTOM_MILESTONE;
}

/**
 * Normalizes verification status. Only explicit maintainer confirmation gets
 * MAINTAINER_CONFIRMED; automated/system events stay AUTO_VERIFIED.
 * @param {Object} raw
 * @returns {string}
 */
export function normalizeVerificationStatus(raw = {}) {
  const candidate = String(raw.verificationStatus || '').trim().toLowerCase();
  if (
    candidate === VERIFICATION_STATUS.MAINTAINER_CONFIRMED ||
    candidate === 'maintainer-confirmed' ||
    candidate === 'maintainer'
  ) {
    return VERIFICATION_STATUS.MAINTAINER_CONFIRMED;
  }
  if (raw.source === EVENT_SOURCES.MAINTAINER_LEDGER && !candidate) {
    return VERIFICATION_STATUS.MAINTAINER_CONFIRMED;
  }
  if (raw.type === MILESTONE_TYPES.MAINTAINER_RECOGNITION && !candidate) {
    return VERIFICATION_STATUS.MAINTAINER_CONFIRMED;
  }
  return VERIFICATION_STATUS.AUTO_VERIFIED;
}

/**
 * Normalizes event source into a known source key plus human-readable label.
 * @param {string} source
 * @param {string} verificationStatus
 * @returns {{ source: string, sourceLabel: string }}
 */
export function normalizeEventSource(source, verificationStatus) {
  const key = String(source || '').trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(SOURCE_LABELS, key)) {
    return { source: key, sourceLabel: SOURCE_LABELS[key] };
  }
  if (verificationStatus === VERIFICATION_STATUS.MAINTAINER_CONFIRMED) {
    return {
      source: EVENT_SOURCES.MAINTAINER_LEDGER,
      sourceLabel: SOURCE_LABELS[EVENT_SOURCES.MAINTAINER_LEDGER],
    };
  }
  if (key) {
    return {
      source: key,
      sourceLabel: key
        .split(/[_\-\s]+/)
        .filter(Boolean)
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(' '),
    };
  }
  return {
    source: EVENT_SOURCES.WEBHOOK,
    sourceLabel: SOURCE_LABELS[EVENT_SOURCES.WEBHOOK],
  };
}

/**
 * Builds an identity resolver supporting GitHub account IDs and handle renames.
 * @param {Object} contributor
 * @param {Array<Object>} accountAliases
 */
export function buildIdentityResolver(contributor = {}, accountAliases = []) {
  const currentDisplay = formatDisplayHandle(
    contributor.currentHandle || contributor.username || contributor.login || '',
  );
  const currentNormalized = normalizeHandle(currentDisplay);
  const accountId =
    contributor.accountId !== undefined && contributor.accountId !== null && contributor.accountId !== ''
      ? String(contributor.accountId)
      : contributor.id !== undefined && contributor.id !== null && contributor.id !== ''
        ? String(contributor.id)
        : null;

  const knownHandles = new Set();
  const previousHandles = [];
  const previousHandleSet = new Set();

  if (currentNormalized) {
    knownHandles.add(currentNormalized);
  }

  const addPreviousHandle = (handle, meta = {}) => {
    const display = formatDisplayHandle(handle);
    const norm = normalizeHandle(display);
    if (!norm || norm === currentNormalized) return;
    knownHandles.add(norm);
    if (!previousHandleSet.has(norm)) {
      previousHandleSet.add(norm);
      previousHandles.push({
        handle: display,
        normalized: norm,
        renamedAt: meta.renamedAt || null,
        renamedTo: formatDisplayHandle(meta.renamedTo || currentDisplay),
      });
    }
  };

  if (Array.isArray(contributor.previousHandles)) {
    for (const entry of contributor.previousHandles) {
      if (typeof entry === 'string') {
        addPreviousHandle(entry);
      } else if (entry && typeof entry === 'object' && entry.handle) {
        addPreviousHandle(entry.handle, entry);
      }
    }
  }

  if (Array.isArray(accountAliases)) {
    for (const alias of accountAliases) {
      if (!alias || typeof alias !== 'object') continue;
      const aliasAccountId =
        alias.accountId !== undefined && alias.accountId !== null && alias.accountId !== ''
          ? String(alias.accountId)
          : null;
      const aliasFrom = normalizeHandle(alias.previousHandle || alias.fromHandle || alias.handle);
      const aliasTo = normalizeHandle(alias.currentHandle || alias.toHandle || alias.renamedTo);

      const matchesById = Boolean(accountId && aliasAccountId && accountId === aliasAccountId);
      const matchesByTarget = Boolean(currentNormalized && aliasTo && aliasTo === currentNormalized);
      const matchesBySource = Boolean(aliasFrom && knownHandles.has(aliasFrom));

      if (matchesById || matchesByTarget || matchesBySource) {
        if (alias.previousHandle || alias.fromHandle || alias.handle) {
          addPreviousHandle(alias.previousHandle || alias.fromHandle || alias.handle, {
            renamedAt: alias.renamedAt || null,
            renamedTo: alias.currentHandle || alias.toHandle || alias.renamedTo || currentDisplay,
          });
        }
      }
    }
  }

  const canonicalContributorKey = accountId
    ? `uid:${accountId}`
    : currentNormalized
      ? `handle:${currentNormalized}`
      : 'unknown';

  const hasFilterIdentity = Boolean(accountId || currentNormalized);

  /**
   * Checks whether an event belongs to this contributor and detects rename matches.
   * @param {Object} rawEvent
   * @returns {{ matched: boolean, isRenamedMatch: boolean, originalHandle: string|null, currentHandle: string }}
   */
  function matchEvent(rawEvent = {}) {
    const eventAccountId =
      rawEvent.accountId !== undefined && rawEvent.accountId !== null && rawEvent.accountId !== ''
        ? String(rawEvent.accountId)
        : rawEvent.contributorId !== undefined && rawEvent.contributorId !== null && rawEvent.contributorId !== ''
          ? String(rawEvent.contributorId)
          : null;

    const rawHandle = formatDisplayHandle(
      rawEvent.actorHandle || rawEvent.authorHandle || rawEvent.username || rawEvent.login || '',
    );
    const normHandle = normalizeHandle(rawHandle);

    if (!hasFilterIdentity) {
      return {
        matched: true,
        isRenamedMatch: false,
        originalHandle: rawHandle || null,
        currentHandle: rawHandle || '',
      };
    }

    if (accountId && eventAccountId && accountId === eventAccountId) {
      const isRenamedMatch = Boolean(normHandle && currentNormalized && normHandle !== currentNormalized);
      if (isRenamedMatch) {
        addPreviousHandle(rawHandle);
      }
      return {
        matched: true,
        isRenamedMatch,
        originalHandle: rawHandle || null,
        currentHandle: currentDisplay || rawHandle,
      };
    }

    if (normHandle && knownHandles.has(normHandle)) {
      const isRenamedMatch = Boolean(currentNormalized && normHandle !== currentNormalized);
      return {
        matched: true,
        isRenamedMatch,
        originalHandle: rawHandle || null,
        currentHandle: currentDisplay || rawHandle,
      };
    }

    // Events with no actor identifier are excluded when filtering to a specific contributor
    // unless explicitly attached via canonicalKey matching contributor context.
    return {
      matched: false,
      isRenamedMatch: false,
      originalHandle: rawHandle || null,
      currentHandle: currentDisplay,
    };
  }

  return {
    accountId,
    currentHandle: currentDisplay,
    canonicalContributorKey,
    previousHandles,
    matchEvent,
  };
}

/**
 * Computes a deterministic deduplication key across paginated API pages and delayed webhooks.
 * @param {Object} event
 * @param {string} [contributorKey]
 * @returns {string}
 */
export function resolveCanonicalEventKey(event = {}, contributorKey = 'default') {
  const scope = contributorKey || 'default';

  if (typeof event.idempotencyKey === 'string' && event.idempotencyKey.trim()) {
    return `${scope}::idem:${event.idempotencyKey.trim()}`;
  }
  if (typeof event.canonicalKey === 'string' && event.canonicalKey.trim()) {
    return `${scope}::key:${event.canonicalKey.trim()}`;
  }

  const type = normalizeMilestoneType(event.type);
  const source = String(event.source || '').trim().toLowerCase() || 'unknown';

  if (event.badgeId) {
    return `${scope}::badge:${String(event.badgeId).trim().toUpperCase()}`;
  }
  if (
    type === MILESTONE_TYPES.FIRST_CONTRIBUTION ||
    type === MILESTONE_TYPES.FIRST_MERGED_PR ||
    type === MILESTONE_TYPES.FIRST_REVIEW
  ) {
    return `${scope}::singleton:${type}`;
  }
  if (event.externalId !== undefined && event.externalId !== null && String(event.externalId).trim()) {
    return `${scope}::ext:${source}:${String(event.externalId).trim()}`;
  }
  if (event.prNumber !== undefined && event.prNumber !== null && String(event.prNumber).trim()) {
    return `${scope}::pr:${type}:${String(event.prNumber).trim()}`;
  }
  if (event.reviewId !== undefined && event.reviewId !== null && String(event.reviewId).trim()) {
    return `${scope}::review:${String(event.reviewId).trim()}`;
  }
  if (typeof event.releaseTag === 'string' && event.releaseTag.trim()) {
    return `${scope}::release:${event.releaseTag.trim()}`;
  }
  if (typeof event.commitSha === 'string' && event.commitSha.trim()) {
    return `${scope}::commit:${type}:${event.commitSha.trim().toLowerCase()}`;
  }
  if (event.id !== undefined && event.id !== null && String(event.id).trim()) {
    return `${scope}::id:${String(event.id).trim()}`;
  }

  const ts = parseTimestampMs(event.occurredAt ?? event.timestamp) ?? 'unknown';
  const titleSlug = String(event.title || 'untitled').trim().toLowerCase().replace(/\s+/g, '-');
  return `${scope}::fallback:${type}:${ts}:${titleSlug}`;
}

/**
 * Generates a short human-readable fallback description only from verified event metadata.
 * Never fabricates accomplishments.
 * @param {Object} raw
 * @param {string} type
 * @returns {string}
 */
function buildFallbackDescription(raw, type) {
  if (raw.recordAvailability === RECORD_AVAILABILITY.DELETED) {
    return 'This underlying public record was deleted after being recorded.';
  }
  if (raw.recordAvailability === RECORD_AVAILABILITY.INACCESSIBLE) {
    return 'This underlying record is currently private or inaccessible.';
  }
  if (raw.prNumber) {
    return `Recorded from pull request #${raw.prNumber}.`;
  }
  if (raw.releaseTag) {
    return `Recorded as part of release ${raw.releaseTag}.`;
  }
  if (type === MILESTONE_TYPES.BADGE_EARNED && raw.badgeId && BADGE_DEFINITIONS[raw.badgeId]) {
    return BADGE_DEFINITIONS[raw.badgeId].description;
  }
  return 'Verified milestone entry recorded from repository activity.';
}

/**
 * Normalizes a raw activity/webhook/correction event into a canonical milestone record.
 * Returns null for malformed records missing required identifiers or timestamps.
 * @param {Object} rawEvent
 * @param {Object} [options]
 * @returns {Object|null}
 */
export function normalizeMilestoneEvent(rawEvent, options = {}) {
  if (!rawEvent || typeof rawEvent !== 'object') return null;

  const isCorrectionInput = Boolean(
    rawEvent.isCorrection ||
    rawEvent.correctionOf ||
    rawEvent.supersedesId ||
    rawEvent.retracted,
  );

  const occurredAtMs = parseTimestampMs(
    rawEvent.occurredAt ?? rawEvent.timestamp ?? rawEvent.awardedAt ?? rawEvent.mergedAt ?? rawEvent.createdAt,
  );

  // Regular milestone events require a valid timestamp unless explicitly retracting/correcting an existing record.
  if (occurredAtMs === null && !isCorrectionInput) {
    return null;
  }

  const type = normalizeMilestoneType(rawEvent.type);
  const title = typeof rawEvent.title === 'string' && rawEvent.title.trim()
    ? rawEvent.title.trim()
    : isCorrectionInput
      ? ''
      : MILESTONE_TYPE_META[type].label;

  if (!title && !isCorrectionInput) {
    return null;
  }

  const verificationStatus = normalizeVerificationStatus(rawEvent);
  const { source, sourceLabel } = normalizeEventSource(rawEvent.source, verificationStatus);

  const availabilityRaw = String(rawEvent.recordAvailability || rawEvent.availability || 'available')
    .trim()
    .toLowerCase();
  const recordAvailability =
    availabilityRaw === RECORD_AVAILABILITY.DELETED || rawEvent.deleted === true
      ? RECORD_AVAILABILITY.DELETED
      : availabilityRaw === RECORD_AVAILABILITY.INACCESSIBLE || rawEvent.inaccessible === true
        ? RECORD_AVAILABILITY.INACCESSIBLE
        : RECORD_AVAILABILITY.AVAILABLE;

  const availabilityReason = typeof rawEvent.availabilityReason === 'string' && rawEvent.availabilityReason.trim()
    ? rawEvent.availabilityReason.trim()
    : recordAvailability === RECORD_AVAILABILITY.DELETED
      ? 'Original record was deleted on GitHub.'
      : recordAvailability === RECORD_AVAILABILITY.INACCESSIBLE
        ? 'Original record is no longer publicly accessible.'
        : null;

  const workUrl =
    recordAvailability === RECORD_AVAILABILITY.AVAILABLE
      ? sanitizePublicWorkUrl(rawEvent.workUrl || rawEvent.url || rawEvent.html_url || null)
      : null;

  const contributorKey = options.contributorKey || 'default';
  const canonicalKey = resolveCanonicalEventKey(
    rawEvent.correctionOf || rawEvent.supersedesId
      ? { ...rawEvent, id: rawEvent.correctionOf || rawEvent.supersedesId }
      : rawEvent,
    contributorKey,
  );

  const id = typeof rawEvent.id === 'string' && rawEvent.id.trim()
    ? rawEvent.id.trim()
    : canonicalKey;

  const receivedAtMs = parseTimestampMs(rawEvent.receivedAt ?? rawEvent.webhookReceivedAt) ?? occurredAtMs ?? 0;
  const revision = Number.isInteger(rawEvent.correctionRevision) && rawEvent.correctionRevision > 0
    ? rawEvent.correctionRevision
    : Number.isInteger(rawEvent.revision) && rawEvent.revision > 0
      ? rawEvent.revision
      : 1;

  const description = typeof rawEvent.description === 'string' && rawEvent.description.trim()
    ? rawEvent.description.trim()
    : isCorrectionInput
      ? ''
      : buildFallbackDescription({ ...rawEvent, recordAvailability }, type);

  const previousHandle = options.identityMatch?.isRenamedMatch
    ? options.identityMatch.originalHandle
    : formatDisplayHandle(rawEvent.previousHandle || '') || null;

  return {
    id,
    canonicalKey,
    targetKey: rawEvent.correctionOf || rawEvent.supersedesId || null,
    type,
    typeLabel: MILESTONE_TYPE_META[type].label,
    typeRank: MILESTONE_TYPE_META[type].rank,
    title,
    description,
    occurredAtMs,
    occurredAt: occurredAtMs !== null ? new Date(occurredAtMs).toISOString() : null,
    receivedAtMs,
    source,
    sourceLabel,
    verificationStatus,
    verificationLabel: VERIFICATION_META[verificationStatus].label,
    verificationShortLabel: VERIFICATION_META[verificationStatus].shortLabel,
    workUrl,
    workLabel: typeof rawEvent.workLabel === 'string' && rawEvent.workLabel.trim()
      ? rawEvent.workLabel.trim()
      : null,
    prNumber: rawEvent.prNumber ?? null,
    reviewId: rawEvent.reviewId ?? null,
    releaseTag: typeof rawEvent.releaseTag === 'string' && rawEvent.releaseTag.trim()
      ? rawEvent.releaseTag.trim()
      : null,
    commitSha: typeof rawEvent.commitSha === 'string' && rawEvent.commitSha.trim()
      ? rawEvent.commitSha.trim()
      : null,
    badgeId: typeof rawEvent.badgeId === 'string' && rawEvent.badgeId.trim()
      ? rawEvent.badgeId.trim().toUpperCase()
      : null,
    evidenceDigest: typeof rawEvent.evidenceDigest === 'string' && rawEvent.evidenceDigest.trim()
      ? rawEvent.evidenceDigest.trim()
      : null,
    maintainerHandle: formatDisplayHandle(rawEvent.maintainerHandle || rawEvent.confirmedBy || '') || null,
    actorHandle: formatDisplayHandle(
      options.identityMatch?.currentHandle || rawEvent.actorHandle || rawEvent.authorHandle || rawEvent.username || '',
    ) || null,
    previousHandle,
    accountId: rawEvent.accountId !== undefined && rawEvent.accountId !== null
      ? String(rawEvent.accountId)
      : options.accountId || null,
    recordAvailability,
    availabilityReason,
    sequence: Number.isFinite(rawEvent.sequence) ? rawEvent.sequence : 0,
    isCorrection: isCorrectionInput,
    isCorrected: false,
    isRetracted: Boolean(rawEvent.retracted),
    correctionNote: typeof rawEvent.correctionNote === 'string' && rawEvent.correctionNote.trim()
      ? rawEvent.correctionNote.trim()
      : null,
    correctedAt: parseTimestampMs(rawEvent.correctedAt ?? rawEvent.updatedAt),
    correctedBy: formatDisplayHandle(rawEvent.correctedBy || rawEvent.maintainerHandle || '') || null,
    revision,
    correctionHistory: [],
    hasExplicitSource: Boolean(rawEvent.source),
    hasExplicitVerification: Boolean(rawEvent.verificationStatus),
    hasExplicitUrl: Boolean(rawEvent.workUrl || rawEvent.url || rawEvent.html_url),
  };
}

/**
 * Merges a duplicate event (from pagination or delayed webhook) into an existing event
 * without creating duplicate timeline rows or losing verified metadata.
 * @param {Object} existing
 * @param {Object} incoming
 * @returns {Object}
 */
function mergeDuplicateEvent(existing, incoming) {
  const merged = { ...existing };

  // Prefer earlier verified timestamp for singleton "first_*" milestones
  const isFirstMilestone =
    existing.type === MILESTONE_TYPES.FIRST_CONTRIBUTION ||
    existing.type === MILESTONE_TYPES.FIRST_MERGED_PR ||
    existing.type === MILESTONE_TYPES.FIRST_REVIEW;

  if (isFirstMilestone && incoming.occurredAtMs !== null) {
    if (merged.occurredAtMs === null || incoming.occurredAtMs < merged.occurredAtMs) {
      merged.occurredAtMs = incoming.occurredAtMs;
      merged.occurredAt = incoming.occurredAt;
      if (incoming.title) merged.title = incoming.title;
      if (incoming.description) merged.description = incoming.description;
      if (incoming.prNumber) merged.prNumber = incoming.prNumber;
      if (incoming.reviewId) merged.reviewId = incoming.reviewId;
      if (incoming.commitSha) merged.commitSha = incoming.commitSha;
      if (incoming.workUrl && incoming.recordAvailability === RECORD_AVAILABILITY.AVAILABLE) {
        merged.workUrl = incoming.workUrl;
      }
      if (incoming.previousHandle) {
        merged.previousHandle = incoming.previousHandle;
      }
    }
  }

  // Enrich missing metadata from duplicate delivery
  if (!merged.workUrl && incoming.workUrl && merged.recordAvailability === RECORD_AVAILABILITY.AVAILABLE) {
    merged.workUrl = incoming.workUrl;
  }
  if (!merged.workLabel && incoming.workLabel) merged.workLabel = incoming.workLabel;
  if (!merged.evidenceDigest && incoming.evidenceDigest) merged.evidenceDigest = incoming.evidenceDigest;
  if (!merged.maintainerHandle && incoming.maintainerHandle) merged.maintainerHandle = incoming.maintainerHandle;
  if (!merged.previousHandle && incoming.previousHandle) merged.previousHandle = incoming.previousHandle;
  if (!merged.accountId && incoming.accountId) merged.accountId = incoming.accountId;
  if (!merged.prNumber && incoming.prNumber) merged.prNumber = incoming.prNumber;
  if (!merged.releaseTag && incoming.releaseTag) merged.releaseTag = incoming.releaseTag;
  if (!merged.commitSha && incoming.commitSha) merged.commitSha = incoming.commitSha;

  // Preserve maintainer-confirmed distinction if confirmed by a maintainer on either delivery
  if (
    merged.verificationStatus !== VERIFICATION_STATUS.MAINTAINER_CONFIRMED &&
    incoming.verificationStatus === VERIFICATION_STATUS.MAINTAINER_CONFIRMED
  ) {
    merged.verificationStatus = VERIFICATION_STATUS.MAINTAINER_CONFIRMED;
    merged.verificationLabel = VERIFICATION_META[VERIFICATION_STATUS.MAINTAINER_CONFIRMED].label;
    merged.verificationShortLabel = VERIFICATION_META[VERIFICATION_STATUS.MAINTAINER_CONFIRMED].shortLabel;
  }

  // If a newer webhook reports the record was deleted or became inaccessible, honour it safely
  const incomingIsNewer = incoming.receivedAtMs >= existing.receivedAtMs;
  if (
    incoming.recordAvailability !== RECORD_AVAILABILITY.AVAILABLE &&
    (merged.recordAvailability === RECORD_AVAILABILITY.AVAILABLE || incomingIsNewer)
  ) {
    merged.recordAvailability = incoming.recordAvailability;
    merged.availabilityReason = incoming.availabilityReason;
    merged.workUrl = null;
  }

  merged.receivedAtMs = Math.max(existing.receivedAtMs, incoming.receivedAtMs);
  return merged;
}

/**
 * Applies an explicit correction or retraction while keeping an audit snapshot of the prior state.
 * @param {Object} existing
 * @param {Object} correction
 * @returns {Object}
 */
export function applyEventCorrection(existing, correction) {
  const snapshot = {
    title: existing.title,
    description: existing.description,
    occurredAt: existing.occurredAt,
    verificationStatus: existing.verificationStatus,
    recordAvailability: existing.recordAvailability,
    workUrl: existing.workUrl,
    revision: existing.revision,
  };

  const nextRevision = Math.max(
    existing.revision + 1,
    correction.revision > existing.revision ? correction.revision : existing.revision + 1,
  );

  const nextAvailability = correction.recordAvailability || existing.recordAvailability;
  const nextOccurredAtMs = correction.occurredAtMs !== null ? correction.occurredAtMs : existing.occurredAtMs;

  const updated = {
    ...existing,
    title: correction.title || existing.title,
    description: correction.description || existing.description,
    occurredAtMs: nextOccurredAtMs,
    occurredAt: nextOccurredAtMs !== null ? new Date(nextOccurredAtMs).toISOString() : existing.occurredAt,
    verificationStatus: correction.hasExplicitVerification
      ? correction.verificationStatus
      : existing.verificationStatus,
    source: correction.hasExplicitSource ? correction.source : existing.source,
    sourceLabel: correction.hasExplicitSource ? correction.sourceLabel : existing.sourceLabel,
    recordAvailability: nextAvailability,
    availabilityReason: nextAvailability === RECORD_AVAILABILITY.AVAILABLE
      ? null
      : (correction.availabilityReason || existing.availabilityReason),
    workUrl: nextAvailability === RECORD_AVAILABILITY.AVAILABLE
      ? (correction.hasExplicitUrl ? correction.workUrl : existing.workUrl)
      : null,
    workLabel: correction.workLabel || existing.workLabel,
    maintainerHandle: correction.maintainerHandle || existing.maintainerHandle,
    evidenceDigest: correction.evidenceDigest || existing.evidenceDigest,
    isCorrected: true,
    isRetracted: Boolean(correction.isRetracted || existing.isRetracted),
    correctionNote: correction.correctionNote || existing.correctionNote || 'Record updated via verified correction.',
    correctedAt: correction.correctedAt || correction.receivedAtMs || existing.correctedAt,
    correctedBy: correction.correctedBy || correction.maintainerHandle || existing.correctedBy,
    revision: nextRevision,
    correctionHistory: [...(existing.correctionHistory || []), snapshot],
    receivedAtMs: Math.max(existing.receivedAtMs, correction.receivedAtMs || 0),
  };

  updated.verificationLabel = VERIFICATION_META[updated.verificationStatus].label;
  updated.verificationShortLabel = VERIFICATION_META[updated.verificationStatus].shortLabel;

  return updated;
}

/**
 * Deterministically orders milestone events regardless of arrival order or delayed webhooks.
 * @param {Array<Object>} events
 * @param {'asc'|'desc'} [order='asc']
 * @returns {Array<Object>}
 */
export function sortMilestoneEvents(events = [], order = 'asc') {
  const dir = order === 'desc' ? -1 : 1;
  return [...events].sort((a, b) => {
    const aMs = a.occurredAtMs ?? 0;
    const bMs = b.occurredAtMs ?? 0;
    if (aMs !== bMs) return (aMs - bMs) * dir;

    const aRank = a.typeRank ?? 99;
    const bRank = b.typeRank ?? 99;
    if (aRank !== bRank) return (aRank - bRank) * dir;

    const aSeq = a.sequence ?? 0;
    const bSeq = b.sequence ?? 0;
    if (aSeq !== bSeq) return (aSeq - bSeq) * dir;

    return String(a.canonicalKey || a.id).localeCompare(String(b.canonicalKey || b.id)) * dir;
  });
}

/**
 * Converts awarded badges from ContributorBadgeLedger into verifiable milestone events.
 * @param {Array<Object>} badgeGrants
 * @param {Object} [options]
 * @returns {Array<Object>}
 */
export function convertBadgeGrantsToMilestones(badgeGrants = [], options = {}) {
  if (!Array.isArray(badgeGrants)) return [];
  const repoUrl = sanitizePublicWorkUrl(options.repoUrl || DEFAULT_REPO_URL) || DEFAULT_REPO_URL;

  return badgeGrants
    .filter((grant) => grant && grant.badgeId && grant.awardedAt !== undefined && grant.awardedAt !== null)
    .map((grant) => {
      const def = BADGE_DEFINITIONS[grant.badgeId];
      const prNumber = grant.evidence?.prNumber ?? null;
      return {
        id: `badge_${grant.badgeId}_${normalizeHandle(grant.username || '') || 'contributor'}`,
        type: MILESTONE_TYPES.BADGE_EARNED,
        title: `Earned badge: ${grant.badgeName || def?.name || grant.badgeId}`,
        description: def?.description || `Awarded the ${grant.badgeName || grant.badgeId} evidence-backed badge.`,
        occurredAt: grant.awardedAt,
        source: EVENT_SOURCES.BADGE_LEDGER,
        verificationStatus: VERIFICATION_STATUS.AUTO_VERIFIED,
        badgeId: grant.badgeId,
        prNumber,
        commitSha: grant.evidence?.commitSha || null,
        evidenceDigest: grant.evidence?.digest || null,
        workUrl: prNumber ? `${repoUrl}/pull/${prNumber}` : null,
        workLabel: prNumber ? `View PR #${prNumber}` : null,
        username: grant.username || options.defaultHandle || '',
      };
    });
}

/**
 * Merges paginated event arrays, delayed webhooks, and corrections into a deduplicated ledger.
 * @param {Array<Array<Object>>|Array<Object>} pages
 * @param {Object} [options]
 * @returns {{ events: Array<Object>, retractedEvents: Array<Object>, ingestStats: Object }}
 */
export function mergeEventPages(pages = [], options = {}) {
  const identity = options.identity || buildIdentityResolver(options.contributor || {}, options.accountAliases || []);
  const flatRaw = [];

  if (Array.isArray(pages)) {
    for (const item of pages) {
      if (Array.isArray(item)) {
        for (const ev of item) flatRaw.push(ev);
      } else if (item && typeof item === 'object') {
        flatRaw.push(item);
      }
    }
  }

  if (Array.isArray(options.webhookEvents)) {
    for (const ev of options.webhookEvents) flatRaw.push(ev);
  }

  if (Array.isArray(options.badgeGrants)) {
    const badgeEvents = convertBadgeGrantsToMilestones(options.badgeGrants, {
      repoUrl: options.repoUrl,
      defaultHandle: identity.currentHandle,
    });
    for (const ev of badgeEvents) flatRaw.push(ev);
  }

  const correctionsQueue = Array.isArray(options.corrections) ? [...options.corrections] : [];

  const stats = {
    totalReceived: flatRaw.length + correctionsQueue.length,
    duplicatesMerged: 0,
    correctionsApplied: 0,
    retractedCount: 0,
    malformedIgnored: 0,
    unmatchedIdentity: 0,
    renamedMatches: 0,
  };

  const ledger = new Map(); // canonicalKey -> normalizedEvent
  const idIndex = new Map(); // raw/event id -> canonicalKey

  const processRecord = (raw, { forceCorrection = false } = {}) => {
    if (!raw || typeof raw !== 'object') {
      stats.malformedIgnored += 1;
      return;
    }

    const isCorrection = forceCorrection || Boolean(raw.isCorrection || raw.correctionOf || raw.supersedesId || raw.retracted);

    // Corrections targeting an already-ingested ID may omit actorHandle.
    const targetRef = raw.correctionOf || raw.supersedesId || raw.id;
    const existingTargetKey = targetRef && idIndex.has(targetRef) ? idIndex.get(targetRef) : null;

    let identityMatch = identity.matchEvent(raw);
    if (!identityMatch.matched) {
      if (isCorrection && existingTargetKey && ledger.has(existingTargetKey)) {
        identityMatch = {
          matched: true,
          isRenamedMatch: false,
          originalHandle: null,
          currentHandle: identity.currentHandle,
        };
      } else {
        stats.unmatchedIdentity += 1;
        return;
      }
    }

    if (identityMatch.isRenamedMatch) {
      stats.renamedMatches += 1;
    }

    const normalized = normalizeMilestoneEvent(
      isCorrection ? { ...raw, isCorrection: true } : raw,
      {
        contributorKey: identity.canonicalContributorKey,
        identityMatch,
        accountId: identity.accountId,
      },
    );

    if (!normalized) {
      stats.malformedIgnored += 1;
      return;
    }

    // Resolve existing target by explicit correctionOf/supersedesId, raw id, or canonicalKey
    const matchedKey =
      (normalized.targetKey && idIndex.has(normalized.targetKey) && idIndex.get(normalized.targetKey)) ||
      (ledger.has(normalized.canonicalKey) && normalized.canonicalKey) ||
      (idIndex.has(normalized.id) && idIndex.get(normalized.id)) ||
      null;

    if (matchedKey && ledger.has(matchedKey)) {
      const existing = ledger.get(matchedKey);
      if (isCorrection || normalized.revision > existing.revision) {
        const corrected = applyEventCorrection(existing, normalized);
        ledger.set(matchedKey, corrected);
        stats.correctionsApplied += 1;
      } else {
        ledger.set(matchedKey, mergeDuplicateEvent(existing, normalized));
        stats.duplicatesMerged += 1;
      }
      idIndex.set(normalized.id, matchedKey);
      return;
    }

    // Correction arriving before its target event gets deferred so order never breaks it
    if (isCorrection && !forceCorrection) {
      correctionsQueue.push({ ...raw, isCorrection: true });
      return;
    }

    // Orphan retraction with no target record is ignored safely (no invented record)
    if (normalized.isRetracted) {
      stats.malformedIgnored += 1;
      return;
    }

    // Orphan correction with no existing event is only accepted if it has a valid timestamp & title
    if (isCorrection && (normalized.occurredAtMs === null || !normalized.title)) {
      stats.malformedIgnored += 1;
      return;
    }

    ledger.set(normalized.canonicalKey, normalized);
    idIndex.set(normalized.id, normalized.canonicalKey);
  };

  for (const raw of flatRaw) {
    processRecord(raw);
  }

  for (const rawCorrection of correctionsQueue) {
    processRecord(rawCorrection, { forceCorrection: true });
  }

  const activeEvents = [];
  const retractedEvents = [];

  for (const record of ledger.values()) {
    if (record.isRetracted) {
      retractedEvents.push(record);
      stats.retractedCount += 1;
    } else {
      activeEvents.push(record);
    }
  }

  const sortedEvents = sortMilestoneEvents(activeEvents, options.sortOrder || 'asc');
  return { events: sortedEvents, retractedEvents, ingestStats: stats };
}

/**
 * Filters milestone events by date preset or inclusive custom UTC date range.
 * @param {Array<Object>} events
 * @param {Object} [filter]
 * @returns {{ events: Array<Object>, isValidRange: boolean, rangeError: string|null, appliedLabel: string }}
 */
export function filterTimelineByDate(events = [], filter = {}) {
  const preset = filter.preset || DATE_PRESETS.ALL;
  const nowMs = parseTimestampMs(filter.nowMs) ?? Date.now();

  if (preset === DATE_PRESETS.ALL) {
    return {
      events,
      isValidRange: true,
      rangeError: null,
      appliedLabel: 'All time',
    };
  }

  if (preset === DATE_PRESETS.LAST_30_DAYS) {
    const startMs = nowMs - 30 * DAY_MS;
    return {
      events: events.filter((e) => e.occurredAtMs !== null && e.occurredAtMs >= startMs && e.occurredAtMs <= nowMs),
      isValidRange: true,
      rangeError: null,
      appliedLabel: 'Last 30 days',
    };
  }

  if (preset === DATE_PRESETS.LAST_90_DAYS) {
    const startMs = nowMs - 90 * DAY_MS;
    return {
      events: events.filter((e) => e.occurredAtMs !== null && e.occurredAtMs >= startMs && e.occurredAtMs <= nowMs),
      isValidRange: true,
      rangeError: null,
      appliedLabel: 'Last 90 days',
    };
  }

  if (preset === DATE_PRESETS.LAST_YEAR) {
    const startMs = nowMs - 365 * DAY_MS;
    return {
      events: events.filter((e) => e.occurredAtMs !== null && e.occurredAtMs >= startMs && e.occurredAtMs <= nowMs),
      isValidRange: true,
      rangeError: null,
      appliedLabel: 'Last 12 months',
    };
  }

  if (preset === DATE_PRESETS.CUSTOM) {
    const startMs = filter.startDate ? parseTimestampMs(`${filter.startDate}T00:00:00.000Z`) : null;
    const endMs = filter.endDate ? parseTimestampMs(`${filter.endDate}T23:59:59.999Z`) : null;

    if (startMs !== null && endMs !== null && startMs > endMs) {
      return {
        events: [],
        isValidRange: false,
        rangeError: 'Start date must be on or before end date.',
        appliedLabel: 'Invalid date range',
      };
    }

    const filtered = events.filter((e) => {
      if (e.occurredAtMs === null) return false;
      if (startMs !== null && e.occurredAtMs < startMs) return false;
      if (endMs !== null && e.occurredAtMs > endMs) return false;
      return true;
    });

    const appliedLabel =
      filter.startDate && filter.endDate
        ? `${filter.startDate} to ${filter.endDate}`
        : filter.startDate
          ? `From ${filter.startDate}`
          : filter.endDate
            ? `Up to ${filter.endDate}`
            : 'Custom range';

    return {
      events: filtered,
      isValidRange: true,
      rangeError: null,
      appliedLabel,
    };
  }

  return {
    events,
    isValidRange: true,
    rangeError: null,
    appliedLabel: 'All time',
  };
}

/**
 * Normalizes contributor privacy preferences safely.
 * @param {Object} preferences
 * @returns {{ visibility: 'public'|'private', hiddenEventIds: string[] }}
 */
export function normalizePrivacyPreferences(preferences = {}) {
  const visibility =
    preferences?.visibility === TIMELINE_VISIBILITY.PRIVATE
      ? TIMELINE_VISIBILITY.PRIVATE
      : TIMELINE_VISIBILITY.PUBLIC;

  const hiddenEventIds = Array.isArray(preferences?.hiddenEventIds)
    ? Array.from(
        new Set(
          preferences.hiddenEventIds
            .filter((id) => typeof id === 'string' && id.trim())
            .map((id) => id.trim()),
        ),
      )
    : [];

  return { visibility, hiddenEventIds };
}

/**
 * Loads privacy preferences from storage without crashing in restricted environments.
 * @param {string} handle
 * @param {Storage|null} storage
 * @returns {{ visibility: 'public'|'private', hiddenEventIds: string[] }}
 */
export function loadPrivacyPreferences(handle, storage = null) {
  const targetStorage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
  const key = `${PRIVACY_STORAGE_PREFIX}${normalizeHandle(handle) || 'anonymous'}`;
  if (!targetStorage) return { ...DEFAULT_PRIVACY_PREFERENCES, hiddenEventIds: [] };

  try {
    const raw = targetStorage.getItem(key);
    if (!raw) return { ...DEFAULT_PRIVACY_PREFERENCES, hiddenEventIds: [] };
    return normalizePrivacyPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PRIVACY_PREFERENCES, hiddenEventIds: [] };
  }
}

/**
 * Persists privacy preferences locally. Never transmits hidden IDs externally.
 * @param {string} handle
 * @param {Object} preferences
 * @param {Storage|null} storage
 * @returns {boolean}
 */
export function savePrivacyPreferences(handle, preferences, storage = null) {
  const targetStorage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
  const key = `${PRIVACY_STORAGE_PREFIX}${normalizeHandle(handle) || 'anonymous'}`;
  if (!targetStorage) return false;

  try {
    const normalized = normalizePrivacyPreferences(preferences);
    targetStorage.setItem(key, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

/**
 * Applies timeline visibility and per-event hide preferences based on viewer role.
 * Never leaks counts or hidden event metadata to non-owner public viewers.
 * @param {Array<Object>} events
 * @param {Object} preferences
 * @param {Object} [options]
 */
export function applyPrivacyPreferences(events = [], preferences = {}, options = {}) {
  const normalized = normalizePrivacyPreferences(preferences);
  const viewerIsOwner = Boolean(options.viewerIsOwner);
  const includeHiddenForOwner = viewerIsOwner && Boolean(options.includeHiddenForOwner);
  const hiddenSet = new Set(normalized.hiddenEventIds);

  if (normalized.visibility === TIMELINE_VISIBILITY.PRIVATE && !viewerIsOwner) {
    return {
      visibility: normalized.visibility,
      isRedacted: true,
      events: [],
      hiddenCount: null, // Intentionally redacted to avoid leaking private activity volume
      hiddenEventIds: [],
    };
  }

  let hiddenCount = 0;
  const visibleEvents = [];

  for (const event of events) {
    const isHidden = hiddenSet.has(event.id) || hiddenSet.has(event.canonicalKey);
    if (isHidden) {
      hiddenCount += 1;
      if (includeHiddenForOwner) {
        visibleEvents.push({ ...event, isHidden: true });
      }
    } else {
      visibleEvents.push({ ...event, isHidden: false });
    }
  }

  return {
    visibility: normalized.visibility,
    isRedacted: false,
    events: visibleEvents,
    hiddenCount: viewerIsOwner ? hiddenCount : null,
    hiddenEventIds: viewerIsOwner ? normalized.hiddenEventIds : [],
  };
}

/**
 * Produces honest explanations for empty, private, or partially available histories.
 * @param {Object} context
 * @returns {{ state: string, title: string, message: string, notices: Array<{ code: string, tone: string, text: string }> }}
 */
export function assessHistoryCompleteness({
  privacyResult,
  allEvents = [],
  dateFilteredEvents = [],
  visibleEvents = [],
  dateFilterInfo = {},
  identity = { previousHandles: [] },
  sourceStatus = {},
  ingestStats = {},
}) {
  const notices = [];

  if (privacyResult.isRedacted) {
    return {
      state: 'private_redacted',
      title: 'This milestone timeline is private',
      message: 'The contributor has chosen to keep their milestone journey private. No events are displayed publicly.',
      notices,
    };
  }

  const unavailableSources = Object.entries(sourceStatus || {})
    .filter(([, status]) => status === 'unavailable' || status === 'error' || status === 'rate_limited')
    .map(([name, status]) => ({
      name: SOURCE_LABELS[name] || name,
      status,
    }));

  if (unavailableSources.length > 0) {
    const names = unavailableSources.map((s) => s.name).join(', ');
    notices.push({
      code: 'source_unavailable',
      tone: 'warning',
      text: `Some activity sources are temporarily unavailable (${names}). Showing only verified records that could be retrieved without estimating missing milestones.`,
    });
  }

  const unavailableRecords = visibleEvents.filter(
    (e) => e.recordAvailability !== RECORD_AVAILABILITY.AVAILABLE,
  );
  if (unavailableRecords.length > 0) {
    notices.push({
      code: 'records_unavailable',
      tone: 'warning',
      text: `${unavailableRecords.length} milestone ${unavailableRecords.length === 1 ? 'record points' : 'records point'} to deleted or inaccessible public work. Broken links have been hidden.`,
    });
  }

  if (Array.isArray(identity.previousHandles) && identity.previousHandles.length > 0) {
    const oldList = identity.previousHandles.map((h) => `@${h.handle}`).join(', ');
    notices.push({
      code: 'account_renamed',
      tone: 'info',
      text: `Includes verified activity linked from previous GitHub handle${identity.previousHandles.length === 1 ? '' : 's'}: ${oldList}.`,
    });
  }

  const correctedCount = allEvents.filter((e) => e.isCorrected).length;
  if (correctedCount > 0 || (ingestStats.retractedCount || 0) > 0) {
    const parts = [];
    if (correctedCount > 0) {
      parts.push(`${correctedCount} corrected`);
    }
    if ((ingestStats.retractedCount || 0) > 0) {
      parts.push(`${ingestStats.retractedCount} retracted`);
    }
    notices.push({
      code: 'corrections_applied',
      tone: 'info',
      text: `Timeline reflects verified updates (${parts.join(', ')}). Retracted entries are excluded rather than replaced with placeholders.`,
    });
  }

  if (allEvents.length === 0) {
    const isPartialSource = unavailableSources.length > 0;
    return {
      state: isPartialSource ? 'partial' : 'empty',
      title: isPartialSource ? 'Milestone history could not be fully loaded' : 'No verified milestones recorded yet',
      message: isPartialSource
        ? 'Repository sources were unavailable during this request. No placeholder milestones have been invented.'
        : 'Once verified contributions, merged pull requests, code reviews, release participation, badges, or maintainer confirmations are recorded, they will appear here chronologically.',
      notices,
    };
  }

  if (dateFilterInfo && dateFilterInfo.isValidRange === false) {
    return {
      state: 'invalid_filter',
      title: 'Invalid date range selected',
      message: dateFilterInfo.rangeError || 'Adjust your start and end dates to view matching milestones.',
      notices,
    };
  }

  if (dateFilteredEvents.length === 0) {
    return {
      state: 'filtered_empty',
      title: 'No milestones in the selected date range',
      message: `No verified milestones matched "${dateFilterInfo.appliedLabel || 'this filter'}". Try expanding the date window or resetting filters.`,
      notices,
    };
  }

  if (visibleEvents.length === 0 && (privacyResult.hiddenCount || 0) > 0) {
    return {
      state: 'all_hidden',
      title: 'All matching milestones are currently hidden',
      message: 'Turn on "Show hidden" to review or restore events you chose to hide from public view.',
      notices,
    };
  }

  if (notices.some((n) => n.tone === 'warning')) {
    return {
      state: 'partial',
      title: 'Partially available milestone history',
      message: 'Some upstream sources or linked records could not be accessed. Available verified milestones are shown below.',
      notices,
    };
  }

  return {
    state: 'complete',
    title: 'Verified milestone history',
    message: 'All displayed milestones are ordered chronologically and backed by their stated source.',
    notices,
  };
}

/**
 * Computes concise, accurate milestone statistics (null-safe for redacted timelines).
 * @param {Array<Object>} events
 * @param {boolean} isRedacted
 */
export function computeTimelineStats(events = [], isRedacted = false) {
  if (isRedacted) {
    return {
      total: null,
      autoVerified: null,
      maintainerConfirmed: null,
      badgesEarned: null,
      unavailableRecords: null,
      correctedRecords: null,
      dateSpanLabel: null,
    };
  }

  const publicEvents = events.filter((e) => !e.isHidden);
  const autoVerified = publicEvents.filter((e) => e.verificationStatus === VERIFICATION_STATUS.AUTO_VERIFIED).length;
  const maintainerConfirmed = publicEvents.filter((e) => e.verificationStatus === VERIFICATION_STATUS.MAINTAINER_CONFIRMED).length;
  const badgesEarned = publicEvents.filter((e) => e.type === MILESTONE_TYPES.BADGE_EARNED).length;
  const unavailableRecords = publicEvents.filter((e) => e.recordAvailability !== RECORD_AVAILABILITY.AVAILABLE).length;
  const correctedRecords = publicEvents.filter((e) => e.isCorrected).length;

  const timestamps = publicEvents.map((e) => e.occurredAtMs).filter((t) => t !== null);
  let dateSpanLabel = null;
  if (timestamps.length === 1) {
    dateSpanLabel = formatMilestoneDate(timestamps[0]);
  } else if (timestamps.length > 1) {
    const minTs = Math.min(...timestamps);
    const maxTs = Math.max(...timestamps);
    dateSpanLabel = `${formatMilestoneDate(minTs)} – ${formatMilestoneDate(maxTs)}`;
  }

  return {
    total: publicEvents.length,
    autoVerified,
    maintainerConfirmed,
    badgesEarned,
    unavailableRecords,
    correctedRecords,
    dateSpanLabel,
  };
}

/**
 * Builds a shareable milestone summary (text, markdown, and structured object).
 * Strictly respects privacy preferences and excludes hidden events.
 * @param {Object} timeline
 * @param {Object} [options]
 */
export function buildShareableSummary(timeline, options = {}) {
  const handle = timeline?.contributor?.currentHandle || 'contributor';
  const visibility = timeline?.privacy?.visibility || TIMELINE_VISIBILITY.PUBLIC;
  const isRedacted = Boolean(timeline?.privacy?.isRedacted);

  if (isRedacted || (visibility === TIMELINE_VISIBILITY.PRIVATE && !options.allowPrivateExport)) {
    return {
      isShareable: false,
      reason: 'Private timelines cannot be shared publicly. Switch visibility to Public to generate a shareable summary.',
      text: '',
      markdown: '',
      highlights: [],
    };
  }

  const publicEvents = (timeline?.events || []).filter((e) => !e.isHidden);
  const chronological = sortMilestoneEvents(publicEvents, 'asc');
  const maxHighlights = Number.isInteger(options.maxHighlights) && options.maxHighlights > 0
    ? options.maxHighlights
    : 5;

  const highlights = chronological.slice(0, maxHighlights).map((ev) => ({
    id: ev.id,
    date: formatMilestoneDate(ev.occurredAtMs),
    title: ev.title,
    verification: ev.verificationShortLabel,
    source: ev.sourceLabel,
    url: ev.recordAvailability === RECORD_AVAILABILITY.AVAILABLE ? ev.workUrl : null,
  }));

  const stats = computeTimelineStats(publicEvents, false);
  const header = `Civic Help Setu — Milestone Journey for @${handle}`;
  const filterNote =
    timeline?.dateFilter?.appliedLabel && timeline.dateFilter.appliedLabel !== 'All time'
      ? ` (${timeline.dateFilter.appliedLabel})`
      : '';

  if (publicEvents.length === 0) {
    const emptyText = `${header}${filterNote}\nNo publicly visible verified milestones recorded yet.`;
    return {
      isShareable: true,
      reason: null,
      text: emptyText,
      markdown: `### ${header}${filterNote}\n\nNo publicly visible verified milestones recorded yet.`,
      highlights: [],
    };
  }

  const statLine = `${stats.total} verified milestone${stats.total === 1 ? '' : 's'} (${stats.autoVerified} auto-verified, ${stats.maintainerConfirmed} maintainer-confirmed)`;
  const spanLine = stats.dateSpanLabel ? `Span: ${stats.dateSpanLabel}` : '';
  const extraCount = publicEvents.length - highlights.length;

  const textLines = [
    `${header}${filterNote}`,
    statLine,
    ...(spanLine ? [spanLine] : []),
    '',
    ...highlights.map((h) => {
      const linkSuffix = h.url ? ` — ${h.url}` : '';
      return `- ${h.date}: ${h.title} [${h.verification} · ${h.source}]${linkSuffix}`;
    }),
    ...(extraCount > 0 ? [`- ...and ${extraCount} more verified milestone${extraCount === 1 ? '' : 's'}.`] : []),
  ];

  const mdLines = [
    `### ${header}${filterNote}`,
    '',
    `**${statLine}**${spanLine ? ` · ${spanLine}` : ''}`,
    '',
    ...highlights.map((h) => {
      const titlePart = h.url ? `[${h.title}](${h.url})` : h.title;
      return `- **${h.date}** — ${titlePart} (*${h.verification}* · ${h.source})`;
    }),
    ...(extraCount > 0 ? [`- *...and ${extraCount} more verified milestone${extraCount === 1 ? '' : 's'}.*`] : []),
  ];

  return {
    isShareable: true,
    reason: null,
    text: textLines.join('\n'),
    markdown: mdLines.join('\n'),
    highlights,
  };
}

/**
 * Generates a safe permalink reflecting public view and date filters (never leaks hidden IDs).
 * @param {string} handle
 * @param {Object} [filters]
 * @param {string} [baseUrl]
 * @returns {string}
 */
export function buildShareableTimelineUrl(handle, filters = {}, baseUrl = '') {
  const cleanHandle = formatDisplayHandle(handle);
  const origin =
    baseUrl ||
    (typeof window !== 'undefined' && window.location ? `${window.location.origin}/open-source` : '/open-source');

  const params = new URLSearchParams();
  if (cleanHandle) params.set('contributor', cleanHandle);
  if (filters.preset && filters.preset !== DATE_PRESETS.ALL) {
    params.set('range', filters.preset);
    if (filters.preset === DATE_PRESETS.CUSTOM) {
      if (filters.startDate) params.set('from', filters.startDate);
      if (filters.endDate) params.set('to', filters.endDate);
    }
  }
  if (filters.viewMode === 'compact') {
    params.set('view', 'compact');
  }
  const qs = params.toString();
  return `${origin}${qs ? `?${qs}` : ''}#milestone-timeline`;
}

/**
 * Main orchestrator building the complete timeline view model.
 * @param {Object} input
 */
export function buildContributorTimeline(input = {}) {
  const {
    contributor = {},
    pages = [],
    webhookEvents = [],
    badgeGrants = [],
    corrections = [],
    accountAliases = [],
    sourceStatus = {},
    preferences = DEFAULT_PRIVACY_PREFERENCES,
    viewerIsOwner = false,
    includeHiddenForOwner = false,
    dateFilter = { preset: DATE_PRESETS.ALL },
    sortOrder = 'asc',
    repoUrl = DEFAULT_REPO_URL,
    nowMs = Date.now(),
  } = input;

  const identity = buildIdentityResolver(contributor, accountAliases);

  const { events: mergedEvents, retractedEvents, ingestStats } = mergeEventPages(pages, {
    identity,
    contributor,
    accountAliases,
    webhookEvents,
    badgeGrants,
    corrections,
    sortOrder,
    repoUrl,
  });

  // For non-owner private view, redact before exposing filter results
  const normalizedPrefs = normalizePrivacyPreferences(preferences);
  if (normalizedPrefs.visibility === TIMELINE_VISIBILITY.PRIVATE && !viewerIsOwner) {
    const privacyResult = applyPrivacyPreferences(mergedEvents, normalizedPrefs, {
      viewerIsOwner: false,
    });
    const completeness = assessHistoryCompleteness({
      privacyResult,
      allEvents: [],
      dateFilteredEvents: [],
      visibleEvents: [],
      dateFilterInfo: { isValidRange: true, appliedLabel: 'All time' },
      identity: { previousHandles: [] },
      sourceStatus: {},
      ingestStats: {},
    });

    const result = {
      contributor: {
        currentHandle: identity.currentHandle,
        accountId: identity.accountId,
        previousHandles: [], // Do not leak alias metadata on private profile
      },
      events: [],
      retractedEvents: [],
      privacy: privacyResult,
      dateFilter: { isValidRange: true, rangeError: null, appliedLabel: 'All time' },
      sortOrder,
      stats: computeTimelineStats([], true),
      completeness,
      ingestStats: {
        duplicatesMerged: 0,
        correctionsApplied: 0,
        retractedCount: 0,
        malformedIgnored: 0,
        unmatchedIdentity: 0,
        renamedMatches: 0,
      },
    };
    result.shareableSummary = buildShareableSummary(result);
    return result;
  }

  const dateFilterResult = filterTimelineByDate(mergedEvents, { ...dateFilter, nowMs });
  const privacyResult = applyPrivacyPreferences(dateFilterResult.events, normalizedPrefs, {
    viewerIsOwner,
    includeHiddenForOwner,
  });

  const sortedVisible = sortMilestoneEvents(privacyResult.events, sortOrder);
  const stats = computeTimelineStats(sortedVisible, privacyResult.isRedacted);
  const completeness = assessHistoryCompleteness({
    privacyResult,
    allEvents: mergedEvents,
    dateFilteredEvents: dateFilterResult.events,
    visibleEvents: sortedVisible,
    dateFilterInfo: dateFilterResult,
    identity,
    sourceStatus,
    ingestStats,
  });

  const result = {
    contributor: {
      currentHandle: identity.currentHandle,
      accountId: identity.accountId,
      previousHandles: identity.previousHandles,
    },
    events: sortedVisible,
    retractedEvents: viewerIsOwner ? retractedEvents : [],
    privacy: privacyResult,
    dateFilter: {
      preset: dateFilter?.preset || DATE_PRESETS.ALL,
      startDate: dateFilter?.startDate || '',
      endDate: dateFilter?.endDate || '',
      isValidRange: dateFilterResult.isValidRange,
      rangeError: dateFilterResult.rangeError,
      appliedLabel: dateFilterResult.appliedLabel,
    },
    sortOrder,
    stats,
    completeness,
    ingestStats,
  };

  result.shareableSummary = buildShareableSummary(result);
  return result;
}
