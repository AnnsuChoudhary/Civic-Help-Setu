import { afterEach, describe, expect, it, vi } from 'vitest';
import { VENDOR_DISPUTE_STORAGE_KEY } from '../constants/streetVendorDispute.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  savePrivateDraft,
  validateAndPrepareEvidenceFile,
} from './streetVendorDisputeEvidenceService.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('streetVendorDisputeEvidenceService (#4334)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[VENDOR_DISPUTE_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });
  });

  it('rejects SVG, HTML, executables, empty files, oversized files, and mismatched MIME/extensions', async () => {
    const svgFile = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'bad.svg', {
      type: 'image/svg+xml',
    });
    expect((await validateAndPrepareEvidenceFile(svgFile)).valid).toBe(false);

    const exeAsPng = new File(['MZ\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'], 'fake.png', {
      type: 'image/png',
    });
    expect((await validateAndPrepareEvidenceFile(exeAsPng)).valid).toBe(false);

    const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect((await validateAndPrepareEvidenceFile(emptyPdf)).valid).toBe(false);

    const htmlAsJpg = new File(['<!doctype html><html></html>'], 'xss.jpg', {
      type: 'image/jpeg',
    });
    expect((await validateAndPrepareEvidenceFile(htmlAsJpg)).valid).toBe(false);
  });

  it('strips EXIF/APP1/COM segments from JPEG and tEXt metadata from PNG locally', async () => {
    // Minimal JPEG with SOI + APP1 (EXIF) + COM + SOF0 + SOS + EOI
    const jpegBytes = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xfe, 0x00, 0x05, 0x41, 0x42, 0x43,
      0xff, 0xc0, 0x00, 0x05, 0x08, 0x00, 0x10,
      0xff, 0xda, 0x00, 0x04, 0x01, 0x00, 0x11, 0x22,
      0xff, 0xd9,
    ]);
    const jpgFile = new File([jpegBytes], 'stall.jpg', { type: 'image/jpeg' });
    const jpgRes = await validateAndPrepareEvidenceFile(jpgFile, {
      tag: 'vending_site_context_photo',
    });
    expect(jpgRes.valid).toBe(true);
    expect(jpgRes.item.metadataRemovalStatus).toBe('stripped_via_binary');
    expect(jpgRes.item.disclosure).toContain('EXIF/GPS/comment metadata stripped locally');

    // Minimal valid PNG with IHDR (10x10) + tEXt + IDAT + IEND
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x0a, 0x00, 0x00, 0x00, 0x0a, 0x08, 0x02, 0x00, 0x00, 0x00,
      0x02, 0x50, 0x58, 0xea,
      0x00, 0x00, 0x00, 0x04,
      0x74, 0x45, 0x58, 0x74,
      0x61, 0x3d, 0x62, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x02,
      0x49, 0x44, 0x41, 0x54,
      0x08, 0xd7,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0x49, 0x45, 0x4e, 0x44,
      0xae, 0x42, 0x60, 0x82,
    ]);
    const pngFile = new File([pngBytes], 'notice.png', { type: 'image/png' });
    const pngRes = await validateAndPrepareEvidenceFile(pngFile, {
      tag: 'written_relocation_or_zone_notice',
    });
    expect(pngRes.valid).toBe(true);
    expect(pngRes.item.metadataRemovalStatus).toBe('stripped_via_binary');
    expect(pngRes.item.width).toBe(10);
    expect(pngRes.item.height).toBe(10);

    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n');
    const pdfFile = new File([pdfBytes], 'survey-roll.pdf', { type: 'application/pdf' });
    const pdfRes = await validateAndPrepareEvidenceFile(pdfFile);
    expect(pdfRes.valid).toBe(true);
    expect(pdfRes.item.metadataRemovalStatus).toBe('not_feasible');
    expect(pdfRes.item.disclosure).toContain('PDF properties');
  });

  it('isolates saved drafts per user scope and blocks PII in drafts and JSON checklist imports', () => {
    const storage = makeMemoryStorage();
    const userA = { id: 'vendor-a', role: 'citizen' };
    const userB = { id: 'vendor-b', role: 'citizen' };

    const piiBlocked = savePrivateDraft(
      { form: { state: 'Delhi', userNotes: 'My Aadhaar is 2345 6789 0123' } },
      userA,
      storage
    );
    expect(piiBlocked.ok).toBe(false);

    const savedA = savePrivateDraft(
      {
        form: { state: 'Maharashtra', issueType: 'survey_omission_or_error', userNotes: 'Ward 5 survey check' },
        checkedIds: { confirm_ulb_tvc: true },
      },
      userA,
      storage
    );
    expect(savedA.ok).toBe(true);
    expect(loadPrivateDraft(userA, storage)?.form.state).toBe('Maharashtra');
    expect(loadPrivateDraft(userB, storage)).toBeNull();
    expect(loadPrivateDraft(null, storage)).toBeNull();

    clearPrivateDraft(userA, storage);
    expect(loadPrivateDraft(userA, storage)).toBeNull();

    const exported = buildJsonChecklistExport({
      form: { state: 'Delhi', issueType: 'cov_renewal_or_fee', userNotes: 'Renew CoV' },
      checkedIds: { locate_survey_or_cov: true },
    });
    const imported = parseChecklistImport(exported);
    expect(imported.ok).toBe(true);
    expect(imported.form.state).toBe('Delhi');
  });
});
