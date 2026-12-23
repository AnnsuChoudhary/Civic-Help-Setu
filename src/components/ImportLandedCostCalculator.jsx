import React, { useMemo, useState } from 'react';

const INITIAL = {
  goods: '100000',
  freight: '8000',
  insurance: '1000',
  additions: '0',
  bcdRate: '10',
  swsRate: '10',
  otherLevy: '0',
  igstRate: '18',
  localCharges: '2500',
  quantity: '1',
};

const numeric = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

export function calculateImportLandedCost(values) {
  const fields = ['goods', 'freight', 'insurance', 'additions', 'bcdRate', 'swsRate', 'otherLevy', 'igstRate', 'localCharges', 'quantity'];
  const parsed = Object.fromEntries(fields.map((field) => [field, numeric(values[field])]));
  const invalid = fields.filter((field) => !Number.isFinite(parsed[field]) || parsed[field] < 0);
  if (invalid.length) return { valid: false, errors: invalid, totals: null };
  if (parsed.quantity <= 0) return { valid: false, errors: ['quantity'], totals: null };
  if (parsed.bcdRate > 100 || parsed.swsRate > 100 || parsed.igstRate > 100) {
    return { valid: false, errors: ['Rates must be between 0 and 100'], totals: null };
  }

  // User-supplied additions are included in the illustrative assessable-value base.
  const assessableValue = parsed.goods + parsed.freight + parsed.insurance + parsed.additions;
  const basicCustomsDuty = assessableValue * parsed.bcdRate / 100;
  const socialWelfareSurcharge = basicCustomsDuty * parsed.swsRate / 100;
  const otherCustomsLevy = parsed.otherLevy;
  const illustrativeIgstBase = assessableValue + basicCustomsDuty + socialWelfareSurcharge + otherCustomsLevy;
  const importIgst = illustrativeIgstBase * parsed.igstRate / 100;
  const totalCustomsDuties = basicCustomsDuty + socialWelfareSurcharge + otherCustomsLevy + importIgst;
  const landedCost = assessableValue + totalCustomsDuties + parsed.localCharges;
  return {
    valid: true,
    errors: [],
    totals: {
      assessableValue,
      basicCustomsDuty,
      socialWelfareSurcharge,
      otherCustomsLevy,
      illustrativeIgstBase,
      importIgst,
      totalCustomsDuties,
      localCharges: parsed.localCharges,
      landedCost,
      perUnitLandedCost: landedCost / parsed.quantity,
      quantity: parsed.quantity,
    },
  };
}

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);

export default function ImportLandedCostCalculator() {
  const [values, setValues] = useState(INITIAL);
  const [showFormula, setShowFormula] = useState(false);
  const result = useMemo(() => calculateImportLandedCost(values), [values]);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const fields = [
    ['goods', 'Goods / transaction value (₹)', 'amount'],
    ['freight', 'International freight (₹)', 'amount'],
    ['insurance', 'Insurance (₹)', 'amount'],
    ['additions', 'Other valuation additions (₹)', 'amount'],
    ['bcdRate', 'Basic Customs Duty rate (%)', 'rate'],
    ['swsRate', 'SWS rate on BCD (%)', 'rate'],
    ['otherLevy', 'Other customs levy / cess (₹)', 'amount'],
    ['igstRate', 'Import IGST rate (%)', 'rate'],
    ['localCharges', 'Port, handling and broker charges (₹)', 'amount'],
    ['quantity', 'Number of units', 'quantity'],
  ];
  return <section className="ish-dedicated-tool" aria-labelledby="import-landed-cost-title">
    <h3 id="import-landed-cost-title">Import duty and landed-cost estimator</h3>
    <p>Enter your own assumptions. This is a learning estimate, not an official customs assessment or a substitute for the tariff classification and valuation accepted by Customs.</p>
    <div className="ish-tool-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
      {fields.map(([key, label, kind]) => <label className="ish-tool-field" key={key}>
        <span>{label}</span>
        <input type="number" min="0" max={kind === 'rate' ? '100' : undefined} step="any" inputMode="decimal" value={values[key]} onChange={(event) => update(key, event.target.value)} />
      </label>)}
    </div>
    {!result.valid && <p className="ish-tool-status" role="alert">Enter valid non-negative numbers. Quantity must be greater than zero and percentage rates cannot exceed 100.</p>}
    {result.valid && <div className="ish-tool-result" aria-live="polite">
      <h4>Estimated cost breakdown</h4>
      <dl>
        <div><dt>Illustrative assessable value</dt><dd>{money(result.totals.assessableValue)}</dd></div>
        <div><dt>Basic Customs Duty</dt><dd>{money(result.totals.basicCustomsDuty)}</dd></div>
        <div><dt>Social Welfare Surcharge</dt><dd>{money(result.totals.socialWelfareSurcharge)}</dd></div>
        <div><dt>Other customs levy / cess</dt><dd>{money(result.totals.otherCustomsLevy)}</dd></div>
        <div><dt>Illustrative IGST base</dt><dd>{money(result.totals.illustrativeIgstBase)}</dd></div>
        <div><dt>Import IGST</dt><dd>{money(result.totals.importIgst)}</dd></div>
        <div><dt>Total estimated customs duties</dt><dd>{money(result.totals.totalCustomsDuties)}</dd></div>
        <div><dt>Local charges</dt><dd>{money(result.totals.localCharges)}</dd></div>
        <div><dt><strong>Estimated landed cost</strong></dt><dd><strong>{money(result.totals.landedCost)}</strong></dd></div>
        <div><dt>Estimated landed cost per unit</dt><dd>{money(result.totals.perUnitLandedCost)}</dd></div>
      </dl>
    </div>}
    <button type="button" onClick={() => setShowFormula((value) => !value)} aria-expanded={showFormula}>{showFormula ? 'Hide' : 'Show'} calculation assumptions</button>
    {showFormula && <div><p>Assessable value = goods + freight + insurance + valuation additions (as entered).</p><p>BCD = assessable value × BCD rate. SWS = BCD × SWS rate. IGST base in this simplified model = assessable value + BCD + SWS + other levy; IGST = base × IGST rate.</p><p>Landed cost = assessable value + estimated customs duties + local charges. Actual customs valuation, tax bases, exemptions, trade remedies, product-specific levies and eligible concessions may differ.</p></div>}
    <p className="ish-tool-privacy">Check the correct HS classification, country of origin, customs notifications, exemption conditions and current rates with CBIC / ICEGATE or a qualified customs professional before placing an order. Rates are editable assumptions and are not pre-filled as legal advice.</p>
    <button type="button" onClick={() => setValues(INITIAL)}>Reset example values</button>
  </section>;
}
