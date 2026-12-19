// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ws, {
  analyseBiomedicalWaste,
  diffCategories,
} from '../recordWorkspaces/biomedical-waste-facility-explorer.js';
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

function rec(typeId, values, id, provenance = 'spcbPortal') {
  const fields = {};
  for (const [k, v] of Object.entries(values)) fields[k] = typeof v === 'object' ? v : { raw: String(v) };
  const { record, errors } = buildRecord(ws, typeId, { fields, provenance });
  if (!record) throw new Error(`${typeId}: ${JSON.stringify(errors)}`);
  return { ...record, id };
}

const NA = { state: 'na' };
const find = (out, id) => out.find((f) => f.id === id);
const run = (records, today = '2026-12-19') => analyseBiomedicalWaste(records, { today });

const fac = (id, over = {}) => rec('facility', {
  facilityKey: 'CBWTF-1',
  facilityName: 'Example Bio-Waste Facility',
  facilityType: 'cbwtf',
  spcbName: 'Example SPCB',
  district: 'North District',
  facilityCode: 'SPCB-101',
  ...over,
}, id);

const auth = (id, over = {}) => rec('authorization', {
  facilityKey: 'CBWTF-1',
  authStatus: 'granted',
  authNumber: 'SPCB/BMW/2024/01',
  versionLabel: 'Auth 2024',
  issuedOn: '2024-01-01',
  validFrom: '2024-01-01',
  validTo: '2027-01-01',
  catYellow: 'yes',
  catRed: 'yes',
  catWhite: 'yes',
  catBlue: 'no',
  sourceWording: 'Authorized for Yellow, Red, White categories.',
  sourcePages: 'Page 1',
  extractionSource: 'exact',
  ocrChecked: 'yes',
  checkedOn: NA,
  ...over,
}, id);

const ord = (id, over = {}) => rec('order', {
  facilityKey: 'CBWTF-1',
  orderKind: 'inspection',
  orderRef: 'SPCB/INSP/2026/10',
  linkedAuthNumber: 'SPCB/BMW/2024/01',
  targetOrderRef: NA,
  authority: 'spcb',
  issuedOn: '2026-08-01',
  effectiveFrom: '2026-08-01',
  stayUntil: NA,
  deadlineOn: NA,
  sourceWording: 'Inspection direction regarding stack emission sampling.',
  extractionSource: 'exact',
  ocrChecked: 'yes',
  checkedOn: NA,
  ...over,
}, id);

const corr = (id, over = {}) => rec('correction', {
  facilityKey: 'CBWTF-1',
  issueKind: 'outdatedDoc',
  affectedDocRef: 'SPCB/BMW/2024/01',
  description: 'Portal still displays expired 2021 authorization instead of 2024 renewal.',
  sentTo: 'spcb',
  sentOn: NA,
  acknowledgementRef: NA,
  replyOn: NA,
  ...over,
}, id, 'own');

describe('definition and validation', () => {
  it('is registered and passes validateWorkspace', () => {
    expect(findWorkspace('biomedical-waste-facility-explorer')).toBe(ws);
    expect(validateWorkspace(ws)).toEqual([]);
  });

  it('indexes facility, authorization number, waste categories, and validity period', () => {
    const out = run([fac('f1'), auth('a1', { validTo: '2027-06-01' })]);
    expect(find(out, 'a1-valid').level).toBe('note');
    expect(find(out, 'a1-valid').calculation).toEqual(['2027-06-01 - 2026-12-19 = 164 days']);
  });
});

describe('authorization renewals, validity, and category changes', () => {
  it('highlights expiring and expired authorizations and invalid date ranges', () => {
    expect(find(run([fac('f1'), auth('a1', { validTo: '2027-01-10' })]), 'a1-expiring').level).toBe('check');
    expect(find(run([fac('f1'), auth('a1', { validTo: '2026-12-01' })]), 'a1-expired').level).toBe('check');
    expect(find(run([fac('f1'), auth('a1', { validFrom: '2026-06-01', validTo: '2026-05-01' })]), 'a1-bad-dates').level).toBe('check');
    expect(find(run([fac('f1'), auth('a1', { validTo: { state: 'unknown' } })]), 'a1-no-validto').level).toBe('gap');
  });

  it('tracks continuous renewals and flags uncovered gaps between renewal validity periods', () => {
    const f = fac('f1');
    const a1 = auth('a1', { versionLabel: 'Auth v1', issuedOn: '2023-03-15', validFrom: '2023-04-01', validTo: '2026-03-31' });
    const a2Continuous = auth('a2', { authStatus: 'renewed', authNumber: 'SPCB/BMW/2026/02', versionLabel: 'Renewal v2', issuedOn: '2026-04-02', validFrom: '2026-04-01', validTo: '2029-03-31' });
    const outCont = run([f, a1, a2Continuous]);
    expect(find(outCont, 'a2-renewal-continuous').level).toBe('note');

    const a2Gap = auth('a2', { authStatus: 'renewed', authNumber: 'SPCB/BMW/2026/02', versionLabel: 'Renewal v2', issuedOn: '2026-05-10', validFrom: '2026-05-10', validTo: '2029-05-09' });
    const outGap = run([f, a1, a2Gap]);
    expect(find(outGap, 'a2-renewal-gap').level).toBe('check');
    expect(find(outGap, 'a2-renewal-gap').calculation).toEqual(['2026-05-10 - 2026-03-31 - 1 = 39 uncovered days']);
  });

  it('detects permitted waste category changes across authorization versions', () => {
    const a1 = auth('a1', { issuedOn: '2023-03-15', validFrom: '2023-04-01', validTo: '2026-03-31', catYellow: 'yes', catRed: 'yes', catWhite: 'yes', catBlue: 'no' });
    const a2 = auth('a2', { authStatus: 'amended', authNumber: 'SPCB/BMW/2026/02', versionLabel: 'Amendment 2026', issuedOn: '2026-06-01', validFrom: '2026-06-01', validTo: '2029-03-31', catYellow: 'yes', catRed: 'no', catWhite: 'yes', catBlue: 'yes' });
    expect(diffCategories(a1, a2)).toEqual([
      'Red (contaminated recyclable plastics and tubing): Yes -> No',
      'Blue (glassware and metallic body implants): No -> Yes',
    ]);
    const out = run([fac('f1'), a1, a2]);
    const change = find(out, 'a2-category-change');
    expect(change.level).toBe('check');
    expect(change.calculation).toEqual(diffCategories(a1, a2));

    const diffs = compareRecords(ws, a1, a2);
    expect(diffs.find((d) => d.field === 'catBlue').change).toBe('changed');
  });
});

describe('document version history', () => {
  it('orders versions chronologically while refusing to guess when dates are missing', () => {
    const f = fac('f1');
    const a1 = auth('a1', { versionLabel: 'v1', issuedOn: '2022-01-10', validFrom: '2022-01-10', validTo: '2025-01-09' });
    const a2 = auth('a2', { versionLabel: 'v2', issuedOn: '2025-01-15', validFrom: '2025-01-10', validTo: '2028-01-09' });
    const out = run([f, a2, a1]);
    expect(find(out, 'a2-history').level).toBe('note');
    expect(find(out, 'a2-history').calculation[0]).toMatch(/^2022-01-10: v1/);
    expect(find(out, 'a2-history').calculation[1]).toMatch(/^2025-01-15: v2/);

    const { dated } = buildChronology(ws, [a2, a1]);
    expect(dated.map((d) => d.date)).toEqual(['2022-01-10', '2022-01-10', '2025-01-09', '2025-01-10', '2025-01-15', '2028-01-09']);

    const undated = auth('a3', { versionLabel: 'v3', issuedOn: { state: 'unknown' }, validFrom: { state: 'unknown' } });
    expect(find(run([f, a1, undated]), 'a3-history-undated').level).toBe('gap');
  });
});

describe('stayed orders and linked inspection/corrective orders', () => {
  it('links closure orders to active stay orders, expired stays, and final appeal decisions', () => {
    const f = fac('f1');
    const a = auth('a1');
    const closure = ord('o1', { orderKind: 'closure', orderRef: 'SPCB/CLS/2026/05', issuedOn: '2026-09-01', effectiveFrom: '2026-09-01' });
    const stayActive = ord('o2', { orderKind: 'stay', orderRef: 'NGT/STAY/2026/11', targetOrderRef: 'SPCB/CLS/2026/05', authority: 'ngt', issuedOn: '2026-09-20', effectiveFrom: '2026-09-20', stayUntil: '2027-02-01' });
    expect(find(run([f, a, closure, stayActive]), 'o2-stay-active').level).toBe('note');
    expect(find(run([f, a, closure, stayActive]), 'o2-stay-active').text).toMatch(/pauses enforcement on paper/);

    const stayExpired = ord('o2', { orderKind: 'stay', orderRef: 'NGT/STAY/2026/11', targetOrderRef: 'SPCB/CLS/2026/05', authority: 'ngt', issuedOn: '2026-09-20', effectiveFrom: '2026-09-20', stayUntil: '2026-11-30' });
    expect(find(run([f, a, closure, stayExpired]), 'o2-stay-expired').level).toBe('check');

    const appealFinal = ord('o3', { orderKind: 'appealDecision', orderRef: 'NGT/FIN/2026/99', targetOrderRef: 'SPCB/CLS/2026/05', authority: 'ngt', issuedOn: '2026-12-05', effectiveFrom: '2026-12-05' });
    expect(find(run([f, a, closure, stayActive, appealFinal]), 'o2-stay-decided').level).toBe('note');
  });

  it('flags missing target orders, undated stays, and missing linked authorization numbers', () => {
    const f = fac('f1');
    const a = auth('a1');
    const orphanStay = ord('o2', { orderKind: 'stay', orderRef: 'NGT/STAY/2026/12', targetOrderRef: 'SPCB/CLS/MISSING', linkedAuthNumber: 'SPCB/UNKNOWN', authority: 'ngt' });
    const out = run([f, a, orphanStay]);
    expect(find(out, 'o2-missing-target-order').level).toBe('gap');
    expect(find(out, 'o2-missing-auth-link').level).toBe('gap');

    const closure = ord('o1', { orderKind: 'closure', orderRef: 'SPCB/CLS/2026/05', issuedOn: { state: 'unknown' }, effectiveFrom: { state: 'unknown' } });
    const stay = ord('o2', { orderKind: 'stay', orderRef: 'NGT/STAY/2026/11', targetOrderRef: 'SPCB/CLS/2026/05', authority: 'ngt' });
    expect(find(run([f, a, closure, stay]), 'o2-stay-undated').level).toBe('gap');
  });
});

describe('same-name facilities', () => {
  it('keeps facilities sharing a name separate and flags conflicting identity fields under one key', () => {
    const f1 = fac('f1', { facilityKey: 'CBWTF-North', facilityName: 'Metro Bio-Waste Plant', district: 'North District', facilityCode: 'SPCB-N-01' });
    const f2 = fac('f2', { facilityKey: 'CBWTF-South', facilityName: 'Metro Bio-Waste Plant', district: 'South District', facilityCode: 'SPCB-S-02' });
    const out = run([f1, f2, auth('a1', { facilityKey: 'CBWTF-North' }), auth('a2', { facilityKey: 'CBWTF-South', authNumber: 'SPCB/BMW/2024/02' })]);
    const same = find(out, 'f1-samename');
    expect(same.level).toBe('note');
    expect(same.calculation).toHaveLength(2);

    const dup = fac('f3', { facilityKey: 'CBWTF-North', facilityName: 'Metro Bio-Waste Plant', district: 'West District', facilityCode: 'SPCB-W-99' });
    expect(find(run([f1, dup]), 'f1-identity-conflict').level).toBe('check');
  });
});

describe('OCR, scanned documents, and stale records', () => {
  it('flags unchecked OCR extracts, unreadable fields, personal summaries, and stale online checks', () => {
    const f = fac('f1');
    const ocrUnchecked = auth('a1', { extractionSource: 'ocr', ocrChecked: 'no', checkedOn: '2026-01-01', validTo: { state: 'unreadable' } });
    const out = run([f, ocrUnchecked]);
    expect(find(out, 'a1-ocr').level).toBe('note');
    expect(find(out, 'a1-unreadable').level).toBe('gap');
    expect(find(out, 'a1-fresh').level).toBe('check');

    const ocrChecked = auth('a2', { extractionSource: 'ocr', ocrChecked: 'yes' });
    expect(find(run([f, ocrChecked]), 'a2-ocr')).toBeUndefined();

    const summaryDoc = ord('o1', { extractionSource: 'summary', ocrChecked: NA });
    expect(find(run([f, auth('a1'), summaryDoc]), 'o1-summary').text).toMatch(/original SPCB document decides/);
  });
});

describe('authorization vs performance, correction path, and sensitive records', () => {
  it('distinguishes authorization status from actual operating performance', () => {
    const f = fac('f1');
    const a = auth('a1');
    expect(find(run([f, a]), 'f1-paper-only').level).toBe('note');

    const o = ord('o1', { orderKind: 'inspection' });
    expect(find(run([f, a, o]), 'f1-status-vs-performance').level).toBe('check');

    const comp = ord('o2', { orderKind: 'corrective', authority: 'facility', targetOrderRef: 'SPCB/INSP/2026/10' });
    expect(find(run([f, a, o, comp]), 'o2-facility-compliance').level).toBe('note');
  });

  it('tracks correction requests and excludes private notes from the exported packet', () => {
    const f = fac('f1');
    const a = auth('a1');
    const cDraft = corr('c1');
    expect(find(run([f, a, cDraft]), 'c1-correction-draft').level).toBe('note');

    const cPending = corr('c2', { sentOn: '2026-10-01', privateNote: 'follow up with regional clerk' });
    expect(find(run([f, a, cPending]), 'c2-correction-pending').level).toBe('check');

    const packet = buildPacket(ws, { records: [f, a, cPending] }, { today: '2026-12-19' });
    expect(packet).toContain('Portal still displays expired 2021 authorization');
    expect(packet).not.toContain('follow up with regional clerk');
  });

  it('blocks personal identifiers and flags patient or hospital waste manifest text', () => {
    const badPhone = buildRecord(ws, 'facility', {
      fields: {
        facilityKey: { raw: 'CBWTF-1' },
        facilityName: { raw: 'Test Plant 9876543210' },
        facilityType: { raw: 'cbwtf' },
      },
      provenance: 'own',
    });
    expect(badPhone.record).toBeNull();
    expect(badPhone.errors.facilityName).toMatch(/phone number/);

    const manifestOrder = ord('o1', { sourceWording: 'Attached hospital waste manifest No. 4412 and patient UHID list.' });
    expect(find(run([fac('f1'), auth('a1'), manifestOrder]), 'o1-sourceWording-sensitive').level).toBe('check');
  });
});

describe('example and page rendering', () => {
  const { state, errors } = loadExample(ws);
  it('loads the invented example cleanly with neutral wording', () => {
    expect(errors).toEqual([]);
    const out = run(state.records, ws.example.today);
    expect(out.some((f) => f.level === 'check')).toBe(true);
    for (const f of out) expect(wordingProblem(`${f.text} ${(f.calculation || []).join(' ')}`)).toBeNull();
  });

  let root;
  let host;
  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders authorization fields, value states, live findings, and official sources', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    act(() => root.render(<MemoryRouter><RecordWorkspace workspace={ws} storage={store} today="2026-12-19" /></MemoryRouter>));

    const addAuth = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Add an spcb authorization version');
    expect(addAuth).toBeDefined();
    act(() => addAuth.dispatchEvent(new MouseEvent('click', { bubbles: true })));

    for (const f of ws.recordTypes.find((t) => t.id === 'authorization').fields) {
      expect(host.querySelector(`#rw-authorization-${f.id}`)).not.toBeNull();
      expect(host.querySelector(`label[for="rw-authorization-${f.id}"]`)).not.toBeNull();
    }
    expect(host.querySelector('select[aria-label="Authorization number as printed: what the document shows"]').textContent).toContain('Unreadable');
    expect(host.querySelector('section[aria-labelledby="rw-findings"] [aria-live="polite"]')).not.toBeNull();
    expect(host.querySelector('#rw-sec-distinction').textContent).toBe('Authorization on paper vs. actual operating performance');
    expect(host.querySelector('#rw-sec-correctionPath').textContent).toBe('Correction path for wrong facility identity or outdated documents');
    expect([...host.querySelectorAll('h2')].map((h) => h.textContent)).toContain('Official sources');
  });
});
