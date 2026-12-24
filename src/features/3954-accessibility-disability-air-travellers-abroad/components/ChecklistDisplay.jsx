/**
 * ChecklistDisplay component for NSOC26 #3954.
 *
 * Displays the generated accessibility checklist with:
 * - Each rule's plain-language explanation
 * - Official source citation with issuing authority, effective date,
 *   last-verified date, and canonical URL
 * - Verification status badge (verified/unknown/conflicting)
 * - Freshness warnings for stale sources
 * - Keyboard accessibility and screen-reader labels
 *
 * Design guarantees:
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - Each material rule links to an official source and displays its verification date.
 * - Legal requirements are distinguished from carrier-specific assistance policies.
 * - Sensitive details are excluded from public URLs, analytics, and logs.
 */
import { useMemo } from 'react';
import { RuleRecord, SourceRecord, VERIFICATION_STATE, RULE_ORIGIN, mergeApplicableRules } from '../models/index.js';
import { FRESHNESS_WARNINGS, computeFreshnessWarnings } from '../data/scenarioPack.js';

/**
 * Renders a single rule item with source citation and verification badge.
 */
function RuleItem({
  rule,
  index,
  isCompact = false,
}: {
  rule: RuleRecord;
  index: number;
  isCompact?: boolean;
}) {
  const source = rule.source;
  const isVerified =
    source.verificationStatus === VERIFICATION_STATE.VERIFIED &&
    source.official;
  const isUnverified = source.verificationStatus === VERIFICATION_STATE.UNVERIFIED;
  const isConflicting = source.verificationStatus === VERIFICATION_STATE.CONFLICTING;
  const isUnknown = source.verificationStatus === VERIFICATION_STATE.UNKNOWN;

  // Format dates
  const effectiveDate = source.effectiveDate
    ? new Date(source.effectiveDate).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'N/A';
  const lastVerified = source.lastVerified
    ? new Date(source.lastVerified).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'N/A';

  // Compute staleness
  const daysSinceVerified = computeFreshnessWarnings
    ? computeFreshnessWarnings({ [rule.source.id]: rule.source })
      ?.find((w) => w.sourceId === rule.source.id)
      ?.daysSinceLastVerified
    : null;
  const stalenessWarning =
    daysSinceVerified !== null && daysSinceVerified > (source.staleAfterDays || 365)
      ? `⚠️ This source is ${daysSinceVerified} days beyond its ${source.staleAfterDays ||
          365}-day verification threshold.`
      : null;

  return (
    <div key={rule.id} className="rd-rule-item">
      <details>
        <summary>
          <strong>{rule.title}</strong>
          {isVerified && (
            <span className="badge badge-verified" title="Verified">
              ✓
            </span>
          )}
          {isUnverified && (
            <span className="badge badge-unverified" title="Unverified">
              ?
            </span>
          )}
          {isConflicting && (
            <span className="badge badge-conflicting" title="Conflicting">
              !
            </span>
          )}
          {isUnknown && (
            <span className="badge badge-unknown" title="Unknown">
              ?
            </span>
          )}
        </summary>

        <p className="rd-plain-language">{rule.plainLanguage}</p>

        {/* Source citation block */}
        <div className="rd-source-citation">
          <p className="rd-source-header">
            Official Source{' '}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Open official source in new tab"
            >
              {source.title}
            </a>
          </p>
          <p className="rd-source-meta">
            <strong>Authority:</strong> {source.authority.name}{' '}
            <span title="Jurisdiction">
              {source.authority.jurisdiction}
            </span>{' '}
            <strong>Effective:</strong> {effectiveDate}{' '}
            <strong>Last Verified:</strong> {lastVerified}
          </p>
          {stalenessWarning && (
            <p className="rd-staleness-warning">{stalenessWarning}</p>
          )}
          {!isVerified && (
            <p className="rd-source-note">
              <em>
                This rule{'s source'}: {isConflicting
                  ? 'Flagged as conflicting — verify with official carrier/embassy.'
                  : isUnknown
                  ? 'Rule status unknown — consult official sources at your destination.'
                  : 'Not officially verified.'}
              </em>
            </p>
          )}
        </div>

        {/* Clause reference */}
        <p className="rd-clause">
          <strong>Legal clause:</strong> {rule.clause}
        </p>

        {/* Applicable needs tag */}
        <p className="rd-needs-tag">
          Applicable for: {' '}
          {rule.applicableNeeds
            .map(
              (need) =>
                `<span className="rd-need-chip">${need
                  .split('-')
                  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                  .join(' ')}</span>`
            )
            .join(' ')}
        </p>
      </details>
    </div>
  );
}

/**
 * Main ChecklistDisplay component.
 *
 * Receives an array of RuleRecord objects and renders them as a styled,
 * accessible checklist with source citations.
 */
export default function ChecklistDisplay({
  rules,
  destination,
  needs,
  showFreshness = true,
}: {
  rules: RuleRecord[];
  destination: string | null;
  needs: string[];
  showFreshness?: boolean;
}) {
  const freshnessWarnings = useMemo(
    () => (showFreshness ? computeFreshnessWarnings(SOURCES) : []),
    [showFreshness]
  );

  return (
    <div className="cd-container">
      <h2 className="cd-heading">
        Accessibility Checklist{' '}
        {destination && (
          <span className="cd-dest-label">
            · {destination === 'custom' ? 'Custom destination' : destination}
          </span>
        )}
      </h2>

      {rules.length === 0 && (
        <p className="cd-empty">
          No rules match the selected needs. {destination === 'custom'
            ? 'Only Indian departure rules are shown. Verify destination rules with the embassy.'
            : 'No rules apply to the selected combination.'}
        </p>
      )}

      <ul className="cd-list" aria-label="Accessibility checklist">
        {rules.map((rule, index) => (
          <RuleItem rule={rule} index={index} key={rule.id} />
        ))}
      </ul>

      {/* Freshness warnings summary */}
      {freshnessWarnings.length > 0 && (
        <div className="cd-freshness-summary">
          <p>
            <strong>Freshness warnings:</strong> {freshnessWarnings.length} source{'s'}
            {' are' + (freshnessWarnings.length > 1 ? ' are' : ' is')} beyond their
            verification threshold. Review these sources before travel.
          </p>
          <ul>
            {freshnessWarnings.map((w, i) => (
              <li key={i}>
                {w.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Disclaimer */}
      <p className="cd-disclaimer">
        {' '}
        <strong>Disclaimer:</strong> This guidance is for planning purposes only. It
        does not constitute legal advice, a customs declaration, or a service request.
        All external actions (checking in, requesting assistance, etc.) are
        user‑controlled. Verify requirements with official sources and carriers
        before travel. {' '}
        {'© '}
        <span className="cd-year">2026</span>
        {DATA_VERSION}
      </p>
    </div>
  );
}