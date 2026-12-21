import { useState } from 'react';
import { Scale, X, ArrowRight, Link2, Check } from 'lucide-react';
import { MAX_COMPARE_LIMIT } from '../../services/comparisonService';
import { buildServiceComparisonUrl, getComparisonShareAnnouncement } from '../../utils/serviceComparisonShare';

const ComparisonFloatingTray = ({ comparedServices, onOpenModal, onClear, onRemove }) => {
  const [shareMessage, setShareMessage] = useState('');
  if (!comparedServices || comparedServices.length === 0) return null;

  const copyComparisonLink = async () => {
    const ids = comparedServices.map((service) => service.id);
    const result = buildServiceComparisonUrl(ids, { availableIds: ids });
    if (!result.url) {
      setShareMessage(getComparisonShareAnnouncement(result));
      return;
    }
    try {
      if (!navigator?.clipboard?.writeText) throw new Error('Clipboard unavailable');
      const absoluteUrl = new URL(result.url, window.location.origin).toString();
      await navigator.clipboard.writeText(absoluteUrl);
      setShareMessage('Comparison link copied. Anyone opening it can restore these service selections.');
    } catch {
      setShareMessage('Copy is unavailable in this browser. Open the comparison and copy the address from the browser bar.');
    }
  };

  return (
    <section className="compare-tray" aria-label="Services selected for comparison">
      <Scale size={18} aria-hidden="true" className="compare-tray-icon" />
      <ul className="compare-tray-chips">
        {comparedServices.map((service) => (
          <li key={service.id}>
            <span>{service.name}</span>
            <button type="button" onClick={() => onRemove(service.id)} aria-label={`Remove ${service.name} from comparison`}>
              <X size={12} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="compare-tray-actions">
        <button type="button" className="compare-link-btn" onClick={onClear}>Clear all</button>
        <button type="button" className="compare-link-btn" onClick={copyComparisonLink} disabled={comparedServices.length < 2}>
          <Link2 size={14} aria-hidden="true" /> Share link
        </button>
        <button type="button" className="btn btn-primary" onClick={onOpenModal}>
          Compare ({comparedServices.length}/{MAX_COMPARE_LIMIT}) <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{shareMessage}</p>
      {shareMessage && <p className="compare-share-status" role="status"><Check size={14} aria-hidden="true" />{shareMessage}</p>}
    </section>
  );
};

export default ComparisonFloatingTray;
