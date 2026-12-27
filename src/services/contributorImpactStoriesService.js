/**
 * Contributor Impact Stories & Civic Outcomes Service (#6563)
 *
 * Pure helpers for:
 * - Impact-story schema, template, and metadata enums
 * - Verifiable link checks (blocks unsafe schemes and enforces repo URLs)
 * - Separating potential benefits from evidence-backed measured outcomes
 * - Requiring evidence for quantitative claims and blocking unsupported
 *   citizen-impact, service-adoption, or government-endorsement claims
 * - Fair multi-contributor attribution across authors, reviewers, testers,
 *   designers, and documentation contributors
 * - Filtering stories by civic domain, contribution type, and text query
 * - Contributor correction & attribution update request workflow (local queue
 *   + pre-filled GitHub issue URL)
 */

export const REPO_BASE_URL = 'https://github.com/GoldRay19/Civic-Help-Setu';
export const CORRECTION_REQUESTS_STORAGE_KEY = 'chs_impact_story_correction_requests_v1';

export const CIVIC_DOMAINS = Object.freeze([
  { id: 'all', label: 'All Civic Domains' },
  { id: 'food-safety', label: 'Food Safety' },
  { id: 'social-welfare', label: 'Social Welfare' },
  { id: 'health', label: 'Public Health' },
  { id: 'education', label: 'Education' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'contributor-experience', label: 'Contributor Experience' },
]);

export const CONTRIBUTION_ROLES = Object.freeze([
  { id: 'author', label: 'Author', description: 'Implemented code, data, or primary artifact' },
  { id: 'reviewer', label: 'Reviewer', description: 'Reviewed code, accuracy, or merged the change' },
  { id: 'tester', label: 'Tester / QA', description: 'Wrote tests, verified edge cases, or audited behavior' },
  { id: 'designer', label: 'Designer / UX', description: 'Shaped UI hierarchy, flows, or accessibility design' },
  { id: 'documentation', label: 'Documentation', description: 'Authored guides, plain-language notes, or docs' },
]);

export const CONTRIBUTION_TYPES = Object.freeze([
  { id: 'all', label: 'All Contribution Types' },
  { id: 'author', label: 'Feature & Engineering' },
  { id: 'reviewer', label: 'Code Review & Maintenance' },
  { id: 'tester', label: 'Testing & QA' },
  { id: 'designer', label: 'UI / UX Design' },
  { id: 'documentation', label: 'Documentation & Guides' },
]);

export const EVIDENCE_BASIS_TYPES = Object.freeze([
  {
    id: 'git-merge-and-diff',
    label: 'Repository Merge & Diff',
    description: 'Verified directly from merged pull request and commit diff in Git history. Does not measure real-world citizen outcomes.',
  },
  {
    id: 'automated-tests',
    label: 'Automated Test Suite',
    description: 'Verified by unit or integration tests included in the repository.',
  },
  {
    id: 'user-research',
    label: 'User Study / Feedback',
    description: 'Backed by documented, linkable usability testing or citizen feedback.',
  },
  {
    id: 'service-analytics',
    label: 'Usage Analytics',
    description: 'Backed by published, reproducible aggregate usage data with methodology link.',
  },
  {
    id: 'official-record',
    label: 'Official Government / Partner Record',
    description: 'Backed by an official public notice, MoU, or government portal link.',
  },
]);

export const REQUEST_TYPES = Object.freeze([
  { id: 'correction', label: 'Factual Correction' },
  { id: 'attribution-update', label: 'Attribution Update' },
  { id: 'evidence-update', label: 'Add / Update Evidence' },
  { id: 'claim-review', label: 'Flag Unsupported Claim' },
]);

export const IMPACT_STORY_TEMPLATE = Object.freeze({
  id: 'story-pr-<number>',
  title: '<Concise, factual title of merged change>',
  serviceArea: '<Relevant Civic Help Setu service area or module>',
  civicDomain: '<food-safety | social-welfare | health | education | accessibility | contributor-experience>',
  userNeed: '<Concrete civic or contributor problem this change aims to address>',
  whatChanged: '<Factual summary of what was added or changed in the merged PR>',
  whoMayBenefit: '<Specific group who may benefit, stated carefully as potential>',
  potentialBenefits: [
    '<Unmeasured expected benefit — do not state as a guaranteed or achieved outcome>',
  ],
  measuredOutcomes: [
    // Leave empty [] unless backed by verifiable evidenceUrl + evidenceType + verifiedAt
  ],
  limitations: '<Remaining gaps, unverified assumptions, jurisdictional limits, or follow-up work>',
  evidenceBasis: 'git-merge-and-diff',
  evidenceSummary: '<Brief description of what evidence supports this story and what it does NOT prove>',
  projectWork: {
    prNumber: 0,
    prUrl: `${REPO_BASE_URL}/pull/<number>`,
    commitSha: '<short-sha>',
    commitUrl: `${REPO_BASE_URL}/commit/<short-sha>`,
    mergedAt: 'YYYY-MM-DD',
    filesChanged: 0,
  },
  contributionTypes: ['author'],
  attributions: [
    {
      name: '<Display name or GitHub handle>',
      handle: '<github-handle>',
      role: 'author',
      contributionNote: '<Specific verifiable work performed>',
      profileUrl: 'https://github.com/<github-handle>',
    },
  ],
});

const ROLE_IDS = new Set(CONTRIBUTION_ROLES.map((r) => r.id));
const DOMAIN_IDS = new Set(CIVIC_DOMAINS.filter((d) => d.id !== 'all').map((d) => d.id));
const EVIDENCE_IDS = new Set(EVIDENCE_BASIS_TYPES.map((e) => e.id));
const REQUEST_TYPE_IDS = new Set(REQUEST_TYPES.map((r) => r.id));

const ALLOWED_REPO_HOSTS = new Set(['github.com', 'www.github.com']);

const QUANTITATIVE_PATTERNS = [
  { regex: /\b\d+(?:\.\d+)?\s*%/i, reason: 'percentage claim' },
  {
    regex: /\b\d[\d,]*(?:\.\d+)?\s*\+?\s*(?:citizens|users|people|residents|beneficiaries|families|households|applicants|visitors|students|patients|workers|downloads|views|visits|requests|cases|submissions|districts|states|wards)\b/i,
    reason: 'headcount or usage volume claim',
  },
  {
    regex: /\b\d+(?:\.\d+)?x\s*(?:faster|better|higher|more|increase|improvement|reduction|growth)\b/i,
    reason: 'multiplier impact claim',
  },
  {
    regex: /\b(?:reduced|increased|improved|boosted|cut|saved|lowered|raised)\s+(?:by\s+)?\d+/i,
    reason: 'numeric delta claim',
  },
  {
    regex: /\b(?:doubled|tripled|halved)\b/i,
    reason: 'relative numeric change claim',
  },
];

const UNSUPPORTED_IMPACT_PATTERNS = [
  {
    category: 'government-endorsement',
    regex: /\b(?:government[- ]endorsed|officially\s+endorsed|endorsed\s+by\s+(?:the\s+)?(?:government|ministry|department|municipal)|officially\s+adopted\s+by\s+(?:the\s+)?(?:government|ministry|department|state)|government[- ]approved\s+platform)\b/i,
    label: 'government endorsement',
    requiredEvidence: ['official-record'],
  },
  {
    category: 'service-adoption',
    regex: /\b(?:widely\s+adopted|adopted\s+by\s+citizens|mass\s+adoption|proven\s+adoption|millions\s+of\s+(?:citizens|users)\s+(?:use|rely)|thousands\s+of\s+(?:citizens|users)\s+(?:use|rely))\b/i,
    label: 'service adoption',
    requiredEvidence: ['service-analytics', 'user-research', 'official-record'],
  },
  {
    category: 'citizen-impact',
    regex: /\b(?:guaranteed\s+(?:outcome|impact|approval|benefit)|proven\s+citizen\s+impact|transformed\s+citizens['’]?\s+lives|eliminated\s+(?:corruption|delays|barriers)|solved\s+(?:the\s+)?civic\s+problem)\b/i,
    label: 'unverified citizen impact',
    requiredEvidence: ['user-research', 'service-analytics', 'official-record'],
  },
];

/**
 * Checks whether a URL is a valid safe http/https URL (rejecting javascript:, data:, etc.).
 * When requireRepoHost is true, requires a GitHub link under GoldRay19/Civic-Help-Setu.
 */
export function isValidVerifiableUrl(url, { requireRepoLink = false } = {}) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  if (requireRepoLink) {
    if (!ALLOWED_REPO_HOSTS.has(parsed.hostname.toLowerCase())) {
      return false;
    }
    const normalizedPath = parsed.pathname.toLowerCase();
    if (!normalizedPath.startsWith('/goldray19/civic-help-setu/')) {
      return false;
    }
  }

  return true;
}

/**
 * Detects quantitative impact claims in free text.
 */
export function detectQuantitativeClaims(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  for (const { regex, reason } of QUANTITATIVE_PATTERNS) {
    const match = text.match(regex);
    if (match) {
      findings.push({ match: match[0], reason });
    }
  }
  return findings;
}

/**
 * Detects strong citizen-impact, service-adoption, or government-endorsement claims.
 */
export function detectUnsupportedImpactClaims(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  for (const { category, regex, label, requiredEvidence } of UNSUPPORTED_IMPACT_PATTERNS) {
    const match = text.match(regex);
    if (match) {
      findings.push({
        category,
        label,
        match: match[0],
        requiredEvidence,
      });
    }
  }
  return findings;
}

/**
 * Returns metadata object for a given civic domain id.
 */
export function getDomainMeta(domainId) {
  return CIVIC_DOMAINS.find((d) => d.id === domainId) || { id: domainId || 'unknown', label: domainId || 'Unspecified' };
}

/**
 * Returns metadata object for a given contribution role id.
 */
export function getRoleMeta(roleId) {
  return CONTRIBUTION_ROLES.find((r) => r.id === roleId) || {
    id: roleId || 'contributor',
    label: roleId || 'Contributor',
    description: '',
  };
}

/**
 * Returns metadata object for an evidence basis type.
 */
export function getEvidenceBasisMeta(evidenceId) {
  return EVIDENCE_BASIS_TYPES.find((e) => e.id === evidenceId) || {
    id: evidenceId || 'unspecified',
    label: 'Unverified Basis',
    description: 'Evidence basis has not been specified.',
  };
}

/**
 * Validates an impact story record strictly against issue #6563 requirements.
 */
export function validateImpactStory(story) {
  const errors = [];
  const warnings = [];

  if (!story || typeof story !== 'object') {
    return {
      valid: false,
      errors: ['Story must be a non-null object.'],
      warnings: [],
      hasVerifiableWorkLink: false,
      hasMeasuredOutcomes: false,
      evidenceSummary: 'Missing story data',
    };
  }

  const requiredStrings = [
    ['id', 'Story ID'],
    ['title', 'Title'],
    ['serviceArea', 'Service area'],
    ['userNeed', 'User need'],
    ['whatChanged', 'What changed'],
    ['whoMayBenefit', 'Who may benefit'],
    ['limitations', 'Remaining limitations'],
    ['evidenceSummary', 'Evidence basis summary'],
  ];

  for (const [key, label] of requiredStrings) {
    if (typeof story[key] !== 'string' || !story[key].trim()) {
      errors.push(`${label} (${key}) is required.`);
    }
  }

  if (!DOMAIN_IDS.has(story.civicDomain)) {
    errors.push(`Civic domain "${story.civicDomain || ''}" is not a recognized domain.`);
  }

  if (!EVIDENCE_IDS.has(story.evidenceBasis)) {
    errors.push(`Evidence basis "${story.evidenceBasis || ''}" is not recognized.`);
  }

  // Verifiable project work link checks
  const work = story.projectWork || {};
  const hasValidPrUrl = isValidVerifiableUrl(work.prUrl, { requireRepoLink: true });
  const hasValidCommitUrl = isValidVerifiableUrl(work.commitUrl, { requireRepoLink: true });
  const hasVerifiableWorkLink = hasValidPrUrl || hasValidCommitUrl;

  if (!hasVerifiableWorkLink) {
    errors.push(
      'Every story must link to verifiable project work (a valid GitHub PR or commit URL in GoldRay19/Civic-Help-Setu).'
    );
  }
  if (work.prUrl && !hasValidPrUrl) {
    errors.push('PR URL must be a valid https://github.com/GoldRay19/Civic-Help-Setu/... link.');
  }
  if (work.commitUrl && !hasValidCommitUrl) {
    errors.push('Commit URL must be a valid https://github.com/GoldRay19/Civic-Help-Setu/... link.');
  }

  // Potential benefits (must be clearly separated from measured outcomes)
  const potentialBenefits = Array.isArray(story.potentialBenefits) ? story.potentialBenefits : [];
  if (potentialBenefits.length === 0) {
    warnings.push('Add at least one potential benefit statement describing who may benefit.');
  }

  // Measured outcomes (require evidence for every claim, especially quantitative or strong impact claims)
  const measuredOutcomes = Array.isArray(story.measuredOutcomes) ? story.measuredOutcomes : [];
  for (let i = 0; i < measuredOutcomes.length; i += 1) {
    const outcome = measuredOutcomes[i];
    const prefix = `Measured outcome #${i + 1}`;
    if (!outcome || typeof outcome !== 'object' || typeof outcome.statement !== 'string' || !outcome.statement.trim()) {
      errors.push(`${prefix} must include a non-empty statement.`);
      continue;
    }
    if (!isValidVerifiableUrl(outcome.evidenceUrl)) {
      errors.push(`${prefix} requires a valid verifiable https:// evidenceUrl.`);
    }
    if (!EVIDENCE_IDS.has(outcome.evidenceType)) {
      errors.push(`${prefix} must specify a valid evidenceType.`);
    }
    if (typeof outcome.sourceLabel !== 'string' || !outcome.sourceLabel.trim()) {
      errors.push(`${prefix} must include a sourceLabel identifying the evidence basis.`);
    }
    const quantFindings = detectQuantitativeClaims(outcome.statement);
    if (quantFindings.length > 0 && (!isValidVerifiableUrl(outcome.evidenceUrl) || !outcome.verifiedAt)) {
      errors.push(
        `${prefix} contains quantitative claim ("${quantFindings[0].match}") and requires both evidenceUrl and verifiedAt date.`
      );
    }
    const strongClaims = detectUnsupportedImpactClaims(outcome.statement);
    for (const claim of strongClaims) {
      if (!claim.requiredEvidence.includes(outcome.evidenceType) || !isValidVerifiableUrl(outcome.evidenceUrl)) {
        errors.push(
          `${prefix} asserts ${claim.label} ("${claim.match}") without matching evidence (${claim.requiredEvidence.join(', ')}).`
        );
      }
    }
  }

  // Check narrative & potential benefits for unsupported quantitative or citizen/adoption/endorsement claims
  const unverifiedNarrativeFields = [
    ['whatChanged', story.whatChanged],
    ['whoMayBenefit', story.whoMayBenefit],
    ...potentialBenefits.map((text, idx) => [`potentialBenefits[${idx}]`, text]),
  ];

  for (const [field, value] of unverifiedNarrativeFields) {
    if (typeof value !== 'string') continue;
    const quant = detectQuantitativeClaims(value);
    for (const q of quant) {
      errors.push(
        `Field "${field}" contains unbacked quantitative claim ("${q.match}" — ${q.reason}). Move measured metrics into measuredOutcomes with evidenceUrl and verifiedAt.`
      );
    }
    const impact = detectUnsupportedImpactClaims(value);
    for (const c of impact) {
      errors.push(
        `Field "${field}" makes an unsupported ${c.label} claim ("${c.match}"). Only record this in measuredOutcomes with ${c.requiredEvidence.join(' or ')} evidence.`
      );
    }
  }

  // Multi-contributor attribution validation
  const attributions = Array.isArray(story.attributions) ? story.attributions : [];
  if (attributions.length === 0) {
    errors.push('At least one contributor attribution record is required.');
  } else {
    for (let i = 0; i < attributions.length; i += 1) {
      const attr = attributions[i];
      const prefix = `Attribution #${i + 1}`;
      if (!attr || typeof attr !== 'object') {
        errors.push(`${prefix} must be an object.`);
        continue;
      }
      if (typeof attr.name !== 'string' || !attr.name.trim()) {
        errors.push(`${prefix} requires a name or handle.`);
      }
      if (!ROLE_IDS.has(attr.role)) {
        errors.push(`${prefix} has unsupported role "${attr.role || ''}". Allowed: ${Array.from(ROLE_IDS).join(', ')}.`);
      }
      if (attr.profileUrl && !isValidVerifiableUrl(attr.profileUrl)) {
        errors.push(`${prefix} profileUrl must be a valid http(s) URL.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    hasVerifiableWorkLink,
    hasMeasuredOutcomes: measuredOutcomes.length > 0,
    evidenceSummary:
      measuredOutcomes.length > 0
        ? `${measuredOutcomes.length} evidence-backed measured outcome(s)`
        : 'Potential benefits only — no measured citizen outcome recorded',
  };
}

/**
 * Groups contributor attributions across all five supported roles so cards can
 * transparently show both recorded contributors and unrecorded roles.
 */
export function summarizeAttributionByRole(story) {
  const grouped = CONTRIBUTION_ROLES.reduce((acc, role) => {
    acc[role.id] = [];
    return acc;
  }, {});

  const list = Array.isArray(story?.attributions) ? story.attributions : [];
  for (const entry of list) {
    if (entry && ROLE_IDS.has(entry.role)) {
      grouped[entry.role].push(entry);
    }
  }

  const recordedRoles = CONTRIBUTION_ROLES.filter((r) => grouped[r.id].length > 0).map((r) => r.id);
  const unrecordedRoles = CONTRIBUTION_ROLES.filter((r) => grouped[r.id].length === 0).map((r) => r.id);

  return {
    grouped,
    totalContributors: list.length,
    uniqueNames: new Set(list.map((e) => (e?.handle || e?.name || '').trim().toLowerCase()).filter(Boolean)).size,
    recordedRoles,
    unrecordedRoles,
  };
}

/**
 * Filters stories by civic domain, contribution type (matches story.contributionTypes
 * or attribution roles), and optional free-text search query.
 */
export function filterImpactStories(stories, { domain = 'all', contributionType = 'all', query = '' } = {}) {
  const list = Array.isArray(stories) ? stories : [];
  const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';

  return list.filter((story) => {
    if (!story || typeof story !== 'object') return false;

    if (domain && domain !== 'all' && story.civicDomain !== domain) {
      return false;
    }

    if (contributionType && contributionType !== 'all') {
      const types = Array.isArray(story.contributionTypes) ? story.contributionTypes : [];
      const attrRoles = Array.isArray(story.attributions) ? story.attributions.map((a) => a?.role) : [];
      if (!types.includes(contributionType) && !attrRoles.includes(contributionType)) {
        return false;
      }
    }

    if (normalizedQuery) {
      const haystack = [
        story.title,
        story.serviceArea,
        story.userNeed,
        story.whatChanged,
        story.whoMayBenefit,
        story.limitations,
        story.projectWork?.commitSha,
        story.projectWork?.prNumber ? `#${story.projectWork.prNumber}` : '',
        ...(Array.isArray(story.attributions) ? story.attributions.map((a) => `${a?.name || ''} ${a?.handle || ''} ${a?.role || ''}`) : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Validates a contributor correction or attribution update request.
 */
export function validateCorrectionRequest(request) {
  const errors = [];

  if (!request || typeof request !== 'object') {
    return { valid: false, errors: ['Request payload is required.'] };
  }

  if (typeof request.storyId !== 'string' || !request.storyId.trim()) {
    errors.push('Story reference is required.');
  }

  if (!REQUEST_TYPE_IDS.has(request.requestType)) {
    errors.push('Please select a valid request type.');
  }

  if (typeof request.summary !== 'string' || request.summary.trim().length < 10) {
    errors.push('Please describe the suggested correction or update (at least 10 characters).');
  }

  if (request.requestType === 'attribution-update') {
    if (!ROLE_IDS.has(request.requestedRole)) {
      errors.push('Please select the contribution role for this attribution update.');
    }
    if (!isValidVerifiableUrl(request.evidenceUrl)) {
      errors.push('Attribution updates require a verifiable link (e.g., GitHub PR, review comment, commit, or issue URL).');
    }
  }

  if (request.requestType === 'evidence-update' && !isValidVerifiableUrl(request.evidenceUrl)) {
    errors.push('Evidence updates require a verifiable https:// link.');
  }

  if (request.evidenceUrl && String(request.evidenceUrl).trim() && !isValidVerifiableUrl(request.evidenceUrl)) {
    errors.push('Supporting evidence URL must be a valid http(s) link.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Builds a pre-filled GitHub issue URL for submitting a correction or attribution
 * request upstream. Never throws on missing optional fields.
 */
export function buildCorrectionIssueUrl(request, story, repoBaseUrl = REPO_BASE_URL) {
  const safeBase = isValidVerifiableUrl(repoBaseUrl) ? repoBaseUrl.replace(/\/+$/, '') : REPO_BASE_URL;
  const reqTypeLabel =
    REQUEST_TYPES.find((r) => r.id === request?.requestType)?.label || 'Impact Story Update';
  const storyTitle = story?.title || request?.storyId || 'Impact Story';
  const title = `[Impact Story] ${reqTypeLabel}: ${storyTitle}`.slice(0, 140);

  const lines = [
    `## Impact Story ${reqTypeLabel}`,
    '',
    `- **Story ID:** ${request?.storyId || story?.id || 'N/A'}`,
    `- **Story Title:** ${storyTitle}`,
    `- **Request Type:** ${reqTypeLabel}`,
    request?.requestedRole ? `- **Requested Role:** ${getRoleMeta(request.requestedRole).label}` : null,
    request?.contributorHandle ? `- **Contributor Handle:** @${String(request.contributorHandle).replace(/^@+/, '')}` : null,
    request?.evidenceUrl ? `- **Supporting Link:** ${request.evidenceUrl.trim()}` : '- **Supporting Link:** _(none provided)_',
    '',
    '### Suggested Change / Details',
    request?.summary?.trim() || '',
    '',
    '### Review Checklist',
    '- [ ] Verified against repository history or linked evidence',
    '- [ ] Potential benefits remain labeled separately from measured outcomes',
    '- [ ] Attribution updated across applicable roles',
  ].filter((line) => line !== null);

  const params = new URLSearchParams({
    title,
    body: lines.join('\n'),
  });

  return `${safeBase}/issues/new?${params.toString()}`;
}

/**
 * Formats an impact story object as copyable Markdown matching the maintainer template.
 */
export function buildStoryTemplateMarkdown(story = IMPACT_STORY_TEMPLATE) {
  const s = story || IMPACT_STORY_TEMPLATE;
  const attributions = Array.isArray(s.attributions) ? s.attributions : [];
  const potentialBenefits = Array.isArray(s.potentialBenefits) ? s.potentialBenefits : [];
  const measuredOutcomes = Array.isArray(s.measuredOutcomes) ? s.measuredOutcomes : [];

  const attrLines = attributions.length
    ? attributions.map(
        (a) => `- **${getRoleMeta(a.role).label}:** ${a.name || 'TBD'}${a.handle ? ` (@${a.handle})` : ''}${a.contributionNote ? ` — ${a.contributionNote}` : ''}`
      )
    : ['- _(Add contributor attributions by role)_'];

  const potentialLines = potentialBenefits.length
    ? potentialBenefits.map((b) => `- ${b}`)
    : ['- _(Describe who may benefit; do not state as a measured outcome)_'];

  const measuredLines = measuredOutcomes.length
    ? measuredOutcomes.map(
        (m) => `- ${m.statement} — Source: [${m.sourceLabel || 'Evidence'}](${m.evidenceUrl}) (${m.evidenceType}, verified ${m.verifiedAt || 'date required'})`
      )
    : ['- None recorded yet. Do not claim citizen impact, service adoption, or government endorsement without evidence.'];

  return [
    `## Impact Story: ${s.title || '<Title>'}`,
    '',
    `- **Story ID:** \`${s.id || 'story-pr-<number>'}\``,
    `- **Civic Domain:** ${getDomainMeta(s.civicDomain).label}`,
    `- **Service Area:** ${s.serviceArea || '<Service area>'}`,
    `- **Verifiable Project Work:** ${s.projectWork?.prUrl || '<PR URL>'} (commit \`${s.projectWork?.commitSha || '<sha>'}\`)`,
    `- **Evidence Basis:** ${getEvidenceBasisMeta(s.evidenceBasis).label}`,
    '',
    '### User Need',
    s.userNeed || '<Describe the civic or contributor need>',
    '',
    '### What Changed',
    s.whatChanged || '<Factual description of the merged change>',
    '',
    '### Who May Benefit & Potential Benefits (Unmeasured)',
    s.whoMayBenefit || '<Who may benefit>',
    ...potentialLines,
    '',
    '### Measured Outcomes (Evidence Required)',
    ...measuredLines,
    '',
    '### Remaining Limitations',
    s.limitations || '<Document open gaps, caveats, and unverified assumptions>',
    '',
    '### Multi-Contributor Attribution',
    ...attrLines,
  ].join('\n');
}

function getSafeStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Loads locally queued correction / attribution requests safely (SSR-safe).
 */
export function loadCorrectionRequests(explicitStorage) {
  const storage = getSafeStorage(explicitStorage);
  if (!storage) return [];
  try {
    const raw = storage.getItem(CORRECTION_REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Validates and persists a new correction / attribution update request locally.
 */
export function saveCorrectionRequest(requestInput, explicitStorage) {
  const validation = validateCorrectionRequest(requestInput);
  if (!validation.valid) {
    return { saved: false, errors: validation.errors, record: null, requests: loadCorrectionRequests(explicitStorage) };
  }

  const record = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    storyId: requestInput.storyId.trim(),
    storyTitle: (requestInput.storyTitle || '').trim(),
    requestType: requestInput.requestType,
    requestedRole: requestInput.requestType === 'attribution-update' ? requestInput.requestedRole : null,
    contributorHandle: (requestInput.contributorHandle || '').trim().replace(/^@+/, ''),
    summary: requestInput.summary.trim(),
    evidenceUrl: (requestInput.evidenceUrl || '').trim(),
    status: 'pending-maintainer-review',
    createdAt: new Date().toISOString(),
  };

  const existing = loadCorrectionRequests(explicitStorage);
  const next = [record, ...existing];
  const storage = getSafeStorage(explicitStorage);
  if (storage) {
    try {
      storage.setItem(CORRECTION_REQUESTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      return {
        saved: false,
        errors: ['Could not save locally (storage unavailable or full). You can still open a pre-filled GitHub issue below.'],
        record,
        requests: existing,
      };
    }
  }

  return { saved: true, errors: [], record, requests: next };
}

/**
 * Removes a locally queued correction request by ID.
 */
export function removeCorrectionRequest(requestId, explicitStorage) {
  const existing = loadCorrectionRequests(explicitStorage);
  const next = existing.filter((r) => r.id !== requestId);
  const storage = getSafeStorage(explicitStorage);
  if (storage) {
    try {
      storage.setItem(CORRECTION_REQUESTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      return existing;
    }
  }
  return next;
}
