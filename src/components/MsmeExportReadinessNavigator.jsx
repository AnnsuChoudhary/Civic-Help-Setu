import React, { useMemo, useState } from 'react';

const READINESS_AREAS = [
  { id: 'product', group: 'Product and market', title: 'Product and target market selected', detail: 'Identify the exact product, target country, buyer segment and intended sales channel. Validate demand and restrictions for that product-market pair.' },
  { id: 'hs', group: 'Product and market', title: 'HS classification and import rules checked', detail: 'Confirm the likely HS code, destination-country import conditions, prohibited / restricted status, duties and product-specific standards with official sources.' },
  { id: 'buyer', group: 'Product and market', title: 'Buyer and counterparty verified', detail: 'Verify the buyer entity, business address, references, payment terms and bank-detail change requests independently.' },
  { id: 'iec', group: 'Registrations and compliance', title: 'IEC requirement and status checked', detail: 'Check DGFT guidance to determine whether an Importer Exporter Code is required for the planned activity and whether existing details need updating.' },
  { id: 'gst', group: 'Registrations and compliance', title: 'GST and export tax treatment reviewed', detail: 'Ask a qualified tax professional to confirm the applicable GST, LUT / bond, refund and documentation route for the business.' },
  { id: 'udyam', group: 'Registrations and compliance', title: 'Udyam profile and MSME status reviewed', detail: 'Check the official Udyam portal and current MSME classification. Udyam registration is not a substitute for product or export licences.' },
  { id: 'standards', group: 'Registrations and compliance', title: 'Product standards and certifications identified', detail: 'Check destination-market labelling, testing, sanitary / phytosanitary, conformity and sector-specific certification rules.' },
  { id: 'pricing', group: 'Operations and fulfilment', title: 'Export costing and Incoterms understood', detail: 'Model product cost, packaging, inland transport, freight, insurance, duties, commissions, currency conversion and the responsibilities allocated by the agreed Incoterm.' },
  { id: 'logistics', group: 'Operations and fulfilment', title: 'Shipping and customs documentation mapped', detail: 'Confirm shipping mode, freight forwarder, customs broker, packaging, invoice, packing list, shipping bill and destination documents relevant to the shipment.' },
  { id: 'payments', group: 'Finance and risk', title: 'Payment, foreign exchange and credit risk reviewed', detail: 'Agree payment milestones, currency, bank charges, exchange-rate exposure, document release and a process for overdue or disputed payments.' },
  { id: 'insurance', group: 'Finance and risk', title: 'Cargo and export-credit protection considered', detail: 'Assess cargo insurance and whether export-credit insurance or other risk cover is appropriate for the buyer and destination.' },
  { id: 'support', group: 'Finance and risk', title: 'Relevant official trade support identified', detail: 'Check DGFT, ICEGATE, FIEO, the relevant Export Promotion Council and ECGC for current guidance, eligibility and support schemes.' },
];

export function calculateReadiness(completedIds) {
  const completed = new Set(completedIds);
  const done = READINESS_AREAS.filter((area) => completed.has(area.id)).length;
  const total = READINESS_AREAS.length;
  const blockers = READINESS_AREAS.filter((area) => ['hs', 'buyer', 'iec', 'standards', 'payments'].includes(area.id) && !completed.has(area.id));
  return { completed: done, total, percent: Math.round(done / total * 100), blockers: blockers.map((area) => area.title) };
}

const OFFICIAL_RESOURCES = [
  { name: 'Directorate General of Foreign Trade (DGFT)', url: 'https://www.dgft.gov.in/', purpose: 'IEC, foreign trade policy, notifications and export procedures.' },
  { name: 'ICEGATE', url: 'https://www.icegate.gov.in/', purpose: 'Customs services, trade facilitation and shipment-related processes.' },
  { name: 'Udyam Registration', url: 'https://udyamregistration.gov.in/', purpose: 'Official MSME registration and profile information.' },
  { name: 'Federation of Indian Export Organisations', url: 'https://www.fieo.org/', purpose: 'Exporter information, training and trade support; verify current offerings.' },
  { name: 'Export Credit Guarantee Corporation', url: 'https://www.ecgc.in/', purpose: 'Export credit risk cover information and eligibility.' },
];

export default function MsmeExportReadinessNavigator() {
  const [completed, setCompleted] = useState([]);
  const [business, setBusiness] = useState('');
  const [product, setProduct] = useState('');
  const [market, setMarket] = useState('');
  const [stage, setStage] = useState('Exploring');
  const [showResources, setShowResources] = useState(true);
  const result = useMemo(() => calculateReadiness(completed), [completed]);
  const toggle = (id) => setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const exportPlan = () => {
    const content = ['MSME EXPORT READINESS REVIEW', 'Business: ' + (business || 'Not provided'), 'Product: ' + (product || 'Not provided'), 'Target market: ' + (market || 'Not provided'), 'Stage: ' + stage, 'Readiness review: ' + result.completed + '/' + result.total + ' (' + result.percent + '%)', '', ...READINESS_AREAS.map((area) => (completed.includes(area.id) ? '[x] ' : '[ ] ') + area.group + ': ' + area.title + '\n' + area.detail), '', 'Priority items to verify:', ...result.blockers.map((item) => '- ' + item), '', 'This is a self-assessment, not an approval or certification. Verify product- and market-specific requirements with official authorities.'].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'msme-export-readiness-review.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <section className="ish-dedicated-tool" aria-labelledby="msme-export-readiness-title">
    <h3 id="msme-export-readiness-title">MSME export readiness self-assessment</h3>
    <p>Review the stages below before committing to an overseas order. Requirements vary by product, destination and transaction; a completed checklist is not a licence or approval.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem' }}>
      <label>Business name (optional)<input value={business} maxLength="100" onChange={(event) => setBusiness(event.target.value)} /></label>
      <label>Product / HS description<input value={product} maxLength="120" onChange={(event) => setProduct(event.target.value)} placeholder="Do not guess the final HS code" /></label>
      <label>Target market<input value={market} maxLength="100" onChange={(event) => setMarket(event.target.value)} placeholder="Country or region" /></label>
      <label>Export stage<select value={stage} onChange={(event) => setStage(event.target.value)}>{['Exploring', 'Validating product and market', 'Preparing first shipment', 'Already exporting', 'Expanding to a new market'].map((value) => <option key={value}>{value}</option>)}</select></label>
    </div>
    <p><strong>{result.percent}% reviewed</strong> · {result.completed} of {result.total} readiness areas</p>
    <progress value={result.percent} max="100" aria-label="Export readiness review progress" style={{ width: '100%' }} />
    {['Product and market', 'Registrations and compliance', 'Operations and fulfilment', 'Finance and risk'].map((group) => <fieldset key={group} style={{ border: 0, padding: 0, margin: '1rem 0' }}>
      <legend><strong>{group}</strong></legend>
      {READINESS_AREAS.filter((area) => area.group === group).map((area) => <label key={area.id} style={{ display: 'flex', gap: '.65rem', alignItems: 'flex-start', margin: '.7rem 0' }}>
        <input type="checkbox" checked={completed.includes(area.id)} onChange={() => toggle(area.id)} />
        <span><strong>{area.title}</strong><br />{area.detail}</span>
      </label>)}
    </fieldset>)}
    <h4>Priority items still to verify</h4>
    {result.blockers.length ? <ul>{result.blockers.map((item) => <li key={item}>{item}</li>)}</ul> : <p role="status">All priority areas have been marked as reviewed. Confirm source dates and retain evidence before acting.</p>}
    <button type="button" onClick={() => setShowResources((value) => !value)} aria-expanded={showResources}>{showResources ? 'Hide' : 'Show'} official trade resources</button>
    {showResources && <ul>{OFFICIAL_RESOURCES.map((resource) => <li key={resource.url}><a href={resource.url} target="_blank" rel="noreferrer">{resource.name}</a> — {resource.purpose}</li>)}</ul>}
    <button type="button" onClick={exportPlan}>Download export readiness review</button>
    <p>Use official DGFT and customs guidance and the relevant sector export promotion council. Check whether a scheme is currently open and whether your enterprise, product and shipment qualify before relying on it.</p>
  </section>;
}
