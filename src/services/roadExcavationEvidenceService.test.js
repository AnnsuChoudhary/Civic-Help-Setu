import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  matchesMagicBytes,
  parseChecklistImport,
  savePrivateDraft,
  validateAndPrepareEvidenceFile,
} from './roadExcavationEvidenceService.js';

function makeMockStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

function makeFakeFile({ name, type, bytes }) {
  const uint8 = new Uint8Array(bytes);
  return {
    name,
    type,
    size: uint8.length,
    slice: (start, end) => ({
      arrayBuffer: async () => uint8.slice(start, end).buffer,
    }),
    arrayBuffer: async () => uint8.buffer,
  };
}

describe('roadExcavationEvidenceService (#4295)', () => {
  let storage;

  beforeEach(() => {
    storage = makeMockStorage();
  });

  it('validates magic bytes and rejects executables, HTML, SVGs, and oversized files', async () => {
    expect(
      matchesMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]), 'image/png')
    ).toBe(true);
    expect(matchesMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/png')).toBe(false);

    const exe = await validateAndPrepareEvidenceFile(
      makeFakeFile({
        name: 'malware.exe',
        type: 'application/x-msdownload',
        bytes: [0x4d, 0x5a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      })
    );
    expect(exe.ok).toBe(false);

    const spoofedPng = await validateAndPrepareEvidenceFile(
      makeFakeFile({
        name: 'fake.png',
        type: 'image/png',
        bytes: [0x3c, 0x73, 0x76, 0x67, 0x3e, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      })
    );
    expect(spoofedPng.ok).toBe(false);

    const pdfBytes = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0];
    const pdfRes = await validateAndPrepareEvidenceFile(
      makeFakeFile({ name: 'permit-copy.pdf', type: 'application/pdf', bytes: pdfBytes })
    );
    expect(pdfRes.ok).toBe(true);
    expect(pdfRes.item.metadataStripped).toBe(false);
    expect(pdfRes.item.remainingExposureNote).toContain('PDF internal document properties');
  });

  it('rejects oversized PNG dimensions via IHDR header inspection', async () => {
    const hugePng = new Uint8Array(32);
    hugePng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    hugePng.set([0x49, 0x48, 0x44, 0x52], 12);
    const view = new DataView(hugePng.buffer);
    view.setUint32(16, 4000, false);
    view.setUint32(20, 4000, false);

    const res = await validateAndPrepareEvidenceFile(
      makeFakeFile({ name: 'huge.png', type: 'image/png', bytes: hugePng })
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain('dimensions');
  });

  it('isolates saved drafts per user and blocks PII leakage in localStorage', () => {
    const piiSave = savePrivateDraft(
      { caseForm: { corridorNote: 'Aadhaar 4567 8912 3456' } },
      'user-1',
      storage
    );
    expect(piiSave.ok).toBe(false);

    const ok1 = savePrivateDraft(
      {
        caseForm: { state: 'Maharashtra', permitReference: 'BMC-01' },
        checkedIds: { confirm_road_custodian: true },
        evidenceItems: [{ id: 'ev1', fileName: 'site.png', previewUrl: 'blob:secret' }],
      },
      'user-1',
      storage
    );
    expect(ok1.ok).toBe(true);

    const user1 = loadPrivateDraft('user-1', storage);
    const user2 = loadPrivateDraft('user-2', storage);
    const guest = loadPrivateDraft(null, storage);

    expect(user1.caseForm.permitReference).toBe('BMC-01');
    expect(user1.evidenceItems[0].previewUrl).toBeUndefined();
    expect(user2).toBeNull();
    expect(guest).toBeNull();

    clearPrivateDraft('user-1', storage);
    expect(loadPrivateDraft('user-1', storage)).toBeNull();
  });

  it('exports and restores checklist JSON safely while rejecting tampered PII imports', () => {
    const json = buildJsonChecklistExport({
      caseForm: { state: 'Tamil Nadu', permitReference: 'GCC-99' },
      checkedIds: { note_public_permit_ref: true },
      evidenceItems: [{ id: 'e1', fileName: 'barrier.jpg', previewUrl: 'data:image/jpeg;base64,abc' }],
      sourceRefs: [{ id: 'REX-TN-GCC-010' }],
    });
    expect(json).not.toContain('data:image/jpeg');

    const restored = parseChecklistImport(json);
    expect(restored.ok).toBe(true);
    expect(restored.caseForm.permitReference).toBe('GCC-99');

    const bad = parseChecklistImport(
      JSON.stringify({
        schemaVersion: 1,
        caseForm: { userNotes: 'Phone 9876543210' },
      })
    );
    expect(bad.ok).toBe(false);
  });
});
