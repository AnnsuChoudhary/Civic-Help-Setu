// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ws, {
  FRESH_DAYS,
  analyseMasterPlan,
  convertWebMercatorToWgs84,
  evaluateDeadline,
  matchPlanRecord,
  normalizeParcelId,
  parcelLookupFindings,
  parseParcelParts,
  resolveAmendedPlanVersions,
  routeMasterPlan,
  validateMapProjection,
} from '../recordWorkspaces/master-plan-zoning-objection-explorer.js';
import { RecordWorkspace } from '../../pages/RecordWorkspacePage.jsx';
import {
  buildChronology,
  buildPacket,
  buildRecord,
  compareRecords,
  findWorkspace,
  loadExample,
  validateWorkspace,
  wordingProblem,
} from '../../services/recordWorkspaceService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function rec(typeId, values, id, provenance = 'gazette') {
  const fields = {};
  for (const [k, v] of Object.entries(values)) {
    fields[k] = typeof v === 'object' ? v : { raw: String(v) };
  }
  const { record, errors } = buildRecord(ws, typeId, { fields, provenance });
  if (!record) throw new Error(`${typeId}: ${JSON.stringify(errors)}`);
  return { ...record, id };
}

const NA = { state: 'na' };
const UNK = { state: 'unknown' };
const find = (out, id) => out.find((f) => f.id === id);
const run = (records, today = '2026-12-19') => analyseMasterPlan(records, { today });

const plan = (id, over = {}, provenance = 'gazette') => rec('planVersion', {
  planKey: 'MP-2041-Z7',
  planTitle: 'Example City Master Plan 2041',
  versionLabel: 'Draft MP-2041 v1',
  planStage: 'proposed_draft',
  issuingAuthority: 'Example Urban Development Authority',
  affectedZone: 'Zone 7',
  gazetteRef: 'EUDA/2026/01',
  notificationDate: '2026-11-01',
  hearingDate: '2026-12-28',
  hearingVenue: 'Civic Hall',
  objectionDeadline: '2026-12-22',
  submissionChannel: 'online_portal',
  submissionDetails: 'Submit via EUDA Draft Portal or Counter 2',
  mapSheetRef: 'SHEET-Z7-04',
  projectionCrs: 'wgs84_lonlat',
  totalPages: '50',
  sourceUrl: 'https://tcpo.gov.in/',
  checkedOn: '2026-12-15',
  ...over,
}, id, provenance);

const zoning = (id, over = {}, provenance = 'authorityPortal') => rec('zoningChange', {
  planKey: 'MP-2041-Z7',
  versionLabel: 'Draft MP-2041 v1',
  affectedZone: 'Zone 7',
  parcelId: 'Survey No. 142/1',
  mapSheetRef: 'SHEET-Z7-04',
  mapGridCell: 'C-4',
  projectionCrs: 'wgs84_lonlat',
  utmZone: NA,
  coordXOrLon: '77.2167',
  coordYOrLat: '28.6315',
  priorApprovedZoning: 'park_open_space',
  priorZoningDetail: 'Neighbourhood Park',
  proposedDraftZoning: 'transport_road',
  proposedZoningDetail: 'Proposed 24 m link road',
  changeStatus: 'proposed_only',
  effectiveOrNoticeDate: '2026-11-01',
  sourceCitation: 'Draft Schedule p. 12, Item 4',
  ...over,
}, id, provenance);

const extract = (id, over = {}, provenance = 'gazette') => rec('noticeExtract', {
  docLabel: 'Draft MP-2041 v1',
  item: 'objectionDeadline',
  page: '3',
  words: 'Objections may be submitted up to 2026-12-22.',
  dateValue: '2026-12-22',
  confidence: 'exact',
  reviewed: 'yes',
  ...over,
}, id, provenance);

const objection = (id, over = {}, provenance = 'own') => rec('objectionDraft', {
  planKey: 'MP-2041-Z7',
  parcelId: 'Survey No. 142/1',
  mapSheetRef: 'SHEET-Z7-04',
  groundCategory: 'eco_flood_risk',
  factualGrounds: 'Sheet SHEET-Z7-04 proposes a 24 m road over Survey No. 142/1, currently approved as Neighbourhood Park.',
  requestedChange: 'Retain Survey No. 142/1 as Park and Open Space.',
  supportingCitation: 'Approved MP-2021 Sheet 04; Draft Schedule p. 12',
  chosenChannel: 'online_portal',
  submittedOn: NA,
  acknowledgementRef: NA,
  privateNote: NA,
  ...over,
}, id, provenance);

describe('definition and legal process separation', () => {
  it('is registered and passes workspace validation', () => {
    expect(findWorkspace('master-plan-zoning-objection-explorer')).toBe(ws);
    expect(validateWorkspace(ws)).toEqual([]);
  });

  it('distinguishes master-plan zoning notices from cadastral demarcation and land acquisition', () => {
    const z = routeMasterPlan({ processKind: 'zoning_notice', planStatus: 'draft_open', goal: 'prepare_objection' });
    expect(z.uncertain).toBe(false);
    expect(z.title).toMatch(/Master-plan zoning/);

    const cad = routeMasterPlan({ processKind: 'cadastral_demarcation', planStatus: 'draft_open', goal: 'compare_zoning' });
    expect(cad.text).toMatch(/Revenue or Survey and Land Records/i);

    const acq = routeMasterPlan({ processKind: 'land_acquisition', planStatus: 'draft_open', goal: 'compare_zoning' });
    expect(acq.text).toMatch(/RFCTLARR Act, 2013/);

    const unsure = routeMasterPlan({ processKind: 'unsure', planStatus: 'unsure', goal: 'unsure' });
    expect(unsure.uncertain).toBe(true);
  });

  it('distinguishes proposed draft zoning from approved/current zoning in status checks', () => {
    const draftPlan = plan('p1');
    const proposed = zoning('z1', { parcelId: 'Plot 1', changeStatus: 'proposed_only' });
    const badStatus = zoning('z2', { parcelId: 'Plot 2', changeStatus: 'approved_final' });
    const out = run([draftPlan, proposed, badStatus]);
    expect(find(out, 'MP-2041-Z7-proposed-status').text).toMatch(/NOT yet in force/);
    expect(find(out, 'z1-zoning-diff').text).toMatch(/PROPOSED change \(not yet in force\)/);
    expect(find(out, 'z2-status-stage-mismatch').level).toBe('check');
    expect(find(out, 'z2-zoning-diff').text).toMatch(/PROPOSED change \(not yet in force\)/);
  });
});

describe('map projection', () => {
  it('accepts valid WGS-84 coordinates inside India bounds', () => {
    const res = validateMapProjection(zoning('z1', { projectionCrs: 'wgs84_lonlat', coordXOrLon: '77.2167', coordYOrLat: '28.6315' }));
    expect(res.valid).toBe(true);
    expect(res.findings).toEqual([]);
  });

  it('flags swapped latitude and longitude in WGS-84', () => {
    const res = validateMapProjection(zoning('z1', { projectionCrs: 'wgs84_lonlat', coordXOrLon: '28.6315', coordYOrLat: '77.2167' }));
    expect(res.valid).toBe(false);
    expect(res.findings[0].id).toBe('z1-coords-swapped');
  });

  it('flags WGS-84 coordinates outside India bounds and degree values declared as EPSG:3857', () => {
    const outside = validateMapProjection(zoning('z1', { projectionCrs: 'wgs84_lonlat', coordXOrLon: '-74.006', coordYOrLat: '40.7128' }));
    expect(outside.valid).toBe(false);
    expect(outside.findings[0].id).toBe('z1-out-of-bounds');

    const mismatch = validateMapProjection(zoning('z2', { projectionCrs: 'epsg_3857', coordXOrLon: '77.2167', coordYOrLat: '28.6315' }));
    expect(mismatch.valid).toBe(false);
    expect(mismatch.findings[0].id).toBe('z2-crs-mismatch');
  });

  it('converts Web Mercator (EPSG:3857) metres to WGS-84 and validates India bounds', () => {
    const wgs = convertWebMercatorToWgs84(8595724, 3328794);
    expect(wgs).not.toBeNull();
    expect(wgs.lat).toBeGreaterThan(28);
    expect(wgs.lon).toBeGreaterThan(77);

    const validMerc = validateMapProjection(zoning('z1', { projectionCrs: 'epsg_3857', coordXOrLon: '8595724', coordYOrLat: '3328794' }));
    expect(validMerc.valid).toBe(true);
    expect(validMerc.findings).toEqual([]);

    expect(convertWebMercatorToWgs84(25000000, 1000)).toBeNull();
    const outRange = validateMapProjection(zoning('z2', { projectionCrs: 'epsg_3857', coordXOrLon: '20040000', coordYOrLat: '3328794' }));
    expect(outRange.valid).toBe(false);
    expect(outRange.findings[0].id).toBe('z2-mercator-range');
  });

  it('checks UTM zone and bounds, local survey grids, missing CRS, partial coords, and mixed projections', () => {
    const goodUtm = validateMapProjection(zoning('z1', { projectionCrs: 'utm_wgs84', utmZone: '43N', coordXOrLon: '716500', coordYOrLat: '3168500' }));
    expect(goodUtm.valid).toBe(true);

    const missingZone = validateMapProjection(zoning('z2', { projectionCrs: 'utm_wgs84', utmZone: NA, coordXOrLon: '716500', coordYOrLat: '3168500' }));
    expect(missingZone.findings[0].id).toBe('z2-utm-zone');

    const badUtm = validateMapProjection(zoning('z3', { projectionCrs: 'utm_wgs84', utmZone: '43N', coordXOrLon: '950000', coordYOrLat: '3168500' }));
    expect(badUtm.findings[0].id).toBe('z3-utm-bounds');

    const local = validateMapProjection(zoning('z4', { projectionCrs: 'local_grid', coordXOrLon: '1240', coordYOrLat: '860' }));
    expect(local.findings[0].id).toBe('z4-local-grid');

    const noCrs = validateMapProjection(zoning('z5', { projectionCrs: UNK, coordXOrLon: '77.2', coordYOrLat: '28.6' }));
    expect(noCrs.findings[0].id).toBe('z5-crs-missing');

    const partial = validateMapProjection(zoning('z6', { coordXOrLon: '77.2', coordYOrLat: UNK }));
    expect(partial.findings[0].id).toBe('z6-partial-coords');

    const zero = validateMapProjection(zoning('z7', { coordXOrLon: '0', coordYOrLat: '0' }));
    expect(zero.findings[0].id).toBe('z7-zero-coords');

    const mixedOut = run([
      plan('p1'),
      zoning('zA', { parcelId: 'Plot 1', projectionCrs: 'wgs84_lonlat', coordXOrLon: '77.2167', coordYOrLat: '28.6315' }),
      zoning('zB', { parcelId: 'Plot 2', projectionCrs: 'epsg_3857', coordXOrLon: '8595724', coordYOrLat: '3328794' }),
    ]);
    expect(find(mixedOut, 'mp-2041-z7-mixed-crs').level).toBe('check');
  });
});

describe('amended plan versions', () => {
  const prior = plan('p0', { versionLabel: 'Approved MP-2021', planStage: 'prior_approved', notificationDate: '2021-03-10', objectionDeadline: NA, hearingDate: NA, submissionChannel: NA, submissionDetails: NA });
  const v1 = plan('p1', { versionLabel: 'Draft v1', notificationDate: '2026-10-15', objectionDeadline: '2026-12-10' });
  const corr = plan('p2', { versionLabel: 'Corrigendum 1', planStage: 'amended_draft', notificationDate: '2026-12-01', objectionDeadline: '2026-12-25' });

  it('picks the latest notified draft/corrigendum and shows amended deadline history', () => {
    const groups = resolveAmendedPlanVersions([corr, prior, v1]);
    expect(groups).toHaveLength(1);
    expect(groups[0].draftSettled).toBe(true);
    expect(groups[0].latestDraft.id).toBe('p2');
    expect(groups[0].latestApproved.id).toBe('p0');

    const out = run([prior, v1, corr], '2026-12-19');
    expect(find(out, 'p2-amended-version').calculation).toHaveLength(2);
    expect(find(out, 'p2-deadline-amended').text).toContain('2026-12-25');
    expect(find(out, 'p2-deadline').calculation).toContain('2026-12-25 - 2026-12-19 = 6 day(s)');
  });

  it('refuses to pick a latest draft when amended notices conflict on the same date or lack a date', () => {
    const sameDay = plan('p2', { versionLabel: 'Corrigendum 1', planStage: 'amended_draft', notificationDate: '2026-10-15', objectionDeadline: '2026-12-30' });
    expect(find(run([v1, sameDay]), 'MP-2041-Z7-version-conflict').level).toBe('gap');

    const undated = plan('p3', { versionLabel: 'Corrigendum 2', planStage: 'amended_draft', notificationDate: UNK, objectionDeadline: '2026-12-30' });
    expect(find(run([v1, undated]), 'MP-2041-Z7-version-conflict').level).toBe('gap');
  });

  it('distinguishes a final notified plan from draft notices and flags newer draft notices', () => {
    const finalPlan = plan('p3', { versionLabel: 'Final MP-2041', planStage: 'final_notified', notificationDate: '2026-12-18', objectionDeadline: NA });
    const out = run([v1, finalPlan]);
    expect(find(out, 'p3-final-status').level).toBe('note');

    const newerDraft = plan('p4', { versionLabel: 'Draft Mod 2', planStage: 'proposed_draft', notificationDate: '2026-12-19', objectionDeadline: '2027-01-20' });
    const out2 = run([finalPlan, newerDraft]);
    expect(find(out2, 'p3-final-status').level).toBe('check');
  });
});

describe('parcel lookup ambiguity', () => {
  it('normalizes parcel prefixes while preserving sub-divisions', () => {
    expect(normalizeParcelId('Survey No. 142/1')).toBe('142/1');
    expect(normalizeParcelId('Sy. No. 142 / A')).toBe('142/a');
    expect(parseParcelParts('Plot No. 45')).toEqual({ full: '45', parent: '45', hasSubdivision: false });
    expect(parseParcelParts('Khasra 142/2')).toEqual({ full: '142/2', parent: '142', hasSubdivision: true });
  });

  it('flags missing map sheets, cross-sheet collisions, parent/sub-division ambiguity, and conflicting entries', () => {
    const noSheet = zoning('z0', { mapSheetRef: UNK });
    expect(find(parcelLookupFindings([noSheet], []), 'z0-sheet-missing').level).toBe('gap');

    const s1 = zoning('z1', { parcelId: 'Plot 12', affectedZone: 'Zone 7', mapSheetRef: 'SHEET-07' });
    const s2 = zoning('z2', { parcelId: 'Plot 12', affectedZone: 'Zone 9', mapSheetRef: 'SHEET-09' });
    expect(find(parcelLookupFindings([s1, s2], []), 'z1-parcel-ambiguous-sheet').level).toBe('check');

    const parent = zoning('z3', { parcelId: 'Survey 142', mapSheetRef: 'SHEET-04' });
    const sub1 = zoning('z4', { parcelId: 'Survey 142/1', mapSheetRef: 'SHEET-04' });
    expect(find(parcelLookupFindings([parent, sub1], []), 'z3-parcel-subdivision').level).toBe('check');

    const dupA = zoning('z5', { parcelId: 'Plot 99', mapSheetRef: 'SHEET-01', proposedDraftZoning: 'commercial' });
    const dupB = zoning('z6', { parcelId: 'Plot 99', mapSheetRef: 'SHEET-01', proposedDraftZoning: 'transport_road' });
    expect(find(parcelLookupFindings([dupA, dupB], []), 'z5-parcel-conflict').level).toBe('check');
  });

  it('detects unmatched, missing-sheet, and ambiguous parcel lookups from objection drafts', () => {
    const sub1 = zoning('z1', { parcelId: 'Survey 142/1', mapSheetRef: 'SHEET-04' });
    const sub2 = zoning('z2', { parcelId: 'Survey 142/2', mapSheetRef: 'SHEET-04' });
    const s1 = zoning('z3', { parcelId: 'Plot 12', affectedZone: 'Zone 7', mapSheetRef: 'SHEET-07' });
    const s2 = zoning('z4', { parcelId: 'Plot 12', affectedZone: 'Zone 9', mapSheetRef: 'SHEET-09' });

    const objParent = objection('o1', { parcelId: 'Survey 142', mapSheetRef: 'SHEET-04' });
    expect(find(parcelLookupFindings([sub1, sub2], [objParent]), 'o1-obj-ambiguous-subdivision').level).toBe('check');

    const objNoSheet = objection('o2', { parcelId: 'Plot 12', mapSheetRef: UNK });
    const res2 = parcelLookupFindings([s1, s2], [objNoSheet]);
    expect(find(res2, 'o2-obj-sheet-missing').level).toBe('gap');
    expect(find(res2, 'o2-obj-ambiguous-lookup').level).toBe('check');

    const objMissing = objection('o3', { parcelId: 'Plot 999', mapSheetRef: 'SHEET-04' });
    expect(find(parcelLookupFindings([sub1], [objMissing]), 'o3-obj-unmatched-parcel').level).toBe('gap');
  });
});

describe('deadline boundaries', () => {
  it('evaluates open, closing soon, due today (0 days), and 1 day past (-1) boundaries', () => {
    expect(evaluateDeadline('2026-12-30', '2026-12-19', '2026-11-15')).toEqual({ daysLeft: 11, windowDays: 45, status: 'open' });
    expect(evaluateDeadline('2026-12-22', '2026-12-19')).toEqual({ daysLeft: 3, windowDays: null, status: 'closing_soon' });
    expect(evaluateDeadline('2026-12-19', '2026-12-19')).toEqual({ daysLeft: 0, windowDays: null, status: 'due_today' });
    expect(evaluateDeadline('2026-12-18', '2026-12-19')).toEqual({ daysLeft: -1, windowDays: null, status: 'passed' });
  });

  it('surfaces deadline boundary findings, date inversion, submission timing, and stale online checks', () => {
    const dueToday = plan('p1', { objectionDeadline: '2026-12-19' });
    expect(find(run([dueToday], '2026-12-19'), 'p1-deadline').text).toMatch(/Today \(2026-12-19\) is the last date/);

    const oneDayPast = plan('p2', { objectionDeadline: '2026-12-18' });
    expect(find(run([oneDayPast], '2026-12-19'), 'p2-deadline').text).toMatch(/passed 1 day ago/);

    const inverted = plan('p3', { notificationDate: '2026-12-20', objectionDeadline: '2026-12-15' });
    expect(find(run([inverted], '2026-12-19'), 'p3-date-order').level).toBe('check');

    const active = plan('p4', { objectionDeadline: '2026-12-19', checkedOn: '2026-01-01' });
    const onLastDay = objection('o1', { submittedOn: '2026-12-19', acknowledgementRef: 'ACK-01' });
    const oneDayLate = objection('o2', { submittedOn: '2026-12-20' });
    const out = run([active, zoning('z1'), onLastDay, oneDayLate], '2026-12-19');
    expect(find(out, 'o1-submitted-boundary').level).toBe('note');
    expect(find(out, 'o2-submitted-late').level).toBe('check');
    expect(find(out, 'p4-fresh').calculation[0]).toContain(`re-check after ${FRESH_DAYS}`);
  });
});

describe('document citations', () => {
  it('matches extracts to plan versions and flags missing docs, missing/invalid pages, summaries, and missing objection citations', () => {
    const p = plan('p1', { totalPages: '20' });
    expect(matchPlanRecord('draft mp-2041  v1', [p])).toBe(p);
    expect(matchPlanRecord('MP-2041-Z7', [p])).toBe(p);

    const missingDoc = extract('e1', { docLabel: 'Unknown Notice v9' });
    const missingPage = extract('e2', { page: UNK });
    const pagePastEnd = extract('e3', { page: '25' });
    const ownSummary = extract('e4', { confidence: 'summary' });
    const unreviewedScan = extract('e5', { confidence: 'typed', reviewed: 'no' });
    const missingObjCite = objection('o1', { supportingCitation: UNK });
    const orphanZoning = zoning('z1', { planKey: 'OTHER-PLAN' });

    const out = run([p, missingDoc, missingPage, pagePastEnd, ownSummary, unreviewedScan, missingObjCite, orphanZoning]);
    expect(find(out, 'e1-doc').level).toBe('gap');
    expect(find(out, 'e2-page').level).toBe('gap');
    expect(find(out, 'e3-page').level).toBe('check');
    expect(find(out, 'e4-summary').text).toMatch(/published notice and map sheet always decide/);
    expect(find(out, 'e5-typed').level).toBe('note');
    expect(find(out, 'o1-citation-missing').level).toBe('gap');
    expect(find(out, 'z1-plan-missing').level).toBe('gap');
  });
});

describe('example, comparison, chronology, privacy guard, and packet', () => {
  const { state, errors } = loadExample(ws);

  it('loads the invented example cleanly and produces neutral findings', () => {
    expect(errors).toEqual([]);
    const out = run(state.records, ws.example.today);
    expect(out.length).toBeGreaterThan(0);
    for (const f of out) {
      expect(wordingProblem(`${f.text} ${(f.calculation || []).join(' ')}`)).toBeNull();
    }
  });

  it('compares two plan versions and builds date chronology', () => {
    const plans = state.records.filter((r) => r.type === 'planVersion');
    const diff = compareRecords(ws, plans[1], plans[2]);
    const dlRow = diff.find((d) => d.field === 'objectionDeadline');
    expect(dlRow.before).toBe('2026-12-10');
    expect(dlRow.after).toBe('2026-12-21');

    const { dated } = buildChronology(ws, state.records);
    expect(dated[0].date).toBe('2021-03-10');
    expect(dated.some((e) => e.date === '2026-12-21')).toBe(true);
  });

  it('rejects personal identifiers in objection text and omits private notes from packets', () => {
    const bad = buildRecord(ws, 'objectionDraft', {
      provenance: 'own',
      fields: {
        planKey: { raw: 'MP-2041-Z7' },
        parcelId: { raw: 'Survey 142/1' },
        mapSheetRef: { raw: 'SHEET-04' },
        groundCategory: { raw: 'map_sheet_error' },
        factualGrounds: { raw: 'Call me on 9876543210 or email resident@example.com' },
        requestedChange: { raw: 'Retain park zoning.' },
        supportingCitation: { raw: 'Sheet 04' },
        chosenChannel: { raw: 'online_portal' },
        submittedOn: NA,
        acknowledgementRef: NA,
        privateNote: NA,
      },
    });
    expect(bad.record).toBeNull();
    expect(bad.errors.factualGrounds).toMatch(/phone number|e-mail/);

    const withPrivate = {
      ...state,
      records: state.records.map((r) =>
        r.type === 'objectionDraft'
          ? { ...r, values: { ...r.values, privateNote: { state: 'value', value: 'check with neighbour before hearing' } } }
          : r,
      ),
    };
    const packet = buildPacket(ws, withPrivate, { today: ws.example.today });
    expect(packet).toContain('Survey No. 142/1');
    expect(packet).toContain('DRAFT-SHEET-Z7-04');
    expect(packet).not.toContain('check with neighbour before hearing');
  });
});

describe('page', () => {
  let root;
  let host;

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders process routing, objection checklist, record forms, findings, and official sources', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    act(() => root.render(<MemoryRouter><RecordWorkspace workspace={ws} storage={store} today="2026-12-19" /></MemoryRouter>));

    expect(host.querySelector('h1').textContent).toBe(ws.title);
    expect(host.querySelector('#rw-questions').textContent).toBe(ws.questionsTitle);
    expect(host.querySelector('#rw-sec-objectionWorksheet').textContent).toBe('Factual objection preparation checklist');

    const addZoning = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Add a zoning change comparison');
    expect(addZoning).toBeDefined();
    act(() => addZoning.dispatchEvent(new MouseEvent('click', { bubbles: true })));

    for (const f of ws.recordTypes.find((t) => t.id === 'zoningChange').fields) {
      expect(host.querySelector(`#rw-zoningChange-${f.id}`)).not.toBeNull();
      expect(host.querySelector(`label[for="rw-zoningChange-${f.id}"]`)).not.toBeNull();
    }
    expect(host.querySelector('section[aria-labelledby="rw-findings"] [aria-live="polite"]')).not.toBeNull();
    expect([...host.querySelectorAll('h2')].map((h) => h.textContent)).toContain('Official sources');
  });
});
