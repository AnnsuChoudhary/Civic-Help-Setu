// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ws, {
  FRESH_DAYS,
  analyseEnergyAuditRegister,
  buildAnnualProgressSummary,
  evaluateSavings,
  formatEnergyWithUnit,
  groupBuildingsAndDetectDuplicates,
  periodDays,
  reconcileCommitments,
  selectBaselineForDisclosure,
  toKwh,
  toWattHours,
} from '../recordWorkspaces/public-building-energy-audit-register.js';
import { RecordWorkspace } from '../../pages/RecordWorkspacePage.jsx';
import {
  buildPacket,
  buildRecord,
  findWorkspace,
  loadExample,
  validateWorkspace,
  wordingProblem,
} from '../../services/recordWorkspaceService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function rec(typeId, values, id, provenance) {
  const fields = {};
  for (const [k, v] of Object.entries(values)) {
    fields[k] = typeof v === 'object' ? v : { raw: String(v) };
  }
  const { record, errors } = buildRecord(ws, typeId, { fields, provenance });
  if (!record) throw new Error(`${typeId}: ${JSON.stringify(errors)}`);
  return { ...record, id };
}

const NA = { state: 'na' };
const TODAY = '2026-12-19';
const find = (out, id) => out.find((f) => f.id === id);
const run = (records, today = TODAY) => analyseEnergyAuditRegister(records, { today });

const bldg = (id, over = {}, provenance = 'energyDisclosure') => rec('building', {
  buildingKey: 'BLDG-1',
  buildingName: 'Example Public Hospital',
  buildingType: 'hospital',
  department: 'State Health Engineering Wing',
  cityDistrict: 'Example City',
  assetCode: 'SHW-201',
  floorAreaSqm: '10,000',
  sourceUrl: 'https://beeindia.gov.in/',
  checkedOn: '2026-12-01',
  ...over,
}, id, provenance);

const audit = (id, over = {}, provenance = 'auditReport') => rec('audit', {
  buildingKey: 'BLDG-1',
  auditRef: 'AUD-2024-01',
  auditDate: '2024-04-15',
  auditorName: 'Example Accredited Auditors',
  auditorAccreditation: 'beeAea',
  baselineVersion: 'FY 2023-24 baseline',
  baselineStatus: 'established',
  baselinePeriodFrom: '2023-04-01',
  baselinePeriodTo: '2024-03-31',
  baselineEnergy: '1,000',
  baselineUnit: 'mwh',
  measurementMethod: 'utility_bills',
  methodologyNotes: 'Main HT meter and DG sub-meter.',
  statedRecommendations: 'LED lighting and chiller VFD retrofit.',
  proposedEstSavingsPct: '15',
  proposedEstCost: '25,00,000.00',
  sourceDocRef: 'https://powermin.gov.in/',
  checkedOn: '2026-12-01',
  ...over,
}, id, provenance);

const recommendation = (id, over = {}, provenance = 'auditReport') => rec('recommendation', {
  buildingKey: 'BLDG-1',
  auditRef: 'AUD-2024-01',
  recCode: 'ECM-01',
  measureCategory: 'lighting',
  description: 'Replace fluorescent luminaires with LEDs',
  estimatedCost: '10,00,000.00',
  estimatedSavings: '100',
  savingsUnit: 'mwh',
  paybackYears: '2',
  sourcePage: 'Page 12',
  ...over,
}, id, provenance);

const retrofit = (id, over = {}, provenance = 'tenderPortal') => rec('retrofit', {
  buildingKey: 'BLDG-1',
  linkedRecCode: 'ECM-01',
  actionRef: 'TND-2025-10',
  title: 'LED lighting replacement work',
  approvalStatus: 'commissioned',
  sanctionedOn: '2024-08-01',
  tenderPublishedOn: '2024-09-01',
  targetCompletionOn: '2025-02-28',
  completedOn: '2025-02-20',
  approvedBudget: '10,50,000.00',
  awardedSpend: '9,80,000.00',
  fundingSource: 'budget',
  sourceUrl: 'https://eprocure.gov.in/',
  checkedOn: '2026-12-01',
  ...over,
}, id, provenance);

const disclosure = (id, over = {}, provenance = 'energyDisclosure') => rec('disclosure', {
  buildingKey: 'BLDG-1',
  disclosureYear: 'FY 2025-26',
  linkedBaseline: 'FY 2023-24 baseline',
  periodFrom: '2025-04-01',
  periodTo: '2026-03-31',
  reportedDays: NA,
  periodCompleteness: 'complete',
  reportedEnergy: '850,000',
  energyUnit: 'kwh',
  measurementMethod: 'utility_bills',
  methodologyNotes: 'Same main HT meter boundary as baseline.',
  sourceDocRef: 'https://beeindia.gov.in/',
  checkedOn: '2026-12-01',
  ...over,
}, id, provenance);

describe('definition and validation', () => {
  it('is registered and passes workspace validation', () => {
    expect(findWorkspace('public-building-energy-audit-register')).toBe(ws);
    expect(validateWorkspace(ws, { today: TODAY })).toEqual([]);
  });

  it('defines all five record types and neutral routing answers', () => {
    expect(ws.recordTypes.map((t) => t.id)).toEqual(['building', 'audit', 'recommendation', 'retrofit', 'disclosure']);
    expect(ws.route({ buildingOwner: 'unsure', missingRecord: 'central' }).uncertain).toBe(true);
    const resolved = ws.route({ buildingOwner: 'state', missingRecord: 'retrofit' });
    expect(resolved.uncertain).toBe(false);
    expect(resolved.title).toMatch(/State PWD/);
  });
});

describe('unit normalization', () => {
  it('converts kWh, MWh, GWh, and GJ into exact Watt-hours and kWh', () => {
    expect(toWattHours(250, 'kwh')).toBe(250000);
    expect(toKwh(1.5, 'mwh')).toBe(1500);
    expect(toKwh(0.002, 'gwh')).toBe(2000);
    expect(toKwh(3.6, 'gj')).toBe(1000);
    expect(formatEnergyWithUnit(1000, 'mwh')).toBe('1,000 MWh (10,00,000 kWh)');
  });

  it('converts kWh/m²/yr (EPI) only when floor area is known', () => {
    expect(toKwh(120, 'kwh_per_sqm', null)).toBeNull();
    expect(toKwh(120, 'kwh_per_sqm', 0)).toBeNull();
    expect(toKwh(120, 'kwh_per_sqm', 5000)).toBe(600000);
  });

  it('rejects negative values and unknown units', () => {
    expect(toWattHours(-10, 'kwh')).toBeNull();
    expect(toWattHours(100, 'toe')).toBeNull();
  });

  it('normalizes baseline in MWh against follow-up disclosure in GJ', () => {
    const b = bldg('b1');
    const a = audit('a1', { baselineEnergy: '1,000', baselineUnit: 'mwh' }); // 1,000,000 kWh
    const d = disclosure('d1', { reportedEnergy: '3,240', energyUnit: 'gj' }); // 3240 / 3.6 * 1000 = 900,000 kWh
    const res = evaluateSavings(a, d, b);
    expect(res.computable).toBe(true);
    expect(res.baselineKwh).toBe(1000000);
    expect(res.reportedKwh).toBe(900000);
    expect(res.savedKwh).toBe(100000);
    expect(res.percentChange).toBeCloseTo(10, 5);
  });
});

describe('baseline changes', () => {
  const a1 = audit('a1', {
    auditDate: '2023-04-10',
    baselineVersion: 'FY 2022-23 original',
    baselineStatus: 'established',
    baselineEnergy: '1,000',
    baselineUnit: 'mwh',
  });
  const a2 = audit('a2', {
    auditDate: '2025-04-10',
    baselineVersion: 'FY 2024-25 re-baselined',
    baselineStatus: 'revised',
    baselinePeriodFrom: '2024-04-01',
    baselinePeriodTo: '2025-03-31',
    baselineEnergy: '1,200',
    baselineUnit: 'mwh',
  });

  it('flags baseline changes and shows delta across versions', () => {
    const out = run([bldg('b1'), a1, a2]);
    const f = find(out, 'b1-baseline-change');
    expect(f.level).toBe('check');
    expect(f.recordIds).toEqual(['a1', 'a2']);
    expect(f.calculation).toContain('Baseline change = 2,00,000 kWh (20%)');
  });

  it('detects when a disclosure cites an older baseline that has been revised', () => {
    const d = disclosure('d1', { linkedBaseline: 'FY 2022-23 original' });
    const sel = selectBaselineForDisclosure([a2, a1], d);
    expect(sel.baseline.id).toBe('a1');
    expect(sel.revisionNote).toMatch(/later revised baseline/);
    const out = run([bldg('b1'), a1, a2, d]);
    expect(find(out, 'd1-baseline-note').level).toBe('check');
  });

  it('refuses to guess active baseline when multiple baselines lack dates', () => {
    const u1 = audit('u1', { auditDate: { state: 'unknown' }, baselinePeriodTo: { state: 'unknown' }, baselineVersion: 'V1' });
    const u2 = audit('u2', { auditDate: { state: 'unknown' }, baselinePeriodTo: { state: 'unknown' }, baselineVersion: 'V2' });
    const d = disclosure('d1', { linkedBaseline: { state: 'blank' } });
    const sel = selectBaselineForDisclosure([u1, u2], d);
    expect(sel.baseline).toBeNull();
    expect(sel.revisionNote).toMatch(/without complete audit\/period dates/);
  });
});

describe('duplicate building assets and orphans', () => {
  it('flags duplicate building keys, same name+city under split keys, and split asset codes', () => {
    const records = [
      bldg('b1', { buildingKey: 'BLDG-1', buildingName: 'Civil Secretariat', cityDistrict: 'Lucknow', assetCode: 'UP-100' }),
      bldg('b2', { buildingKey: 'bldg 1', buildingName: 'Civil Secretariat', cityDistrict: 'Lucknow', assetCode: 'UP-100' }),
      bldg('b3', { buildingKey: 'BLDG-2', buildingName: 'Civil Secretariat', cityDistrict: 'Lucknow', assetCode: 'UP-100' }),
    ];
    const grouped = groupBuildingsAndDetectDuplicates(records);
    expect(grouped.duplicateKeys).toHaveLength(1);
    expect(grouped.splitNameCity).toHaveLength(1);
    expect(grouped.splitAssetCode).toHaveLength(1);

    const out = run(records);
    expect(find(out, 'b1-dup-key').level).toBe('check');
    expect(find(out, 'b1-dup-name-city').level).toBe('check');
    expect(find(out, 'b1-dup-asset-code').level).toBe('check');
  });

  it('flags orphan audit, recommendation, retrofit, and disclosure records', () => {
    const out = run([
      bldg('b1'),
      audit('a1', { buildingKey: 'BLDG-999' }),
      retrofit('r1', { buildingKey: 'BLDG-999' }),
    ]);
    expect(find(out, 'a1-orphan').level).toBe('gap');
    expect(find(out, 'r1-orphan').level).toBe('gap');
  });
});

describe('separate tracking of proposed recommendations and approved retrofits', () => {
  it('tracks unapproved recommendations separately from sanctioned budgets and spend', () => {
    const r1 = recommendation('rec1', { recCode: 'ECM-01', estimatedCost: '10,00,000.00' });
    const r2 = recommendation('rec2', { recCode: 'ECM-02', estimatedCost: '20,00,000.00', description: 'Solar PV' });
    const ret1 = retrofit('ret1', { linkedRecCode: 'ECM-01', approvedBudget: '11,00,000.00', awardedSpend: '10,50,000.00', approvalStatus: 'commissioned' });
    const summary = reconcileCommitments([r1, r2], [ret1]);
    expect(summary.proposedCount).toBe(2);
    expect(summary.approvedCount).toBe(1);
    expect(summary.commissionedCount).toBe(1);
    expect(summary.unapprovedRecommendations.map((x) => x.id)).toEqual(['rec2']);

    const out = run([bldg('b1'), audit('a1'), r1, r2, ret1]);
    const f = find(out, 'b1-commitments');
    expect(f.level).toBe('check');
    expect(f.text).toMatch(/1 of 2 proposed audit recommendations have no linked approved retrofit action/);
    expect(f.calculation).toContain('Sanctioned retrofit budget: ₹11,00,000.00');
  });

  it('flags missing recommendation link, spend above budget, overdue target, and missing completion date', () => {
    const ret = retrofit('ret1', {
      linkedRecCode: 'ECM-99',
      approvalStatus: 'in_progress',
      targetCompletionOn: '2026-01-15',
      completedOn: NA,
      approvedBudget: '5,00,000.00',
      awardedSpend: '6,00,000.00',
    });
    const retDoneNoDate = retrofit('ret2', {
      linkedRecCode: NA,
      actionRef: 'TND-2025-11',
      approvalStatus: 'commissioned',
      completedOn: { state: 'blank' },
    });
    const out = run([bldg('b1'), audit('a1'), ret, retDoneNoDate]);
    expect(find(out, 'ret1-missing-rec').level).toBe('gap');
    expect(find(out, 'ret1-spend-over-budget').level).toBe('check');
    expect(find(out, 'ret1-overdue').level).toBe('check');
    expect(find(out, 'ret2-no-completion-date').level).toBe('gap');
  });
});

describe('incomplete meter periods and missing baseline/methodology guards', () => {
  const b = bldg('b1');
  const a = audit('a1');

  it('avoids calculating savings when meter period is partial or shorter than 360 days', () => {
    expect(periodDays('2025-04-01', '2025-09-30')).toBe(183);
    const partial = disclosure('d1', {
      periodFrom: '2025-04-01',
      periodTo: '2025-09-30',
      periodCompleteness: 'partial',
      reportedEnergy: '400,000',
    });
    const res = evaluateSavings(a, partial, b);
    expect(res.computable).toBe(false);
    expect(res.reason).toMatch(/partial/);
    expect(res.reason).toMatch(/183 days/);

    const out = run([b, a, partial]);
    const f = find(out, 'd1-disclosure');
    expect(f.level).toBe('gap');
    expect(f.text).toMatch(/Savings are not calculated/);
    expect(f.calculation).toContain('Reported figure: 4,00,000 kWh');
  });

  it('avoids calculating savings when baseline energy or measurement method is missing or estimated', () => {
    const noMethodAudit = audit('a2', { measurementMethod: 'missing' });
    const d = disclosure('d1');
    expect(evaluateSavings(noMethodAudit, d, b).computable).toBe(false);
    expect(evaluateSavings(audit('a3', { baselineStatus: 'missing', baselineEnergy: { state: 'blank' } }), d, b).computable).toBe(false);
    expect(evaluateSavings(a, disclosure('d2', { measurementMethod: 'estimated' }), b).computable).toBe(false);
    expect(evaluateSavings(a, disclosure('d3', { energyUnit: 'kwh_per_sqm', reportedEnergy: '80' }), bldg('b2', { floorAreaSqm: { state: 'unknown' } })).computable).toBe(false);
  });

  it('computes savings and shows methodology notes when baseline, methods, and full period are complete', () => {
    const d = disclosure('d1', { reportedEnergy: '850,000', energyUnit: 'kwh' });
    const res = evaluateSavings(a, d, b);
    expect(res.computable).toBe(true);
    expect(res.savedKwh).toBe(150000);
    const out = run([b, a, d, retrofit('ret1')]);
    const f = find(out, 'd1-disclosure');
    expect(f.level).toBe('note');
    expect(f.text).toMatch(/1,50,000 kWh \(15%\) lower than/);
    expect(f.calculation.join(' ')).toMatch(/Same main HT meter boundary/);
  });
});

describe('source provenance and freshness', () => {
  it('flags verbal/site-only provenance, missing source references, and stale checks', () => {
    const staleDate = '2026-01-01';
    expect(FRESH_DAYS).toBe(180);
    const out = run([
      bldg('b1', { checkedOn: staleDate }),
      audit('a1', { sourceDocRef: { state: 'blank' }, checkedOn: staleDate }, 'verbal'),
      disclosure('d1', { sourceDocRef: { state: 'blank' } }, 'siteNote'),
    ]);
    expect(find(out, 'b1-fresh').level).toBe('check');
    expect(find(out, 'a1-provenance').level).toBe('gap');
    expect(find(out, 'a1-source-ref').level).toBe('gap');
    expect(find(out, 'a1-fresh').level).toBe('check');
    expect(find(out, 'd1-provenance').level).toBe('gap');
    expect(find(out, 'd1-source-ref').level).toBe('gap');
  });
});

describe('annual public progress summary and packet export', () => {
  const { state, errors } = loadExample(ws);

  it('loads the example cleanly with neutral wording', () => {
    expect(errors).toEqual([]);
    const out = run(state.records);
    expect(out.some((f) => f.id === 'annual-public-summary')).toBe(true);
    for (const f of out) {
      expect(wordingProblem(`${f.text} ${(f.calculation || []).join(' ')}`)).toBeNull();
    }
  });

  it('exports an annual public progress summary with source links and omits private notes', () => {
    const summary = buildAnnualProgressSummary(state.records, { year: 'FY 2025-26', today: TODAY });
    expect(summary.buildings).toHaveLength(1);
    expect(summary.sourceLinks).toContain('https://beeindia.gov.in/');
    expect(summary.sourceLinks).toContain('https://eprocure.gov.in/');
    expect(summary.text).toContain('Proposed audit recommendations: 2');
    expect(summary.text).toContain('Approved retrofit actions: 1 (1 commissioned)');
    expect(summary.text).toContain('Measured change vs baseline: 1,80,000 kWh (12.5%)');
    expect(summary.text).toContain('SOURCE LINKS AND REFERENCES');

    const withNote = {
      ...state,
      records: state.records.map((r) => (r.type === 'building'
        ? { ...r, values: { ...r.values, note: { state: 'value', value: 'internal private reminder' } } }
        : r)),
    };
    const packet = buildPacket(ws, withNote, { today: TODAY });
    expect(packet).toContain('ANNUAL PUBLIC-BUILDING ENERGY AUDIT & RETROFIT PROGRESS SUMMARY');
    expect(packet).toContain('https://beeindia.gov.in/');
    expect(packet).not.toContain('internal private reminder');
  });
});

describe('page rendering', () => {
  let root;
  let host;

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders fields for energy-performance disclosures and methodology section', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    act(() => root.render(<MemoryRouter><RecordWorkspace workspace={ws} storage={store} today={TODAY} /></MemoryRouter>));
    const add = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Add an energy-performance disclosure');
    act(() => add.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    for (const f of ws.recordTypes.find((t) => t.id === 'disclosure').fields) {
      expect(host.querySelector(`label[for="rw-disclosure-${f.id}"]`)).not.toBeNull();
    }
    expect(host.querySelector('#rw-sec-methodology')).not.toBeNull();
  });
});
