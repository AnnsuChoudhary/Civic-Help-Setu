import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, CheckCircle2, ExternalLink, Info, Trash2 } from 'lucide-react';
import { buildMultiServicePreparationPlan, getPlannerCompletion, togglePlannerProgress } from '../../services/multiServicePreparationPlanner';

export default function MultiServicePreparationPanel({ selectedServices = [], onRemoveService }) {
  const basePlan = useMemo(() => buildMultiServicePreparationPlan(selectedServices), [selectedServices]);
  const selectionKey = basePlan.services.map((service) => service.id).join('|');
  const [workingPlan, setWorkingPlan] = useState(null);
  const plan = workingPlan?.selectionKey === selectionKey ? workingPlan.value : basePlan;
  const completion = getPlannerCompletion(plan);

  useEffect(() => {
    setWorkingPlan(null);
  }, [selectionKey]);

  const toggle = (serviceId, key) => {
    setWorkingPlan({ selectionKey, value: togglePlannerProgress(plan, serviceId, key) });
  };

  return (
    <section aria-labelledby="multi-service-plan-title" style={{ margin: '1rem 0', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '0.85rem', background: 'var(--bg-surface)' }}>
      <details>
        <summary style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontWeight: 700 }}>
          <ClipboardList size={18} aria-hidden="true" />
          <span id="multi-service-plan-title">Prepare for multiple services</span>
          <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{plan.services.length} selected</span>
        </summary>
        <div style={{ paddingTop: '0.9rem' }}>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Select services with the Compare controls above to build one preparation checklist. Progress is temporary in this page and no application is submitted.
          </p>
          {plan.services.length < 2 ? (
            <p role="status" style={{ margin: 0 }}>Choose at least two services using the Compare control on their cards to start a combined plan.</p>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
                <strong>{completion.completed} of {completion.total} preparation items checked</strong>
                <span style={{ marginLeft: 'auto', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{completion.percent}%</span>
              </div>
              <div role="progressbar" aria-label="Preparation checklist progress" aria-valuemin="0" aria-valuemax={completion.total} aria-valuenow={completion.completed}
                style={{ height: '0.45rem', background: 'var(--border-main)', borderRadius: '99px', overflow: 'hidden', marginBottom: '1rem' }}>
                <div style={{ height: '100%', width: `${completion.percent}%`, background: 'var(--accent-main)' }} />
              </div>
              <div style={{ display: 'grid', gap: '0.9rem' }}>
                {plan.services.map((service) => {
                  const progress = plan.progress.find((item) => item.serviceId === service.id);
                  const checked = new Set(progress?.completed || []);
                  return (
                    <article key={service.id} style={{ padding: '0.85rem', border: '1px solid var(--border-main)', borderRadius: '0.65rem', minWidth: 0 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{service.name}</h3>
                        <button type="button" onClick={() => onRemoveService?.(service.id)} aria-label={`Remove ${service.name} from preparation plan`} style={{ marginLeft: 'auto', border: 0, background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                      {service.documents.length > 0 && <h4 style={{ margin: '0.65rem 0 0.35rem', fontSize: '0.82rem' }}>Recorded document checklist</h4>}
                      {service.documents.map((document, index) => {
                        const key = `document:${index}:${document}`;
                        return <label key={key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', margin: '0.35rem 0', fontSize: '0.84rem' }}>
                          <input type="checkbox" checked={checked.has(key)} onChange={() => toggle(service.id, key)} />
                          <span>{document}</span>
                        </label>;
                      })}
                      {service.steps.length > 0 && <h4 style={{ margin: '0.65rem 0 0.35rem', fontSize: '0.82rem' }}>Recorded application steps</h4>}
                      {service.steps.map((step, index) => {
                        const key = `step:${index}:${step}`;
                        return <label key={key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', margin: '0.35rem 0', fontSize: '0.84rem' }}>
                          <input type="checkbox" checked={checked.has(key)} onChange={() => toggle(service.id, key)} />
                          <span>{step}</span>
                        </label>;
                      })}
                      {service.sources.length > 0 && <div style={{ marginTop: '0.6rem' }}>
                        {service.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginRight: '0.6rem', fontSize: '0.8rem' }}>{source.name} <ExternalLink size={11} aria-hidden="true" /></a>)}
                      </div>}
                      {!service.documents.length && !service.steps.length && <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No checklist or process steps are recorded for this service.</p>}
                    </article>
                  );
                })}
              </div>
              {plan.sharedDocuments.length > 0 && (
                <aside style={{ marginTop: '0.85rem', padding: '0.75rem', borderRadius: '0.6rem', background: 'var(--glass-bg)' }}>
                  <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.9rem' }}>Similar document wording</h3>
                  {plan.sharedDocuments.map((item) => <p key={item.document} style={{ margin: '0.3rem 0', fontSize: '0.82rem' }}><strong>{item.document}</strong> — {item.note}</p>)}
                </aside>
              )}
            </>
          )}
          <p style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start', margin: '0.8rem 0 0', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
            <Info size={14} aria-hidden="true" /> {plan.disclaimer}
          </p>
        </div>
      </details>
    </section>
  );
}
