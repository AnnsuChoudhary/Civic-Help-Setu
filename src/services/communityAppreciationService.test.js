import { describe, it, expect, beforeEach } from 'vitest';
import {
  APPRECIATION_CATEGORIES,
  LIMITS,
  NOTE_STATUSES,
  REPO_URL,
  VISIBILITY,
  createAppreciationService,
  isSafeHttpUrl,
  validateContributionRef,
  validateNoteMessage,
} from './communityAppreciationService';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

const maintainer = {
  id: 'admin-1',
  username: 'maintainer-one',
  fullName: 'Maya Maintainer',
  role: 'admin',
  verifiedContributor: true,
};

const verifiedContributor = {
  id: 'contrib-1',
  username: 'arjun-dev',
  fullName: 'Arjun Contributor',
  role: 'citizen',
  verifiedContributor: true,
};

const unverifiedCitizen = {
  id: 'citizen-1',
  username: 'new-visitor',
  fullName: 'New Visitor',
  role: 'citizen',
  verifiedContributor: false,
};

const recipientUser = {
  id: 'recip-1',
  username: 'priya-docs',
  fullName: 'Priya Docs',
  role: 'citizen',
  verifiedContributor: true,
};

const baseNote = {
  recipientHandle: '@priya-docs',
  recipientName: 'Priya Docs',
  category: 'documentation',
  contributionTitle: 'Updated Civic Help Setu onboarding checklist',
  contributionRef: `${REPO_URL}/pull/6561`,
  message: 'Thank you for clarifying the verification steps and linking every official reference clearly.',
};

describe('communityAppreciationService (#6561)', () => {
  let clock;
  let service;

  beforeEach(() => {
    clock = Date.parse('2026-12-27T12:00:00.000Z');
    service = createAppreciationService({
      storage: createMemoryStorage(),
      now: () => clock,
      seed: false,
    });
  });

  it('defines all seven structured appreciation categories', () => {
    const ids = APPRECIATION_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual([
      'mentorship',
      'documentation',
      'accessibility',
      'testing',
      'civic-research',
      'design',
      'problem-solving',
    ]);
  });

  describe('contribution reference and message validation', () => {
    it('accepts repository HTTPS links, short PR/issue refs, and commit SHAs', () => {
      expect(validateContributionRef(`${REPO_URL}/pull/6561`)).toMatchObject({
        ok: true,
        contributionRef: 'PR #6561',
      });
      expect(validateContributionRef('#42')).toMatchObject({
        ok: true,
        contributionRef: '#42',
        contributionUrl: `${REPO_URL}/issues/42`,
      });
      expect(validateContributionRef('abc1234def')).toMatchObject({
        ok: true,
        contributionRef: 'abc1234',
        contributionUrl: `${REPO_URL}/commit/abc1234def`,
      });
    });

    it('rejects unsafe, non-HTTPS, or unrelated URLs', () => {
      expect(validateContributionRef('javascript:alert(1)').ok).toBe(false);
      expect(validateContributionRef('http://github.com/GoldRay19/Civic-Help-Setu/pull/1').ok).toBe(false);
      expect(validateContributionRef('https://evil.example.com/pull/1').ok).toBe(false);
      expect(validateContributionRef('https://github.com/other/repo/pull/1').ok).toBe(false);
      expect(validateContributionRef('').ok).toBe(false);
      expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeHttpUrl(`${REPO_URL}/pull/1`)).toBe(true);
    });

    it('rejects short, repeated-character, link-heavy, and promotional messages', () => {
      expect(validateNoteMessage('Thanks!').ok).toBe(false);
      expect(validateNoteMessage('aaaaaaaaaaa thank you very much for this PR!').ok).toBe(false);
      expect(
        validateNoteMessage(
          'Check https://a.example https://b.example https://c.example for more details please'
        ).ok
      ).toBe(false);
      expect(validateNoteMessage('Buy now and earn $500 guaranteed profit today!').ok).toBe(false);
      expect(validateNoteMessage(baseNote.message).ok).toBe(true);
    });
  });

  describe('permissions', () => {
    it('blocks unauthenticated and unverified users from sending notes', () => {
      expect(() => service.submitNote(baseNote, null)).toThrowError(/Not allowed/);
      expect(() => service.submitNote(baseNote, unverifiedCitizen)).toThrowError(/Not allowed/);
    });

    it('blocks self-appreciation notes', () => {
      expect(() =>
        service.submitNote({ ...baseNote, recipientHandle: 'arjun-dev' }, verifiedContributor)
      ).toThrowError(/another contributor/i);
    });

    it('blocks non-maintainers from viewing the moderation queue, moderating notes, or reading audit logs', () => {
      const submitted = service.submitNote(baseNote, verifiedContributor);
      expect(() => service.listModerationQueue(verifiedContributor)).toThrowError(/Not allowed/);
      expect(() => service.moderateNote(submitted.id, 'approve', {}, verifiedContributor)).toThrowError(
        /Not allowed/
      );
      expect(() => service.getAuditLog(verifiedContributor)).toThrowError(/Not allowed/);
      expect(() => service.getAuditLog(null)).toThrowError(/Not allowed/);
    });

    it('allows verified contributors in an explicit verifiedHandles allowlist to send notes', () => {
      const scopedService = createAppreciationService({
        storage: createMemoryStorage(),
        now: () => clock,
        seed: false,
        verifiedHandles: ['new-visitor'],
      });
      const note = scopedService.submitNote(baseNote, unverifiedCitizen);
      expect(note.status).toBe(NOTE_STATUSES.PENDING);
    });
  });

  describe('anti-spam and rate limits', () => {
    it('blocks duplicate notes for the same recipient and contribution', () => {
      service.submitNote(baseNote, verifiedContributor);
      clock += LIMITS.RECIPIENT_COOLDOWN_MS + 1000;
      expect(() => service.submitNote(baseNote, verifiedContributor)).toThrowError(/already sent/i);
    });

    it('enforces cooldown between notes to the same recipient', () => {
      service.submitNote(baseNote, verifiedContributor);
      expect(() =>
        service.submitNote(
          { ...baseNote, contributionRef: '#6562', contributionTitle: 'Second helpful doc update' },
          verifiedContributor
        )
      ).toThrowError(/wait before sending/i);
    });

    it('enforces rolling 24-hour sender rate limit', () => {
      for (let i = 0; i < LIMITS.MAX_NOTES_PER_WINDOW; i += 1) {
        service.submitNote(
          {
            ...baseNote,
            recipientHandle: `contributor-${i}`,
            contributionRef: `#${700 + i}`,
          },
          verifiedContributor
        );
      }
      expect(service.getSenderRateLimitStatus(verifiedContributor).remaining).toBe(0);
      expect(() =>
        service.submitNote(
          {
            ...baseNote,
            recipientHandle: 'contributor-extra',
            contributionRef: '#999',
          },
          verifiedContributor
        )
      ).toThrowError(/Rate limit reached/i);

      clock += LIMITS.RATE_LIMIT_WINDOW_MS + 1000;
      expect(service.getSenderRateLimitStatus(verifiedContributor).remaining).toBe(LIMITS.MAX_NOTES_PER_WINDOW);
    });
  });

  describe('privacy settings', () => {
    it('hides approved notes when the recipient sets their default visibility to private', () => {
      const note = service.submitNote(baseNote, verifiedContributor);
      service.moderateNote(note.id, 'approve', { reason: 'Verified contribution' }, maintainer);
      expect(service.listPublicNotes()).toHaveLength(1);

      service.setDefaultVisibility(VISIBILITY.PRIVATE, recipientUser);
      expect(service.listPublicNotes()).toHaveLength(0);
      expect(service.listPublicNotesForRecipient('priya-docs')).toHaveLength(0);

      // Re-enabling public restores display
      service.setDefaultVisibility(VISIBILITY.PUBLIC, recipientUser);
      expect(service.listPublicNotes()).toHaveLength(1);
    });

    it('supports per-note privacy overrides and blocks other users (including maintainers) from changing them', () => {
      const note = service.submitNote(baseNote, verifiedContributor);
      service.moderateNote(note.id, 'approve', {}, maintainer);

      expect(() => service.setNoteVisibility(note.id, VISIBILITY.PRIVATE, verifiedContributor)).toThrowError(
        /Not allowed/
      );
      expect(() => service.setNoteVisibility(note.id, VISIBILITY.PRIVATE, maintainer)).toThrowError(
        /Not allowed/
      );

      service.setNoteVisibility(note.id, VISIBILITY.PRIVATE, recipientUser);
      expect(service.listPublicNotes()).toHaveLength(0);

      // Maintainer re-approval does not override recipient's private choice
      service.moderateNote(note.id, 'restore', {}, maintainer);
      expect(service.listPublicNotes()).toHaveLength(0);
    });
  });

  describe('moderation queue, reporting, and audit trail', () => {
    it('requires approval before public display, supports hide/restore/reject, and keeps an audit trail', () => {
      const submitted = service.submitNote(baseNote, verifiedContributor);
      expect(service.listPublicNotes()).toHaveLength(0);
      expect(service.listModerationQueue(maintainer).pending).toHaveLength(1);

      service.moderateNote(submitted.id, 'approve', { reason: 'Constructive note' }, maintainer);
      expect(service.listPublicNotes()).toHaveLength(1);
      // Verify no popularity contest fields leak onto public notes
      expect(service.listPublicNotes()[0]).not.toHaveProperty('likes');
      expect(service.listPublicNotes()[0]).not.toHaveProperty('upvotes');

      service.moderateNote(submitted.id, 'hide', { reason: 'Temporary review' }, maintainer);
      expect(service.listPublicNotes()).toHaveLength(0);
      expect(service.listModerationQueue(maintainer).hidden).toHaveLength(1);

      service.moderateNote(submitted.id, 'restore', { reason: 'Verified clean' }, maintainer);
      expect(service.listPublicNotes()).toHaveLength(1);

      const actions = service.getAuditLog(maintainer).map((entry) => entry.action);
      expect(actions).toEqual(['NOTE_RESTORED', 'NOTE_HIDDEN', 'NOTE_APPROVED', 'NOTE_SUBMITTED']);
    });

    it('lets signed-in users report a note once, flags it for moderators, and enforces report limits', () => {
      const note = service.submitNote(baseNote, verifiedContributor);
      service.moderateNote(note.id, 'approve', {}, maintainer);

      service.reportNote(note.id, { reason: 'spam', details: 'Testing report queue' }, unverifiedCitizen);
      expect(() =>
        service.reportNote(note.id, { reason: 'spam' }, unverifiedCitizen)
      ).toThrowError(/already reported/i);

      const queue = service.listModerationQueue(maintainer);
      expect(queue.flagged).toHaveLength(1);
      expect(queue.flagged[0].reports).toHaveLength(1);

      service.moderateNote(note.id, 'dismiss_reports', { reason: 'False alarm' }, maintainer);
      expect(service.listModerationQueue(maintainer).flagged).toHaveLength(0);

      // Enforces rolling 24-hour report rate limit across distinct notes (using distinct senders to stay within send limits)
      const noteIds = [];
      for (let i = 0; i < LIMITS.MAX_REPORTS_PER_WINDOW; i += 1) {
        const sender = { id: `sender-${i}`, username: `sender-${i}`, role: 'admin', verifiedContributor: true };
        const extra = service.submitNote(
          {
            ...baseNote,
            recipientHandle: `target-${i}`,
            contributionRef: `#${800 + i}`,
          },
          sender
        );
        service.moderateNote(extra.id, 'approve', {}, maintainer);
        noteIds.push(extra.id);
      }
      const reporter = { id: 'reporter-limit-test', username: 'watcher', role: 'citizen' };
      for (let i = 0; i < LIMITS.MAX_REPORTS_PER_WINDOW; i += 1) {
        service.reportNote(noteIds[i], { reason: 'spam' }, reporter);
      }
      expect(() => service.reportNote(note.id, { reason: 'spam' }, reporter)).toThrowError(
        /Report rate limit reached/i
      );
    });

    it('returns approved notes chronologically without popularity ranking', () => {
      const n1 = service.submitNote(
        { ...baseNote, recipientHandle: 'first-person', contributionRef: '#101' },
        verifiedContributor
      );
      clock += 5000;
      const n2 = service.submitNote(
        { ...baseNote, recipientHandle: 'second-person', contributionRef: '#102' },
        verifiedContributor
      );
      service.moderateNote(n1.id, 'approve', {}, maintainer);
      service.moderateNote(n2.id, 'approve', {}, maintainer);

      const publicNotes = service.listPublicNotes();
      expect(publicNotes.map((n) => n.id)).toEqual([n2.id, n1.id]);
    });
  });
});
