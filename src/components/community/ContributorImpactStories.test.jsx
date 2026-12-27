import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ContributorImpactStories from './ContributorImpactStories';
import { REPO_BASE_URL } from '../../services/contributorImpactStoriesService';

describe('ContributorImpactStories Component (#6563)', () => {
  it('renders accessible showcase markup with evidence labels and verifiable work links', () => {
    const html = renderToStaticMarkup(<ContributorImpactStories />);

    expect(html).toContain('Contributor Impact Stories &amp; Civic Outcomes Showcase');
    expect(html).toContain('Evidence policy:');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('role="list"');
    expect(html).toContain('role="listitem"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Potential Benefits (Unmeasured)');
    expect(html).toContain('Measured Outcomes (Evidence Required)');
    expect(html).toContain('No measured citizen outcome recorded yet.');
    expect(html).toContain('Remaining Limitations');
    expect(html).toContain('Street Food Hygiene Directory');
    expect(html).toContain(`href="${REPO_BASE_URL}/pull/6251"`);
    expect(html).toContain(`href="${REPO_BASE_URL}/commit/c4f4c09ad"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Suggest correction or attribution update');
  });

  it('displays explicit alerts when a story is missing verifiable links or has unbacked claims', () => {
    const brokenStory = {
      id: 'story-missing-link',
      title: 'Broken Sample Story',
      serviceArea: 'Health Guidance',
      civicDomain: 'health',
      userNeed: 'Clear hospital instructions.',
      whatChanged: 'Added a government-endorsed guide serving 500 citizens.',
      whoMayBenefit: 'Visitors.',
      potentialBenefits: ['Clearer layout.'],
      measuredOutcomes: [],
      limitations: 'Missing PR link.',
      evidenceBasis: 'git-merge-and-diff',
      evidenceSummary: 'Incomplete story fixture for testing warnings.',
      projectWork: { prUrl: '', commitUrl: '' },
      contributionTypes: ['author'],
      attributions: [{ name: 'Alex', handle: 'alex', role: 'author' }],
    };

    const html = renderToStaticMarkup(<ContributorImpactStories stories={[brokenStory]} />);

    expect(html).toContain('role="alert"');
    expect(html).toContain('Missing verifiable project link');
    expect(html).toContain('government endorsement');
    expect(html).toContain('quantitative claim');
  });

  it('renders transparent multi-contributor attribution across all five roles', () => {
    const multiRoleStory = {
      id: 'story-multi-role',
      title: 'Multi Role Story',
      serviceArea: 'Education',
      civicDomain: 'education',
      userNeed: 'Clear scholarship checklist.',
      whatChanged: 'Added checklist steps.',
      whoMayBenefit: 'Students preparing documents.',
      potentialBenefits: ['Easier document review before applying.'],
      measuredOutcomes: [],
      limitations: 'Unmeasured.',
      evidenceBasis: 'git-merge-and-diff',
      evidenceSummary: 'Merged PR record.',
      projectWork: {
        prNumber: 7777,
        prUrl: `${REPO_BASE_URL}/pull/7777`,
        commitSha: '1234abc',
        commitUrl: `${REPO_BASE_URL}/commit/1234abc`,
        mergedAt: '2026-12-20',
      },
      contributionTypes: ['author', 'reviewer', 'tester', 'designer', 'documentation'],
      attributions: [
        { name: 'Asha', handle: 'asha', role: 'author', profileUrl: 'https://github.com/asha' },
        { name: 'Rohan', handle: 'rohan', role: 'reviewer', profileUrl: 'https://github.com/rohan' },
        { name: 'Meera', handle: 'meera', role: 'tester', profileUrl: 'https://github.com/meera' },
        { name: 'Kabir', handle: 'kabir', role: 'designer', profileUrl: 'https://github.com/kabir' },
        { name: 'Neha', handle: 'neha', role: 'documentation', profileUrl: 'https://github.com/neha' },
      ],
    };

    const html = renderToStaticMarkup(<ContributorImpactStories stories={[multiRoleStory]} />);

    expect(html).toContain('Multi-Contributor Attribution (5 people recorded)');
    expect(html).toContain('href="https://github.com/asha"');
    expect(html).toContain('href="https://github.com/rohan"');
    expect(html).toContain('href="https://github.com/meera"');
    expect(html).toContain('href="https://github.com/kabir"');
    expect(html).toContain('href="https://github.com/neha"');
  });

  it('shows unrecorded role placeholders when only partial attribution exists', () => {
    const partialStory = {
      id: 'story-partial',
      title: 'Partial Attribution Story',
      serviceArea: 'Food Safety',
      civicDomain: 'food-safety',
      userNeed: 'Clear vendor guidance.',
      whatChanged: 'Updated wording.',
      whoMayBenefit: 'Vendors reading instructions.',
      potentialBenefits: ['Clearer terminology.'],
      measuredOutcomes: [],
      limitations: 'No external study.',
      evidenceBasis: 'git-merge-and-diff',
      evidenceSummary: 'Verified from PR commit.',
      projectWork: {
        prNumber: 7778,
        prUrl: `${REPO_BASE_URL}/pull/7778`,
        commitSha: '9999xyz',
        commitUrl: `${REPO_BASE_URL}/commit/9999xyz`,
      },
      contributionTypes: ['author'],
      attributions: [{ name: 'Asha', handle: 'asha', role: 'author' }],
    };

    const html = renderToStaticMarkup(<ContributorImpactStories stories={[partialStory]} />);
    expect(html).toContain('Not recorded — request attribution update');
  });

  it('distinguishes evidence-backed measured outcomes from potential benefits', () => {
    const measuredStory = {
      id: 'story-measured',
      title: 'Measured Outcome Story',
      serviceArea: 'Accessibility',
      civicDomain: 'accessibility',
      userNeed: 'Accessible keyboard navigation.',
      whatChanged: 'Updated focus outlines and ARIA landmarks.',
      whoMayBenefit: 'Keyboard and screen-reader users.',
      potentialBenefits: ['Clearer focus visibility across cards.'],
      measuredOutcomes: [
        {
          statement: 'Completed 12 assistive-tech review checks with 100% pass rate.',
          evidenceUrl: 'https://example.org/a11y-audit-2026',
          evidenceType: 'user-research',
          sourceLabel: 'A11y Audit Report 2026',
          verifiedAt: '2026-12-18',
        },
      ],
      limitations: 'Limited to desktop screen-reader audit scope.',
      evidenceBasis: 'user-research',
      evidenceSummary: 'Backed by linked 2026 accessibility audit report.',
      projectWork: {
        prNumber: 8888,
        prUrl: `${REPO_BASE_URL}/pull/8888`,
        commitSha: '5555fed',
        commitUrl: `${REPO_BASE_URL}/commit/5555fed`,
      },
      contributionTypes: ['author', 'tester'],
      attributions: [
        { name: 'Asha', handle: 'asha', role: 'author' },
        { name: 'Meera', handle: 'meera', role: 'tester' },
      ],
    };

    const html = renderToStaticMarkup(<ContributorImpactStories stories={[measuredStory]} />);

    expect(html).toContain('Measured Outcome Backed');
    expect(html).toContain('A11y Audit Report 2026');
    expect(html).toContain('href="https://example.org/a11y-audit-2026"');
    expect(html).toContain('verified 2026-12-18');
  });

  it('renders queued correction and attribution update drafts with GitHub issue links', () => {
    const html = renderToStaticMarkup(
      <ContributorImpactStories
        initialRequests={[
          {
            id: 'req-1',
            storyId: 'story-pr-6251',
            storyTitle: 'Street Food Hygiene Directory',
            requestType: 'attribution-update',
            requestedRole: 'designer',
            contributorHandle: 'ux-helper',
            summary: 'Add design credit for card layout review.',
            evidenceUrl: `${REPO_BASE_URL}/pull/6251`,
            status: 'pending-maintainer-review',
            createdAt: '2026-12-27T00:00:00.000Z',
          },
        ]}
      />
    );

    expect(html).toContain('Queued Local Drafts (1)');
    expect(html).toContain('Role: Designer / UX');
    expect(html).toContain('Status: Pending maintainer review');
    expect(html).toContain('Open GitHub Issue');
    expect(html).toContain(`${REPO_BASE_URL}/issues/new?`);
    expect(html).toContain('Withdraw');
  });

  it('renders empty state cleanly when no stories are provided', () => {
    const html = renderToStaticMarkup(<ContributorImpactStories stories={[]} />);

    expect(html).toContain('No matching impact stories found');
    expect(html).toContain('Reset all filters');
  });
});
