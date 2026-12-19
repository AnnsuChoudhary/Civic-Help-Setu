import { useMemo, useState } from 'react';
import { CalendarClock, GitCompare, History, Sparkles, Table2 } from 'lucide-react';
import { IMPACT_DOMAINS, computeVersionDiff } from '../../services/schemeChangeImpactService';

const IMPACT_BADGE_LABELS = {
  expanded: { label: 'Expanded Eligibility', plain: 'More People Covered', cls: 'impact-expanded' },
  simplified: { label: 'Simplified Documents', plain: 'Easier Papers', cls: 'impact-simplified' },
  modified: { label: 'Modified Timeline', plain: 'Changed Dates', cls: 'impact-modified' },
  tightened: { label: 'Tightened Rule / Risk', plain: 'Stricter / Tighter', cls: 'impact-tightened' },
  grandfathered: { label: 'Grandfathered Queue', plain: 'Old Forms Protected', cls: 'impact-grandfathered' },
};

export default function VersionComparisonBoard({ scenario, isPlainLanguage = false }) {
  const [viewMode, setViewMode] = useState('side-by-side'); // 'side-by-side' | 'prior' | 'amended' | 'table'
  const [domainFilter, setDomainFilter] = useState('all');

  const diffs = useMemo(() => computeVersionDiff(scenario, domainFilter), [scenario, domainFilter]);
  const sourceById = useMemo(
    () => new Map((scenario?.sources || []).map((s) => [s.id, s])),
    [scenario]
  );

  if (!scenario?.versions?.prior || !scenario?.versions?.amended) {
    return null;
  }

  const { prior, amended } = scenario.versions;

  return (
    <section className="sci-card sci-version-board" aria-labelledby="sci-version-board-heading">
      <div className="sci-board-header">
        <div>
          <h2 id="sci-version-board-heading" className="sci-section-heading">
            <GitCompare size={18} aria-hidden="true" />
            {isPlainLanguage
              ? 'Old Rules vs. New Rules (With Dates)'
              : 'Versioned Rule Comparison (Prior Version Preserved)'}
          </h2>
          <p className="sci-muted-sm">
            {isPlainLanguage
              ? 'Both the old rules and the updated rules stay visible so you can check waiting forms and new dates.'
              : 'Prior rule versions remain preserved alongside the amendment with explicit effective dates and domain impacts.'}
          </p>
        </div>

        <div className="sci-segmented" role="group" aria-label="Version comparison display mode">
          <button
            type="button"
            className={`sci-seg-btn ${viewMode === 'side-by-side' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'side-by-side'}
            onClick={() => setViewMode('side-by-side')}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            className={`sci-seg-btn ${viewMode === 'prior' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'prior'}
            onClick={() => setViewMode('prior')}
          >
            Prior ({prior.versionCode})
          </button>
          <button
            type="button"
            className={`sci-seg-btn ${viewMode === 'amended' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'amended'}
            onClick={() => setViewMode('amended')}
          >
            Amended ({amended.versionCode})
          </button>
          <button
            type="button"
            className={`sci-seg-btn ${viewMode === 'table' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            <Table2 size={14} aria-hidden="true" /> Accessible Table
          </button>
        </div>
      </div>

      <div className="sci-version-banners">
        <div className="sci-version-banner sci-version-prior">
          <div className="sci-version-banner-top">
            <span className="sci-version-chip chip-prior">
              <History size={13} aria-hidden="true" /> Preserved Prior: {prior.versionCode}
            </span>
            <span className="sci-date-chip">
              <CalendarClock size={13} aria-hidden="true" /> Effective: {prior.effectiveDate}
            </span>
          </div>
          <strong>{isPlainLanguage ? prior.plainLabel || prior.label : prior.label}</strong>
          <p className="sci-muted-sm">{prior.summary}</p>
        </div>

        <div className="sci-version-banner sci-version-amended">
          <div className="sci-version-banner-top">
            <span className="sci-version-chip chip-amended">
              <Sparkles size={13} aria-hidden="true" /> Amended: {amended.versionCode}
            </span>
            <span className="sci-date-chip">
              <CalendarClock size={13} aria-hidden="true" /> Effective: {amended.effectiveDate}
            </span>
          </div>
          <strong>{isPlainLanguage ? amended.plainLabel || amended.label : amended.label}</strong>
          <p className="sci-muted-sm">{amended.summary}</p>
        </div>
      </div>

      <div className="sci-domain-filters" role="group" aria-label="Filter rule differences by area">
        <button
          type="button"
          className={`sci-filter-pill ${domainFilter === 'all' ? 'is-active' : ''}`}
          aria-pressed={domainFilter === 'all'}
          onClick={() => setDomainFilter('all')}
        >
          All 4 Areas
        </button>
        {IMPACT_DOMAINS.map((dom) => (
          <button
            key={dom.id}
            type="button"
            className={`sci-filter-pill ${domainFilter === dom.id ? 'is-active' : ''}`}
            aria-pressed={domainFilter === dom.id}
            onClick={() => setDomainFilter(dom.id)}
          >
            {isPlainLanguage ? dom.plainLabel : dom.label}
          </button>
        ))}
      </div>

      {viewMode === 'table' ? (
        <div className="sci-table-wrap">
          <table className="sci-comparison-table">
            <caption className="sci-sr-only">
              Comparison of prior version {prior.versionCode} and amended version {amended.versionCode}
            </caption>
            <thead>
              <tr>
                <th scope="col">Impact Area</th>
                <th scope="col">
                  Prior ({prior.versionCode} · Eff. {prior.effectiveDate})
                </th>
                <th scope="col">
                  Amended ({amended.versionCode} · Eff. {amended.effectiveDate})
                </th>
                <th scope="col">Change Type</th>
              </tr>
            </thead>
            <tbody>
              {diffs.map((row) => {
                const badge = IMPACT_BADGE_LABELS[row.impactType] || IMPACT_BADGE_LABELS.modified;
                return (
                  <tr key={row.domain}>
                    <td>
                      <strong>{isPlainLanguage ? row.plainDomainLabel : row.domainLabel}</strong>
                    </td>
                    <td>
                      <strong>
                        {isPlainLanguage
                          ? row.priorRule?.plainTitle || row.priorRule?.title
                          : row.priorRule?.title}
                      </strong>
                      <p className="sci-muted-sm">
                        {isPlainLanguage
                          ? row.priorRule?.plainStatement || row.priorRule?.statement
                          : row.priorRule?.statement}
                      </p>
                    </td>
                    <td>
                      <strong>
                        {isPlainLanguage
                          ? row.amendedRule?.plainTitle || row.amendedRule?.title
                          : row.amendedRule?.title}
                      </strong>
                      <p className="sci-muted-sm">
                        {isPlainLanguage
                          ? row.amendedRule?.plainStatement || row.amendedRule?.statement
                          : row.amendedRule?.statement}
                      </p>
                    </td>
                    <td>
                      <span className={`sci-impact-badge ${badge.cls}`}>
                        {isPlainLanguage ? badge.plain : badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="sci-diff-list">
          {diffs.map((row) => {
            const badge = IMPACT_BADGE_LABELS[row.impactType] || IMPACT_BADGE_LABELS.modified;
            const priorSrc = row.priorRule?.sourceId ? sourceById.get(row.priorRule.sourceId) : null;
            const amendedSrc = row.amendedRule?.sourceId ? sourceById.get(row.amendedRule.sourceId) : null;

            return (
              <article key={row.domain} className="sci-diff-row">
                <div className="sci-diff-row-header">
                  <h3>{isPlainLanguage ? row.plainDomainLabel : row.domainLabel}</h3>
                  <span className={`sci-impact-badge ${badge.cls}`}>
                    {isPlainLanguage ? badge.plain : badge.label}
                  </span>
                </div>

                <div
                  className={`sci-diff-columns ${
                    viewMode === 'side-by-side' ? 'cols-two' : 'cols-one'
                  }`}
                >
                  {(viewMode === 'side-by-side' || viewMode === 'prior') && row.priorRule && (
                    <div className="sci-rule-box sci-rule-prior">
                      <div className="sci-rule-meta">
                        <span>{row.priorVersionCode}</span>
                        <span>Effective {row.priorEffectiveDate}</span>
                      </div>
                      <h4>
                        {isPlainLanguage
                          ? row.priorRule.plainTitle || row.priorRule.title
                          : row.priorRule.title}
                      </h4>
                      <p>
                        {isPlainLanguage
                          ? row.priorRule.plainStatement || row.priorRule.statement
                          : row.priorRule.statement}
                      </p>
                      {priorSrc && (
                        <p className="sci-rule-cite">
                          Source: {priorSrc.referenceCode || priorSrc.id} ({priorSrc.verificationStatus})
                        </p>
                      )}
                    </div>
                  )}

                  {(viewMode === 'side-by-side' || viewMode === 'amended') && row.amendedRule && (
                    <div className="sci-rule-box sci-rule-amended">
                      <div className="sci-rule-meta">
                        <span>{row.amendedVersionCode}</span>
                        <span>Effective {row.amendedEffectiveDate}</span>
                      </div>
                      <h4>
                        {isPlainLanguage
                          ? row.amendedRule.plainTitle || row.amendedRule.title
                          : row.amendedRule.title}
                      </h4>
                      <p>
                        {isPlainLanguage
                          ? row.amendedRule.plainStatement || row.amendedRule.statement
                          : row.amendedRule.statement}
                      </p>
                      {amendedSrc && (
                        <p className="sci-rule-cite">
                          Source: {amendedSrc.referenceCode || amendedSrc.id} (
                          {amendedSrc.verificationStatus === 'verified' ? 'Verified' : 'Unverified Draft'})
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
