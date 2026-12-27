import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import CommunityAppreciationWall, {
  TABS,
  handleRovingKeyDown,
} from './CommunityAppreciationWall';
import AppreciationProfileSection from './AppreciationProfileSection';
import {
  LIMITS,
  REPO_URL,
  VISIBILITY,
  createAppreciationService,
} from '../../services/communityAppreciationService';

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
  username: 'maya-admin',
  fullName: 'Maya Admin',
  role: 'admin',
  verifiedContributor: true,
};

const contributor = {
  id: 'contrib-1',
  username: 'arjun-dev',
  fullName: 'Arjun Dev',
  role: 'citizen',
  verifiedContributor: true,
};

const recipient = {
  id: 'recip-1',
  username: 'priya-docs',
  fullName: 'Priya Docs',
  role: 'citizen',
  verifiedContributor: true,
};

const unverified = {
  id: 'guest-1',
  username: 'reader-one',
  fullName: 'Reader One',
  role: 'citizen',
  verifiedContributor: false,
};

function setupService() {
  let clock = Date.parse('2026-12-27T12:00:00.000Z');
  const service = createAppreciationService({
    storage: createMemoryStorage(),
    now: () => clock,
    seed: false,
  });

  const approvedPublic = service.submitNote(
    {
      recipientHandle: 'priya-docs',
      recipientName: 'Priya Docs',
      category: 'documentation',
      contributionTitle: 'Clarified contributor verification guide',
      contributionRef: `${REPO_URL}/pull/6561`,
      message: 'Thank you for turning the verification checklist into clear, calm plain language.',
    },
    contributor
  );
  service.moderateNote(approvedPublic.id, 'approve', { reason: 'Verified' }, maintainer);

  clock += 5000;
  const approvedPrivate = service.submitNote(
    {
      recipientHandle: 'private-dev',
      recipientName: 'Private Dev',
      category: 'testing',
      contributionTitle: 'Added regression tests for search filters',
      contributionRef: '#420',
      message: 'Your thorough edge-case tests caught a subtle empty-state bug before release.',
    },
    maintainer
  );
  service.moderateNote(approvedPrivate.id, 'approve', { reason: 'Verified' }, maintainer);
  service.setNoteVisibility(
    approvedPrivate.id,
    VISIBILITY.PRIVATE,
    { id: 'priv-1', username: 'private-dev', role: 'citizen' }
  );

  clock += 5000;
  const pendingNote = service.submitNote(
    {
      recipientHandle: 'meera-a11y',
      recipientName: 'Meera A11y',
      category: 'accessibility',
      contributionTitle: 'Fixed modal focus return on Escape',
      contributionRef: '#512',
      message: 'Really appreciate the careful keyboard audit on the reporting dialog flow.',
    },
    contributor
  );

  service.reportNote(approvedPublic.id, { reason: 'spam', details: 'Check link' }, unverified);

  return { service, approvedPublic, approvedPrivate, pendingNote };
}

describe('CommunityAppreciationWall (#6561)', () => {
  it('renders only approved public notes, hiding pending and recipient-private notes', () => {
    const { service } = setupService();
    const html = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={unverified} />
    );

    expect(html).toContain('COMMUNITY APPRECIATION WALL');
    expect(html).toContain('Contributor Thank-You Notes');
    expect(html).toContain('Priya Docs');
    expect(html).toContain('PR #6561');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-live="polite"');

    // Private and pending notes MUST NOT appear publicly
    expect(html).not.toContain('Private Dev');
    expect(html).not.toContain('Meera A11y');

    // All 7 structured categories rendered
    for (const label of [
      'Mentorship',
      'Documentation',
      'Accessibility',
      'Testing',
      'Civic Research',
      'Design',
      'Problem Solving',
    ]) {
      expect(html).toContain(label);
    }

    // No popularity contest features
    expect(html).not.toMatch(/\b(Leaderboard|Upvotes|Most Liked)\b/i);
  });

  it('renders accessible loading, error (with retry), and empty states', () => {
    const emptyService = createAppreciationService({ storage: createMemoryStorage(), seed: false });

    const loadingHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={emptyService} actor={null} loading />
    );
    expect(loadingHtml).toContain('Loading appreciation notes');
    expect(loadingHtml).toContain('role="status"');

    const errorHtml = renderToStaticMarkup(
      <CommunityAppreciationWall
        service={emptyService}
        actor={null}
        error="Network timeout"
        onRetry={() => {}}
      />
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Network timeout');
    expect(errorHtml).toContain('Try again');

    const emptyHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={emptyService} actor={null} />
    );
    expect(emptyHtml).toContain('No public thank-you notes yet');
  });

  it('gates the Send tab to verified contributors and maintainers with rate-limit notice', () => {
    const { service } = setupService();

    const blockedHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={unverified} initialTab="send" />
    );
    expect(blockedHtml).toContain('Verified contributors and maintainers can send notes');
    expect(blockedHtml).not.toContain('id="caw-recipient-handle"');

    const allowedHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={contributor} initialTab="send" />
    );
    expect(allowedHtml).toContain(`of ${LIMITS.MAX_NOTES_PER_WINDOW}`);
    expect(allowedHtml).toContain('id="caw-recipient-handle"');
    expect(allowedHtml).toContain('id="caw-contribution-ref"');
    expect(allowedHtml).toContain('Submit for Review');
  });

  it('shows recipient visibility controls on My Privacy tab and Profile section', () => {
    const { service } = setupService();

    const signedOutHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={null} initialTab="privacy" />
    );
    expect(signedOutHtml).toContain('Sign in to manage note visibility');

    const privacyHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={recipient} initialTab="privacy" />
    );
    expect(privacyHtml).toContain('Default Profile Visibility (@priya-docs)');
    expect(privacyHtml).toContain('Public on wall &amp; profile');
    expect(privacyHtml).toContain('Private (only you, sender &amp; moderators)');
    expect(privacyHtml).toContain('Make Private');

    const profileHtml = renderToStaticMarkup(
      <MemoryRouter>
        <AppreciationProfileSection user={recipient} service={service} />
      </MemoryRouter>
    );
    expect(profileHtml).toContain('Community Appreciation Privacy');
    expect(profileHtml).toContain('@priya-docs');
    expect(profileHtml).toContain('Profile appreciation note visibility');
  });

  it('restricts the Moderation tab to maintainers and displays pending, flagged, and audit log', () => {
    const { service } = setupService();

    const deniedHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={contributor} initialTab="moderation" />
    );
    expect(deniedHtml).toContain('Maintainer access required');
    expect(deniedHtml).not.toContain('Audit History');

    const modHtml = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={maintainer} initialTab="moderation" />
    );
    expect(modHtml).toContain('Pending Review (1)');
    expect(modHtml).toContain('Reported / Flagged Notes (1)');
    expect(modHtml).toContain('Approve');
    expect(modHtml).toContain('Hide Note');
    expect(modHtml).toContain('Dismiss Reports');
    expect(modHtml).toContain('Audit History');
    expect(modHtml).toContain('NOTE_REPORTED');
  });

  it('provides an optional celebration toggle button', () => {
    const { service } = setupService();
    const html = renderToStaticMarkup(
      <CommunityAppreciationWall service={service} actor={unverified} />
    );
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('Celebration: Off');
  });

  it('handles roving keyboard navigation with Arrow, Home, End, and wrap-around', () => {
    const focusSpies = TABS.map(() => vi.fn());
    const buttons = focusSpies.map((focus) => ({ focus }));
    const makeEvent = (key) => ({
      key,
      preventDefault: vi.fn(),
      currentTarget: { parentElement: { querySelectorAll: () => buttons } },
    });

    const onSelect = vi.fn();

    const rightEv = makeEvent('ArrowRight');
    handleRovingKeyDown(rightEv, TABS, 'wall', onSelect);
    expect(rightEv.preventDefault).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith('send');
    expect(focusSpies[1]).toHaveBeenCalledTimes(1);

    const wrapLeftEv = makeEvent('ArrowLeft');
    handleRovingKeyDown(wrapLeftEv, TABS, 'wall', onSelect);
    expect(onSelect).toHaveBeenLastCalledWith('moderation');
    expect(focusSpies[3]).toHaveBeenCalledTimes(1);

    const endEv = makeEvent('End');
    handleRovingKeyDown(endEv, TABS, 'wall', onSelect);
    expect(onSelect).toHaveBeenLastCalledWith('moderation');

    const homeEv = makeEvent('Home');
    handleRovingKeyDown(homeEv, TABS, 'moderation', onSelect);
    expect(onSelect).toHaveBeenLastCalledWith('wall');
    expect(focusSpies[0]).toHaveBeenCalledTimes(1);

    // Unrelated keys do not intercept default behavior
    const enterEv = makeEvent('Enter');
    handleRovingKeyDown(enterEv, TABS, 'wall', onSelect);
    expect(enterEv.preventDefault).not.toHaveBeenCalled();
  });
});
