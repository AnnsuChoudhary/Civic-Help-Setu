import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, ExternalLink, RotateCcw, X } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent';
import './LifeSituationDiscoveryWizard.css';

export const LIFE_SITUATIONS = [
  { id: 'education', label: 'Education and training', keywords: ['education', 'school', 'student', 'scholarship', 'training', 'college'] },
  { id: 'housing', label: 'Housing and home', keywords: ['housing', 'home', 'property', 'rent', 'building'] },
  { id: 'work', label: 'Work and livelihood', keywords: ['work', 'employment', 'worker', 'business', 'labour', 'livelihood'] },
  { id: 'disability', label: 'Disability support', keywords: ['disability', 'disabled', 'accessibility', 'assistive'] },
  { id: 'senior', label: 'Senior support', keywords: ['senior', 'elderly', 'pension', 'old age'] },
  { id: 'consumer', label: 'Consumer issue', keywords: ['consumer', 'complaint', 'grievance', 'refund'] },
];

export function findServicesForSituation(services = [], situationId, category = 'all') {
  const situation = LIFE_SITUATIONS.find((item) => item.id === situationId);
  if (!situation) return [];
  return services.filter((service) => {
    const haystack = [
      service.name,
      service.category,
      service.department,
      service.shortDescription,
      service.description,
      ...(Array.isArray(service.eligibility) ? service.eligibility : []),
    ].filter((value) => typeof value === 'string').join(' ').toLowerCase();
    const matched = situation.keywords.some((keyword) => haystack.includes(keyword));
    return matched && (category === 'all' || service.category === category);
  });
}

/** A three-step discovery helper that uses broad life situations, not sensitive profile data. */
export default function LifeSituationDiscoveryWizard({ services = [], onClose }) {
  const [step, setStep] = useState(1);
  const [situationId, setSituationId] = useState('');
  const [category, setCategory] = useState('all');
  const matches = useMemo(() => findServicesForSituation(services, situationId, category), [services, situationId, category]);
  const categories = [...new Set(findServicesForSituation(services, situationId).map((service) => service.category).filter(Boolean))].sort();
  const selectedSituation = LIFE_SITUATIONS.find((item) => item.id === situationId);

  const reset = () => {
    setStep(1);
    setSituationId('');
    setCategory('all');
  };

  return (
    <div className="life-situation-wizard__backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <section className="life-situation-wizard" role="dialog" aria-modal="true" aria-labelledby="life-situation-wizard-title">
        <header>
          <div>
            <span><Compass size={16} aria-hidden="true" /> Guided service discovery</span>
            <h2 id="life-situation-wizard-title">Find services for your situation</h2>
            <p>Choose a broad topic. No personal details are needed, and results are not an eligibility decision.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close discovery wizard"><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="life-situation-wizard__progress" aria-label={`Step ${step} of 3`}>
          {[1, 2, 3].map((value) => <span key={value} className={step >= value ? 'is-active' : ''} />)}
          <small>Step {step} of 3</small>
        </div>
        {step === 1 ? (
          <div className="life-situation-wizard__step">
            <h3>What broad situation are you exploring?</h3>
            <p>This helps narrow the directory using service titles and descriptions.</p>
            <div className="life-situation-wizard__situations">
              {LIFE_SITUATIONS.map((item) => (
                <button type="button" key={item.id} aria-pressed={situationId === item.id} className={situationId === item.id ? 'is-selected' : ''} onClick={() => setSituationId(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="life-situation-wizard__step">
            <h3>Choose a service category (optional)</h3>
            <p>We found categories from existing records related to {selectedSituation?.label.toLowerCase()}. You can keep all categories selected.</p>
            <label className="life-situation-wizard__category">
              Category
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All matching categories</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="life-situation-wizard__step">
            <h3>Services that match the selected topic</h3>
            <p>{matches.length} existing catalogue record(s) matched. Check each service's official source for current requirements.</p>
            {matches.length ? (
              <ul className="life-situation-wizard__results">
                {matches.map((service) => {
                  const source = Array.isArray(service.officialSources) ? service.officialSources.find((item) => safeHttpUrl(item?.url)) : null;
                  return <li key={service.id}>
                    <div><strong>{service.name}</strong><span>{service.category || 'Category not recorded'}</span></div>
                    <a href={`/services/${service.id}`}>View guide <ArrowRight size={13} aria-hidden="true" /></a>
                    {source ? <a href={safeHttpUrl(source.url)} target="_blank" rel="noopener noreferrer">{source.name || 'Official source'} <ExternalLink size={12} aria-hidden="true" /></a> : <small>Official source not recorded</small>}
                  </li>;
                })}
              </ul>
            ) : <p role="status">No matching records were found. Try another topic or browse the full service directory.</p>}
          </div>
        ) : null}
        <footer>
          <button type="button" className="btn btn-secondary" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
          <div>
            {step > 1 ? <button type="button" className="btn btn-secondary" onClick={() => setStep((value) => value - 1)}><ArrowLeft size={14} aria-hidden="true" /> Back</button> : null}
            {step < 3 ? <button type="button" className="btn btn-primary" disabled={step === 1 && !situationId} onClick={() => setStep((value) => value + 1)}>Next <ArrowRight size={14} aria-hidden="true" /></button> : <button type="button" className="btn btn-primary" onClick={onClose}>Finish</button>}
          </div>
        </footer>
      </section>
    </div>
  );
}
