import {
  ORIGIN_LABELS,
  VERIFICATION_STATUS_META,
  JURISDICTION_TIER_MAP,
} from '../../services/communityPondEncroachmentService.js';

export function JurisdictionBadge({ tierId }) {
  const tier = JURISDICTION_TIER_MAP[tierId];
  const label = tier ? tier.label : tierId;
  return (
    <span className={`chs-pond-badge chs-pond-tier chs-pond-tier-${tierId || 'unknown'}`}>
      {label}
    </span>
  );
}

export function FreshnessBadge({ status }) {
  const meta = VERIFICATION_STATUS_META[status] || VERIFICATION_STATUS_META.unverified;
  return (
    <span
      className={`chs-pond-badge chs-pond-status chs-pond-status-${meta.tone}`}
      title={meta.description}
    >
      {meta.label}
    </span>
  );
}

export function OriginBadge({ origin }) {
  const label = ORIGIN_LABELS[origin] || origin;
  return (
    <span className={`chs-pond-badge chs-pond-origin chs-pond-origin-${origin}`}>
      {label}
    </span>
  );
}
