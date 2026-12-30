import { describe, expect, it } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from '../../services/sensitiveStorageGuardService.js';
import {
  STORAGE_KEY,
  buildChecklistJsonExport,
  clearWorkspaceState,
  createUserReminder,
  getFreshnessSummary,
  isStale,
  isValidCalendarDate,
  loadWorkspaceState,
  parseChecklistJsonImport,
  saveWorkspaceState,
  stripJpegMetadataBytes,
  stripPngMetadataBytes,
  validateEvidenceUpload,
  validateRecord,
} from './storage.js';
import { BASELINE_CORRIDOR_RECORDS } from './catalog.js';
import {
  INVALID_UPLOAD_FIXTURES,
  MISSING_FIELDS_RECORD,
  STALE_SOURCE_RECORD,
  UNASSESSED_GAP_WITHOUT_EVIDENCE,
} from './fixtures.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('5232 Validation, Dates, Freshness, Storage & Evidence Sanitization', () => {
  it('registers STORAGE_KEY in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('validates real calendar dates and flags stale or future verification dates', () => {
    expect(isValidCalendarDate('2026-02-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-30')).toBe(false);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2025-02-29')).toBe(false);

    expect(isStale(STALE_SOURCE_RECORD, '2026-12-28')).toBe(true);
    const futureSummary = getFreshnessSummary(
      { recordType: 'footpath_segment', lastVerifiedDate: '2027-05-01' },
      '2026-12-28'
    );
    expect(futureSummary.isFutureDate).toBe(true);
    expect(futureSummary.isStale).toBe(true);

    expect(isStale(BASELINE_CORRIDOR_RECORDS[0], '2026-12-28')).toBe(false);
  });

  it('rejects missing required fields, cross-jurisdiction mismatch, insecure URLs, and safety claim without evidence', () => {
    const badRes = validateRecord(MISSING_FIELDS_RECORD, '2026-12-28');
    expect(badRes.valid).toBe(false);
    expect(badRes.errors.some((e) => e.includes('Cross-jurisdiction mismatch'))).toBe(true);
    expect(badRes.errors.some((e) => e.includes('HTTPS'))).toBe(true);
    expect(badRes.errors.some((e) => e.includes('publicationDate'))).toBe(true);

    const safetyRes = validateRecord(UNASSESSED_GAP_WITHOUT_EVIDENCE, '2026-12-28');
    expect(safetyRes.valid).toBe(false);
    expect(safetyRes.errors.some((e) => e.includes('safe or unsafe without'))).toBe(true);
  });

  it('rejects SVG, HTML polyglots, and oversized uploads, and strips JPEG/PNG metadata locally', () => {
    expect(validateEvidenceUpload(INVALID_UPLOAD_FIXTURES.svgAttack).valid).toBe(false);
    expect(validateEvidenceUpload(INVALID_UPLOAD_FIXTURES.htmlPolyglot).valid).toBe(false);
    expect(validateEvidenceUpload(INVALID_UPLOAD_FIXTURES.oversizedPdf).valid).toBe(false);

    // JPEG with APP1 EXIF segment + SOS scan marker
    const jpegWithExif = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66,
      0xff, 0xda, 0x00, 0x02, 0xff, 0xd9,
    ]);
    const strippedJpeg = stripJpegMetadataBytes(jpegWithExif);
    expect(strippedJpeg.length).toBeLessThan(jpegWithExif.length);
    const validUpload = validateEvidenceUpload({
      name: 'ramp.jpg',
      type: 'image/jpeg',
      size: jpegWithExif.length,
      bytes: jpegWithExif,
    });
    expect(validUpload.valid).toBe(true);
    expect(validUpload.metadata.metadataStripped).toBe(true);
    expect(validUpload.metadata.privateDeviceOnly).toBe(true);

    // PNG with tEXt chunk
    const pngWithText = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x04, 0x74, 0x45, 0x58, 0x74, 0x61, 0x62, 0x63, 0x64, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0x00, 0x00, 0x00, 0x00,
    ]);
    const strippedPng = stripPngMetadataBytes(pngWithText);
    expect(strippedPng.length).toBeLessThan(pngWithText.length);
  });

  it('isolates local drafts per user scope and keeps user reminders separate from official dates', () => {
    const storage = createMemoryStorage();
    const rem = createUserReminder({
      segmentId: 'FGC-KA-BBMP-2026-001',
      targetDate: '2027-01-25',
      note: 'Check if tactile tiles were re-laid',
    });
    expect(rem.ok).toBe(true);
    expect(rem.reminder.isUserEnteredReminder).toBe(true);
    expect(rem.reminder.isOfficialDate).toBe(false);

    expect(saveWorkspaceState('user-a', { checklistIds: ['strip-gps-and-faces'], reminders: [rem.reminder] }, storage).ok).toBe(true);
    expect(loadWorkspaceState('user-a', storage).checklistIds).toEqual(['strip-gps-and-faces']);
    expect(loadWorkspaceState('user-b', storage).checklistIds).toEqual([]);
    expect(loadWorkspaceState(null, storage).checklistIds).toEqual([]);

    // Leak guard blocks saving Aadhaar into storage
    const blocked = saveWorkspaceState(
      'user-a',
      { checklistIds: [], reminders: [{ targetDate: '2027-01-25', note: '1234 5678 9012' }] },
      storage
    );
    expect(blocked.ok).toBe(false);

    const exported = buildChecklistJsonExport({ checklistIds: ['strip-gps-and-faces'], reminders: [rem.reminder] });
    const imported = parseChecklistJsonImport(exported);
    expect(imported.ok).toBe(true);
    expect(imported.state.reminders[0].isOfficialDate).toBe(false);

    clearWorkspaceState('user-a', storage);
    expect(loadWorkspaceState('user-a', storage).checklistIds).toEqual([]);
  });
});
