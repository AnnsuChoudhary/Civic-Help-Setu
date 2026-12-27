/**
 * src/services/contributorRecognitionNominationService.js
 *
 * Contributor Recognition Nomination and Peer Appreciation Workflow (#6564).
 *
 * Guarantees:
 * - Qualitative, evidence-based peer nominations with defined categories (no popularity votes/rankings).
 * - Strict eligibility checks, self-nomination prevention, PII leakage protection, and https-only evidence links.
 * - Maintainer review queue with conflict-of-interest (COI) guidance, self-recusal, and required decision notes.
 * - Respectful lifecycle states (submitted, needs_more_info, approved, declined, withdrawn) and preference-aware notifications.
 * - Privacy-by-default publication: approved recognitions publish only after recipient visibility preference permits.
 * - Anti-pressure safeguards: duplicate active blocking, per-pair cooldown, rolling rate limit, nominee pause toggle, and confidential reporting.
 * - Immutable append-only audit trail for every decision, recusal, visibility change, and moderation event.
 */

import { inspectStringForPII } from './piiLeakageGuardService.js';

export const NOMINATION_SCHEMA_VERSION = 1;

export const RECOGNITION_CATEGORIES = Object.freeze({
  MENTORSHIP_ONBOARDING: Object.freeze({
    id: 'MENTORSHIP_ONBOARDING',
    label: 'Mentorship & Onboarding',
    description: 'Guiding newcomers through setup, first PRs, issue reproduction, or respectful code feedback.',
    reviewCriteria: [
      'Describes a concrete mentoring interaction, review, or onboarding contribution.',
      'Highlights clarity, patience, and welcoming collaboration.',
    ],
  }),
  QUIET_INFRASTRUCTURE: Object.freeze({
    id: 'QUIET_INFRASTRUCTURE',
    label: 'Quiet Infrastructure',
    description: 'Behind-the-scenes maintenance, test reliability, dependency hygiene, or tooling work.',
    reviewCriteria: [
      'Names a specific maintenance fix, review, or reliability improvement.',
      'Explains how the effort kept the codebase or workflow healthy for others.',
    ],
  }),
  ACCESSIBILITY_CARE: Object.freeze({
    id: 'ACCESSIBILITY_CARE',
    label: 'Accessibility & Inclusion',
    description: 'WCAG improvements, keyboard/screen-reader care, plain-language edits, or multilingual support.',
    reviewCriteria: [
      'Identifies the accessibility or inclusion barrier that was reduced.',
      'Explains how the work helped real users navigate the platform more easily.',
    ],
  }),
  CIVIC_DATA_STEWARDSHIP: Object.freeze({
    id: 'CIVIC_DATA_STEWARDSHIP',
    label: 'Civic Data Stewardship',
    description: 'Careful source verification, official portal checks, stale-record flags, or schema accuracy.',
    reviewCriteria: [
      'Cites verified civic guidance or source-checking work.',
      'Demonstrates accuracy and respect for official sources.',
    ],
  }),
  COMMUNITY_SUPPORT: Object.freeze({
    id: 'COMMUNITY_SUPPORT',
    label: 'Community Support & Triage',
    description: 'Reproducing bugs, answering questions, de-escalating discussions, or coordinating releases.',
    reviewCriteria: [
      'Points to a concrete support, triage, or coordination example.',
      'Explains how it saved time or strengthened community trust.',
    ],
  }),
  DOCUMENTATION_CLARITY: Object.freeze({
    id: 'DOCUMENTATION_CLARITY',
    label: 'Documentation & Clarity',
    description: 'Clear guides, diagrams, troubleshooting notes, or concise contributor documentation.',
    reviewCriteria: [
      'Names the document or guide improved.',
      'Shows how the improvement reduced confusion for citizens or contributors.',
    ],
  }),
});

export const NOMINATION_STATUS = Object.freeze({
  SUBMITTED: 'submitted',
  NEEDS_MORE_INFO: 'needs_more_info',
  APPROVED: 'approved',
  DECLINED: 'declined',
  WITHDRAWN: 'withdrawn',
});

export const VISIBILITY_PREFERENCES = Object.freeze({
  PENDING_CONSENT: 'pending_consent',
  PRIVATE: 'private',
  ANONYMOUS_PUBLIC: 'anonymous_public',
  PUBLIC: 'public',
});

export const REPORT_REASONS = Object.freeze({
  PRESSURE_OR_HARASSMENT: 'PRESSURE_OR_HARASSMENT',
  SPAM_OR_DUPLICATE: 'SPAM_OR_DUPLICATE',
  CONFLICT_OF_INTEREST: 'CONFLICT_OF_INTEREST',
  INACCURATE_EXAMPLE: 'INACCURATE_EXAMPLE',
  PRIVACY_CONCERN: 'PRIVACY_CONCERN',
});

export const REPORT_STATUS = Object.freeze({
  OPEN: 'open',
  RESOLVED_NO_ACTION: 'resolved_no_action',
  RESOLVED_ACTION_TAKEN: 'resolved_action_taken',
});

export const COI_GUIDANCE = Object.freeze([
  'Do not review a nomination if you are the nominee or the nominator.',
  'Recuse yourself if you collaborated directly as a co-author on the exact contribution cited.',
  'Recuse yourself if you share a close personal, supervisory, or financial relationship with either party.',
  'Evaluate the specific contribution example and explanation—never popularity, commit count, or social reach.',
  'Write respectful, factual decision notes that can be explained transparently in the audit trail.',
]);

export const DEFAULT_NOMINATION_LIMITS = Object.freeze({
  maxPerNominatorWindow: 5,
  windowMs: 30 * 24 * 60 * 60 * 1000, // 30 days
  pairCooldownMs: 30 * 24 * 60 * 60 * 1000, // 30 days after approved/declined
  minContributionExampleLength: 20,
  maxContributionExampleLength: 500,
  minExplanationLength: 30,
  maxExplanationLength: 800,
  minDecisionNotesLength: 15,
  maxDecisionNotesLength: 1000,
  maxAuditEntries: 1000,
  maxNotificationsPerUser: 100,
});

export const DEFAULT_NOTIFICATION_PREFERENCES = Object.freeze({
  enabled: true,
  respectfulDigest: false,
  events: Object.freeze({
    needs_more_info: true,
    approved: true,
    declined: true,
    published: true,
    reported: true,
  }),
});

const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
const FORBIDDEN_POPULARITY_KEYS = new Set([
  'votes',
  'voteCount',
  'upvotes',
  'downvotes',
  'likes',
  'score',
  'rank',
  'ranking',
  'popularity',
  'popularityScore',
  'endorsementCount',
]);

const ACTIVE_STATUSES = new Set([
  NOMINATION_STATUS.SUBMITTED,
  NOMINATION_STATUS.NEEDS_MORE_INFO,
]);

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

let idSequence = 0;

function nextId(prefix, nowMs) {
  idSequence += 1;
  const seq = idSequence.toString(36);
  const ts = Math.max(0, Math.floor(nowMs)).toString(36);
  return `${prefix}_${ts}_${seq}`;
}

export function normalizeHandle(value) {
  return String(value || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
}

export function isValidHandle(value) {
  const normalized = normalizeHandle(value);
  return HANDLE_RE.test(normalized);
}

export function isSafeHttpsUrl(value) {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function detectForbiddenPII(text) {
  const raw = String(text || '');
  if (!raw.trim()) return [];
  const findings = new Set();
  try {
    const result = inspectStringForPII(raw);
    if (result && result.hasPII) {
      const list = Array.isArray(result.detectedFields)
        ? result.detectedFields
        : Array.isArray(result.violations)
          ? result.violations.map((v) => v.type || 'pii')
          : ['pii'];
      for (const item of list) findings.add(String(item).toLowerCase());
    }
  } catch {
    // Fallback regex checks below still run.
  }
  if (EMAIL_RE.test(raw)) findings.add('email');
  return Array.from(findings);
}

function hasForbiddenPopularityKeys(payload) {
  if (!payload || typeof payload !== 'object') return null;
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_POPULARITY_KEYS.has(key)) return key;
  }
  return null;
}

function cloneNotificationPrefs(prefs) {
  const base = prefs && typeof prefs === 'object' ? prefs : {};
  const events = base.events && typeof base.events === 'object' ? base.events : {};
  return {
    enabled: typeof base.enabled === 'boolean' ? base.enabled : DEFAULT_NOTIFICATION_PREFERENCES.enabled,
    respectfulDigest:
      typeof base.respectfulDigest === 'boolean'
        ? base.respectfulDigest
        : DEFAULT_NOTIFICATION_PREFERENCES.respectfulDigest,
    events: {
      needs_more_info:
        typeof events.needs_more_info === 'boolean'
          ? events.needs_more_info
          : DEFAULT_NOTIFICATION_PREFERENCES.events.needs_more_info,
      approved:
        typeof events.approved === 'boolean'
          ? events.approved
          : DEFAULT_NOTIFICATION_PREFERENCES.events.approved,
      declined:
        typeof events.declined === 'boolean'
          ? events.declined
          : DEFAULT_NOTIFICATION_PREFERENCES.events.declined,
      published:
        typeof events.published === 'boolean'
          ? events.published
          : DEFAULT_NOTIFICATION_PREFERENCES.events.published,
      reported:
        typeof events.reported === 'boolean'
          ? events.reported
          : DEFAULT_NOTIFICATION_PREFERENCES.events.reported,
    },
  };
}

function getCategoryList() {
  return Object.values(RECOGNITION_CATEGORIES);
}

function isMaintainerRole(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'maintainer';
}

function isEligibleMember(actor) {
  if (!actor || !actor.userId) return false;
  if (actor.isAnonymous === true) return false;
  if (actor.role === 'anonymous') return false;
  if (actor.suspended === true) return false;
  return true;
}

function isPublishedNomination(nomination, recipientPrefs) {
  if (nomination.status !== NOMINATION_STATUS.APPROVED) return false;
  const visibility = recipientPrefs?.visibility || VISIBILITY_PREFERENCES.PENDING_CONSENT;
  return (
    visibility === VISIBILITY_PREFERENCES.PUBLIC ||
    visibility === VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC
  );
}

export class ContributorRecognitionNominationService {
  constructor({ now = Date.now, limits = {} } = {}) {
    this.now = now;
    this.limits = { ...DEFAULT_NOMINATION_LIMITS, ...limits };
    this.nominations = new Map();
    this.reports = new Map();
    this.auditLog = [];
    this.userPreferences = new Map(); // normalizedHandle -> { visibility, acceptNominations, notifications }
    this.userNotifications = new Map(); // userKey -> Notification[]
    this.userIdToHandle = new Map(); // userId -> normalizedHandle
  }

  _defaultUserPrefs() {
    return {
      visibility: VISIBILITY_PREFERENCES.PENDING_CONSENT,
      acceptNominations: true,
      notifications: cloneNotificationPrefs(DEFAULT_NOTIFICATION_PREFERENCES),
    };
  }

  _resolveActorHandle(actor) {
    if (actor?.handle && isValidHandle(actor.handle)) {
      const normalized = normalizeHandle(actor.handle);
      if (actor.userId) this.userIdToHandle.set(actor.userId, normalized);
      return normalized;
    }
    if (actor?.userId && this.userIdToHandle.has(actor.userId)) {
      return this.userIdToHandle.get(actor.userId);
    }
    return actor?.userId ? normalizeHandle(actor.userId) : '';
  }

  _getPrefsByHandle(handle) {
    const key = normalizeHandle(handle);
    const existing = this.userPreferences.get(key);
    if (existing) {
      return {
        visibility: existing.visibility,
        acceptNominations: existing.acceptNominations,
        notifications: cloneNotificationPrefs(existing.notifications),
      };
    }
    return this._defaultUserPrefs();
  }

  _appendAudit({ action, nominationId = null, actorId, actorRole, summary, decisionNotes = '', previousState = null, nextState = null }) {
    const entry = Object.freeze({
      auditId: nextId('rec_audit', this.now()),
      schemaVersion: NOMINATION_SCHEMA_VERSION,
      action,
      nominationId,
      actorId: String(actorId || 'system'),
      actorRole: String(actorRole || 'member'),
      summary: String(summary || ''),
      decisionNotes: String(decisionNotes || ''),
      previousState,
      nextState,
      timestamp: this.now(),
    });
    this.auditLog.push(entry);
    if (this.auditLog.length > this.limits.maxAuditEntries) {
      this.auditLog.splice(0, this.auditLog.length - this.limits.maxAuditEntries);
    }
    return entry;
  }

  _notify({ recipientKey, eventType, nominationId, title, message, metadata = {} }) {
    if (!recipientKey) return null;
    const prefs = this._getPrefsByHandle(recipientKey);
    const notifPrefs = prefs.notifications;
    if (!notifPrefs.enabled) return null;

    const eventAllowed = Object.prototype.hasOwnProperty.call(notifPrefs.events, eventType)
      ? notifPrefs.events[eventType]
      : true;
    if (!eventAllowed) return null;

    const notification = Object.freeze({
      notificationId: nextId('rec_notif', this.now()),
      recipientKey,
      eventType,
      nominationId,
      title,
      message,
      deliveryMode: notifPrefs.respectfulDigest ? 'digest' : 'immediate',
      respectful: true,
      metadata: { ...metadata },
      createdAt: this.now(),
      read: false,
    });

    const list = this.userNotifications.get(recipientKey) || [];
    list.push(notification);
    if (list.length > this.limits.maxNotificationsPerUser) {
      list.splice(0, list.length - this.limits.maxNotificationsPerUser);
    }
    this.userNotifications.set(recipientKey, list);
    return notification;
  }

  getPolicyMetadata() {
    return {
      schemaVersion: NOMINATION_SCHEMA_VERSION,
      categories: getCategoryList(),
      coiGuidance: [...COI_GUIDANCE],
      visibilityOptions: Object.values(VISIBILITY_PREFERENCES),
      reportReasons: Object.values(REPORT_REASONS),
      limits: {
        maxPerNominatorWindow: this.limits.maxPerNominatorWindow,
        windowDays: Math.round(this.limits.windowMs / (24 * 60 * 60 * 1000)),
        pairCooldownDays: Math.round(this.limits.pairCooldownMs / (24 * 60 * 60 * 1000)),
        minContributionExampleLength: this.limits.minContributionExampleLength,
        maxContributionExampleLength: this.limits.maxContributionExampleLength,
        minExplanationLength: this.limits.minExplanationLength,
        maxExplanationLength: this.limits.maxExplanationLength,
        minDecisionNotesLength: this.limits.minDecisionNotesLength,
        maxDecisionNotesLength: this.limits.maxDecisionNotesLength,
      },
      principles: {
        popularityVotesEnabled: false,
        publicRankingsEnabled: false,
        declinedNominationsPublic: false,
        privacyByDefault: true,
      },
    };
  }

  getUserPreferences(actor) {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Sign in with a community member account to manage preferences.' };
    }
    const handle = this._resolveActorHandle(actor);
    return { ok: true, status: 200, handle, preferences: this._getPrefsByHandle(handle) };
  }

  updateUserPreferences(actor, updates = {}) {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Sign in with a community member account to update preferences.' };
    }
    const handle = this._resolveActorHandle(actor);
    const current = this._getPrefsByHandle(handle);
    const previousVisibility = current.visibility;

    const nextVisibility =
      updates.visibility !== undefined ? String(updates.visibility) : current.visibility;
    if (!Object.values(VISIBILITY_PREFERENCES).includes(nextVisibility)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_VISIBILITY',
        error: `Visibility must be one of: ${Object.values(VISIBILITY_PREFERENCES).join(', ')}.`,
      };
    }

    const nextAcceptNominations =
      typeof updates.acceptNominations === 'boolean'
        ? updates.acceptNominations
        : current.acceptNominations;

    const mergedNotifs = cloneNotificationPrefs({
      enabled:
        typeof updates.notifications?.enabled === 'boolean'
          ? updates.notifications.enabled
          : current.notifications.enabled,
      respectfulDigest:
        typeof updates.notifications?.respectfulDigest === 'boolean'
          ? updates.notifications.respectfulDigest
          : current.notifications.respectfulDigest,
      events: {
        ...current.notifications.events,
        ...(updates.notifications?.events || {}),
      },
    });

    const nextPrefs = {
      visibility: nextVisibility,
      acceptNominations: nextAcceptNominations,
      notifications: mergedNotifs,
    };
    this.userPreferences.set(handle, nextPrefs);

    if (previousVisibility !== nextVisibility) {
      const becamePublic =
        nextVisibility === VISIBILITY_PREFERENCES.PUBLIC ||
        nextVisibility === VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC;
      const wasPublic =
        previousVisibility === VISIBILITY_PREFERENCES.PUBLIC ||
        previousVisibility === VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC;

      for (const nom of this.nominations.values()) {
        if (nom.nomineeHandle === handle && nom.status === NOMINATION_STATUS.APPROVED) {
          if (becamePublic && !nom.publishedAt) {
            nom.publishedAt = this.now();
            nom.updatedAt = this.now();
            this._appendAudit({
              action: 'RECOGNITION_PUBLISHED',
              nominationId: nom.nominationId,
              actorId: actor.userId,
              actorRole: actor.role || 'member',
              summary: `Recipient visibility changed to ${nextVisibility}; recognition published.`,
              previousState: previousVisibility,
              nextState: nextVisibility,
            });
            this._notify({
              recipientKey: nom.nomineeHandle,
              eventType: 'published',
              nominationId: nom.nominationId,
              title: 'Your recognition is now live',
              message: `Your appreciation in ${RECOGNITION_CATEGORIES[nom.category]?.label || nom.category} is now visible according to your "${nextVisibility}" preference. You can change this anytime.`,
            });
          } else if (!becamePublic && wasPublic && nom.publishedAt) {
            nom.publishedAt = null;
            nom.updatedAt = this.now();
            this._appendAudit({
              action: 'RECOGNITION_UNPUBLISHED',
              nominationId: nom.nominationId,
              actorId: actor.userId,
              actorRole: actor.role || 'member',
              summary: `Recipient visibility changed to ${nextVisibility}; recognition removed from public wall.`,
              previousState: previousVisibility,
              nextState: nextVisibility,
            });
          } else {
            this._appendAudit({
              action: 'VISIBILITY_PREFERENCE_UPDATED',
              nominationId: nom.nominationId,
              actorId: actor.userId,
              actorRole: actor.role || 'member',
              summary: `Recipient updated visibility preference from ${previousVisibility} to ${nextVisibility}.`,
              previousState: previousVisibility,
              nextState: nextVisibility,
            });
          }
        }
      }

      this._appendAudit({
        action: 'USER_VISIBILITY_UPDATED',
        actorId: actor.userId,
        actorRole: actor.role || 'member',
        summary: `Updated recognition visibility preference from ${previousVisibility} to ${nextVisibility}.`,
        previousState: previousVisibility,
        nextState: nextVisibility,
      });
    }

    if (current.acceptNominations !== nextAcceptNominations) {
      this._appendAudit({
        action: nextAcceptNominations ? 'NOMINATIONS_RESUMED' : 'NOMINATIONS_PAUSED',
        actorId: actor.userId,
        actorRole: actor.role || 'member',
        summary: nextAcceptNominations
          ? 'Member resumed receiving peer nominations.'
          : 'Member paused incoming peer nominations.',
        previousState: String(current.acceptNominations),
        nextState: String(nextAcceptNominations),
      });
    }

    return { ok: true, status: 200, handle, preferences: this._getPrefsByHandle(handle) };
  }

  submitNomination(actor, payload = {}) {
    if (!isEligibleMember(actor)) {
      return {
        ok: false,
        status: 401,
        code: 'ELIGIBILITY_REQUIRED',
        error: 'Only eligible signed-in community members can submit nominations.',
      };
    }

    const popularityKey = hasForbiddenPopularityKeys(payload);
    if (popularityKey) {
      return {
        ok: false,
        status: 400,
        code: 'POPULARITY_FIELDS_FORBIDDEN',
        error: `Popularity metric "${popularityKey}" is not allowed. Nominations must rely on qualitative examples.`,
      };
    }

    const nominatorHandle = this._resolveActorHandle(actor);
    const nomineeHandle = normalizeHandle(payload.nomineeHandle);
    if (!isValidHandle(nomineeHandle)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_NOMINEE_HANDLE',
        error: 'Provide a valid contributor handle (letters, numbers, and hyphens only).',
      };
    }

    if (nomineeHandle === nominatorHandle || nomineeHandle === normalizeHandle(actor.userId)) {
      return {
        ok: false,
        status: 400,
        code: 'SELF_NOMINATION_FORBIDDEN',
        error: 'You cannot nominate yourself. Please appreciate another community contributor.',
      };
    }

    const category = String(payload.category || '').trim().toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(RECOGNITION_CATEGORIES, category)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CATEGORY',
        error: `Select a valid recognition category: ${Object.keys(RECOGNITION_CATEGORIES).join(', ')}.`,
      };
    }

    const contributionExample = String(payload.contributionExample || '').trim();
    if (
      contributionExample.length < this.limits.minContributionExampleLength ||
      contributionExample.length > this.limits.maxContributionExampleLength
    ) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CONTRIBUTION_EXAMPLE',
        error: `Specific contribution example must be between ${this.limits.minContributionExampleLength} and ${this.limits.maxContributionExampleLength} characters.`,
      };
    }

    const explanation = String(payload.explanation || '').trim();
    if (
      explanation.length < this.limits.minExplanationLength ||
      explanation.length > this.limits.maxExplanationLength
    ) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_EXPLANATION',
        error: `Short explanation must be between ${this.limits.minExplanationLength} and ${this.limits.maxExplanationLength} characters.`,
      };
    }

    const evidenceUrl = String(payload.evidenceUrl || '').trim();
    if (evidenceUrl && !isSafeHttpsUrl(evidenceUrl)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_EVIDENCE_URL',
        error: 'Evidence link must use a valid https:// URL.',
      };
    }

    const piiFindings = detectForbiddenPII(`${contributionExample}\n${explanation}\n${evidenceUrl}`);
    if (piiFindings.length > 0) {
      return {
        ok: false,
        status: 400,
        code: 'PII_DETECTED',
        error: `Please remove personal information (${piiFindings.join(', ')}) before submitting.`,
      };
    }

    // Respect nominee opt-out / pause toggle silently without shaming.
    const nomineePrefs = this._getPrefsByHandle(nomineeHandle);
    if (!nomineePrefs.acceptNominations) {
      return {
        ok: false,
        status: 403,
        code: 'NOMINEE_PAUSED',
        error: 'This contributor has paused incoming nominations right now. Please respect their preference.',
      };
    }

    const nowMs = this.now();

    // Prevent duplicate active nominations and enforce cooldown per nominator+nominee+category.
    for (const existing of this.nominations.values()) {
      if (
        existing.nominatorId === actor.userId &&
        existing.nomineeHandle === nomineeHandle &&
        existing.category === category
      ) {
        if (ACTIVE_STATUSES.has(existing.status)) {
          return {
            ok: false,
            status: 409,
            code: 'DUPLICATE_ACTIVE_NOMINATION',
            error: 'You already have an active nomination for this contributor in this category.',
          };
        }
        if (
          (existing.status === NOMINATION_STATUS.APPROVED ||
            existing.status === NOMINATION_STATUS.DECLINED) &&
          existing.decidedAt &&
          nowMs - existing.decidedAt < this.limits.pairCooldownMs
        ) {
          return {
            ok: false,
            status: 429,
            code: 'PAIR_COOLDOWN_ACTIVE',
            error: 'Please wait for the cooldown period to finish before nominating this contributor in the same category again.',
          };
        }
      }
    }

    // Rolling rate limit per nominator.
    let recentByNominator = 0;
    for (const existing of this.nominations.values()) {
      if (
        existing.nominatorId === actor.userId &&
        existing.status !== NOMINATION_STATUS.WITHDRAWN &&
        nowMs - existing.createdAt < this.limits.windowMs
      ) {
        recentByNominator += 1;
      }
    }
    if (recentByNominator >= this.limits.maxPerNominatorWindow) {
      return {
        ok: false,
        status: 429,
        code: 'NOMINATION_LIMIT_REACHED',
        error: `You have reached the limit of ${this.limits.maxPerNominatorWindow} nominations for this rolling period.`,
      };
    }

    const nominationId = nextId('nom', nowMs);
    const nomination = {
      schemaVersion: NOMINATION_SCHEMA_VERSION,
      nominationId,
      nominatorId: actor.userId,
      nominatorHandle,
      nomineeHandle,
      category,
      contributionExample,
      explanation,
      evidenceUrl: evidenceUrl || null,
      status: NOMINATION_STATUS.SUBMITTED,
      recusedReviewerIds: [],
      decision: null,
      infoRequestHistory: [],
      reportCount: 0,
      hasOpenReport: false,
      publishedAt: null,
      createdAt: nowMs,
      updatedAt: nowMs,
      decidedAt: null,
    };

    this.nominations.set(nominationId, nomination);
    this._appendAudit({
      action: 'NOMINATION_SUBMITTED',
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role || 'member',
      summary: `Submitted nomination in ${category} for @${nomineeHandle}.`,
      previousState: null,
      nextState: NOMINATION_STATUS.SUBMITTED,
    });

    return { ok: true, status: 201, nomination: this._serializeForNominator(nomination) };
  }

  respondToInfoRequest(actor, nominationId, payload = {}) {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Authentication required.' };
    }
    const nomination = this.nominations.get(nominationId);
    if (!nomination) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Nomination not found.' };
    }
    if (nomination.nominatorId !== actor.userId) {
      return { ok: false, status: 403, code: 'FORBIDDEN', error: 'Only the original nominator can respond to an information request.' };
    }
    if (nomination.status !== NOMINATION_STATUS.NEEDS_MORE_INFO) {
      return {
        ok: false,
        status: 409,
        code: 'INVALID_STATE',
        error: 'This nomination is not currently awaiting more information.',
      };
    }

    const additionalInfo = String(payload.additionalInfo || '').trim();
    if (additionalInfo.length < 15 || additionalInfo.length > this.limits.maxExplanationLength) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ADDITIONAL_INFO',
        error: `Please provide between 15 and ${this.limits.maxExplanationLength} characters of clarifying context.`,
      };
    }

    const evidenceUrl =
      payload.evidenceUrl !== undefined ? String(payload.evidenceUrl || '').trim() : nomination.evidenceUrl;
    if (evidenceUrl && !isSafeHttpsUrl(evidenceUrl)) {
      return { ok: false, status: 400, code: 'INVALID_EVIDENCE_URL', error: 'Evidence link must use https://.' };
    }

    const piiFindings = detectForbiddenPII(`${additionalInfo}\n${evidenceUrl || ''}`);
    if (piiFindings.length > 0) {
      return {
        ok: false,
        status: 400,
        code: 'PII_DETECTED',
        error: `Please remove personal information (${piiFindings.join(', ')}) before submitting.`,
      };
    }

    const nowMs = this.now();
    const prev = nomination.status;
    nomination.infoRequestHistory.push({
      type: 'response',
      message: additionalInfo,
      evidenceUrl: evidenceUrl || null,
      actorId: actor.userId,
      createdAt: nowMs,
    });
    if (evidenceUrl) nomination.evidenceUrl = evidenceUrl;
    nomination.status = NOMINATION_STATUS.SUBMITTED;
    nomination.updatedAt = nowMs;

    this._appendAudit({
      action: 'NOMINATION_RESUBMITTED',
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role || 'member',
      summary: 'Nominator provided additional context and returned nomination to review queue.',
      previousState: prev,
      nextState: NOMINATION_STATUS.SUBMITTED,
    });

    return { ok: true, status: 200, nomination: this._serializeForNominator(nomination) };
  }

  withdrawNomination(actor, nominationId, reason = '') {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Authentication required.' };
    }
    const nomination = this.nominations.get(nominationId);
    if (!nomination) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Nomination not found.' };
    }
    if (nomination.nominatorId !== actor.userId) {
      return { ok: false, status: 403, code: 'FORBIDDEN', error: 'Only the original nominator can withdraw this nomination.' };
    }
    if (!ACTIVE_STATUSES.has(nomination.status)) {
      return { ok: false, status: 409, code: 'INVALID_STATE', error: 'Only active nominations can be withdrawn.' };
    }

    const prev = nomination.status;
    nomination.status = NOMINATION_STATUS.WITHDRAWN;
    nomination.updatedAt = this.now();
    this._appendAudit({
      action: 'NOMINATION_WITHDRAWN',
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role || 'member',
      summary: reason ? `Nomination withdrawn: ${String(reason).trim().slice(0, 200)}` : 'Nomination withdrawn by nominator.',
      previousState: prev,
      nextState: NOMINATION_STATUS.WITHDRAWN,
    });

    return { ok: true, status: 200, nomination: this._serializeForNominator(nomination) };
  }

  recuseNomination(actor, nominationId, reason = '') {
    if (!isEligibleMember(actor) || !isMaintainerRole(actor.role)) {
      return { ok: false, status: 403, code: 'MAINTAINER_REQUIRED', error: 'Maintainer role required to record a conflict-of-interest recusal.' };
    }
    const nomination = this.nominations.get(nominationId);
    if (!nomination) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Nomination not found.' };
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 10) {
      return { ok: false, status: 400, code: 'REASON_REQUIRED', error: 'Provide a short reason for your conflict-of-interest recusal (at least 10 characters).' };
    }

    if (!nomination.recusedReviewerIds.includes(actor.userId)) {
      nomination.recusedReviewerIds.push(actor.userId);
    }
    nomination.updatedAt = this.now();

    this._appendAudit({
      action: 'COI_RECUSAL_RECORDED',
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role,
      summary: 'Maintainer recused themselves due to a potential conflict of interest.',
      decisionNotes: cleanReason.slice(0, this.limits.maxDecisionNotesLength),
      previousState: nomination.status,
      nextState: nomination.status,
    });

    return { ok: true, status: 200, nomination: this._serializeForMaintainer(nomination) };
  }

  reviewNomination(actor, nominationId, payload = {}) {
    if (!isEligibleMember(actor) || !isMaintainerRole(actor.role)) {
      return { ok: false, status: 403, code: 'MAINTAINER_REQUIRED', error: 'Maintainer role required to review nominations.' };
    }
    const nomination = this.nominations.get(nominationId);
    if (!nomination) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Nomination not found.' };
    }

    const reviewerHandle = this._resolveActorHandle(actor);
    if (
      nomination.nominatorId === actor.userId ||
      nomination.nomineeHandle === reviewerHandle ||
      nomination.recusedReviewerIds.includes(actor.userId)
    ) {
      return {
        ok: false,
        status: 403,
        code: 'CONFLICT_OF_INTEREST',
        error: 'You have a conflict of interest or prior recusal for this nomination. Another maintainer must review it.',
      };
    }

    if (payload.coiConfirmed !== true) {
      return {
        ok: false,
        status: 400,
        code: 'COI_CONFIRMATION_REQUIRED',
        error: 'Confirm that you have no conflict of interest before recording a decision.',
      };
    }

    const decision = String(payload.decision || '').trim().toLowerCase();
    const allowedDecisions = [
      NOMINATION_STATUS.APPROVED,
      NOMINATION_STATUS.DECLINED,
      NOMINATION_STATUS.NEEDS_MORE_INFO,
    ];
    if (!allowedDecisions.includes(decision)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_DECISION',
        error: `Decision must be one of: ${allowedDecisions.join(', ')}.`,
      };
    }

    if (
      nomination.status === NOMINATION_STATUS.WITHDRAWN ||
      nomination.status === NOMINATION_STATUS.APPROVED ||
      nomination.status === NOMINATION_STATUS.DECLINED
    ) {
      return {
        ok: false,
        status: 409,
        code: 'ALREADY_DECIDED',
        error: `Cannot review a nomination in "${nomination.status}" state.`,
      };
    }

    const decisionNotes = String(payload.decisionNotes || '').trim();
    if (
      decisionNotes.length < this.limits.minDecisionNotesLength ||
      decisionNotes.length > this.limits.maxDecisionNotesLength
    ) {
      return {
        ok: false,
        status: 400,
        code: 'DECISION_NOTES_REQUIRED',
        error: `Decision notes must be between ${this.limits.minDecisionNotesLength} and ${this.limits.maxDecisionNotesLength} characters.`,
      };
    }

    const piiFindings = detectForbiddenPII(decisionNotes);
    if (piiFindings.length > 0) {
      return {
        ok: false,
        status: 400,
        code: 'PII_DETECTED',
        error: `Please remove personal information (${piiFindings.join(', ')}) from decision notes.`,
      };
    }

    const nowMs = this.now();
    const previousState = nomination.status;
    nomination.status = decision;
    nomination.updatedAt = nowMs;
    nomination.decision = {
      status: decision,
      reviewerId: actor.userId,
      decisionNotes,
      coiConfirmed: true,
      decidedAt: nowMs,
    };

    const categoryLabel = RECOGNITION_CATEGORIES[nomination.category]?.label || nomination.category;

    if (decision === NOMINATION_STATUS.NEEDS_MORE_INFO) {
      nomination.infoRequestHistory.push({
        type: 'request',
        message: decisionNotes,
        actorId: actor.userId,
        createdAt: nowMs,
      });

      this._notify({
        recipientKey: nomination.nominatorHandle,
        eventType: 'needs_more_info',
        nominationId,
        title: 'More context requested for your nomination',
        message: `Thank you for taking time to appreciate @${nomination.nomineeHandle} (${categoryLabel}). A maintainer respectfully asked for a bit more context before deciding: ${decisionNotes}`,
      });
    } else if (decision === NOMINATION_STATUS.APPROVED) {
      nomination.decidedAt = nowMs;
      const recipientPrefs = this._getPrefsByHandle(nomination.nomineeHandle);
      const shouldPublish = isPublishedNomination(nomination, recipientPrefs);
      if (shouldPublish) {
        nomination.publishedAt = nowMs;
      }

      this._notify({
        recipientKey: nomination.nominatorHandle,
        eventType: 'approved',
        nominationId,
        title: 'Peer nomination approved',
        message: `Thank you for recognizing @${nomination.nomineeHandle} for ${categoryLabel}. Your nomination was approved. Public visibility will respect the recipient's privacy preference.`,
      });

      this._notify({
        recipientKey: nomination.nomineeHandle,
        eventType: 'approved',
        nominationId,
        title: 'You received a peer appreciation',
        message: shouldPublish
          ? `A community member appreciated your work in ${categoryLabel}. Because your visibility preference is "${recipientPrefs.visibility}", it has been published on the Peer Recognition Wall. You can change or withdraw it anytime.`
          : `A community member appreciated your work in ${categoryLabel}. Nothing has been published publicly—please choose your visibility preference ("public", "anonymous_public", or "private") whenever you are ready.`,
        metadata: { published: shouldPublish, category: nomination.category },
      });
    } else if (decision === NOMINATION_STATUS.DECLINED) {
      nomination.decidedAt = nowMs;
      // Respectful private notice to the nominator only; never notify/shame the nominee publicly.
      this._notify({
        recipientKey: nomination.nominatorHandle,
        eventType: 'declined',
        nominationId,
        title: 'Update on your peer nomination',
        message: `Thank you for sharing appreciation for a fellow contributor in ${categoryLabel}. After careful review, maintainers did not publish this nomination at this time. This decision stays completely private and does not reflect negatively on anyone. Note: ${decisionNotes}`,
      });
    }

    this._appendAudit({
      action: `NOMINATION_${decision.toUpperCase()}`,
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role,
      summary: `Maintainer set nomination status to ${decision}.`,
      decisionNotes,
      previousState,
      nextState: decision,
    });

    return { ok: true, status: 200, nomination: this._serializeForMaintainer(nomination) };
  }

  reportNomination(actor, nominationId, payload = {}) {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Sign in with a community member account to submit a report.' };
    }
    const nomination = this.nominations.get(nominationId);
    if (!nomination) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Nomination not found.' };
    }

    const reason = String(payload.reason || '').trim().toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(REPORT_REASONS, reason)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_REPORT_REASON',
        error: `Report reason must be one of: ${Object.keys(REPORT_REASONS).join(', ')}.`,
      };
    }

    const details = String(payload.details || '').trim();
    if (details.length < 10 || details.length > 600) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_REPORT_DETAILS',
        error: 'Please provide between 10 and 600 characters explaining your concern.',
      };
    }

    const piiFindings = detectForbiddenPII(details);
    if (piiFindings.length > 0) {
      return {
        ok: false,
        status: 400,
        code: 'PII_DETECTED',
        error: `Please remove personal information (${piiFindings.join(', ')}) from the report.`,
      };
    }

    for (const existing of this.reports.values()) {
      if (
        existing.nominationId === nominationId &&
        existing.reporterId === actor.userId &&
        existing.status === REPORT_STATUS.OPEN
      ) {
        return {
          ok: false,
          status: 409,
          code: 'DUPLICATE_REPORT',
          error: 'You already have an open report for this nomination.',
        };
      }
    }

    const nowMs = this.now();
    const reportId = nextId('rpt', nowMs);
    const report = {
      reportId,
      nominationId,
      reporterId: actor.userId,
      reason,
      details,
      status: REPORT_STATUS.OPEN,
      resolutionNotes: '',
      resolvedBy: null,
      createdAt: nowMs,
      resolvedAt: null,
    };

    this.reports.set(reportId, report);
    nomination.reportCount += 1;
    nomination.hasOpenReport = true;
    nomination.updatedAt = nowMs;

    this._notify({
      recipientKey: this._resolveActorHandle(actor),
      eventType: 'reported',
      nominationId,
      title: 'Confidential report received',
      message: 'Thank you for helping keep peer recognition respectful and pressure-free. Maintainers will review this confidentially.',
    });

    this._appendAudit({
      action: 'NOMINATION_REPORTED',
      nominationId,
      actorId: actor.userId,
      actorRole: actor.role || 'member',
      summary: `Confidential report filed (${reason}).`,
      previousState: nomination.status,
      nextState: nomination.status,
    });

    return {
      ok: true,
      status: 201,
      report: {
        reportId: report.reportId,
        nominationId: report.nominationId,
        reason: report.reason,
        status: report.status,
        createdAt: report.createdAt,
      },
    };
  }

  resolveReport(actor, reportId, payload = {}) {
    if (!isEligibleMember(actor) || !isMaintainerRole(actor.role)) {
      return { ok: false, status: 403, code: 'MAINTAINER_REQUIRED', error: 'Maintainer role required to resolve reports.' };
    }
    const report = this.reports.get(reportId);
    if (!report) {
      return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Report not found.' };
    }
    if (report.status !== REPORT_STATUS.OPEN) {
      return { ok: false, status: 409, code: 'ALREADY_RESOLVED', error: 'This report has already been resolved.' };
    }

    const resolution = String(payload.resolution || '').trim().toLowerCase();
    if (![REPORT_STATUS.RESOLVED_NO_ACTION, REPORT_STATUS.RESOLVED_ACTION_TAKEN].includes(resolution)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_RESOLUTION',
        error: `Resolution must be ${REPORT_STATUS.RESOLVED_NO_ACTION} or ${REPORT_STATUS.RESOLVED_ACTION_TAKEN}.`,
      };
    }

    const resolutionNotes = String(payload.resolutionNotes || '').trim();
    if (resolutionNotes.length < this.limits.minDecisionNotesLength) {
      return {
        ok: false,
        status: 400,
        code: 'DECISION_NOTES_REQUIRED',
        error: `Resolution notes must be at least ${this.limits.minDecisionNotesLength} characters.`,
      };
    }

    const nowMs = this.now();
    report.status = resolution;
    report.resolutionNotes = resolutionNotes;
    report.resolvedBy = actor.userId;
    report.resolvedAt = nowMs;

    const nomination = this.nominations.get(report.nominationId);
    if (nomination) {
      nomination.hasOpenReport = Array.from(this.reports.values()).some(
        (r) => r.nominationId === nomination.nominationId && r.status === REPORT_STATUS.OPEN
      );
      if (resolution === REPORT_STATUS.RESOLVED_ACTION_TAKEN && payload.unpublish === true) {
        nomination.publishedAt = null;
        nomination.status = NOMINATION_STATUS.DECLINED;
        nomination.decidedAt = nowMs;
      }
      nomination.updatedAt = nowMs;
    }

    this._appendAudit({
      action: 'REPORT_RESOLVED',
      nominationId: report.nominationId,
      actorId: actor.userId,
      actorRole: actor.role,
      summary: `Resolved report ${reportId} as ${resolution}.`,
      decisionNotes: resolutionNotes,
      previousState: REPORT_STATUS.OPEN,
      nextState: resolution,
    });

    return { ok: true, status: 200, report: { ...report } };
  }

  getReviewQueue(actor, filters = {}) {
    if (!isEligibleMember(actor) || !isMaintainerRole(actor.role)) {
      return { ok: false, status: 403, code: 'MAINTAINER_REQUIRED', error: 'Maintainer role required to access the review queue.' };
    }
    const statusFilter = filters.status ? String(filters.status).toLowerCase() : '';
    const categoryFilter = filters.category ? String(filters.category).toUpperCase() : '';
    const reportedOnly = filters.reportedOnly === true || filters.reportedOnly === 'true';

    let items = Array.from(this.nominations.values());
    if (statusFilter && statusFilter !== 'all') {
      items = items.filter((n) => n.status === statusFilter);
    }
    if (categoryFilter && categoryFilter !== 'ALL') {
      items = items.filter((n) => n.category === categoryFilter);
    }
    if (reportedOnly) {
      items = items.filter((n) => n.hasOpenReport || n.reportCount > 0);
    }

    items.sort((a, b) => b.createdAt - a.createdAt);

    return {
      ok: true,
      status: 200,
      coiGuidance: [...COI_GUIDANCE],
      items: items.map((n) => this._serializeForMaintainer(n)),
      reports: Array.from(this.reports.values())
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((r) => ({ ...r })),
      total: items.length,
    };
  }

  getAuditLog(actor) {
    if (!isEligibleMember(actor) || !isMaintainerRole(actor.role)) {
      return { ok: false, status: 403, code: 'MAINTAINER_REQUIRED', error: 'Maintainer role required to read the audit log.' };
    }
    return {
      ok: true,
      status: 200,
      items: [...this.auditLog].reverse(),
      total: this.auditLog.length,
    };
  }

  getMemberDashboard(actor) {
    if (!isEligibleMember(actor)) {
      return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Authentication required.' };
    }
    const handle = this._resolveActorHandle(actor);
    const submitted = Array.from(this.nominations.values())
      .filter((n) => n.nominatorId === actor.userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((n) => this._serializeForNominator(n));

    const received = Array.from(this.nominations.values())
      .filter((n) => n.nomineeHandle === handle && n.status === NOMINATION_STATUS.APPROVED)
      .sort((a, b) => (b.decidedAt || b.createdAt) - (a.decidedAt || a.createdAt))
      .map((n) => this._serializeForRecipient(n));

    const nowMs = this.now();
    const usedInWindow = Array.from(this.nominations.values()).filter(
      (n) =>
        n.nominatorId === actor.userId &&
        n.status !== NOMINATION_STATUS.WITHDRAWN &&
        nowMs - n.createdAt < this.limits.windowMs
    ).length;

    const notifications = [...(this.userNotifications.get(handle) || [])].reverse();

    return {
      ok: true,
      status: 200,
      handle,
      preferences: this._getPrefsByHandle(handle),
      quota: {
        used: usedInWindow,
        max: this.limits.maxPerNominatorWindow,
        remaining: Math.max(0, this.limits.maxPerNominatorWindow - usedInWindow),
      },
      submitted,
      received,
      notifications,
    };
  }

  getPublicRecognitions({ category = '' } = {}) {
    const categoryFilter = category ? String(category).toUpperCase() : '';
    const recognitions = [];

    for (const nom of this.nominations.values()) {
      if (nom.status !== NOMINATION_STATUS.APPROVED) continue;
      if (categoryFilter && categoryFilter !== 'ALL' && nom.category !== categoryFilter) continue;
      const prefs = this._getPrefsByHandle(nom.nomineeHandle);
      if (!isPublishedNomination(nom, prefs)) continue;

      const isAnonymous = prefs.visibility === VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC;
      const catDef = RECOGNITION_CATEGORIES[nom.category];

      // Strictly exclude vote totals, ranks, nominator identity, decision internals, and declined records.
      recognitions.push({
        recognitionId: nom.nominationId,
        recipientLabel: isAnonymous ? 'Community Contributor (Anonymous)' : `@${nom.nomineeHandle}`,
        isAnonymous,
        category: nom.category,
        categoryLabel: catDef?.label || nom.category,
        appreciationNote: nom.explanation,
        contributionSummary: nom.contributionExample,
        evidenceUrl: nom.evidenceUrl,
        publishedAt: nom.publishedAt || nom.decidedAt || nom.updatedAt,
      });
    }

    // Chronological order only (newest approved first) — never ranked by popularity or count.
    recognitions.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));

    return {
      ok: true,
      status: 200,
      policy: this.getPolicyMetadata(),
      recognitions,
      total: recognitions.length,
    };
  }

  _serializeForNominator(n) {
    return {
      nominationId: n.nominationId,
      nomineeHandle: n.nomineeHandle,
      category: n.category,
      categoryLabel: RECOGNITION_CATEGORIES[n.category]?.label || n.category,
      contributionExample: n.contributionExample,
      explanation: n.explanation,
      evidenceUrl: n.evidenceUrl,
      status: n.status,
      decisionNotes: n.decision?.decisionNotes || '',
      infoRequestHistory: n.infoRequestHistory.map((item) => ({
        type: item.type,
        message: item.message,
        evidenceUrl: item.evidenceUrl || null,
        createdAt: item.createdAt,
      })),
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      decidedAt: n.decidedAt,
    };
  }

  _serializeForRecipient(n) {
    const prefs = this._getPrefsByHandle(n.nomineeHandle);
    return {
      nominationId: n.nominationId,
      category: n.category,
      categoryLabel: RECOGNITION_CATEGORIES[n.category]?.label || n.category,
      contributionExample: n.contributionExample,
      explanation: n.explanation,
      evidenceUrl: n.evidenceUrl,
      published: isPublishedNomination(n, prefs),
      visibility: prefs.visibility,
      approvedAt: n.decidedAt || n.updatedAt,
      publishedAt: n.publishedAt,
    };
  }

  _serializeForMaintainer(n) {
    const prefs = this._getPrefsByHandle(n.nomineeHandle);
    return {
      nominationId: n.nominationId,
      nominatorId: n.nominatorId,
      nominatorHandle: n.nominatorHandle,
      nomineeHandle: n.nomineeHandle,
      nomineeVisibility: prefs.visibility,
      category: n.category,
      categoryLabel: RECOGNITION_CATEGORIES[n.category]?.label || n.category,
      contributionExample: n.contributionExample,
      explanation: n.explanation,
      evidenceUrl: n.evidenceUrl,
      status: n.status,
      recusedReviewerIds: [...n.recusedReviewerIds],
      decision: n.decision ? { ...n.decision } : null,
      infoRequestHistory: n.infoRequestHistory.map((item) => ({ ...item })),
      reportCount: n.reportCount,
      hasOpenReport: n.hasOpenReport,
      published: isPublishedNomination(n, prefs),
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      decidedAt: n.decidedAt,
    };
  }
}

export function createContributorRecognitionNominationService(options = {}) {
  return new ContributorRecognitionNominationService(options);
}
