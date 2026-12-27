import { describe, it, expect } from 'vitest';
import { CURATED_IMPACT_STORIES } from '../data/contributorImpactStories';
import {
  CONTRIBUTION_ROLES,
  CORRECTION_REQUESTS_STORAGE_KEY,
  IMPACT_STORY_TEMPLATE,
  REPO_BASE_URL,
  buildCorrectionIssueUrl,
  buildStoryTemplateMarkdown,
  detectQuantitativeClaims,
  detectUnsupportedImpactClaims,
  filterImpactStories,
  isValidVerifiableUrl,
  loadCorrectionRequests,
  removeCorrectionRequest,
  saveCorrectionRequest,
  summarizeAttributionByRole,
  validateCorrectionRequest,
  validateImpactStory,
} from './contributorImpactStoriesService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeValidStory(overrides = {}) {
  return {
    id: 'story-test-1',
    title: 'Accessible Form Validation Summary',
    serviceArea: 'Grievance Filing Flow',
    civicDomain: 'accessibility',
    userNeed: 'Keyboard and screen-reader users need clear summaries when form inputs fail validation.',
    whatChanged: 'Added an ARIA alert summary linked to invalid form fields.',
    whoMayBenefit: 'People navigating forms using assistive technology.',
    potentialBenefits: ['May reduce confusion when fixing invalid submissions.'],
    measuredOutcomes: [],
    limitations: 'No external usability study has been run on this change yet.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary: 'Verified from merged PR and unit tests; real-world impact is unmeasured.',
    projectWork: {
      prNumber: 9001,
      prUrl: `${REPO_BASE_URL}/pull/9001`,
      commitSha: 'abc1234',
      commitUrl: `${REPO_BASE_URL}/commit/abc1234`,
      mergedAt: '2026-12-20',
      filesChanged: 3,
    },
    contributionTypes: ['author', 'reviewer', 'tester', 'designer', 'documentation'],
    attributions: [
      { name: 'Asha', handle: 'asha-dev', role: 'author', profileUrl: 'https://github.com/asha-dev' },
      { name: 'Rohan', handle: 'rohan-rev', role: 'reviewer', profileUrl: 'https://github.com/rohan-rev' },
      { name: 'Meera', handle: 'meera-qa', role: 'tester', profileUrl: 'https://github.com/meera-qa' },
      { name: 'Kabir', handle: 'kabir-ux', role: 'designer', profileUrl: 'https://github.com/kabir-ux' },
      { name: 'Neha', handle: 'neha-docs', role: 'documentation', profileUrl: 'https://github.com/neha-docs' },
    ],
    ...overrides,
  };
}

describe('contributorImpactStoriesService (#6563)', () => {
  it('validates all curated stories with zero errors and no unverified outcomes', () => {
    expect(CURATED_IMPACT_STORIES.length).toBeGreaterThanOrEqual(6);

    for (const story of CURATED_IMPACT_STORIES) {
      const result = validateImpactStory(story);
      expect(result.valid, `${story.id}: ${result.errors.join(' | ')}`).toBe(true);
      expect(result.errors).toEqual([]);
      expect(result.hasVerifiableWorkLink).toBe(true);
      expect(story.measuredOutcomes).toEqual([]);
      expect(result.hasMeasuredOutcomes).toBe(false);
    }
  });

  it('rejects missing, non-repo, or unsafe project work links', () => {
    const missingLinks = validateImpactStory(
      makeValidStory({ projectWork: { prUrl: '', commitUrl: '' } })
    );
    expect(missingLinks.valid).toBe(false);
    expect(missingLinks.hasVerifiableWorkLink).toBe(false);
    expect(missingLinks.errors.join(' ')).toContain('verifiable project work');

    const foreignRepo = validateImpactStory(
      makeValidStory({
        projectWork: { prUrl: 'https://example.com/pull/9001', commitUrl: '' },
      })
    );
    expect(foreignRepo.valid).toBe(false);

    expect(isValidVerifiableUrl('javascript:alert(1)')).toBe(false);
    expect(isValidVerifiableUrl('data:text/html,<h1>x</h1>')).toBe(false);
    expect(isValidVerifiableUrl(`${REPO_BASE_URL}/pull/6251`, { requireRepoLink: true })).toBe(true);
    expect(isValidVerifiableUrl('https://github.com/other/repo/pull/1', { requireRepoLink: true })).toBe(false);
  });

  it('requires evidence for quantitative claims and blocks them in unmeasured narratives', () => {
    expect(detectQuantitativeClaims('Helped 5,000 citizens complete forms 40% faster').length).toBeGreaterThanOrEqual(2);

    const unbackedNarrative = validateImpactStory(
      makeValidStory({
        potentialBenefits: ['Reduced form errors by 35% for 2,000 citizens.'],
      })
    );
    expect(unbackedNarrative.valid).toBe(false);
    expect(unbackedNarrative.errors.join(' ')).toContain('quantitative claim');

    const unbackedOutcome = validateImpactStory(
      makeValidStory({
        measuredOutcomes: [
          {
            statement: 'Helped 1,200 applicants submit requests successfully.',
            evidenceUrl: '',
            evidenceType: 'service-analytics',
            sourceLabel: 'Report',
            verifiedAt: '',
          },
        ],
      })
    );
    expect(unbackedOutcome.valid).toBe(false);
    expect(unbackedOutcome.errors.join(' ')).toContain('evidenceUrl');
    expect(unbackedOutcome.errors.join(' ')).toContain('verifiedAt');

    const backedOutcome = validateImpactStory(
      makeValidStory({
        measuredOutcomes: [
          {
            statement: 'Completed 18 usability sessions with 90% task completion.',
            evidenceUrl: 'https://example.org/civic-usability-study-2026',
            evidenceType: 'user-research',
            sourceLabel: 'Independent Accessibility Study 2026',
            verifiedAt: '2026-12-15',
          },
        ],
      })
    );
    expect(backedOutcome.valid).toBe(true);
    expect(backedOutcome.hasMeasuredOutcomes).toBe(true);
  });

  it('blocks unsupported citizen impact, service adoption, and government endorsement claims', () => {
    expect(detectUnsupportedImpactClaims('This tool is government-endorsed and widely adopted.').length).toBe(2);

    const badEndorsement = validateImpactStory(
      makeValidStory({
        whatChanged: 'Added a government-endorsed portal tracker with guaranteed approval.',
      })
    );
    expect(badEndorsement.valid).toBe(false);
    expect(badEndorsement.errors.join(' ')).toContain('government endorsement');
    expect(badEndorsement.errors.join(' ')).toContain('unverified citizen impact');

    const wrongEvidenceType = validateImpactStory(
      makeValidStory({
        measuredOutcomes: [
          {
            statement: 'Officially endorsed by the Ministry of Health.',
            evidenceUrl: `${REPO_BASE_URL}/pull/9001`,
            evidenceType: 'git-merge-and-diff',
            sourceLabel: 'PR merge diff',
            verifiedAt: '2026-12-20',
          },
        ],
      })
    );
    expect(wrongEvidenceType.valid).toBe(false);
    expect(wrongEvidenceType.errors.join(' ')).toContain('official-record');

    const validOfficialRecord = validateImpactStory(
      makeValidStory({
        measuredOutcomes: [
          {
            statement: 'Officially endorsed by the Ministry of Health.',
            evidenceUrl: 'https://mohfw.gov.in/sample-notice',
            evidenceType: 'official-record',
            sourceLabel: 'Public Notice PDF',
            verifiedAt: '2026-12-20',
          },
        ],
      })
    );
    expect(validOfficialRecord.valid).toBe(true);
  });

  it('supports transparent multi-contributor attribution across all five roles', () => {
    expect(CONTRIBUTION_ROLES.map((r) => r.id)).toEqual([
      'author',
      'reviewer',
      'tester',
      'designer',
      'documentation',
    ]);

    const fullStory = makeValidStory();
    const fullSummary = summarizeAttributionByRole(fullStory);
    expect(fullSummary.uniqueNames).toBe(5);
    expect(fullSummary.recordedRoles).toHaveLength(5);
    expect(fullSummary.unrecordedRoles).toEqual([]);

    const partialStory = makeValidStory({
      attributions: [{ name: 'Asha', handle: 'asha-dev', role: 'author' }],
    });
    const partialSummary = summarizeAttributionByRole(partialStory);
    expect(partialSummary.recordedRoles).toEqual(['author']);
    expect(partialSummary.unrecordedRoles).toEqual([
      'reviewer',
      'tester',
      'designer',
      'documentation',
    ]);

    const invalidRole = validateImpactStory(
      makeValidStory({
        attributions: [{ name: 'X', role: 'wizard' }],
      })
    );
    expect(invalidRole.valid).toBe(false);
    expect(invalidRole.errors.join(' ')).toContain('unsupported role');
  });

  it('filters stories by civic domain, contribution type, and text query', () => {
    const byDomain = filterImpactStories(CURATED_IMPACT_STORIES, { domain: 'food-safety' });
    expect(byDomain.map((s) => s.id)).toEqual(['story-pr-6251']);

    const byType = filterImpactStories(CURATED_IMPACT_STORIES, { contributionType: 'documentation' });
    expect(byType.length).toBeGreaterThanOrEqual(3);
    expect(byType.some((s) => s.id === 'story-pr-1609')).toBe(true);

    const byQuery = filterImpactStories(CURATED_IMPACT_STORIES, { query: 'hospital' });
    expect(byQuery.map((s) => s.id)).toEqual(['story-pr-6180']);

    const noMatch = filterImpactStories(CURATED_IMPACT_STORIES, { domain: 'education', query: 'radio' });
    expect(noMatch).toEqual([]);
  });

  it('validates, saves, removes, and links correction & attribution update requests', () => {
    const storage = createMemoryStorage();

    const invalidAttrReq = validateCorrectionRequest({
      storyId: 'story-pr-6251',
      requestType: 'attribution-update',
      requestedRole: 'designer',
      summary: 'I created the layout wireframe for this page.',
      evidenceUrl: '',
    });
    expect(invalidAttrReq.valid).toBe(false);
    expect(invalidAttrReq.errors.join(' ')).toContain('verifiable link');

    const unsafeUrlReq = validateCorrectionRequest({
      storyId: 'story-pr-6251',
      requestType: 'evidence-update',
      summary: 'Adding evidence link from a test report.',
      evidenceUrl: 'javascript:void(0)',
    });
    expect(unsafeUrlReq.valid).toBe(false);

    const saved = saveCorrectionRequest(
      {
        storyId: 'story-pr-6251',
        storyTitle: 'Street Food Hygiene Directory',
        requestType: 'attribution-update',
        requestedRole: 'designer',
        contributorHandle: '@design-helper',
        evidenceUrl: `${REPO_BASE_URL}/issues/6121`,
        summary: 'Please add design credit for the directory card wireframes reviewed in issue #6121.',
      },
      storage
    );
    expect(saved.saved).toBe(true);
    expect(saved.record.contributorHandle).toBe('design-helper');
    expect(saved.record.status).toBe('pending-maintainer-review');

    const reloaded = loadCorrectionRequests(storage);
    expect(reloaded).toHaveLength(1);
    expect(JSON.parse(storage.getItem(CORRECTION_REQUESTS_STORAGE_KEY))).toHaveLength(1);

    const issueUrl = buildCorrectionIssueUrl(saved.record, CURATED_IMPACT_STORIES[0]);
    expect(issueUrl).toContain(`${REPO_BASE_URL}/issues/new?`);
    expect(issueUrl).toContain('Attribution+Update');
    expect(issueUrl).toContain('design-helper');

    const afterRemove = removeCorrectionRequest(saved.record.id, storage);
    expect(afterRemove).toEqual([]);
  });

  it('generates copyable Markdown from the impact-story template', () => {
    const md = buildStoryTemplateMarkdown(IMPACT_STORY_TEMPLATE);
    expect(md).toContain('### User Need');
    expect(md).toContain('### What Changed');
    expect(md).toContain('### Who May Benefit & Potential Benefits (Unmeasured)');
    expect(md).toContain('### Measured Outcomes (Evidence Required)');
    expect(md).toContain('### Remaining Limitations');
    expect(md).toContain('### Multi-Contributor Attribution');
  });
});
