import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ContributorRecognitionNomination from './ContributorRecognitionNomination.jsx';
import {
  NOMINATION_STATUS,
  VISIBILITY_PREFERENCES,
  createContributorRecognitionNominationService,
} from '../../services/contributorRecognitionNominationService.js';

const ALICE = { userId: 'u_alice', handle: 'alice-dev', role: 'citizen' };
const BOB = { userId: 'u_bob', handle: 'bob-qa', role: 'citizen' };
const MAINTAINER = { userId: 'u_maint', handle: 'lead-maint', role: 'admin' };

describe('ContributorRecognitionNomination component (#6564)', () => {
  it('renders public appreciation wall with documented criteria, anonymous support, and no popularity votes', () => {
    const service = createContributorRecognitionNominationService();
    service.updateUserPreferences(BOB, { visibility: VISIBILITY_PREFERENCES.PUBLIC });
    const nom = service.submitNomination(ALICE, {
      nomineeHandle: 'bob-qa',
      category: 'MENTORSHIP_ONBOARDING',
      contributionExample: 'Guided a newcomer through setting up Vitest and fixing two failing assertions.',
      explanation: 'Clear, welcoming feedback helped the contributor merge their first PR with confidence.',
    });
    service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
      decision: NOMINATION_STATUS.APPROVED,
      coiConfirmed: true,
      decisionNotes: 'Verified welcoming onboarding feedback thread.',
    });

    // Declined nomination must never appear publicly
    const declined = service.submitNomination(ALICE, {
      nomineeHandle: 'quiet-user',
      category: 'COMMUNITY_SUPPORT',
      contributionExample: 'Helped answer a quick installation question in community discussion.',
      explanation: 'Wanted to express appreciation for helpful troubleshooting notes.',
    });
    service.reviewNomination(MAINTAINER, declined.nomination.nominationId, {
      decision: NOMINATION_STATUS.DECLINED,
      coiConfirmed: true,
      decisionNotes: 'Keeping private until a more concrete example is shared.',
    });

    // Anonymous-public nomination must omit handle
    const anonRecipient = { userId: 'u_anon_ok', handle: 'shy-contrib', role: 'citizen' };
    service.updateUserPreferences(anonRecipient, {
      visibility: VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC,
    });
    const anonNom = service.submitNomination(ALICE, {
      nomineeHandle: 'shy-contrib',
      category: 'ACCESSIBILITY_CARE',
      contributionExample: 'Improved screen-reader live announcements across community filters.',
      explanation: 'Reduced friction for assistive technology users browsing contributor guides.',
    });
    service.reviewNomination(MAINTAINER, anonNom.nomination.nominationId, {
      decision: NOMINATION_STATUS.APPROVED,
      coiConfirmed: true,
      decisionNotes: 'Verified ARIA live region improvements.',
    });

    const html = renderToStaticMarkup(<ContributorRecognitionNomination service={service} />);

    expect(html).toContain('@bob-qa');
    expect(html).toContain('Community Contributor (Anonymous)');
    expect(html).not.toContain('@shy-contrib');
    expect(html).not.toContain('@quiet-user');
    expect(html).toContain('Recognition categories &amp; review criteria');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).not.toContain('leaderboard');
    expect(html).not.toContain('upvote');
  });

  it('renders nomination form with quota and accessible field labels for signed-in members', () => {
    const service = createContributorRecognitionNominationService();
    const html = renderToStaticMarkup(
      <ContributorRecognitionNomination
        service={service}
        currentUser={ALICE}
        initialTab="nominate"
      />
    );

    expect(html).toContain('Remaining nominations this period:');
    expect(html).toContain('5 of 5');
    expect(html).toContain('id="crn-nominee"');
    expect(html).toContain('id="crn-category"');
    expect(html).toContain('id="crn-example"');
    expect(html).toContain('id="crn-explanation"');
    expect(html).toContain('id="crn-evidence"');
    expect(html).toContain('Submit nomination for private review');
  });

  it('renders recipient privacy, notification preferences, and confidential reporting controls', () => {
    const service = createContributorRecognitionNominationService();
    const nom = service.submitNomination(ALICE, {
      nomineeHandle: 'bob-qa',
      category: 'DOCUMENTATION_CLARITY',
      contributionExample: 'Rewrote local setup troubleshooting notes in README.md and CONTRIBUTING.md.',
      explanation: 'Saved newcomers hours of confusion during onboarding and local testing.',
    });
    service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
      decision: NOMINATION_STATUS.APPROVED,
      coiConfirmed: true,
      decisionNotes: 'Verified README troubleshooting improvements.',
    });

    const html = renderToStaticMarkup(
      <ContributorRecognitionNomination
        service={service}
        currentUser={BOB}
        initialTab="privacy"
      />
    );

    expect(html).toContain('Publication &amp; nomination privacy');
    expect(html).toContain('Respectful notification preferences');
    expect(html).toContain('Allow peers to submit nominations for me');
    expect(html).toContain('Group notifications into a calm digest');
    expect(html).toContain('Private (not published)');
    expect(html).toContain('Confidential concern report');
  });

  it('renders maintainer review queue with COI guidance, decision controls, and audit trail', () => {
    const service = createContributorRecognitionNominationService();
    const nom = service.submitNomination(ALICE, {
      nomineeHandle: 'bob-qa',
      category: 'QUIET_INFRASTRUCTURE',
      contributionExample: 'Stabilized flaky Vitest mocks across three community unit test suites.',
      explanation: 'Kept CI green and saved reviewers repeated reruns all week.',
    });

    const html = renderToStaticMarkup(
      <ContributorRecognitionNomination
        service={service}
        currentUser={MAINTAINER}
        initialTab="review"
      />
    );

    expect(html).toContain('Conflict-of-interest guidance');
    expect(html).toContain('I confirm I have no conflict of interest for this nomination');
    expect(html).toContain(nom.nomination.nominationId);
    expect(html).toContain('Approve');
    expect(html).toContain('Request more info');
    expect(html).toContain('Decline privately');
    expect(html).toContain('Recuse (COI)');
    expect(html).toContain('Audit trail');
    expect(html).toContain('NOMINATION_SUBMITTED');
  });
});
