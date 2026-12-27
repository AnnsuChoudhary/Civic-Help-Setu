import { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileCheck2,
  Filter,
  GitCommitHorizontal,
  GitPullRequest,
  Info,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { CURATED_IMPACT_STORIES } from '../../data/contributorImpactStories';
import {
  CIVIC_DOMAINS,
  CONTRIBUTION_ROLES,
  CONTRIBUTION_TYPES,
  EVIDENCE_BASIS_TYPES,
  IMPACT_STORY_TEMPLATE,
  REPO_BASE_URL,
  REQUEST_TYPES,
  buildCorrectionIssueUrl,
  buildStoryTemplateMarkdown,
  filterImpactStories,
  getDomainMeta,
  getEvidenceBasisMeta,
  getRoleMeta,
  isValidVerifiableUrl,
  loadCorrectionRequests,
  removeCorrectionRequest,
  saveCorrectionRequest,
  summarizeAttributionByRole,
  validateImpactStory,
} from '../../services/contributorImpactStoriesService';
import './ContributorImpactStories.css';

const EMPTY_REQUEST = {
  storyId: '',
  storyTitle: '',
  requestType: 'correction',
  requestedRole: 'tester',
  contributorHandle: '',
  evidenceUrl: '',
  summary: '',
};

const EMPTY_DRAFT = {
  title: '',
  serviceArea: '',
  civicDomain: 'food-safety',
  prUrl: '',
  commitSha: '',
  userNeed: '',
  whatChanged: '',
  whoMayBenefit: '',
  potentialBenefit: '',
  limitations: '',
  evidenceBasis: 'git-merge-and-diff',
  evidenceSummary: '',
  authorName: '',
  authorHandle: '',
  authorRole: 'author',
};

function buildDraftStoryObject(draft, repoUrl) {
  const cleanSha = draft.commitSha.trim();
  const commitUrl = cleanSha ? `${repoUrl.replace(/\/+$/, '')}/commit/${cleanSha}` : '';
  return {
    id: `story-draft-${cleanSha || 'new'}`,
    title: draft.title.trim(),
    serviceArea: draft.serviceArea.trim(),
    civicDomain: draft.civicDomain,
    userNeed: draft.userNeed.trim(),
    whatChanged: draft.whatChanged.trim(),
    whoMayBenefit: draft.whoMayBenefit.trim(),
    potentialBenefits: draft.potentialBenefit.trim() ? [draft.potentialBenefit.trim()] : [],
    measuredOutcomes: [],
    limitations: draft.limitations.trim(),
    evidenceBasis: draft.evidenceBasis,
    evidenceSummary: draft.evidenceSummary.trim(),
    projectWork: {
      prUrl: draft.prUrl.trim(),
      commitSha: cleanSha,
      commitUrl,
    },
    contributionTypes: [draft.authorRole],
    attributions: draft.authorName.trim()
      ? [
          {
            name: draft.authorName.trim(),
            handle: draft.authorHandle.trim().replace(/^@+/, ''),
            role: draft.authorRole,
            contributionNote: 'Draft attribution entry (verify before publishing).',
            profileUrl: draft.authorHandle.trim()
              ? `https://github.com/${draft.authorHandle.trim().replace(/^@+/, '')}`
              : '',
          },
        ]
      : [],
  };
}

export default function ContributorImpactStories({
  stories = CURATED_IMPACT_STORIES,
  repoUrl = REPO_BASE_URL,
  storage,
  initialRequests,
}) {
  const baseId = useId();
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTemplate, setShowTemplate] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [copyStatus, setCopyStatus] = useState('');

  const [activeRequestStory, setActiveRequestStory] = useState(null);
  const [requestForm, setRequestForm] = useState(EMPTY_REQUEST);
  const [requestErrors, setRequestErrors] = useState([]);
  const [requestNotice, setRequestNotice] = useState('');
  const [savedRequests, setSavedRequests] = useState(() =>
    Array.isArray(initialRequests) ? initialRequests : []
  );

  useEffect(() => {
    if (Array.isArray(initialRequests)) return;
    setSavedRequests(loadCorrectionRequests(storage));
  }, [initialRequests, storage]);

  const validatedStories = useMemo(
    () =>
      (Array.isArray(stories) ? stories : []).map((story) => ({
        story,
        validation: validateImpactStory(story),
        attributionSummary: summarizeAttributionByRole(story),
      })),
    [stories]
  );

  const filteredEntries = useMemo(() => {
    const matching = new Set(
      filterImpactStories(
        validatedStories.map((entry) => entry.story),
        {
          domain: selectedDomain,
          contributionType: selectedType,
          query: searchQuery,
        }
      ).map((s) => s.id)
    );
    return validatedStories.filter((entry) => matching.has(entry.story?.id));
  }, [validatedStories, selectedDomain, selectedType, searchQuery]);

  const draftStory = useMemo(() => buildDraftStoryObject(draft, repoUrl), [draft, repoUrl]);
  const draftValidation = useMemo(() => validateImpactStory(draftStory), [draftStory]);

  const hasActiveFilters =
    selectedDomain !== 'all' || selectedType !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedDomain('all');
    setSelectedType('all');
    setSearchQuery('');
  };

  const openCorrectionForm = (story) => {
    setActiveRequestStory(story);
    setRequestForm({
      ...EMPTY_REQUEST,
      storyId: story.id,
      storyTitle: story.title,
    });
    setRequestErrors([]);
    setRequestNotice('');
  };

  const closeCorrectionForm = () => {
    setActiveRequestStory(null);
    setRequestForm(EMPTY_REQUEST);
    setRequestErrors([]);
  };

  const handleRequestSubmit = (event) => {
    event.preventDefault();
    const result = saveCorrectionRequest(requestForm, storage);
    if (!result.saved) {
      setRequestErrors(result.errors);
      setRequestNotice('');
      return;
    }

    setSavedRequests(result.requests);
    setRequestErrors([]);
    setRequestNotice(
      `Draft ${requestForm.requestType.replace('-', ' ')} saved for "${requestForm.storyTitle}". Open the pre-filled GitHub issue to submit it to maintainers.`
    );
    setRequestForm((prev) => ({
      ...EMPTY_REQUEST,
      storyId: prev.storyId,
      storyTitle: prev.storyTitle,
    }));
  };

  const handleRemoveRequest = (requestId) => {
    const next = removeCorrectionRequest(requestId, storage);
    setSavedRequests(next);
    setRequestNotice('Draft request removed.');
  };

  const handleCopyMarkdown = async (storyToCopy) => {
    const markdown = buildStoryTemplateMarkdown(storyToCopy);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
        setCopyStatus('Impact story Markdown copied to clipboard.');
      } else {
        setCopyStatus('Clipboard unavailable. Select and copy the Markdown preview below.');
      }
    } catch {
      setCopyStatus('Clipboard copy blocked. Select and copy the Markdown preview below.');
    }
  };

  const domainHeadingId = `${baseId}-domain-filter`;
  const typeHeadingId = `${baseId}-type-filter`;
  const searchInputId = `${baseId}-search`;
  const templatePanelId = `${baseId}-template-panel`;

  return (
    <section
      className="cis-section"
      aria-labelledby={`${baseId}-heading`}
    >
      <header className="cis-header">
        <div className="cis-kicker">
          <BookOpen size={15} aria-hidden="true" />
          <span>IMPACT STORIES &amp; EVIDENCE STANDARDS</span>
        </div>
        <h2 id={`${baseId}-heading`} className="cis-title">
          Contributor Impact Stories &amp; Civic Outcomes Showcase
        </h2>
        <p className="cis-description">
          Connects merged project changes to the service area and user need they aim to address.
          Every story links to verifiable repository work, credits contributors across roles, and
          labels potential benefits separately from measured citizen outcomes.
        </p>

        <div className="cis-policy-banner" role="note" aria-label="Evidence commitment">
          <ShieldCheck size={18} aria-hidden="true" />
          <p>
            <strong>Evidence policy:</strong> No story claims citizen impact, service adoption, or
            government endorsement without supporting linked evidence. Quantitative claims require a
            verifiable source URL and verification date.
          </p>
        </div>
      </header>

      {/* Filters */}
      <div className="cis-controls" aria-label="Filter impact stories">
        <div className="cis-search-row">
          <label htmlFor={searchInputId} className="cis-search-label">
            <Search size={16} aria-hidden="true" />
            <span>Search stories, PRs, or contributors</span>
          </label>
          <div className="cis-search-group">
            <input
              id={searchInputId}
              type="search"
              className="cis-search-input"
              placeholder="e.g. pension, #6251, Babin, accessibility..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {hasActiveFilters && (
              <button
                type="button"
                className="cis-btn cis-btn-secondary"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="cis-filter-row" role="toolbar" aria-label="Filter by civic domain">
          <span className="cis-filter-label" id={domainHeadingId}>
            <Filter size={14} aria-hidden="true" />
            Civic Domain:
          </span>
          <div className="cis-filter-pills" role="radiogroup" aria-labelledby={domainHeadingId}>
            {CIVIC_DOMAINS.map((domain) => {
              const active = selectedDomain === domain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`cis-pill-btn ${active ? 'is-active' : ''}`}
                  onClick={() => setSelectedDomain(domain.id)}
                >
                  {domain.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cis-filter-row" role="toolbar" aria-label="Filter by contribution type">
          <span className="cis-filter-label" id={typeHeadingId}>
            <Users size={14} aria-hidden="true" />
            Contribution Type:
          </span>
          <div className="cis-filter-pills" role="radiogroup" aria-labelledby={typeHeadingId}>
            {CONTRIBUTION_TYPES.map((type) => {
              const active = selectedType === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`cis-pill-btn ${active ? 'is-active' : ''}`}
                  onClick={() => setSelectedType(type.id)}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cis-toolbar-footer">
          <p className="cis-result-count" role="status" aria-live="polite">
            Showing <strong>{filteredEntries.length}</strong> of{' '}
            <strong>{validatedStories.length}</strong> curated impact{' '}
            {validatedStories.length === 1 ? 'story' : 'stories'}.
          </p>

          <button
            type="button"
            className="cis-btn cis-btn-secondary"
            aria-expanded={showTemplate}
            aria-controls={templatePanelId}
            onClick={() => setShowTemplate((prev) => !prev)}
          >
            <ClipboardCheck size={16} aria-hidden="true" />
            <span>{showTemplate ? 'Hide Story Template' : 'Impact Story Template & Validator'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Maintainer Template & Validator */}
      {showTemplate && (
        <div
          id={templatePanelId}
          className="cis-template-panel"
          role="region"
          aria-label="Maintainer impact story template and validator"
        >
          <div className="cis-template-header">
            <div>
              <h3>Impact Story Template &amp; Claim Validator</h3>
              <p>
                Maintainers can draft a story linking a merged PR to a service area and user need.
                The validator flags missing links, unbacked quantitative claims, and unsupported
                impact, adoption, or endorsement statements.
              </p>
            </div>
            <button
              type="button"
              className="cis-btn cis-btn-secondary"
              onClick={() => handleCopyMarkdown(draft.title ? draftStory : IMPACT_STORY_TEMPLATE)}
            >
              <Copy size={15} aria-hidden="true" />
              <span>Copy Markdown template</span>
            </button>
          </div>

          {copyStatus && (
            <p className="cis-inline-notice" role="status" aria-live="polite">
              {copyStatus}
            </p>
          )}

          <div className="cis-template-grid">
            <div className="cis-form-grid">
              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-title`}>Story title</label>
                <input
                  id={`${baseId}-draft-title`}
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Concise, factual change title"
                />
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-service`}>Service area</label>
                <input
                  id={`${baseId}-draft-service`}
                  type="text"
                  value={draft.serviceArea}
                  onChange={(e) => setDraft({ ...draft, serviceArea: e.target.value })}
                  placeholder="e.g. Social Welfare & Pension Guidance"
                />
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-domain`}>Civic domain</label>
                <select
                  id={`${baseId}-draft-domain`}
                  value={draft.civicDomain}
                  onChange={(e) => setDraft({ ...draft, civicDomain: e.target.value })}
                >
                  {CIVIC_DOMAINS.filter((d) => d.id !== 'all').map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-evidence`}>Evidence basis</label>
                <select
                  id={`${baseId}-draft-evidence`}
                  value={draft.evidenceBasis}
                  onChange={(e) => setDraft({ ...draft, evidenceBasis: e.target.value })}
                >
                  {EVIDENCE_BASIS_TYPES.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-pr`}>Merged PR URL</label>
                <input
                  id={`${baseId}-draft-pr`}
                  type="url"
                  value={draft.prUrl}
                  onChange={(e) => setDraft({ ...draft, prUrl: e.target.value })}
                  placeholder={`${repoUrl}/pull/1234`}
                />
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-sha`}>Commit SHA</label>
                <input
                  id={`${baseId}-draft-sha`}
                  type="text"
                  value={draft.commitSha}
                  onChange={(e) => setDraft({ ...draft, commitSha: e.target.value })}
                  placeholder="e.g. c4f4c09ad"
                />
              </div>

              <div className="cis-field cis-field-full">
                <label htmlFor={`${baseId}-draft-need`}>User need</label>
                <textarea
                  id={`${baseId}-draft-need`}
                  rows={2}
                  value={draft.userNeed}
                  onChange={(e) => setDraft({ ...draft, userNeed: e.target.value })}
                  placeholder="What civic or contributor problem does this address?"
                />
              </div>

              <div className="cis-field cis-field-full">
                <label htmlFor={`${baseId}-draft-changed`}>What changed</label>
                <textarea
                  id={`${baseId}-draft-changed`}
                  rows={2}
                  value={draft.whatChanged}
                  onChange={(e) => setDraft({ ...draft, whatChanged: e.target.value })}
                  placeholder="Factual summary of what merged"
                />
              </div>

              <div className="cis-field cis-field-full">
                <label htmlFor={`${baseId}-draft-benefit`}>Who may benefit (potential, unmeasured)</label>
                <input
                  id={`${baseId}-draft-benefit`}
                  type="text"
                  value={draft.whoMayBenefit}
                  onChange={(e) => setDraft({ ...draft, whoMayBenefit: e.target.value })}
                  placeholder="Avoid claiming guaranteed impact or unverified counts"
                />
              </div>

              <div className="cis-field cis-field-full">
                <label htmlFor={`${baseId}-draft-limits`}>Remaining limitations</label>
                <textarea
                  id={`${baseId}-draft-limits`}
                  rows={2}
                  value={draft.limitations}
                  onChange={(e) => setDraft({ ...draft, limitations: e.target.value })}
                  placeholder="Open gaps, caveats, and unverified assumptions"
                />
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-author`}>Primary contributor name</label>
                <input
                  id={`${baseId}-draft-author`}
                  type="text"
                  value={draft.authorName}
                  onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
                  placeholder="Contributor display name"
                />
              </div>

              <div className="cis-field">
                <label htmlFor={`${baseId}-draft-role`}>Role</label>
                <select
                  id={`${baseId}-draft-role`}
                  value={draft.authorRole}
                  onChange={(e) => setDraft({ ...draft, authorRole: e.target.value })}
                >
                  {CONTRIBUTION_ROLES.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cis-field cis-field-full">
                <label htmlFor={`${baseId}-draft-ev-summary`}>Evidence summary</label>
                <input
                  id={`${baseId}-draft-ev-summary`}
                  type="text"
                  value={draft.evidenceSummary}
                  onChange={(e) => setDraft({ ...draft, evidenceSummary: e.target.value })}
                  placeholder="Explain what evidence exists and what it does not prove"
                />
              </div>
            </div>

            <div className="cis-validator-box" aria-live="polite">
              <h4>
                {draftValidation.valid ? (
                  <>
                    <CheckCircle2 size={16} aria-hidden="true" /> Draft passes evidence &amp; link checks
                  </>
                ) : (
                  <>
                    <AlertTriangle size={16} aria-hidden="true" /> {draftValidation.errors.length}{' '}
                    validation {draftValidation.errors.length === 1 ? 'issue' : 'issues'} to resolve
                  </>
                )}
              </h4>
              {!draftValidation.valid && (
                <ul className="cis-error-list">
                  {draftValidation.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
              <pre className="cis-markdown-preview">
                <code>{buildStoryTemplateMarkdown(draft.title ? draftStory : IMPACT_STORY_TEMPLATE)}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Story Cards */}
      {filteredEntries.length === 0 ? (
        <div className="cis-empty-state" role="status">
          <Info size={28} aria-hidden="true" />
          <h3>No matching impact stories found</h3>
          <p>
            No curated stories match the selected civic domain, contribution type, or search text.
          </p>
          <button type="button" className="cis-btn cis-btn-primary" onClick={resetFilters}>
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="cis-grid" role="list" aria-label="Curated contributor impact stories">
          {filteredEntries.map(({ story, validation, attributionSummary }) => {
            const domainMeta = getDomainMeta(story.civicDomain);
            const evidenceMeta = getEvidenceBasisMeta(story.evidenceBasis);
            const hasPrLink = isValidVerifiableUrl(story.projectWork?.prUrl, { requireRepoLink: true });
            const hasCommitLink = isValidVerifiableUrl(story.projectWork?.commitUrl, {
              requireRepoLink: true,
            });
            const cardHeadingId = `${baseId}-story-${story.id}`;
            const measuredOutcomes = Array.isArray(story.measuredOutcomes)
              ? story.measuredOutcomes
              : [];
            const potentialBenefits = Array.isArray(story.potentialBenefits)
              ? story.potentialBenefits
              : [];

            return (
              <article
                key={story.id}
                className="cis-card"
                role="listitem"
                aria-labelledby={cardHeadingId}
              >
                <div className="cis-card-badges">
                  <span className="cis-badge cis-badge-domain">{domainMeta.label}</span>
                  <span className="cis-badge cis-badge-evidence" title={evidenceMeta.description}>
                    <FileCheck2 size={13} aria-hidden="true" />
                    {evidenceMeta.label}
                  </span>
                  <span
                    className={`cis-badge ${
                      measuredOutcomes.length > 0 ? 'cis-badge-measured' : 'cis-badge-potential'
                    }`}
                  >
                    {measuredOutcomes.length > 0
                      ? 'Measured Outcome Backed'
                      : 'Potential Benefit Only'}
                  </span>
                </div>

                {!validation.valid && (
                  <div className="cis-validation-warning" role="alert">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <div>
                      <strong>
                        {!validation.hasVerifiableWorkLink
                          ? 'Missing verifiable project link'
                          : 'Story needs evidence review'}
                      </strong>
                      <ul>
                        {validation.errors.map((err) => (
                          <li key={err}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <h3 id={cardHeadingId} className="cis-card-title">
                  {story.title}
                </h3>
                <p className="cis-service-area">
                  <strong>Service area:</strong> {story.serviceArea}
                </p>

                <dl className="cis-details-list">
                  <div>
                    <dt>User need</dt>
                    <dd>{story.userNeed}</dd>
                  </div>
                  <div>
                    <dt>What changed</dt>
                    <dd>{story.whatChanged}</dd>
                  </div>
                </dl>

                {/* Clearly separated Potential Benefits vs Measured Outcomes */}
                <div className="cis-outcome-split">
                  <div className="cis-outcome-box cis-outcome-potential">
                    <h4>Potential Benefits (Unmeasured)</h4>
                    <p>{story.whoMayBenefit}</p>
                    {potentialBenefits.length > 0 && (
                      <ul>
                        {potentialBenefits.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="cis-outcome-box cis-outcome-measured">
                    <h4>Measured Outcomes (Evidence Required)</h4>
                    {measuredOutcomes.length > 0 ? (
                      <ul>
                        {measuredOutcomes.map((outcome, idx) => (
                          <li key={`${story.id}-mo-${idx}`}>
                            <span>{outcome.statement}</span>{' '}
                            {isValidVerifiableUrl(outcome.evidenceUrl) && (
                              <a
                                href={outcome.evidenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cis-inline-link"
                              >
                                {outcome.sourceLabel || 'Source evidence'}
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            )}
                            {outcome.verifiedAt && (
                              <span className="cis-meta-note"> (verified {outcome.verifiedAt})</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="cis-unmeasured-note">
                        No measured citizen outcome recorded yet. Citizen impact, adoption, and
                        government endorsement are not claimed without supporting evidence.
                      </p>
                    )}
                  </div>
                </div>

                <div className="cis-limitations">
                  <h4>Remaining Limitations</h4>
                  <p>{story.limitations}</p>
                </div>

                <div className="cis-evidence-basis">
                  <strong>Evidence basis:</strong> {story.evidenceSummary}
                </div>

                {/* Multi-contributor Attribution */}
                <div className="cis-attribution" aria-label={`Contributors for ${story.title}`}>
                  <h4>
                    Multi-Contributor Attribution ({attributionSummary.uniqueNames}{' '}
                    {attributionSummary.uniqueNames === 1 ? 'person' : 'people'} recorded)
                  </h4>
                  <ul className="cis-role-list">
                    {CONTRIBUTION_ROLES.map((role) => {
                      const members = attributionSummary.grouped[role.id];
                      return (
                        <li key={role.id} className="cis-role-item">
                          <span className="cis-role-label">{role.label}:</span>
                          {members.length > 0 ? (
                            <span className="cis-role-members">
                              {members.map((member, index) => (
                                <span key={`${role.id}-${member.handle || member.name}-${index}`}>
                                  {member.profileUrl && isValidVerifiableUrl(member.profileUrl) ? (
                                    <a
                                      href={member.profileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="cis-inline-link"
                                    >
                                      {member.name}
                                    </a>
                                  ) : (
                                    <span>{member.name}</span>
                                  )}
                                  {member.contributionNote ? ` (${member.contributionNote})` : ''}
                                  {index < members.length - 1 ? '; ' : ''}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="cis-role-unrecorded">
                              Not recorded — request attribution update
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <footer className="cis-card-footer">
                  <div className="cis-work-links">
                    {hasPrLink && (
                      <a
                        href={story.projectWork.prUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cis-work-link"
                      >
                        <GitPullRequest size={14} aria-hidden="true" />
                        <span>
                          PR #{story.projectWork.prNumber || 'view'}
                        </span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                    {hasCommitLink && (
                      <a
                        href={story.projectWork.commitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cis-work-link"
                      >
                        <GitCommitHorizontal size={14} aria-hidden="true" />
                        <span>{story.projectWork.commitSha}</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                    {story.projectWork?.mergedAt && (
                      <span className="cis-meta-note">
                        Merged {story.projectWork.mergedAt}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cis-btn cis-btn-secondary cis-action-btn"
                    onClick={() => openCorrectionForm(story)}
                  >
                    <MessageSquarePlus size={15} aria-hidden="true" />
                    <span>Suggest correction or attribution update</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {/* Correction / Attribution Update Form */}
      {activeRequestStory && (
        <div
          className="cis-correction-panel"
          role="region"
          aria-labelledby={`${baseId}-correction-heading`}
        >
          <div className="cis-template-header">
            <div>
              <h3 id={`${baseId}-correction-heading`}>
                Suggest Correction or Attribution Update
              </h3>
              <p>
                Story: <strong>{activeRequestStory.title}</strong> ({activeRequestStory.id})
              </p>
            </div>
            <button
              type="button"
              className="cis-btn cis-btn-secondary"
              onClick={closeCorrectionForm}
            >
              Close form
            </button>
          </div>

          {requestErrors.length > 0 && (
            <div className="cis-validation-warning" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <ul>
                {requestErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {requestNotice && (
            <p className="cis-inline-notice" role="status" aria-live="polite">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{requestNotice}</span>
            </p>
          )}

          <form onSubmit={handleRequestSubmit} className="cis-form-grid" noValidate>
            <div className="cis-field">
              <label htmlFor={`${baseId}-req-type`}>Request type</label>
              <select
                id={`${baseId}-req-type`}
                value={requestForm.requestType}
                onChange={(e) => setRequestForm({ ...requestForm, requestType: e.target.value })}
              >
                {REQUEST_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </div>

            {requestForm.requestType === 'attribution-update' && (
              <div className="cis-field">
                <label htmlFor={`${baseId}-req-role`}>Contribution role</label>
                <select
                  id={`${baseId}-req-role`}
                  value={requestForm.requestedRole}
                  onChange={(e) =>
                    setRequestForm({ ...requestForm, requestedRole: e.target.value })
                  }
                >
                  {CONTRIBUTION_ROLES.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="cis-field">
              <label htmlFor={`${baseId}-req-handle`}>GitHub handle (optional)</label>
              <input
                id={`${baseId}-req-handle`}
                type="text"
                value={requestForm.contributorHandle}
                onChange={(e) =>
                  setRequestForm({ ...requestForm, contributorHandle: e.target.value })
                }
                placeholder="e.g. contributor-handle"
              />
            </div>

            <div className="cis-field cis-field-full">
              <label htmlFor={`${baseId}-req-evidence`}>
                Supporting verifiable link{' '}
                {(requestForm.requestType === 'attribution-update' ||
                  requestForm.requestType === 'evidence-update') &&
                  '(required)'}
              </label>
              <input
                id={`${baseId}-req-evidence`}
                type="url"
                value={requestForm.evidenceUrl}
                onChange={(e) => setRequestForm({ ...requestForm, evidenceUrl: e.target.value })}
                placeholder={`${repoUrl}/pull/...`}
              />
            </div>

            <div className="cis-field cis-field-full">
              <label htmlFor={`${baseId}-req-summary`}>Suggested correction or details</label>
              <textarea
                id={`${baseId}-req-summary`}
                rows={3}
                value={requestForm.summary}
                onChange={(e) => setRequestForm({ ...requestForm, summary: e.target.value })}
                placeholder="Describe what should be updated and why (at least 10 characters)."
              />
            </div>

            <div className="cis-form-actions cis-field-full">
              <button type="submit" className="cis-btn cis-btn-primary">
                Save draft request
              </button>
              <a
                href={buildCorrectionIssueUrl(requestForm, activeRequestStory, repoUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="cis-btn cis-btn-secondary"
              >
                <span>Open pre-filled GitHub issue</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </form>
        </div>
      )}

      {/* Pending Local Correction Queue */}
      {savedRequests.length > 0 && (
        <div
          className="cis-queue-panel"
          role="region"
          aria-label="Queued correction and attribution update requests"
        >
          <h3>Queued Local Drafts ({savedRequests.length})</h3>
          <p className="cis-meta-note">
            Saved in your browser for convenience. Submit via the pre-filled GitHub issue link so
            maintainers can review and update the repository record.
          </p>
          <ul className="cis-queue-list">
            {savedRequests.map((req) => {
              const targetStory = stories.find((s) => s.id === req.storyId);
              return (
                <li key={req.id} className="cis-queue-item">
                  <div>
                    <div className="cis-queue-meta">
                      <span className="cis-badge cis-badge-domain">{req.requestType}</span>
                      {req.requestedRole && (
                        <span className="cis-badge cis-badge-evidence">
                          Role: {getRoleMeta(req.requestedRole).label}
                        </span>
                      )}
                      <span className="cis-meta-note">Status: Pending maintainer review</span>
                    </div>
                    <p className="cis-queue-title">
                      <strong>{req.storyTitle || req.storyId}</strong>
                    </p>
                    <p className="cis-queue-summary">{req.summary}</p>
                    {req.evidenceUrl && isValidVerifiableUrl(req.evidenceUrl) && (
                      <a
                        href={req.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cis-inline-link"
                      >
                        Supporting link
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="cis-queue-actions">
                    <a
                      href={buildCorrectionIssueUrl(req, targetStory, repoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cis-btn cis-btn-secondary"
                    >
                      <span>Open GitHub Issue</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      className="cis-btn cis-btn-danger"
                      onClick={() => handleRemoveRequest(req.id)}
                      aria-label={`Withdraw draft request for ${req.storyTitle || req.storyId}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
