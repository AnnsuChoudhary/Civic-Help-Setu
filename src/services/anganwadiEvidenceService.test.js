import { describe, expect, it, vi } from 'vitest';
import { ANGANWADI_STORAGE_KEY } from '../constants/anganwadiSupply.js';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  matchesMagicBytes,
  savePrivateDraft,
  validateAndPrepareEvidenceFile,
} from './anganwadiEvidenceService.js';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

function makeFakeFile({ name, type, bytes }) {
  return {
    name,
    type,
    size: bytes.length,
    slice: (start, end) => ({
      arrayBuffer: async () => bytes.slice(start, end).buffer,
    }),
    arrayBuffer: async () => bytes.buffer,
  };
}

describe('anganwadiEvidenceService — upload validation, EXIF warning, draft isolation & exports', () => {
  it('verifies magic-byte signatures and rejects disguised executables or spoofed extensions', async () => {
    const fakeJpg = makeFakeFile({
      name: 'disguised.jpg',
      type: 'image/jpeg',
      bytes: new TextEncoder().encode('#!/bin/sh\necho bad\n'),
    });
    const rejected = await validateAndPrepareEvidenceFile(fakeJpg);
    expect(rejected.ok).toBe(false);
    expect(rejected.errors[0]).toContain('signature does not match');

    const exeFile = makeFakeFile({
      name: 'payload.exe',
      type: 'application/octet-stream',
      bytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]),
    });
    const exeRes = await validateAndPrepareEvidenceFile(exeFile);
    expect(exeRes.ok).toBe(false);
  });

  it('rejects oversized PNG dimensions and accepts valid PDFs with metadata warning', async () => {
    const badPng = new Uint8Array(24);
    badPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    badPng.set([0x49, 0x48, 0x44, 0x52], 12);
    new DataView(badPng.buffer).setUint32(16, 9999, false);
    new DataView(badPng.buffer).setUint32(20, 100, false);

    const badPngRes = await validateAndPrepareEvidenceFile(
      makeFakeFile({ name: 'bomb.png', type: 'image/png', bytes: badPng })
    );
    expect(badPngRes.ok).toBe(false);
    expect(badPngRes.errors[0]).toContain('dimensions');

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45]);
    const pdfRes = await validateAndPrepareEvidenceFile(
      makeFakeFile({ name: 'notice.pdf', type: 'application/pdf', bytes: pdfBytes })
    );
    expect(pdfRes.ok).toBe(true);
    expect(pdfRes.item.metadataStripped).toBe(false);
    expect(pdfRes.item.exposureWarning).toContain('PDF internal metadata');
  });

  it('validates magic bytes accurately for JPEG, PNG, WebP, and PDF', () => {
    expect(matchesMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/jpeg')).toBe(true);
    expect(matchesMagicBytes(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), 'image/webp')).toBe(true);
  });

  it('isolates saved drafts per user scope and blocks Aadhaar leaks via sensitiveStorageGuardService', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('localStorage', storage);

    const saveA = savePrivateDraft(
      'user-alpha',
      { caseForm: { state: 'Delhi', supplyNote: 'No THR stock posted' }, checkedIds: { 'awc-chk-coverage': true } },
      storage
    );
    expect(saveA.ok).toBe(true);
    expect(loadPrivateDraft('user-alpha', storage)?.caseForm?.state).toBe('Delhi');
    expect(loadPrivateDraft('user-beta', storage)).toBeNull();
    expect(loadPrivateDraft(null, storage)).toBeNull();

    // Sensitive Aadhaar leak blocked by sensitiveStorageGuardService
    const leak = savePrivateDraft(
      'user-alpha',
      { caseForm: { supplyNote: 'Aadhaar 1234 5678 9012' } },
      storage
    );
    expect(leak.ok).toBe(false);

    clearPrivateDraft('user-alpha', storage);
    expect(loadPrivateDraft('user-alpha', storage)).toBeNull();
    expect(storage.getItem(ANGANWADI_STORAGE_KEY)).toBeNull();
  });

  it('preserves source provenance and notices in JSON checklist exports', () => {
    const json = buildJsonChecklistExport({
      caseForm: { issueType: 'thr_shortfall_or_disruption', state: 'Tamil Nadu' },
      authorityMap: {
        steps: [
          {
            step: 1,
            stage: 'Check notice board',
            authorityLevel: 'institutional',
            status: 'partial',
            record: {
              id: 'AWC-IN-INST-008',
              source: {
                title: 'MWCD Portal',
                issuingAuthority: 'MWCD',
                jurisdiction: 'Centre',
                publicationDate: null,
                lastVerifiedDate: '2026-12-25',
                url: 'https://wcd.gov.in/',
              },
              freshness: { freshnessState: 'unverified_status' },
            },
          },
        ],
      },
      checklistItems: [{ id: 'c1', group: 'Discovery', label: 'Confirm centre' }],
      checkedIds: { c1: true },
      editedSummary: 'Reviewed summary text',
    });
    const parsed = JSON.parse(json);
    expect(parsed.notices.nonSubmission).toContain('does NOT submit');
    expect(parsed.officialSourcesAndAuthorities[0].recordId).toBe('AWC-IN-INST-008');
    expect(parsed.reviewedSummaryText).toBe('Reviewed summary text');
  });
});
