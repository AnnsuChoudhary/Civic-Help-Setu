import { describe, expect, it } from 'vitest';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  resolveDraftScopeKey,
  savePrivateDraft,
  validateAndPrepareEvidenceFile,
} from './medicineStockoutDirectoryEvidenceService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function makeFakeFile(bytes, name, type) {
  return {
    name,
    type,
    size: bytes.length,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  };
}

function makeMinimalPngBytes(width = 120, height = 80) {
  const ihdrDataLen = 13;
  const textChunkData = new TextEncoder().encode('Author\0ClinicTest');
  const totalLen = 8 + (12 + ihdrDataLen) + (12 + textChunkData.length) + 12;
  const bytes = new Uint8Array(totalLen);
  const view = new DataView(bytes.buffer);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  // IHDR chunk
  let offset = 8;
  view.setUint32(offset, ihdrDataLen, false);
  bytes.set([0x49, 0x48, 0x44, 0x52], offset + 4);
  view.setUint32(offset + 8, width, false);
  view.setUint32(offset + 12, height, false);
  offset += 12 + ihdrDataLen;
  // tEXt metadata chunk (stripped by binary stripper)
  view.setUint32(offset, textChunkData.length, false);
  bytes.set([0x74, 0x45, 0x58, 0x74], offset + 4);
  bytes.set(textChunkData, offset + 8);
  offset += 12 + textChunkData.length;
  // IEND chunk
  view.setUint32(offset, 0, false);
  bytes.set([0x49, 0x45, 0x4e, 0x44], offset + 4);
  return bytes;
}

function makeMinimalJpegWithExif() {
  // SOI + APP1 (EXIF dummy 6 bytes) + SOF0 + SOS + EOI
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x05, 0x08, 0x00, 0x10,
    0xff, 0xda, 0x00, 0x04, 0x01, 0x00,
    0xff, 0xd9,
  ]);
}

describe('medicineStockoutDirectoryEvidenceService (#4302)', () => {
  it('rejects executables, SVG, HTML, spoofed headers, and oversized files safely', async () => {
    const exe = makeFakeFile(new Uint8Array(32).fill(0x4d), 'payload.exe', 'application/x-msdownload');
    const exeRes = await validateAndPrepareEvidenceFile(exe);
    expect(exeRes.ok).toBe(false);
    expect(exeRes.error).toMatch(/Unsupported file type/i);

    const svg = makeFakeFile(new TextEncoder().encode('<svg><script>alert(1)</script></svg>'), 'xss.svg', 'image/svg+xml');
    const svgRes = await validateAndPrepareEvidenceFile(svg);
    expect(svgRes.ok).toBe(false);

    const spoofedPng = makeFakeFile(new Uint8Array(32).fill(0x41), 'fake.png', 'image/png');
    const spoofRes = await validateAndPrepareEvidenceFile(spoofedPng);
    expect(spoofRes.ok).toBe(false);
    expect(spoofRes.error).toMatch(/signature/i);

    const hugePng = makeFakeFile(makeMinimalPngBytes(6000, 6000), 'huge.png', 'image/png');
    const dimRes = await validateAndPrepareEvidenceFile(hugePng);
    expect(dimRes.ok).toBe(false);
    expect(dimRes.error).toMatch(/dimensions/i);
  });

  it('strips EXIF/metadata on valid JPEG & PNG files and discloses remaining exposure', async () => {
    const jpegRes = await validateAndPrepareEvidenceFile(
      makeFakeFile(makeMinimalJpegWithExif(), 'na-stamp.jpg', 'image/jpeg')
    );
    expect(jpegRes.ok).toBe(true);
    expect(jpegRes.item.metadataStripped).toBe(true);
    expect(jpegRes.item.remainingExposureNote).toMatch(/UHID\/MRN/i);

    const pngRes = await validateAndPrepareEvidenceFile(
      makeFakeFile(makeMinimalPngBytes(320, 240), 'edl-board.png', 'image/png')
    );
    expect(pngRes.ok).toBe(true);
    expect(pngRes.item.width).toBe(320);
    expect(pngRes.item.height).toBe(240);
  });

  it('isolates per-user drafts, blocks PII/clinical requests on save, and supports sanitized JSON import/export', () => {
    const storage = createMemoryStorage();
    expect(resolveDraftScopeKey('user-1')).not.toBe(resolveDraftScopeKey('user-2'));

    const piiSave = savePrivateDraft(
      'user-1',
      {
        caseForm: {
          state: 'Delhi',
          userNotes: 'My phone is 9876543210',
        },
      },
      { storage }
    );
    expect(piiSave.ok).toBe(false);

    const clinicalSave = savePrivateDraft(
      'user-1',
      {
        caseForm: {
          state: 'Delhi',
          userNotes: 'Recommend a substitute medicine instead of insulin',
        },
      },
      { storage }
    );
    expect(clinicalSave.ok).toBe(false);

    const validSave = savePrivateDraft(
      'user-1',
      {
        caseForm: {
          state: 'Rajasthan',
          facilityTier: 'district_hospital',
          issueType: 'formulary_counter_stockout',
          userNotes: 'DDC window 2 noted generic stockout on OPD slip.',
        },
        checkedIds: { 'chk-na-endorsement': true },
      },
      { storage }
    );
    expect(validSave.ok).toBe(true);

    expect(loadPrivateDraft('user-1', { storage })?.caseForm.state).toBe('Rajasthan');
    expect(loadPrivateDraft('user-2', { storage })).toBeNull();

    const exported = buildJsonChecklistExport({
      caseForm: validSave.payload.caseForm,
      checkedIds: validSave.payload.checkedIds,
      evidenceItems: [],
    });
    expect(exported.ok).toBe(true);

    const imported = parseChecklistImport(exported.json);
    expect(imported.ok).toBe(true);
    expect(imported.payload.caseForm.state).toBe('Rajasthan');

    clearPrivateDraft('user-1', { storage });
    expect(loadPrivateDraft('user-1', { storage })).toBeNull();
  });
});
