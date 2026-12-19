// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ws, {
  analyseBlackspotExplorer,
  buildPublicSummary,
  detectVictimPii,
  haversineMeters,
  postWorkReviewStatus,
  suppressVictimInfo,
} from '../recordWorkspaces/road-safety-blackspot-audit-explorer.js';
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

function rec(typeId, values, id, provenance = 'auditNotification') {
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
const run = (records, today = '2026-12-19') => analyseBlackspotExplorer(records, { today });

const bs = (id, over = {}, provenance = 'auditNotification') => rec('blackspot', {
  blackspotKey: 'BS-1',
  junctionName: 'Example Sector 14 Crossing',
  blackspotCode: 'BS-EX-101',
  roadClass: 'nh',
  districtState: 'Sample District, Example State',
  chainageLandmark: 'km 14.200',
  geometryKind: 'point',
  latitude: '28.4595',
  longitude: '77.0266',
  endLatitude: NA,
  endLongitude: NA,
  radiusOrLengthMeters: '200',
  auditDate: '2025-02-10',
  issuingAgency: 'Example Road Safety Audit Cell',
  auditRef: 'RSA-2025-01',
  riskFactors: 'Missing pedestrian refuge island and inadequate junction lighting.',
  publishedWindow: '2022-2024 aggregate study',
  roadOwner: 'nhai',
  ownerDivision: 'NHAI PIU Sample',
  ownerEffectiveOn: '2025-02-10',
  sourceUrl: 'https://morth.nic.in/',
  checkedOn: '2026-11-20',
  ...over,
}, id, provenance);

const recItem = (id, over = {}, provenance = 'auditNotification') => rec('recommendation', {
  blackspotKey: 'BS-1',
  recCode: 'REC-01',
  measureCategory: 'pedestrian_crossing',
  description: 'Construct raised pedestrian refuge island and thermoplastic zebra crossing.',
  priority: 'immediate',
  roadOwner: 'nhai',
  ownerDivision: 'NHAI PIU Sample',
  ownerEffectiveOn: '2025-02-10',
  handoverNote: NA,
  sourcePage: 'Page 10',
  ...over,
}, id, provenance);

const work = (id, over = {}, provenance = 'tenderPortal') => rec('workOrder', {
  blackspotKey: 'BS-1',
  linkedRecCode: 'REC-01',
  workRef: 'WO-2025-100',
  workStage: 'physically_completed',
  roadOwner: 'nhai',
  sanctionedAmount: '15,00,000.00',
  sanctionedOn: '2025-04-01',
  tenderPublishedOn: '2025-04-20',
  awardedOn: '2025-05-15',
  workStartedOn: '2025-06-01',
  targetCompletionOn: '2025-10-01',
  completedOn: '2025-09-25',
  stageUpdatedOn: '2025-09-25',
  completionEvidenceRef: 'Completion Certificate CC-2025-88',
  sourceUrl: 'https://eprocure.gov.in/',
  checkedOn: '2026-11-20',
  ...over,
}, id, provenance);

const rev = (id, over = {}, provenance = 'roadAuthorityPortal') => rec('postWorkReview', {
  blackspotKey: 'BS-1',
  linkedWorkRef: 'WO-2025-100',
  reviewAuthority: 'nhai_safety',
  authorityName: 'NHAI Safety Cell',
  reviewDate: '2026-03-10',
  publishedEvidenceRef: 'STAGE4-RSA-2026-07',
  reviewOutcome: 'verified_effective',
  evidenceSummary: 'Stage-4 audit verified raised refuge, signage, and illumination.',
  observationWindow: '6 months post-completion',
  checkedOn: '2026-11-20',
  ...over,
}, id, provenance);

const obs = (id, over = {}, provenance = 'communityReport') => rec('communityObservation', {
  blackspotKey: 'BS-1',
  observedOn: '2026-10-15',
  observationKind: 'missing_signage',
  matchesClaimedWork: 'no',
  latitude: '28.4598',
  longitude: '77.0268',
  observationText: 'Northbound approach chevron board is missing after recent resurfacing.',
  ...over,
}, id, provenance);

describe('definition and validation', () => {
  it('is registered and passes validateWorkspace', () => {
    expect(findWorkspace('road-safety-blackspot-audit-explorer')).toBe(ws);
    expect(validateWorkspace(ws)).toEqual([]);
  });

  it('example loads cleanly and every finding uses neutral wording', () => {
    const { records, errors } = loadExample(ws);
    expect(errors).toEqual([]);
    expect(records.length).toBe(6);
    const findings = run(records);
    expect(findings.length).toBeGreaterThan(0);
    for (const f of findings) {
      expect(wordingProblem(f.text)).toBeNull();
    }
  });
});

describe('duplicate junctions', () => {
  it('flags conflicting records under the same blackspot key and notes identical re-audits', () => {
    const conflict = run([
      bs('b1', { junctionName: 'Alpha Crossing', districtState: 'North District' }),
      bs('b2', { junctionName: 'Beta Flyover', districtState: 'South District' }),
    ]);
    expect(find(conflict, 'b1-duplicate-key-conflict').level).toBe('check');

    const reaudit = run([
      bs('b1', { auditDate: '2024-01-10' }),
      bs('b2', { auditDate: '2025-06-15' }),
    ]);
    expect(find(reaudit, 'b1-duplicate-key').level).toBe('note');
  });

  it('detects same junction name/district across keys, duplicate official IDs, spatial proximity <= 250 m, and orphans', () => {
    // 28.4595, 77.0266 and 28.4602, 77.0271 are ~92 m apart
    const dist = haversineMeters(28.4595, 77.0266, 28.4602, 77.0271);
    expect(dist).toBeLessThan(250);

    const out = run([
      bs('b1', { blackspotKey: 'BS-OLD', junctionName: 'Hero Chowk', districtState: 'Sample District', blackspotCode: 'BS-EX-101', latitude: '28.4595', longitude: '77.0266' }),
      bs('b2', { blackspotKey: 'BS-NEW', junctionName: 'Hero Chowk', districtState: 'Sample District', blackspotCode: 'BS-EX-101', latitude: '28.4602', longitude: '77.0271' }),
      recItem('r1', { blackspotKey: 'BS-MISSING' }),
    ]);
    expect(find(out, 'b1-duplicate-name').level).toBe('check');
    expect(find(out, 'b1-duplicate-code').level).toBe('check');
    expect(find(out, 'b1-b2-spatial-duplicate').level).toBe('check');
    expect(find(out, 'b1-b2-spatial-duplicate').calculation[0]).toContain(`${dist} m`);
    expect(find(out, 'r1-orphan-blackspot').level).toBe('gap');
  });
});

describe('road-owner changes', () => {
  it('tracks dated handovers, flags undated or same-date conflicts, and flags open work orders under an earlier owner', () => {
    const handover = run([
      bs('b1', { roadOwner: 'state_pwd', ownerEffectiveOn: '2024-06-01', auditDate: '2024-06-01' }),
      recItem('r1', { roadOwner: 'nhai', ownerEffectiveOn: '2025-02-01' }),
      work('w1', { roadOwner: 'state_pwd', workStage: 'in_progress', sanctionedOn: '2024-09-01', completedOn: NA, completionEvidenceRef: NA }),
    ]);
    const handoverFinding = find(handover, 'r1-owner-handover');
    expect(handoverFinding.level).toBe('note');
    expect(handoverFinding.text).toContain('National Highways Authority of India (NHAI)');
    expect(handoverFinding.calculation).toEqual([
      '2024-06-01: State Public Works Department (PWD) / R&B',
      '2025-02-01: National Highways Authority of India (NHAI)',
    ]);
    expect(find(handover, 'w1-owner-open-work').level).toBe('check');

    const undated = run([
      bs('b1', { roadOwner: 'state_pwd', ownerEffectiveOn: UNK, auditDate: UNK }),
      recItem('r1', { roadOwner: 'municipal', ownerEffectiveOn: '2025-05-01' }),
    ]);
    expect(find(undated, 'b1-owner-undated').level).toBe('check');

    const sameDate = run([
      bs('b1', { roadOwner: 'state_pwd', ownerEffectiveOn: '2025-05-01' }),
      recItem('r1', { roadOwner: 'municipal', ownerEffectiveOn: '2025-05-01' }),
    ]);
    expect(find(sameDate, 'r1-owner-same-date').level).toBe('check');
  });
});

describe('map geometry', () => {
  it('validates coordinate completeness, null island, India bounds, corridor span, polygon radius, and observation distance', () => {
    const out = run([
      bs('b-partial', { blackspotKey: 'BS-P', latitude: '28.5', longitude: UNK }),
      bs('b-zero', { blackspotKey: 'BS-Z', latitude: '0', longitude: '0' }),
      bs('b-swap', { blackspotKey: 'BS-S', latitude: '77.02', longitude: '28.45' }),
      bs('b-corr-bad', { blackspotKey: 'BS-C1', geometryKind: 'corridor', latitude: '28.4595', longitude: '77.0266', endLatitude: '28.4595', endLongitude: '77.0266', radiusOrLengthMeters: '500' }),
      bs('b-corr-mismatch', { blackspotKey: 'BS-C2', geometryKind: 'corridor', latitude: '28.4595', longitude: '77.0266', endLatitude: '28.4695', endLongitude: '77.0266', radiusOrLengthMeters: '200' }),
      bs('b-poly', { blackspotKey: 'BS-PLY', geometryKind: 'polygon', latitude: '28.5000', longitude: '77.1000', radiusOrLengthMeters: UNK }),
      bs('b-ok', { blackspotKey: 'BS-OK', geometryKind: 'point', latitude: '28.6000', longitude: '77.2000', radiusOrLengthMeters: '250' }),
      obs('o-far', { blackspotKey: 'BS-OK', latitude: '28.6500', longitude: '77.2000' }),
    ]);

    expect(find(out, 'b-partial-partial-coords').level).toBe('gap');
    expect(find(out, 'b-zero-zero-coords').level).toBe('check');
    expect(find(out, 'b-swap-bounds-coords').level).toBe('check');
    expect(find(out, 'b-corr-bad-corridor-zero-length').level).toBe('check');
    expect(find(out, 'b-corr-mismatch-corridor-length-mismatch').level).toBe('check');
    expect(find(out, 'b-poly-polygon-no-radius').level).toBe('gap');
    expect(find(out, 'o-far-obs-far').level).toBe('check');
  });
});

describe('work-stage transitions and post-work review gating', () => {
  it('checks missing work refs, missing completion evidence, out-of-order dates, overdue works, and stage transitions', () => {
    const out = run([
      bs('b1'),
      recItem('r1', { recCode: 'REC-01' }),
      recItem('r2', { recCode: 'REC-02' }),
      work('w-noref', { linkedRecCode: 'REC-01', workStage: 'sanctioned', workRef: UNK, sanctionedOn: '2025-03-01', tenderPublishedOn: NA, awardedOn: NA, workStartedOn: NA, targetCompletionOn: '2026-01-01', completedOn: NA, completionEvidenceRef: NA, stageUpdatedOn: '2025-03-01' }),
      work('w-skip', { linkedRecCode: 'REC-01', workStage: 'physically_completed', workRef: 'WO-1', sanctionedOn: '2025-04-01', tenderPublishedOn: '2025-03-15', awardedOn: '2025-05-01', workStartedOn: '2025-06-01', completedOn: '2025-08-01', stageUpdatedOn: '2025-08-01', completionEvidenceRef: UNK }),
      work('w-regress', { linkedRecCode: 'REC-01', workStage: 'in_progress', workRef: 'WO-1', sanctionedOn: '2025-04-01', tenderPublishedOn: NA, awardedOn: '2025-05-01', workStartedOn: '2025-06-01', targetCompletionOn: '2026-06-01', completedOn: NA, completionEvidenceRef: NA, stageUpdatedOn: '2025-09-01' }),
    ], '2026-12-19');

    expect(find(out, 'r2-unacted-rec').level).toBe('gap');
    expect(find(out, 'w-noref-missing-work-ref').level).toBe('gap');
    expect(find(out, 'w-noref-overdue').level).toBe('check');
    expect(find(out, 'w-skip-date-order-tenderPublishedOn').level).toBe('check');
    expect(find(out, 'w-skip-missing-completion-evidence').level).toBe('gap');
    expect(find(out, 'w-skip-invalid-transition').level).toBe('check');
    expect(find(out, 'w-regress-invalid-transition').level).toBe('check');
  });

  it('accepts clean forward transitions', () => {
    const out = run([
      bs('b1'),
      recItem('r1'),
      work('w1', { workStage: 'sanctioned', stageUpdatedOn: '2025-04-01', tenderPublishedOn: NA, awardedOn: NA, workStartedOn: NA, completedOn: NA, completionEvidenceRef: NA }),
      work('w2', { workStage: 'awarded', stageUpdatedOn: '2025-05-15', workStartedOn: NA, completedOn: NA, completionEvidenceRef: NA }),
      work('w3', { workStage: 'in_progress', stageUpdatedOn: '2025-06-01', completedOn: NA, completionEvidenceRef: NA }),
      work('w4', { workStage: 'physically_completed', stageUpdatedOn: '2025-09-25' }),
    ]);
    expect(find(out, 'w2-valid-transition').level).toBe('note');
    expect(find(out, 'w3-valid-transition').level).toBe('note');
    expect(find(out, 'w4-valid-transition').level).toBe('note');
  });

  it('grants post-work review status ONLY when a competent authority publishes evidence after documented completion', () => {
    const blackspot = bs('b1');
    const completedWork = work('w1');
    const pendingWork = work('w-open', { workStage: 'in_progress', completedOn: NA, completionEvidenceRef: NA });

    // Unofficial provenance -> withheld
    expect(postWorkReviewStatus(blackspot, [completedWork], [rev('rv1', {}, 'communityReport')]).status).toBe('not_published');
    // Contractor self-report -> withheld
    expect(postWorkReviewStatus(blackspot, [completedWork], [rev('rv2', { reviewAuthority: 'contractor_self' })]).status).toBe('not_published');
    // Missing publishedEvidenceRef -> withheld
    expect(postWorkReviewStatus(blackspot, [completedWork], [rev('rv3', { publishedEvidenceRef: UNK })]).status).toBe('not_published');
    // Work not completed -> withheld
    expect(postWorkReviewStatus(blackspot, [pendingWork], [rev('rv4')]).status).toBe('not_published');
    // Review dated before completion -> withheld
    expect(postWorkReviewStatus(blackspot, [completedWork], [rev('rv5', { reviewDate: '2025-08-01' })]).status).toBe('not_published');
    // Competent authority + published evidence + completed work + valid date -> reviewed
    const ok = postWorkReviewStatus(blackspot, [completedWork], [rev('rv6')]);
    expect(ok.status).toBe('reviewed');
    expect(ok.review.id).toBe('rv6');

    const badFindings = run([blackspot, completedWork, rev('rv-bad', { reviewAuthority: 'contractor_self', reviewDate: '2025-08-01' }, 'communityReport')]);
    expect(find(badFindings, 'rv-bad-review-unofficial').level).toBe('check');
    expect(find(badFindings, 'rv-bad-review-incompetent-authority').level).toBe('check');
    expect(find(badFindings, 'rv-bad-review-predates-work').level).toBe('check');
    expect(find(badFindings, 'b1-post-work-status').level).toBe('gap');
  });
});

describe('channel separation and privacy-safe display', () => {
  it('separates community observations from engineering audits without altering post-work review status', () => {
    const out = run([
      bs('b1'),
      recItem('r1'),
      work('w1'),
      rev('rv1'),
      obs('o1', { observedOn: '2026-10-15', observationKind: 'work_incomplete_mismatch', matchesClaimedWork: 'no' }),
    ]);
    expect(find(out, 'community-channel-separation').level).toBe('note');
    expect(find(out, 'o1-obs-vs-completion').level).toBe('check');
    expect(find(out, 'b1-post-work-status').level).toBe('note');
  });

  it('detects and suppresses personal crash victim details and vehicle registration plates in public summaries and omits private notes', () => {
    const victimText = 'Crash involving victim name Ramesh Kumar, FIR No 412/2025, vehicle DL01AB1234.';
    expect(detectVictimPii(victimText)).toEqual(expect.arrayContaining(['victim_record', 'vehicle_plate']));
    expect(suppressVictimInfo(victimText)).toBe('[SUPPRESSED: contains personal crash victim or vehicle-identifying detail]');

    const b1 = bs('b1', { riskFactors: victimText, privateNote: 'Private research memo not for export' });
    const o1 = obs('o1', { observationText: 'Saw injured person UHID 99213 near median gap and car MH-12-XY-4321.', privateNote: 'My private contact note' });
    const findings = run([b1, o1]);

    expect(find(findings, 'b1-victim-pii-suppressed').level).toBe('check');
    expect(find(findings, 'o1-victim-pii-suppressed').level).toBe('check');

    const summary = buildPublicSummary([b1, o1], { today: '2026-12-19' });
    expect(summary).toContain('CHANNEL 1: OFFICIAL ENGINEERING AUDITS & REMEDIAL ACTIONS');
    expect(summary).toContain('CHANNEL 2: COMMUNITY OBSERVATIONS');
    expect(summary).not.toContain('Ramesh Kumar');
    expect(summary).not.toContain('DL01AB1234');
    expect(summary).not.toContain('MH-12-XY-4321');
    expect(summary).not.toContain('99213');
    expect(summary).not.toContain('Private research memo');
    expect(summary).toContain('[SUPPRESSED: contains personal crash victim or vehicle-identifying detail]');

    const packet = buildPacket(ws, { version: 1, slug: ws.slug, nextId: 3, records: [b1, o1] }, { today: '2026-12-19' });
    expect(packet).not.toContain('Private research memo');
    expect(packet).not.toContain('My private contact note');
  });

  it('rejects Aadhaar, PAN, phone, and email in typed text fields at record creation', () => {
    const { record, errors } = buildRecord(ws, 'communityObservation', {
      provenance: 'communityReport',
      fields: {
        blackspotKey: { state: 'value', raw: 'BS-1' },
        observedOn: { state: 'value', raw: '2026-10-15' },
        observationKind: { state: 'value', raw: 'other' },
        matchesClaimedWork: { state: 'value', raw: 'na' },
        latitude: { state: 'na' },
        longitude: { state: 'na' },
        observationText: { state: 'value', raw: 'Witness phone 9876543210 and email test@example.com' },
      },
    });
    expect(record).toBeNull();
    expect(errors.observationText).toMatch(/phone|e-mail/);
  });

  it('supports chronology and side-by-side record comparisons', () => {
    const b1 = bs('b1', { auditDate: '2024-06-01', roadOwner: 'state_pwd' });
    const b2 = bs('b2', { auditDate: '2025-06-01', roadOwner: 'nhai' });
    const diff = compareRecords(ws, b1, b2);
    expect(diff.find((d) => d.field === 'roadOwner').change).toBe('changed');
    const chron = buildChronology(ws, [b1, work('w1'), rev('rv1'), obs('o1')]);
    expect(chron.dated.length).toBeGreaterThanOrEqual(4);
  });
});

describe('routing and UI rendering', () => {
  it('routes all-unsure answers as uncertain and settled answers to the named road agency', () => {
    expect(ws.route({ roadAgency: 'unsure', auditStage: 'unsure', purpose: 'unsure' }).uncertain).toBe(true);
    const settled = ws.route({ roadAgency: 'nhai_morth', auditStage: 'completed_no_post_review', purpose: 'rti_request' });
    expect(settled.uncertain).toBe(false);
    expect(settled.title).toContain('NHAI');
  });

  let root;
  let host;
  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('mounts inside RecordWorkspace, loads the invented example, and renders findings', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root.render(
        <MemoryRouter>
          <RecordWorkspace workspace={ws} today="2026-12-19" />
        </MemoryRouter>,
      );
    });
    expect(host.querySelector('h1').textContent).toBe(ws.title);
    const tryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Try it with an invented example');
    act(() => {
      tryBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(host.textContent).toContain('Example Ring Road / NH-48 Crossing');
    expect(host.textContent).toContain('Calculations and points to check');
  });
});
