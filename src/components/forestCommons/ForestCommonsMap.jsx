import { useRef } from 'react';
import { Compass, Leaf, MapPin, Shield } from 'lucide-react';
import {
  CLAIM_RIGHT_TYPES,
  resolveTextVariant,
} from '../../data/forestCommonsSchema';

const SENSITIVITY_LABELS = {
  low: 'Low Sensitivity',
  moderate: 'Moderate Sensitivity',
  high: 'High Sensitivity',
  critical: 'Critical Ecological Zone',
};

export default function ForestCommonsMap({
  zones = [],
  activeZoneId = null,
  selectedZoneId = null,
  onSelectZone,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  const zoneRefs = useRef([]);
  const inspectedId = selectedZoneId || activeZoneId || zones[0]?.id || null;
  const inspectedZone = zones.find((z) => z.id === inspectedId) || zones[0] || null;

  const handleZoneKeyDown = (event, index) => {
    if (zones.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % zones.length;
      zoneRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + zones.length) % zones.length;
      zoneRefs.current[prev]?.focus();
    }
  };

  if (zones.length === 0) return null;

  return (
    <section
      className="fcg-card fcg-map-card"
      aria-labelledby="fcg-map-heading"
    >
      <div className="fcg-map-header">
        <div className="fcg-map-header__title">
          <Compass size={18} aria-hidden="true" />
          <div>
            <h3 id="fcg-map-heading" className="fcg-section-title">
              {t(
                'forestGame.mapHeading',
                'Interactive Fictional Commons Map: Zones, Rights & Safeguards'
              )}
            </h3>
            <p className="fcg-muted-text">
              {t(
                'forestGame.mapSubtitle',
                'Select or arrow-navigate any synthetic parcel to compare individual tenure, shared village rights, and ecological duties.'
              )}
            </p>
          </div>
        </div>
        <span className="fcg-pill fcg-pill--synthetic">
          {t('forestGame.mapSyntheticTag', 'Fictional Map (No Real GPS)')}
        </span>
      </div>

      <div
        className="fcg-map-grid"
        role="group"
        aria-label={t('forestGame.mapZonesGroup', 'Fictional village forest zones')}
      >
        {zones.map((zone, idx) => {
          const rightMeta = CLAIM_RIGHT_TYPES[zone.claimCategory] || CLAIM_RIGHT_TYPES.CFR;
          const isCurrentTarget = zone.id === activeZoneId;
          const isSelected = zone.id === inspectedZone?.id;
          return (
            <button
              key={zone.id}
              ref={(el) => {
                zoneRefs.current[idx] = el;
              }}
              type="button"
              className={`fcg-map-zone fcg-map-zone--${zone.ecologicalSensitivity} ${
                isSelected ? 'is-selected' : ''
              } ${isCurrentTarget ? 'is-active-stage' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectZone?.(zone.id)}
              onKeyDown={(e) => handleZoneKeyDown(e, idx)}
            >
              <div className="fcg-map-zone__top">
                <span className={`fcg-pill ${rightMeta.badgeClass}`}>
                  {zone.claimCategory === 'DUTY_SAFEGUARD'
                    ? 'Duty / Safeguard'
                    : zone.claimCategory}
                </span>
                {isCurrentTarget && (
                  <span className="fcg-pill fcg-pill--accent">
                    <MapPin size={12} aria-hidden="true" />
                    {t('forestGame.activeZoneTag', 'Active Decision Zone')}
                  </span>
                )}
              </div>
              <strong className="fcg-map-zone__name">
                {resolveTextVariant(zone.name, isPlainLanguage, t)}
              </strong>
              <span className="fcg-map-zone__sensitivity">
                <Leaf size={13} aria-hidden="true" />
                {SENSITIVITY_LABELS[zone.ecologicalSensitivity] || zone.ecologicalSensitivity}
              </span>
            </button>
          );
        })}
      </div>

      {inspectedZone && (
        <div className="fcg-map-inspector" aria-live="polite">
          <div className="fcg-map-inspector__header">
            <strong>{resolveTextVariant(inspectedZone.name, isPlainLanguage, t)}</strong>
            <span
              className={`fcg-pill ${
                (CLAIM_RIGHT_TYPES[inspectedZone.claimCategory] || CLAIM_RIGHT_TYPES.CFR)
                  .badgeClass
              }`}
            >
              {isPlainLanguage
                ? CLAIM_RIGHT_TYPES[inspectedZone.claimCategory]?.plainLabel
                : CLAIM_RIGHT_TYPES[inspectedZone.claimCategory]?.label}
            </span>
          </div>
          <p className="fcg-map-inspector__row">
            <strong>{t('forestGame.zoneResourceLabel', 'Commons Use:')}</strong>{' '}
            <span>{resolveTextVariant(inspectedZone.resourceSummary, isPlainLanguage, t)}</span>
          </p>
          <p className="fcg-map-inspector__row">
            <Shield size={15} aria-hidden="true" />
            <strong>{t('forestGame.zoneDutyLabel', 'Ecological & Statutory Duty:')}</strong>{' '}
            <span>{resolveTextVariant(inspectedZone.safeguardDuty, isPlainLanguage, t)}</span>
          </p>
        </div>
      )}
    </section>
  );
}
