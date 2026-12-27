/**
 * Community Appreciation Wall & Contributor Thank-You Notes service (#6561).
 *
 * Design principles:
 *  - Calm recognition without popularity contests (no likes, upvotes, streaks, or leaderboards).
 *  - Specific, respectful notes tied to a real, validated contribution reference.
 *  - Privacy first: recipients control whether notes appear publicly on their profile/wall or stay private.
 *  - Permission-controlled, auditable moderation with anti-spam validation and rate limits.
 *
 * Persistence note:
 *  This module stores records via a pluggable storage adapter (defaulting to browser localStorage)
 *  so it works seamlessly offline/locally and in tests. For shared multi-user production enforcement,
 *  mirror the same authorization, rate-limit, and audit rules inside a backend API or Firestore rules.
 */

import { PermissionDeniedError, getCurrentActor, roleOf } from './accessControl';

export const REPO_URL = 'https://github.com/GoldRay19/Civic-Help-Setu';
export const STORAGE_KEY = 'civic_help_setu_appreciation_wall_v1';

export const APPRECIATION_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'mentorship',
    label: 'Mentorship',
    description: 'Patient guidance, pairing, code review feedback, or onboarding help.',
  }),
  Object.freeze({
    id: 'documentation',
    label: 'Documentation',
    description: 'Clear guides, README updates, translations, or helpful inline docs.',
  }),
  Object.freeze({
    id: 'accessibility',
    label: 'Accessibility',
    description: 'Screen-reader support, keyboard navigation, contrast, or reduced motion.',
  }),
  Object.freeze({
    id: 'testing',
    label: 'Testing',
    description: 'Automated tests, bug reproduction steps, QA checks, or regression fixes.',
  }),
  Object.freeze({
    id: 'civic-research',
    label: 'Civic Research',
    description: 'Verifying official portals, rules, fee schedules, or statutory citations.',
  }),
  Object.freeze({
    id: 'design',
    label: 'Design',
    description: 'Clear layouts, responsive polish, plain language, or usability improvements.',
  }),
  Object.freeze({
    id: 'problem-solving',
    label: 'Problem Solving',
    description: 'Untangling tricky bugs, simplifying architecture, or resolving blockers.',
  }),
]);

export const REPORT_REASONS = Object.freeze([
  Object.freeze({ id: 'spam', label: 'Spam or promotional content' }),
  Object.freeze({ id: 'harassment', label: 'Harassment or disrespectful tone' }),
  Object.freeze({ id: 'inaccurate_attribution', label: 'Inaccurate or misleading attribution' }),
  Object.freeze({ id: 'privacy_concern', label: 'Contains private or personal information' }),
  Object.freeze({ id: 'other', label: 'Other community guideline concern' }),
]);

export const NOTE_STATUSES = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  HIDDEN: 'hidden',
  REJECTED: 'rejected',
});

export const VISIBILITY = Object.freeze({
  PUBLIC: 'public',
  PRIVATE: 'private',
});

export const LIMITS = Object.freeze({
  MIN_MESSAGE_LENGTH: 20,
  MAX_MESSAGE_LENGTH: 500,
  MIN_TITLE_LENGTH: 6,
  MAX_TITLE_LENGTH: 120,
  MAX_REASON_LENGTH: 300,
  MAX_NOTES_PER_WINDOW: 5,
  RATE_LIMIT_WINDOW_MS: 24 * 60 * 60 * 1000,
  RECIPIENT_COOLDOWN_MS: 60 * 60 * 1000,
  MAX_REPORTS_PER_WINDOW: 10,
  MAX_URLS_IN_MESSAGE: 2,
});

const CATEGORY_IDS = new Set(APPRECIATION_CATEGORIES.map((c) => c.id));
const REPORT_REASON_IDS = new Set(REPORT_REASONS.map((r) => r.id));

const SPAM_PATTERNS = [
  /\b(buy now|click here|free money|crypto giveaway|earn \$\d+|guaranteed profit)\b/i,
  /\b(dm for promo|telegram\.me|bit\.ly\/|tinyurl\.com\/)\b/i,
];

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
const SHORT_REF_PATTERN = /^(?:pr|issue)?\s*#(\d{1,7})$/i;
const COMMIT_SHA_PATTERN = /^[a-f0-9]{7,40}$/i;
const URL_IN_TEXT_PATTERN = /https?:\/\/\S+/gi;
const REPEATED_CHAR_PATTERN = /(.)\1{6,}/;

export class AppreciationError extends Error {
  constructor(code, message, meta = {}) {
    super(message);
    this.name = 'AppreciationError';
    this.code = code;
    Object.assign(this, meta);
  }
}

/** Normalize a GitHub-style handle by stripping leading @ and lowercasing. */
export function normalizeHandle(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^@+/, '').toLowerCase();
}

/** Extract possible identity handles for matching recipients. */
export function getActorHandles(actor) {
  if (!actor || typeof actor !== 'object') return [];
  const candidates = [
    actor.githubLogin,
    actor.login,
    actor.handle,
    actor.username,
    typeof actor.email === 'string' ? actor.email.split('@')[0] : '',
    actor.id,
  ];
  const handles = new Set();
  for (const raw of candidates) {
    const clean = normalizeHandle(raw);
    if (clean) handles.add(clean);
  }
  return Array.from(handles);
}

/** Returns true if the actor is an authenticated non-anonymous user. */
export function isAuthenticatedMember(actor = getCurrentActor()) {
  if (!actor || typeof actor !== 'object') return false;
  if (actor.isAnonymous === true) return false;
  return Boolean(actor.id && String(actor.id).trim());
}

/** Returns true if the actor holds the maintainer (admin) role from the identity provider. */
export function isMaintainer(actor = getCurrentActor()) {
  return isAuthenticatedMember(actor) && roleOf(actor) === 'admin';
}

/**
 * Returns true if the actor is allowed to submit appreciation notes:
 * maintainers (admin) or verified contributors.
 */
export function isVerifiedContributor(actor = getCurrentActor(), verifiedHandles = []) {
  if (!isAuthenticatedMember(actor)) return false;
  if (isMaintainer(actor)) return true;
  if (actor.verifiedContributor === true || actor.isVerifiedContributor === true || actor.githubVerified === true) {
    return true;
  }
  if (Array.isArray(verifiedHandles) && verifiedHandles.length > 0) {
    const allowed = new Set(verifiedHandles.map(normalizeHandle).filter(Boolean));
    return getActorHandles(actor).some((h) => allowed.has(h));
  }
  return false;
}

/** Determine whether an actor can perform an appreciation wall action. */
export function canPerformAppreciationAction(action, actor = getCurrentActor(), verifiedHandles = []) {
  if (!isAuthenticatedMember(actor)) return false;
  switch (action) {
    case 'send':
      return isVerifiedContributor(actor, verifiedHandles);
    case 'report':
      return isAuthenticatedMember(actor);
    case 'moderate':
    case 'audit':
      return isMaintainer(actor);
    default:
      return false;
  }
}

/**
 * Validate and normalize a contribution reference.
 * Accepts:
 *  - HTTPS URLs under https://github.com/GoldRay19/Civic-Help-Setu/
 *  - Short PR / issue references such as "#6561", "PR #6561", "Issue #6561"
 *  - Commit SHAs (7-40 hex chars)
 */
export function validateContributionRef(rawRef) {
  if (typeof rawRef !== 'string') {
    return { ok: false, error: 'Please link the contribution being recognized (PR/issue URL, #number, or commit SHA).' };
  }
  const trimmed = rawRef.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please link the contribution being recognized (PR/issue URL, #number, or commit SHA).' };
  }

  const shortMatch = trimmed.match(SHORT_REF_PATTERN);
  if (shortMatch) {
    const number = shortMatch[1];
    return {
      ok: true,
      contributionRef: `#${number}`,
      contributionUrl: `${REPO_URL}/issues/${number}`,
      refType: trimmed.toLowerCase().startsWith('pr') ? 'pull_request' : 'issue',
    };
  }

  if (COMMIT_SHA_PATTERN.test(trimmed)) {
    const sha = trimmed.toLowerCase();
    return {
      ok: true,
      contributionRef: sha.slice(0, 7),
      contributionUrl: `${REPO_URL}/commit/${sha}`,
      refType: 'commit',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Contribution links must use https://.' };
    }
    const repoParsed = new URL(REPO_URL);
    if (parsed.hostname.toLowerCase() !== repoParsed.hostname.toLowerCase()) {
      return { ok: false, error: `Contribution links must point to ${REPO_URL}.` };
    }
    const normalizedPath = parsed.pathname.toLowerCase();
    const expectedPrefix = repoParsed.pathname.toLowerCase();
    if (!normalizedPath.startsWith(`${expectedPathPrefix(expectedPrefix)}`)) {
      return { ok: false, error: `Contribution links must belong to the Civic-Help-Setu repository (${REPO_URL}).` };
    }
    const prMatch = parsed.pathname.match(/\/pull\/(\d+)/i);
    const issueMatch = parsed.pathname.match(/\/issues\/(\d+)/i);
    const commitMatch = parsed.pathname.match(/\/commit\/([a-f0-9]{7,40})/i);
    const refLabel = prMatch
      ? `PR #${prMatch[1]}`
      : issueMatch
        ? `Issue #${issueMatch[1]}`
        : commitMatch
          ? commitMatch[1].slice(0, 7)
          : parsed.pathname.replace(new RegExp(`^${expectedPrefix}/?`, 'i'), '') || 'Repository link';

    return {
      ok: true,
      contributionRef: refLabel,
      contributionUrl: parsed.toString(),
      refType: prMatch ? 'pull_request' : issueMatch ? 'issue' : commitMatch ? 'commit' : 'repository_link',
    };
  } catch {
    return {
      ok: false,
      error: `Enter a valid Civic-Help-Setu GitHub link, PR/issue number (e.g. #6561), or commit SHA.`,
    };
  }
}

function expectedPathPrefix(prefix) {
  return prefix.endsWith('/') ? prefix : `${prefix}/`;
}

/** Check message text against length and basic spam rules. */
export function validateNoteMessage(rawMessage) {
  if (typeof rawMessage !== 'string') {
    return { ok: false, error: 'Please write a specific thank-you message.' };
  }
  const message = rawMessage.trim().replace(/\s+/g, ' ');
  if (message.length < LIMITS.MIN_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Please share a bit more detail (at least ${LIMITS.MIN_MESSAGE_LENGTH} characters).`,
    };
  }
  if (message.length > LIMITS.MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Please keep your message within ${LIMITS.MAX_MESSAGE_LENGTH} characters.`,
    };
  }
  if (REPEATED_CHAR_PATTERN.test(message)) {
    return { ok: false, error: 'Message contains repeated characters that look like spam.' };
  }
  const urls = message.match(URL_IN_TEXT_PATTERN) || [];
  if (urls.length > LIMITS.MAX_URLS_IN_MESSAGE) {
    return { ok: false, error: `Please include at most ${LIMITS.MAX_URLS_IN_MESSAGE} links in the message body.` };
  }
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(message)) {
      return { ok: false, error: 'Message was flagged by our spam filter. Please focus on specific gratitude.' };
    }
  }
  return { ok: true, message };
}

/** Check if an arbitrary URL is safe to render as an anchor href. */
export function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getCategoryMeta(categoryId) {
  return APPRECIATION_CATEGORIES.find((c) => c.id === categoryId) || null;
}

export function getCategoryLabel(categoryId) {
  return getCategoryMeta(categoryId)?.label || categoryId;
}

/** Resolve whether a note is effectively public or private based on recipient preference. */
export function getEffectiveVisibility(note, visibilityPrefs = {}) {
  if (!note) return VISIBILITY.PRIVATE;
  if (note.recipientVisibility === VISIBILITY.PRIVATE) return VISIBILITY.PRIVATE;
  if (note.recipientVisibility === VISIBILITY.PUBLIC) return VISIBILITY.PUBLIC;
  const recipientKey = normalizeHandle(note.recipientHandle);
  const pref = recipientKey ? visibilityPrefs[recipientKey] : undefined;
  if (pref === VISIBILITY.PRIVATE) return VISIBILITY.PRIVATE;
  return VISIBILITY.PUBLIC;
}

/** Default illustrative sample notes clearly marked as sample entries. */
export function createSeedState(baseTime = Date.parse('2026-12-20T10:00:00.000Z')) {
  const day = 24 * 60 * 60 * 1000;
  return {
    schemaVersion: 1,
    notes: [
      {
        id: 'note-sample-a11y-1',
        recipientHandle: 'a11y-reviewer',
        recipientName: 'Accessibility Reviewer',
        senderId: 'maintainer-seed',
        senderHandle: 'community-maintainer',
        senderName: 'Community Maintainer',
        senderRole: 'maintainer',
        category: 'accessibility',
        contributionTitle: 'Keyboard navigation and live-region updates in contributor filters',
        contributionRef: 'docs/contributor-recognition-cards.md',
        contributionUrl: `${REPO_URL}/blob/main/docs/contributor-recognition-cards.md`,
        message:
          'Thank you for auditing the ARIA radiogroup labels and adding polite live-region announcements so screen-reader users hear filter count changes immediately.',
        status: NOTE_STATUSES.APPROVED,
        recipientVisibility: VISIBILITY.PUBLIC,
        flaggedForReview: false,
        reports: [],
        createdAt: new Date(baseTime - 1 * day).toISOString(),
        moderatedAt: new Date(baseTime - 1 * day + 3600000).toISOString(),
        moderatedBy: 'Community Maintainer',
        isSample: true,
      },
      {
        id: 'note-sample-docs-2',
        recipientHandle: 'docs-steward',
        recipientName: 'Docs Steward',
        senderId: 'contributor-seed-1',
        senderHandle: 'civic-contributor',
        senderName: 'Civic Contributor',
        senderRole: 'verified_contributor',
        category: 'documentation',
        contributionTitle: 'Clarifying local setup steps and contribution guidelines',
        contributionRef: 'CONTRIBUTING.md',
        contributionUrl: `${REPO_URL}/blob/main/CONTRIBUTING.md`,
        message:
          'Your clear step-by-step walkthrough saved several first-time contributors from environment setup confusion and made our first-PR onboarding much calmer.',
        status: NOTE_STATUSES.APPROVED,
        recipientVisibility: VISIBILITY.PUBLIC,
        flaggedForReview: false,
        reports: [],
        createdAt: new Date(baseTime - 3 * day).toISOString(),
        moderatedAt: new Date(baseTime - 3 * day + 1800000).toISOString(),
        moderatedBy: 'Community Maintainer',
        isSample: true,
      },
      {
        id: 'note-sample-mentor-3',
        recipientHandle: 'onboarding-mentor',
        recipientName: 'Onboarding Mentor',
        senderId: 'contributor-seed-2',
        senderHandle: 'docs-volunteer',
        senderName: 'Docs Volunteer',
        senderRole: 'verified_contributor',
        category: 'mentorship',
        contributionTitle: 'Supportive review checklist rooted in our Code of Conduct',
        contributionRef: 'CODE_OF_CONDUCT.md',
        contributionUrl: `${REPO_URL}/blob/main/CODE_OF_CONDUCT.md`,
        message:
          'Appreciate how patiently you explain trade-offs during PR reviews. Breaking feedback into actionable, respectful suggestions helped me ship my first civic guide with confidence.',
        status: NOTE_STATUSES.APPROVED,
        recipientVisibility: VISIBILITY.PUBLIC,
        flaggedForReview: false,
        reports: [],
        createdAt: new Date(baseTime - 5 * day).toISOString(),
        moderatedAt: new Date(baseTime - 5 * day + 2400000).toISOString(),
        moderatedBy: 'Community Maintainer',
        isSample: true,
      },
    ],
    visibilityPrefs: {},
    auditLog: [
      {
        id: 'audit-seed-1',
        action: 'NOTE_APPROVED',
        actorId: 'maintainer-seed',
        actorLabel: 'Community Maintainer',
        actorRole: 'admin',
        noteId: 'note-sample-a11y-1',
        previousStatus: NOTE_STATUSES.PENDING,
        nextStatus: NOTE_STATUSES.APPROVED,
        reason: 'Sample note pre-approved for illustration.',
        timestamp: new Date(baseTime - 1 * day + 3600000).toISOString(),
      },
    ],
  };
}

function getDefaultStorage() {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return null;
}

function cloneState(state) {
  return {
    schemaVersion: 1,
    notes: Array.isArray(state?.notes) ? state.notes.map((n) => ({ ...n, reports: Array.isArray(n.reports) ? n.reports.map((r) => ({ ...r })) : [] })) : [],
    visibilityPrefs: state?.visibilityPrefs && typeof state.visibilityPrefs === 'object' ? { ...state.visibilityPrefs } : {},
    auditLog: Array.isArray(state?.auditLog) ? state.auditLog.map((e) => ({ ...e })) : [],
  };
}

function makeId(prefix, nowMs) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${nowMs}-${rand}`;
}

/**
 * Create a self-contained appreciation store bound to a storage adapter and clock.
 * Useful for both runtime (localStorage) and deterministic unit/component testing.
 */
export function createAppreciationService({
  storage = getDefaultStorage(),
  now = () => Date.now(),
  verifiedHandles = [],
  seed = true,
} = {}) {
  let memoryFallback = null;

  const readState = () => {
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.notes)) {
            return cloneState(parsed);
          }
        }
      } catch {
        // Fall through to seed/empty state on corrupted storage.
      }
    }
    if (memoryFallback) return cloneState(memoryFallback);
    const initial = seed
      ? createSeedState()
      : { schemaVersion: 1, notes: [], visibilityPrefs: {}, auditLog: [] };
    writeState(initial);
    return cloneState(initial);
  };

  const writeState = (nextState) => {
    const cloned = cloneState(nextState);
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(cloned));
        return;
      } catch {
        // Fallback to in-memory if quota exceeded or storage disabled.
      }
    }
    memoryFallback = cloned;
  };

  const appendAudit = (state, entry) => {
    state.auditLog.unshift(
      Object.freeze({
        id: makeId('audit', now()),
        action: entry.action,
        actorId: entry.actorId,
        actorLabel: entry.actorLabel,
        actorRole: entry.actorRole,
        noteId: entry.noteId || null,
        previousStatus: entry.previousStatus ?? null,
        nextStatus: entry.nextStatus ?? null,
        reason: entry.reason ? String(entry.reason).slice(0, LIMITS.MAX_REASON_LENGTH) : '',
        timestamp: new Date(now()).toISOString(),
      })
    );
  };

  const resolveActorDisplay = (actor) =>
    actor?.fullName || actor?.username || actor?.handle || actor?.email || 'Community Member';

  const getRecipientMatch = (note, actor) => {
    if (!isAuthenticatedMember(actor) || !note) return false;
    if (note.recipientId && actor.id === note.recipientId) return true;
    const handles = getActorHandles(actor);
    return handles.includes(normalizeHandle(note.recipientHandle));
  };

  const getSenderQuota = (state, senderId) => {
    const current = now();
    const recentNotes = state.notes.filter((n) => {
      if (n.senderId !== senderId) return false;
      const ts = Date.parse(n.createdAt);
      return Number.isFinite(ts) && current - ts < LIMITS.RATE_LIMIT_WINDOW_MS;
    });
    const oldestTs = recentNotes
      .map((n) => Date.parse(n.createdAt))
      .sort((a, b) => a - b)[0];
    const remaining = Math.max(0, LIMITS.MAX_NOTES_PER_WINDOW - recentNotes.length);
    const retryAfterMs =
      remaining === 0 && Number.isFinite(oldestTs)
        ? Math.max(1000, LIMITS.RATE_LIMIT_WINDOW_MS - (current - oldestTs))
        : 0;
    return {
      used: recentNotes.length,
      limit: LIMITS.MAX_NOTES_PER_WINDOW,
      remaining,
      retryAfterMs,
    };
  };

  return {
    /** Return public, approved thank-you notes honoring recipient visibility preferences (no popularity metrics). */
    listPublicNotes({ category = 'all', query = '' } = {}) {
      const state = readState();
      const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
      return state.notes
        .filter((note) => {
          if (note.status !== NOTE_STATUSES.APPROVED) return false;
          if (getEffectiveVisibility(note, state.visibilityPrefs) !== VISIBILITY.PUBLIC) return false;
          if (category !== 'all' && note.category !== category) return false;
          if (needle) {
            const haystack = [
              note.recipientName,
              note.recipientHandle,
              note.senderName,
              note.senderHandle,
              note.contributionTitle,
              note.contributionRef,
              note.message,
              getCategoryLabel(note.category),
            ]
              .join(' ')
              .toLowerCase();
            if (!haystack.includes(needle)) return false;
          }
          return true;
        })
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .map((note) => ({
          id: note.id,
          recipientHandle: note.recipientHandle,
          recipientName: note.recipientName,
          senderHandle: note.senderHandle,
          senderName: note.senderName,
          senderRole: note.senderRole,
          category: note.category,
          contributionTitle: note.contributionTitle,
          contributionRef: note.contributionRef,
          contributionUrl: note.contributionUrl,
          message: note.message,
          createdAt: note.createdAt,
          isSample: Boolean(note.isSample),
          reportCount: Array.isArray(note.reports) ? note.reports.length : 0,
        }));
    },

    /** Return approved public notes addressed to a specific recipient handle (for profiles). */
    listPublicNotesForRecipient(handle) {
      const clean = normalizeHandle(handle);
      if (!clean) return [];
      const state = readState();
      return state.notes
        .filter(
          (note) =>
            note.status === NOTE_STATUSES.APPROVED &&
            normalizeHandle(note.recipientHandle) === clean &&
            getEffectiveVisibility(note, state.visibilityPrefs) === VISIBILITY.PUBLIC
        )
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    },

    /** Return rate-limit status for an eligible sender. */
    getSenderRateLimitStatus(actor = getCurrentActor()) {
      if (!isAuthenticatedMember(actor)) {
        return { used: 0, limit: LIMITS.MAX_NOTES_PER_WINDOW, remaining: 0, retryAfterMs: 0 };
      }
      const state = readState();
      return getSenderQuota(state, actor.id);
    },

    /** Submit a new appreciation note (enters moderation queue as pending). */
    submitNote(payload, actor = getCurrentActor()) {
      if (!isAuthenticatedMember(actor)) {
        throw new PermissionDeniedError('appreciation.send', 'unauthenticated');
      }
      if (!isVerifiedContributor(actor, verifiedHandles)) {
        throw new PermissionDeniedError('appreciation.send', 'forbidden');
      }

      const recipientHandle = normalizeHandle(payload?.recipientHandle);
      const recipientName = String(payload?.recipientName || recipientHandle || '').trim();
      if (!recipientHandle || !HANDLE_PATTERN.test(recipientHandle)) {
        throw new AppreciationError('VALIDATION_ERROR', 'Enter a valid recipient GitHub handle (letters, numbers, or hyphens).');
      }
      if (getActorHandles(actor).includes(recipientHandle)) {
        throw new AppreciationError('SELF_APPRECIATION', 'Appreciation notes must recognize another contributor.');
      }

      const category = String(payload?.category || '').trim();
      if (!CATEGORY_IDS.has(category)) {
        throw new AppreciationError('VALIDATION_ERROR', 'Choose a supported appreciation category.');
      }

      const contributionTitle = String(payload?.contributionTitle || '').trim();
      if (contributionTitle.length < LIMITS.MIN_TITLE_LENGTH || contributionTitle.length > LIMITS.MAX_TITLE_LENGTH) {
        throw new AppreciationError(
          'VALIDATION_ERROR',
          `Contribution summary must be between ${LIMITS.MIN_TITLE_LENGTH} and ${LIMITS.MAX_TITLE_LENGTH} characters.`
        );
      }

      const refCheck = validateContributionRef(payload?.contributionRef);
      if (!refCheck.ok) {
        throw new AppreciationError('VALIDATION_ERROR', refCheck.error);
      }

      const messageCheck = validateNoteMessage(payload?.message);
      if (!messageCheck.ok) {
        throw new AppreciationError('VALIDATION_ERROR', messageCheck.error);
      }

      const state = readState();
      const quota = getSenderQuota(state, actor.id);
      if (quota.remaining <= 0) {
        throw new AppreciationError(
          'RATE_LIMITED',
          `Rate limit reached (${LIMITS.MAX_NOTES_PER_WINDOW} notes per 24 hours). Please try again later.`,
          { retryAfterMs: quota.retryAfterMs }
        );
      }

      const current = now();
      const duplicate = state.notes.find(
        (n) =>
          n.senderId === actor.id &&
          normalizeHandle(n.recipientHandle) === recipientHandle &&
          n.contributionRef.toLowerCase() === refCheck.contributionRef.toLowerCase() &&
          n.status !== NOTE_STATUSES.REJECTED
      );
      if (duplicate) {
        throw new AppreciationError(
          'DUPLICATE_NOTE',
          'You have already sent an appreciation note to this contributor for the same contribution.'
        );
      }

      const recentToRecipient = state.notes.find((n) => {
        if (n.senderId !== actor.id || normalizeHandle(n.recipientHandle) !== recipientHandle) return false;
        const ts = Date.parse(n.createdAt);
        return Number.isFinite(ts) && current - ts < LIMITS.RECIPIENT_COOLDOWN_MS;
      });
      if (recentToRecipient) {
        throw new AppreciationError(
          'RATE_LIMITED',
          'Please wait before sending another note to the same contributor.',
          { retryAfterMs: LIMITS.RECIPIENT_COOLDOWN_MS - (current - Date.parse(recentToRecipient.createdAt)) }
        );
      }

      const senderHandle = normalizeHandle(actor.githubLogin || actor.login || actor.username || actor.id) || actor.id;
      const note = {
        id: makeId('note', current),
        recipientId: payload?.recipientId || null,
        recipientHandle,
        recipientName: recipientName.slice(0, 80),
        senderId: actor.id,
        senderHandle,
        senderName: resolveActorDisplay(actor).slice(0, 80),
        senderRole: isMaintainer(actor) ? 'maintainer' : 'verified_contributor',
        category,
        contributionTitle,
        contributionRef: refCheck.contributionRef,
        contributionUrl: refCheck.contributionUrl,
        refType: refCheck.refType,
        message: messageCheck.message,
        status: NOTE_STATUSES.PENDING,
        recipientVisibility: null, // Inherits recipient's profile preference until explicitly overridden
        flaggedForReview: false,
        reports: [],
        createdAt: new Date(current).toISOString(),
        moderatedAt: null,
        moderatedBy: null,
        isSample: false,
      };

      state.notes.unshift(note);
      appendAudit(state, {
        action: 'NOTE_SUBMITTED',
        actorId: actor.id,
        actorLabel: resolveActorDisplay(actor),
        actorRole: roleOf(actor),
        noteId: note.id,
        previousStatus: null,
        nextStatus: NOTE_STATUSES.PENDING,
        reason: `Linked to ${note.contributionRef}`,
      });
      writeState(state);
      return { ...note, reports: [] };
    },

    /** Return notes received by the signed-in user along with their default visibility preference. */
    getRecipientSettings(actor = getCurrentActor()) {
      if (!isAuthenticatedMember(actor)) {
        throw new PermissionDeniedError('appreciation.privacy', 'unauthenticated');
      }
      const state = readState();
      const handles = getActorHandles(actor);
      const primaryHandle = normalizeHandle(actor.githubLogin || actor.login || actor.username || actor.id);
      const defaultVisibility =
        handles.some((h) => state.visibilityPrefs[h] === VISIBILITY.PRIVATE)
          ? VISIBILITY.PRIVATE
          : VISIBILITY.PUBLIC;

      const receivedNotes = state.notes
        .filter((n) => getRecipientMatch(n, actor) && n.status !== NOTE_STATUSES.REJECTED)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .map((n) => ({
          ...n,
          effectiveVisibility: getEffectiveVisibility(n, state.visibilityPrefs),
        }));

      return {
        handle: primaryHandle,
        defaultVisibility,
        receivedNotes,
      };
    },

    /** Update the recipient's default visibility preference (public or private). */
    setDefaultVisibility(visibility, actor = getCurrentActor(), targetHandle = null) {
      if (!isAuthenticatedMember(actor)) {
        throw new PermissionDeniedError('appreciation.privacy', 'unauthenticated');
      }
      if (visibility !== VISIBILITY.PUBLIC && visibility !== VISIBILITY.PRIVATE) {
        throw new AppreciationError('VALIDATION_ERROR', 'Visibility must be public or private.');
      }
      const handles = getActorHandles(actor);
      const chosenHandle = targetHandle ? normalizeHandle(targetHandle) : normalizeHandle(actor.githubLogin || actor.login || actor.username || actor.id);
      if (!chosenHandle || !handles.includes(chosenHandle)) {
        throw new PermissionDeniedError('appreciation.privacy', 'forbidden');
      }

      const state = readState();
      const previous = state.visibilityPrefs[chosenHandle] || VISIBILITY.PUBLIC;
      state.visibilityPrefs[chosenHandle] = visibility;
      for (const h of handles) {
        if (state.visibilityPrefs[h]) state.visibilityPrefs[h] = visibility;
      }

      appendAudit(state, {
        action: 'VISIBILITY_UPDATED',
        actorId: actor.id,
        actorLabel: resolveActorDisplay(actor),
        actorRole: roleOf(actor),
        noteId: null,
        previousStatus: previous,
        nextStatus: visibility,
        reason: `Default profile visibility set to ${visibility} for @${chosenHandle}`,
      });
      writeState(state);
      return { handle: chosenHandle, defaultVisibility: visibility };
    },

    /** Override visibility for a single note received by the signed-in user. */
    setNoteVisibility(noteId, visibility, actor = getCurrentActor()) {
      if (!isAuthenticatedMember(actor)) {
        throw new PermissionDeniedError('appreciation.privacy', 'unauthenticated');
      }
      if (visibility !== VISIBILITY.PUBLIC && visibility !== VISIBILITY.PRIVATE) {
        throw new AppreciationError('VALIDATION_ERROR', 'Visibility must be public or private.');
      }
      const state = readState();
      const note = state.notes.find((n) => n.id === noteId);
      if (!note) throw new AppreciationError('NOT_FOUND', 'Appreciation note not found.');
      if (!getRecipientMatch(note, actor)) {
        throw new PermissionDeniedError('appreciation.privacy', 'forbidden');
      }

      const previous = getEffectiveVisibility(note, state.visibilityPrefs);
      note.recipientVisibility = visibility;
      appendAudit(state, {
        action: 'VISIBILITY_UPDATED',
        actorId: actor.id,
        actorLabel: resolveActorDisplay(actor),
        actorRole: roleOf(actor),
        noteId: note.id,
        previousStatus: previous,
        nextStatus: visibility,
        reason: `Recipient set note visibility to ${visibility}`,
      });
      writeState(state);
      return { ...note, effectiveVisibility: visibility };
    },

    /** Report an appreciation note for inappropriate, spam, or inaccurate content. */
    reportNote(noteId, { reason, details = '' } = {}, actor = getCurrentActor()) {
      if (!isAuthenticatedMember(actor)) {
        throw new PermissionDeniedError('appreciation.report', 'unauthenticated');
      }
      if (!REPORT_REASON_IDS.has(reason)) {
        throw new AppreciationError('VALIDATION_ERROR', 'Please select a valid report reason.');
      }

      const state = readState();
      const note = state.notes.find((n) => n.id === noteId);
      if (!note) throw new AppreciationError('NOT_FOUND', 'Appreciation note not found.');

      const current = now();
      const existingByReporter = note.reports.some((r) => r.reporterId === actor.id && !r.dismissed);
      if (existingByReporter) {
        throw new AppreciationError('DUPLICATE_REPORT', 'You have already reported this note.');
      }

      let recentReports = 0;
      for (const item of state.notes) {
        for (const r of item.reports || []) {
          const ts = Date.parse(r.createdAt);
          if (r.reporterId === actor.id && Number.isFinite(ts) && current - ts < LIMITS.RATE_LIMIT_WINDOW_MS) {
            recentReports += 1;
          }
        }
      }
      if (recentReports >= LIMITS.MAX_REPORTS_PER_WINDOW) {
        throw new AppreciationError('RATE_LIMITED', 'Report rate limit reached. Please try again later.');
      }

      const report = {
        id: makeId('rpt', current),
        reporterId: actor.id,
        reporterLabel: resolveActorDisplay(actor),
        reason,
        details: String(details || '').trim().slice(0, LIMITS.MAX_REASON_LENGTH),
        createdAt: new Date(current).toISOString(),
        dismissed: false,
      };
      note.reports.push(report);
      note.flaggedForReview = true;

      appendAudit(state, {
        action: 'NOTE_REPORTED',
        actorId: actor.id,
        actorLabel: resolveActorDisplay(actor),
        actorRole: roleOf(actor),
        noteId: note.id,
        previousStatus: note.status,
        nextStatus: note.status,
        reason: `${reason}${report.details ? `: ${report.details}` : ''}`,
      });
      writeState(state);
      return report;
    },

    /** List moderation queue entries (maintainers only). */
    listModerationQueue(actor = getCurrentActor()) {
      if (!isMaintainer(actor)) {
        throw new PermissionDeniedError('appreciation.moderate', isAuthenticatedMember(actor) ? 'forbidden' : 'unauthenticated');
      }
      const state = readState();
      return {
        pending: state.notes.filter((n) => n.status === NOTE_STATUSES.PENDING),
        flagged: state.notes.filter((n) => n.flaggedForReview && n.status === NOTE_STATUSES.APPROVED),
        hidden: state.notes.filter((n) => n.status === NOTE_STATUSES.HIDDEN || n.status === NOTE_STATUSES.REJECTED),
        all: state.notes.map((n) => ({
          ...n,
          effectiveVisibility: getEffectiveVisibility(n, state.visibilityPrefs),
        })),
      };
    },

    /** Apply a permission-controlled, auditable moderation decision (maintainers only). */
    moderateNote(noteId, decision, { reason = '' } = {}, actor = getCurrentActor()) {
      if (!isMaintainer(actor)) {
        throw new PermissionDeniedError('appreciation.moderate', isAuthenticatedMember(actor) ? 'forbidden' : 'unauthenticated');
      }
      const state = readState();
      const note = state.notes.find((n) => n.id === noteId);
      if (!note) throw new AppreciationError('NOT_FOUND', 'Appreciation note not found.');

      const previousStatus = note.status;
      const cleanReason = String(reason || '').trim().slice(0, LIMITS.MAX_REASON_LENGTH);
      let action;

      switch (decision) {
        case 'approve':
          note.status = NOTE_STATUSES.APPROVED;
          note.flaggedForReview = false;
          note.reports.forEach((r) => { r.dismissed = true; });
          action = 'NOTE_APPROVED';
          break;
        case 'reject':
          note.status = NOTE_STATUSES.REJECTED;
          note.flaggedForReview = false;
          action = 'NOTE_REJECTED';
          break;
        case 'hide':
          note.status = NOTE_STATUSES.HIDDEN;
          note.flaggedForReview = false;
          action = 'NOTE_HIDDEN';
          break;
        case 'restore':
          note.status = NOTE_STATUSES.APPROVED;
          note.flaggedForReview = false;
          note.reports.forEach((r) => { r.dismissed = true; });
          action = 'NOTE_RESTORED';
          break;
        case 'dismiss_reports':
          note.flaggedForReview = false;
          note.reports.forEach((r) => { r.dismissed = true; });
          action = 'REPORT_DISMISSED';
          break;
        default:
          throw new AppreciationError('VALIDATION_ERROR', `Unsupported moderation action: ${decision}`);
      }

      note.moderatedAt = new Date(now()).toISOString();
      note.moderatedBy = resolveActorDisplay(actor);

      appendAudit(state, {
        action,
        actorId: actor.id,
        actorLabel: resolveActorDisplay(actor),
        actorRole: roleOf(actor),
        noteId: note.id,
        previousStatus,
        nextStatus: note.status,
        reason: cleanReason || `Moderation action: ${decision}`,
      });
      writeState(state);
      return {
        ...note,
        effectiveVisibility: getEffectiveVisibility(note, state.visibilityPrefs),
      };
    },

    /** Return immutable moderation & privacy audit trail (maintainers only). */
    getAuditLog(actor = getCurrentActor()) {
      if (!isMaintainer(actor)) {
        throw new PermissionDeniedError('appreciation.audit', isAuthenticatedMember(actor) ? 'forbidden' : 'unauthenticated');
      }
      const state = readState();
      return state.auditLog.map((entry) => Object.freeze({ ...entry }));
    },

    /** Reset local store (mainly for tests). */
    reset({ reseed = false } = {}) {
      const next = reseed
        ? createSeedState()
        : { schemaVersion: 1, notes: [], visibilityPrefs: {}, auditLog: [] };
      writeState(next);
    },
  };
}

export const defaultAppreciationService = createAppreciationService();
