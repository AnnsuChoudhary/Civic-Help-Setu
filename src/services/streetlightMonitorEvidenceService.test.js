import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_INVALID_UPLOADS, FIXTURE_PII_TEXTS } from '../data/streetlightMonitorFixtures.js';
import { createEmptyDraft } from './streetlightMonitorEngine.js';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  savePrivateDraft,
  validateAndPrepareEvidenceFile,
} from './streetlightMonitorEvidenceService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
  };
}

function makeMinimalValidPngBytes(width = 10, height = 10) {
  const ihdrData = new Uint8Array(13);
  const view = new DataView(ihdrData.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // RGB

  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = new Uint8Array(4 + 4 + 13 + 4);
  new DataView(ihdrChunk.buffer).setUint32(0, 13, false);
  ihdrChunk.set([0x49, 0x48, 0x44, 0x52], 4); // IHDR
  ihdrChunk.set(ihdrData, 8);

  const textPayload = new TextEncoder().encode('Comment\0GPS=12.9716,77.5946');
  const textChunk = new Uint8Array(4 + 4 + textPayload.length + 4);
  new DataView(textChunk.buffer).setUint32(0, textPayload.length, false);
  textChunk.set([0x74, 0x45, 0x58, 0x74], 4); // tEXt
  textChunk.set(textPayload, 8);

  const idatChunk = new Uint8Array(4 + 4 + 4 + 4);
  new DataView(idatChunk.buffer).setUint32(0, 4, false);
  idatChunk.set([0x49, 0x44, 0x41, 0x54], 4);

  const iendChunk = new Uint8Array(12);
  iendChunk.set([0x49, 0x45, 0x4e, 0x44], 4); // IEND

  const out = new Uint8Array(
    sig.length + ihdrChunk.length + textChunk.length + idatChunk.length + iendChunk.length,
  );
  let off = 0;
  for (const chunk of [sig, ihdrChunk, textChunk, idatChunk, iendChunk]) {
    out.set(chunk, off);
    off += chunk.length;
  }
  return out;
}

describe('streetlightMonitorEvidenceService (#4294)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('rejects executables, SVG/HTML, spoofed headers, and oversized files safely', async () => {
    const exeRes = await validateAndPrepareEvidenceFile({
      name: 'payload.exe',
      type: 'application/octet-stream',
      size: 12,
      bytes: FIXTURE_INVALID_UPLOADS.executableBytes,
    });
    expect(exeRes.ok).toBe(false);

    const disguisedExe = await validateAndPrepareEvidenceFile({
      name: 'photo.png',
      type: 'image/png',
      size: FIXTURE_INVALID_UPLOADS.executableBytes.length,
      bytes: FIXTURE_INVALID_UPLOADS.executableBytes,
    });
    expect(disguisedExe.ok).toBe(false);
    expect(disguisedExe.error).toContain('Executable');

    const svgRes = await validateAndPrepareEvidenceFile({
      name: 'xss.png',
      type: 'image/png',
      size: FIXTURE_INVALID_UPLOADS.svgPayload.length,
      bytes: FIXTURE_INVALID_UPLOADS.svgPayload,
    });
    expect(svgRes.ok).toBe(false);

    const spoofRes = await validateAndPrepareEvidenceFile({
      name: 'spoof.png',
      type: 'image/png',
      size: FIXTURE_INVALID_UPLOADS.spoofedPngBytes.length,
      bytes: FIXTURE_INVALID_UPLOADS.spoofedPngBytes,
    });
    expect(spoofRes.ok).toBe(false);

    const hugeRes = await validateAndPrepareEvidenceFile({
      name: 'huge.png',
      type: 'image/png',
      size: 5 * 1024 * 1024,
      bytes: new Uint8Array([0x89, 0x50]),
    });
    expect(hugeRes.ok).toBe(false);
  });

  it('strips PNG text metadata chunks locally and flags PDFs with residual exposure notice', async () => {
    const pngBytes = makeMinimalValidPngBytes(100, 100);
    const pngRes = await validateAndPrepareEvidenceFile({
      name: 'IMG_20261227_GPS_HOME.png',
      type: 'image/png',
      size: pngBytes.length,
      bytes: pngBytes,
    });
    expect(pngRes.ok).toBe(true);
    expect(pngRes.item.metadataStripped).toBe(true);
    expect(pngRes.item.name).toBe('sanitized-evidence.png');
    expect(pngRes.item.removedSegments).toContain('tEXt');

    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
    const pdfRes = await validateAndPrepareEvidenceFile({
      name: 'receipt.pdf',
      type: 'application/pdf',
      size: pdfBytes.length,
      bytes: pdfBytes,
    });
    expect(pdfRes.ok).toBe(true);
    expect(pdfRes.item.metadataStripped).toBe(false);
    expect(pdfRes.item.exposureWarning).toContain('visible');
  });

  it('isolates saved drafts per user/guest and prevents storing PII', () => {
    const userADraft = {
      ...createEmptyDraft({ state: 'Tamil Nadu', ward: 'W-10' }),
      note: 'Dark crossing near school gate.',
    };
    const userBDraft = {
      ...createEmptyDraft({ state: 'Maharashtra', ward: 'K-WEST' }),
      note: 'Pole flickering outside clinic.',
    };

    expect(savePrivateDraft(userADraft, 'user_a', storage).saved).toBe(true);
    expect(savePrivateDraft(userBDraft, 'user_b', storage).saved).toBe(true);

    expect(loadPrivateDraft('user_a', storage).ward).toBe('W-10');
    expect(loadPrivateDraft('user_b', storage).ward).toBe('K-WEST');
    expect(loadPrivateDraft('guest', storage).ward).toBe('');

    const piiSave = savePrivateDraft(
      { ...userADraft, note: FIXTURE_PII_TEXTS.aadhaar },
      'user_a',
      storage,
    );
    expect(piiSave.saved).toBe(false);

    clearPrivateDraft('user_a', storage);
    expect(loadPrivateDraft('user_a', storage).ward).toBe('');
    expect(loadPrivateDraft('user_b', storage).ward).toBe('K-WEST');
  });

  it('exports JSON checklist with preserved citations and resets reviewedConfirmed on import', () => {
    const draft = createEmptyDraft({ state: 'Maharashtra', ward: 'H-EAST' });
    draft.reviewedConfirmed = true;
    const exported = buildJsonChecklistExport(draft, [
      {
        id: 'mh-source',
        title: 'BMC FAQ',
        source: {
          title: 'BMC FAQ',
          issuingAuthority: 'BMC',
          jurisdiction: 'Mumbai',
          url: 'https://www.mcgm.gov.in/',
          publicationDate: null,
          lastVerifiedDate: '2026-12-25',
        },
        freshness: { label: 'Verified fresh' },
      },
    ]);
    expect(exported).toContain('mh-source');

    const imported = parseChecklistImport(exported);
    expect(imported.ward).toBe('H-EAST');
    expect(imported.reviewedConfirmed).toBe(false);
  });
});
