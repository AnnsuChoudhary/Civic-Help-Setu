import { describe, it, expect } from 'vitest';
import {
  MAX_EVIDENCE_IMAGE_BYTES,
  METADATA_REMOVAL_STATUS,
  stripImageMetadata,
  stripJpegMetadataBytes,
  stripPngMetadataBytes,
} from './imageMetadataStripper.js';

function makeSyntheticJpeg({ withExif = true, withComment = true } = {}) {
  const chunks = [
    new Uint8Array([0xff, 0xd8]), // SOI
    new Uint8Array([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]), // APP0 JFIF
  ];
  if (withExif) {
    // APP1 EXIF with fake GPS tag bytes
    const exifPayload = new TextEncoder().encode('Exif\0\0GPS:12.9352,77.6245;Camera=Pixel');
    const len = exifPayload.length + 2;
    const seg = new Uint8Array(2 + len);
    seg[0] = 0xff;
    seg[1] = 0xe1;
    seg[2] = (len >> 8) & 0xff;
    seg[3] = len & 0xff;
    seg.set(exifPayload, 4);
    chunks.push(seg);
  }
  if (withComment) {
    const comment = new TextEncoder().encode('Author=PrivateUserPhone9876543210');
    const len = comment.length + 2;
    const seg = new Uint8Array(2 + len);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (len >> 8) & 0xff;
    seg[3] = len & 0xff;
    seg.set(comment, 4);
    chunks.push(seg);
  }
  // SOF0 minimal header
  chunks.push(new Uint8Array([0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00]));
  // SOS + scan data + EOI
  chunks.push(new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0xff, 0xd9]));

  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function makePngChunk(type, data) {
  const len = data.length;
  const out = new Uint8Array(12 + len);
  out[0] = (len >>> 24) & 0xff;
  out[1] = (len >>> 16) & 0xff;
  out[2] = (len >>> 8) & 0xff;
  out[3] = len & 0xff;
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  return out;
}

function makeSyntheticPng() {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = makePngChunk('IHDR', new Uint8Array(13));
  const exif = makePngChunk('eXIf', new TextEncoder().encode('GPS_LAT_LON'));
  const text = makePngChunk('tEXt', new TextEncoder().encode('Author\0JohnDoe'));
  const idat = makePngChunk('IDAT', new Uint8Array([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01]));
  const iend = makePngChunk('IEND', new Uint8Array(0));
  const parts = [sig, ihdr, exif, text, idat, iend];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

describe('imageMetadataStripper (#3586)', () => {
  it('strips APP1 EXIF/GPS and COM comment segments from JPEG bytes', () => {
    const raw = makeSyntheticJpeg({ withExif: true, withComment: true });
    const res = stripJpegMetadataBytes(raw);
    expect(res.ok).toBe(true);
    expect(res.removedSegments).toEqual(['APP1(EXIF/XMP)', 'COM']);
    const decoded = new TextDecoder().decode(res.bytes);
    expect(decoded).not.toContain('GPS:12.9352');
    expect(decoded).not.toContain('PrivateUserPhone');
    expect(decoded).toContain('JFIF');
    expect(res.bytes.length).toBeLessThan(raw.length);
  });

  it('strips eXIf and tEXt metadata chunks from PNG bytes while preserving image chunks', () => {
    const raw = makeSyntheticPng();
    const res = stripPngMetadataBytes(raw);
    expect(res.ok).toBe(true);
    expect(res.removedSegments).toEqual(['eXIf', 'tEXt']);
    const decoded = new TextDecoder().decode(res.bytes);
    expect(decoded).not.toContain('GPS_LAT_LON');
    expect(decoded).not.toContain('JohnDoe');
    expect(decoded).toContain('IHDR');
    expect(decoded).toContain('IDAT');
    expect(decoded).toContain('IEND');
  });

  it('anonymizes original filenames and strips JPEG metadata via stripImageMetadata', async () => {
    const raw = makeSyntheticJpeg();
    const res = await stripImageMetadata(
      {
        name: 'IMG_20261218_Rahul_9876543210.jpg',
        type: 'image/jpeg',
        size: raw.length,
        bytes: raw,
      },
      { preferCanvas: false },
    );
    expect(res.ok).toBe(true);
    expect(res.status).toBe(METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY);
    expect(res.sanitizedFilename).toBe('sanitized-evidence.jpg');
    expect(res.removedSegments.length).toBe(2);
  });

  it('rejects SVG and disguised HTML/SVG payloads', async () => {
    const svgRes = await stripImageMetadata({
      name: 'exploit.svg',
      type: 'image/svg+xml',
      size: 64,
      bytes: new TextEncoder().encode('<svg onload="alert(1)"></svg>'),
    });
    expect(svgRes.ok).toBe(false);
    expect(svgRes.status).toBe(METADATA_REMOVAL_STATUS.REJECTED);

    const disguised = await stripImageMetadata({
      name: 'fake.jpg',
      type: 'image/jpeg',
      size: 64,
      bytes: new TextEncoder().encode('<svg><script>alert(1)</script></svg>'),
    }, { preferCanvas: false });
    expect(disguised.ok).toBe(false);
    expect(disguised.status).toBe(METADATA_REMOVAL_STATUS.REJECTED);
  });

  it('rejects oversized images beyond 5 MB', async () => {
    const oversized = await stripImageMetadata({
      name: 'huge.jpg',
      type: 'image/jpeg',
      size: MAX_EVIDENCE_IMAGE_BYTES + 1,
      bytes: new Uint8Array([0xff, 0xd8]),
    });
    expect(oversized.ok).toBe(false);
    expect(oversized.status).toBe(METADATA_REMOVAL_STATUS.REJECTED);
  });

  it('returns explicit not_feasible failure state when metadata removal is unsupported', async () => {
    const webpWithoutCanvas = await stripImageMetadata(
      {
        name: 'photo.webp',
        type: 'image/webp',
        size: 16,
        bytes: new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]),
      },
      { preferCanvas: false },
    );
    expect(webpWithoutCanvas.ok).toBe(false);
    expect(webpWithoutCanvas.status).toBe(METADATA_REMOVAL_STATUS.NOT_FEASIBLE);
    expect(webpWithoutCanvas.bytes).toBeUndefined();
  });
});
