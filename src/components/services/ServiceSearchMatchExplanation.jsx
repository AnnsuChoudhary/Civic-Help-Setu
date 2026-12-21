import { SearchCheck } from 'lucide-react';
import { buildServiceMatchExplanation } from '../../services/serviceMatchExplanation';

export default function ServiceSearchMatchExplanation({ service, query }) {
  const explanation = buildServiceMatchExplanation(service, query);
  if (!explanation) return null;
  return (
    <div className="service-search-match" role="note" aria-label="Why this service matched your search">
      <SearchCheck size={14} aria-hidden="true" />
      <div>
        <strong>{explanation.summary}</strong>
        <span>{explanation.matches.map((match) => match.label).join(' · ')}</span>
      </div>
    </div>
  );
}
