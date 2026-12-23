import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_LEVELS,
  MONITOR_SCHEMA_VERSION,
  MonitorServiceError,
  buildChecklistExportText,
  buildEvidenceIndexJson,
  buildStableMonitorId,
  buildStructuredSummary,
  classifySourceCertainty,
  computeCompletenessStatus,
  createInitialMonitorState,
  evaluateRecordFreshness,
  filterAndSortMonitorRecords,
  hasSensitiveMonitorPii,
  ingestMonitorRecord,
  loadPrivateMonitorWorkspace,
  migrateMonitorState,
  resolveCorrectionOrAppeal,
  rollbackMonitorState,
  savePrivateMonitorWorkspace,
  submitCorrectionOrAppeal,
  submitDisruptionReport,
  toPublicMonitorRecord,
  transitionSourceReviewState,
  validateAndStripEvidenceFile,
  validateMonitorRecordInput,
} from './officeTokenMonitorService.js';
import {
  INVALID_UPLOAD_FIXTURES,
  OFFICIAL_RECORD_SEEDS,
} from './__fixtures__/officeTokenRecords.js';

const NOW = '2026-12-23T09:00:00.000Z';

function buildPngWithTextChunk() {
  // Minimal valid PNG signature + IHDR + tEXt (should be stripped) + IEND
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdrData = new Array(13).fill(0);
  const ihdr = [0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...ihdrData, 0, 0, 0, 0];
  const textPayload = [...new TextEncoder().encode('Author\0SecretName')];
  const textChunk = [
    0,
    0,
    0,
    textPayload.length,
    0x74,
    0x45,
    0x58,
    0x74,
    ...textPayload,
    0,
    0,
    0,
    0,
  ];
  const iend = [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0];
  return new Uint8Array([...sig, ...ihdr, ...textChunk, ...iend]);
}

function buildJpegWithExif() {
  // SOI (FF D8) + APP1 EXIF (FF E1) + SOS (FF DA) + EOI (FF D9)
  const exifBody = [0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  return new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe1,
    ...exifBody,
    0xff,
    0xda,
    0x00,
    0x02,
    0xff,
    0xd9,
  ]);
}

describe('officeTokenMonitorService (#4353)', () => {
  it('covers central, state, district, municipal, and institutional authority levels in seeds', () => {
    const levels = new Set(OFFICIAL_RECORD_SEEDS.map((r) => r.authorityLevel));
    expect(levels).toEqual(new Set(Object.keys(AUTHORITY_LEVELS)));
  });

  it('builds stable deterministic IDs and validates inputs strictly', () => {
    const id1 = buildStableMonitorId({
      authorityLevel: 'district',
      jurisdiction: 'Uttar Pradesh',
      officeName: 'DM Office Lucknow',
      counterName: 'Caste Counter',
    });
    const id2 = buildStableMonitorId({
      authorityLevel: 'district',
      jurisdiction: 'Uttar Pradesh',
      officeName: 'DM Office Lucknow',
      counterName: 'Caste Counter',
    });
    expect(id1).toBe(id2);
    expect(id1).toBe('district--uttar-pradesh--dm-office-lucknow--caste-counter');

    const invalid = validateMonitorRecordInput(
      {
        officeName: '',
        counterName: 'Counter 1',
        authorityLevel: 'unknown_tier',
        authority: 'A',
        jurisdiction: '',
        timings: { openTime: '17:00', closeTime: '09:00', effectiveFrom: '2026-12-10', effectiveTo: '2026-12-01' },
        source: { sourceName: '', url: 'javascript:alert(1)', issueDate: '2027-01-01', reviewIntervalDays: 0 },
      },
      '2026-12-23'
    );
    expect(invalid.ok).toBe(false);
    expect(invalid.errors.join(' ')).toContain('Office name is required');
    expect(invalid.errors.join(' ')).toContain('authorityLevel');
    expect(invalid.errors.join(' ')).toContain('closeTime must be after');
    expect(invalid.errors.join(' ')).toContain('effectiveTo cannot be earlier');
    expect(invalid.errors.join(' ')).toContain('http:// or https://');
    expect(invalid.errors.join(' ')).toContain('cannot be in the future');
  });

  it('flags stale sources, conflicts, and incomplete fields cleanly', () => {
    const staleRecord = OFFICIAL_RECORD_SEEDS.find((r) => r.id.includes('bmc-k-west'));
    const freshCheck = evaluateRecordFreshness(staleRecord, NOW);
    expect(freshCheck.isStale).toBe(true);
    expect(freshCheck.daysSinceChecked).toBeGreaterThan(100);

    const conflictRecord = OFFICIAL_RECORD_SEEDS.find((r) => r.conflict?.hasConflict);
    const conflictCertainty = classifySourceCertainty(conflictRecord, NOW);
    expect(conflictCertainty.level).toBe('conflicting');
    expect(conflictCertainty.uncertaintyBadges).toContain('Conflicting primary notices');

    const incompleteRecord = OFFICIAL_RECORD_SEEDS.find((r) => r.id.includes('udid-board'));
    const completeness = computeCompletenessStatus(incompleteRecord);
    expect(completeness.isComplete).toBe(false);
    expect(completeness.missingFields).toContain('lunchBreak');
    expect(completeness.missingFields).toContain('dailyTokenQuota');
  });

  it('filters and sorts transparently with match reasons and ordering explanation', () => {
    const state = createInitialMonitorState({ now: NOW });
    const filtered = filterAndSortMonitorRecords(
      state.records,
      {
        query: 'Sarathi',
        authorityLevel: 'state',
        jurisdiction: 'Delhi',
        activeDate: '2026-12-20',
        counterStatus: 'disrupted',
        sortBy: 'disruption_reports',
      },
      NOW
    );
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0].authorityLevel).toBe('state');
    expect(filtered.items[0].matchReasons.some((m) => m.includes('Matched "sarathi"'))).toBe(true);
    expect(filtered.orderingExplanation).toContain('disruption report volume');

    const staleOnly = filterAndSortMonitorRecords(
      state.records,
      { counterStatus: 'stale_only', sortBy: 'stalest_first' },
      NOW
    );
    expect(staleOnly.items.length).toBeGreaterThanOrEqual(1);
    expect(staleOnly.items.every((i) => i.certainty.isStale)).toBe(true);
  });

  it('prevents duplicate source ingestion and enforces moderator review + conflict rules', () => {
    const state = createInitialMonitorState({ now: NOW });
    const admin = { actorId: 'admin-1', role: 'admin', jurisdiction: '*' };
    const citizen = { actorId: 'cit-1', role: 'citizen', jurisdiction: '*' };

    const validSource = {
      officeName: 'Test Tehsil Kendra',
      counterName: 'Income Desk',
      authorityLevel: 'district',
      authority: 'District Revenue Dept',
      jurisdiction: 'Uttar Pradesh',
      timings: { openTime: '10:00', closeTime: '17:00', effectiveFrom: '2026-12-01' },
      source: {
        sourceName: 'Lucknow DM Order',
        url: 'https://lucknow.nic.in/notice',
        issueDate: '2026-12-10',
        lastCheckedAt: NOW,
        reviewIntervalDays: 7,
      },
    };

    expect(() => ingestMonitorRecord(state, validSource, citizen, { now: NOW })).toThrow(MonitorServiceError);
    const created = ingestMonitorRecord(state, validSource, admin, { now: NOW });
    expect(created.record.reviewState).toBe('pending');
    expect(() => ingestMonitorRecord(created.state, validSource, admin, { now: NOW })).toThrow(/already exists/i);

    // Conflicting record cannot be approved without a conflict resolution note
    const conflictId = 'district--delhi--south-collectorate--edistrict-certificate-counter';
    expect(() =>
      transitionSourceReviewState(created.state, conflictId, { nextState: 'approved' }, admin, { now: NOW })
    ).toThrow(/unresolved source conflict/i);

    const resolved = transitionSourceReviewState(
      created.state,
      conflictId,
      { nextState: 'approved', resolutionNote: 'Confirmed 12:15 cutoff with SDM order 14/2026.' },
      admin,
      { now: NOW }
    );
    expect(resolved.record.reviewState).toBe('approved');
    expect(resolved.record.conflict.hasConflict).toBe(false);
    expect(resolved.state.auditLog[0].action).toBe('source_review_transition');
  });

  it('rejects PII and duplicate disruption submissions and keeps public projections clean', () => {
    const state = createInitialMonitorState({ now: NOW });
    const recordId = state.records[0].id;

    expect(hasSensitiveMonitorPii('Call 9876543210 or Aadhaar 2345 6789 0123').hasSensitiveData).toBe(true);

    let piiErr = null;
    try {
      submitDisruptionReport(
        state,
        {
          recordId,
          visitDate: '2026-12-22',
          category: 'token_exhausted_early',
          summary: 'My phone is 9876543210 and token stopped at 11am.',
        },
        { actorId: 'user-9', role: 'citizen' },
        { now: NOW }
      );
    } catch (err) {
      piiErr = err;
    }
    expect(piiErr).toBeInstanceOf(MonitorServiceError);
    expect(piiErr.code).toBe('INVALID_INPUT');
    expect(piiErr.details.join(' ')).toMatch(/Remove personal or sensitive details/i);

    const first = submitDisruptionReport(
      state,
      {
        recordId,
        visitDate: '2026-12-22',
        category: 'token_exhausted_early',
        summary: 'Gate desk announced daily token quota finished at 11:20 AM.',
      },
      { actorId: 'user-9', role: 'citizen' },
      { now: NOW }
    );
    expect(first.report).not.toHaveProperty('ownerId');
    expect(first.report).not.toHaveProperty('summary');
    expect(first.report.verificationStatus).toBe('unverified_resident_report');

    // Duplicate fingerprint must be rejected
    expect(() =>
      submitDisruptionReport(
        first.state,
        {
          recordId,
          visitDate: '2026-12-22',
          category: 'token_exhausted_early',
          summary: 'Gate desk announced daily token quota finished at 11:20 AM.',
        },
        { actorId: 'user-9', role: 'citizen' },
        { now: NOW }
      )
    ).toThrow(/already logged/i);

    const pub = toPublicMonitorRecord(first.state.records[0], NOW);
    expect(pub.disruptionSummary.disclaimer).toContain('unverified signals');
  });

  it('supports corrections and moderation appeals end-to-end', () => {
    const state = createInitialMonitorState({ now: NOW });
    const recordId = state.records[0].id;
    const submitted = submitCorrectionOrAppeal(
      state,
      { targetId: recordId, kind: 'appeal', message: 'Counter 2 reopened per revised RPO notice.' },
      { actorId: 'cit-2', role: 'citizen' },
      { now: NOW }
    );
    expect(submitted.item.status).toBe('open');

    const resolved = resolveCorrectionOrAppeal(
      submitted.state,
      submitted.item.itemId,
      { decision: 'accepted', note: 'Verified revised RPO notice dated 2026-12-21.' },
      { actorId: 'admin-1', role: 'admin', jurisdiction: '*' },
      { now: NOW }
    );
    expect(resolved.item.status).toBe('accepted');
  });

  it('validates uploads, rejects invalid fixtures, and strips PNG/JPEG/TXT metadata', async () => {
    for (const bad of INVALID_UPLOAD_FIXTURES) {
      const res = await validateAndStripEvidenceFile(bad);
      expect(res.ok).toBe(false);
      expect(res.error).toContain(bad.expectedReason);
    }

    const txtRes = await validateAndStripEvidenceFile({
      name: 'my-real-name-notes.txt',
      type: 'text/plain',
      size: 64,
      bytes: new TextEncoder().encode('\uFEFFCounter 3 closed at 12:00.\u0007'),
    });
    expect(txtRes.ok).toBe(true);
    expect(txtRes.sanitizedName).not.toContain('my-real-name');
    expect(txtRes.metadataStripped).toBe('full');
    expect(txtRes.previewSnippet).toBe('Counter 3 closed at 12:00.');

    const pngBytes = buildPngWithTextChunk();
    const pngRes = await validateAndStripEvidenceFile({
      name: 'camera_photo.png',
      type: 'image/png',
      size: pngBytes.length,
      bytes: pngBytes,
    });
    expect(pngRes.ok).toBe(true);
    expect(pngRes.strippedSize).toBeLessThan(pngBytes.length);

    const jpgBytes = buildJpegWithExif();
    const jpgRes = await validateAndStripEvidenceFile({
      name: 'IMG_20261222_GPS.jpg',
      type: 'image/jpeg',
      size: jpgBytes.length,
      bytes: jpgBytes,
    });
    expect(jpgRes.ok).toBe(true);
    expect(jpgRes.strippedSize).toBeLessThan(jpgBytes.length);

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const pdfRes = await validateAndStripEvidenceFile({
      name: 'notice.pdf',
      type: 'application/pdf',
      size: pdfBytes.length,
      bytes: pdfBytes,
    });
    expect(pdfRes.ok).toBe(true);
    expect(pdfRes.metadataStripped).toBe('partial');
    expect(pdfRes.residualRisk).toContain('Residual risk');
  });

  it('migrates and rolls back schema versions safely and isolates private storage across accounts', () => {
    const legacy = {
      schemaVersion: '0.9.0',
      records: [
        {
          id: 'municipal--delhi--ward-1--tax',
          officeName: 'Ward 1',
          counterName: 'Tax',
          authorityLevel: 'municipal',
          authority: 'MCD',
          jurisdiction: 'Delhi',
          timings: { openTime: '10:00', closeTime: '17:00' },
          appointmentRule: { summary: 'Walk-in' },
          source: {
            sourceName: 'MCD',
            url: 'https://mcdonline.nic.in/',
            issueDate: '2026-10-01',
            lastCheckedAt: NOW,
            reviewIntervalDays: 7,
          },
        },
      ],
    };
    const upcast = migrateMonitorState(legacy);
    expect(upcast.schemaVersion).toBe(MONITOR_SCHEMA_VERSION);
    expect(upcast.records[0].missingFields).toContain('lunchBreak');

    const rolledBack = rollbackMonitorState(upcast, '0.9.0');
    expect(rolledBack.schemaVersion).toBe('0.9.0');
    expect(rolledBack.records[0]).not.toHaveProperty('missingFields');

    const bag = new Map();
    const storage = {
      getItem: (k) => bag.get(k) ?? null,
      setItem: (k, v) => bag.set(k, v),
      removeItem: (k) => bag.delete(k),
    };
    savePrivateMonitorWorkspace('user-A', { evidenceItems: [{ evidenceId: 'ev-1' }] }, storage);
    expect(loadPrivateMonitorWorkspace('user-A', storage).evidenceItems).toHaveLength(1);
    expect(loadPrivateMonitorWorkspace('user-B', storage).evidenceItems).toHaveLength(0);
  });

  it('embeds source citations and non-submission notice in all exports', () => {
    const summary = buildStructuredSummary({
      record: OFFICIAL_RECORD_SEEDS[0],
      visitDate: '2026-12-23',
      customNotes: 'Carry original passport.',
      evidenceItems: [],
      nowIso: NOW,
    });
    const txt = buildChecklistExportText(summary);
    const json = buildEvidenceIndexJson(summary);
    expect(txt).toContain('Nothing has been submitted to any government portal');
    expect(txt).toContain(OFFICIAL_RECORD_SEEDS[0].source.url);
    expect(txt).toContain(OFFICIAL_RECORD_SEEDS[0].source.issueDate);
    expect(JSON.parse(json).sourceCitation.url).toBe(OFFICIAL_RECORD_SEEDS[0].source.url);
  });
});
