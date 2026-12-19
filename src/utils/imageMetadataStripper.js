/**
 * Client-side Image Metadata Stripper for Civic Evidence Uploads (#3586)
 *
 * Removes EXIF, GPS, XMP, IPTC, ICC, text chunks, and comment metadata from
 * optional photo evidence before previewing or storing, with zero external
 * dependencies. Never falls back to attaching raw unstripped metadata when
 * removal is not feasible.
 */

export const MAX_EVIDENCE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const SUPPORTED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const METADATA_REMOVAL_STATUS = Object.freeze({
  NONE: 'none',
  STRIPPED_VIA_CANVAS: 'stripped_via_canvas',
  STRIPPED_VIA_BINARY: 'stripped_via_binary',
  NOT_FEASIBLE: 'not_feasible',
  REJECTED: 'rejected',
});

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_SAFE_DISPLAY_CHUNKS = new Set([
  'IHDR',
  'PLTE',
  'IDAT',
  'IEND',
  'tRNS',
  'sRGB',
  'gAMA',
  'cHRM',
  'bKGD',
]);

const readUint32BE = (bytes, offset) => (
  ((bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]) >>> 0
);

export const isJpegBytes = (bytes) => (
  bytes instanceof Uint8Array &&
  bytes.length >= 4 &&
  bytes[0] === 0xff &&
  bytes[1] === 0xd8
);

export const isPngBytes = (bytes) => (
  bytes instanceof Uint8Array &&
  bytes.length >= 16 &&
  PNG_SIGNATURE.every((b, idx) => bytes[idx] === b)
);

const looksLikeSvgOrHtml = (bytes) => {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) return false;
  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 256)))
    .trimStart()
    .toLowerCase();
  return head.startsWith('<svg') || head.startsWith('<?xml') || head.startsWith('<!doctype') || head.startsWith('<html');
};

const concatChunks = (chunks) => {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
};

/**
 * Strips APP1-APP15 (EXIF, XMP, ICC, IPTC, Adobe) and COM (comment) segments from a JPEG buffer.
 * Preserves SOI, APP0 (JFIF), quantization/Huffman tables, SOF frames, and SOS entropy stream.
 */
export const stripJpegMetadataBytes = (bytes) => {
  if (!isJpegBytes(bytes)) {
    return { ok: false, reason: 'File does not have a valid JPEG header.' };
  }

  const kept = [bytes.slice(0, 2)]; // SOI (0xFF 0xD8)
  const removedSegments = [];
  let pos = 2;
  let sawSos = false;
  let sawFrame = false;

  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) {
      return { ok: false, reason: 'Malformed JPEG marker alignment.' };
    }

    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos += 1;
    }
    if (pos >= bytes.length) break;

    const marker = bytes[pos];
    pos += 1;

    // EOI
    if (marker === 0xd9) {
      kept.push(new Uint8Array([0xff, 0xd9]));
      break;
    }

    // Standalone markers without length (RST0..RST7, TEM, stuffed 00)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01 || marker === 0x00) {
      kept.push(new Uint8Array([0xff, marker]));
      continue;
    }

    // SOS (Start of Scan): copy remainder of scan stream cleanly
    if (marker === 0xda) {
      if (pos + 2 > bytes.length) {
        return { ok: false, reason: 'Truncated JPEG SOS header.' };
      }
      const sosLen = (bytes[pos] << 8) | bytes[pos + 1];
      if (sosLen < 2 || pos + sosLen > bytes.length) {
        return { ok: false, reason: 'Invalid JPEG SOS segment length.' };
      }
      sawSos = true;
      kept.push(new Uint8Array([0xff, 0xda]));
      kept.push(bytes.slice(pos));
      break;
    }

    if (pos + 2 > bytes.length) {
      return { ok: false, reason: 'Truncated JPEG segment length.' };
    }

    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) {
      return { ok: false, reason: 'Invalid JPEG segment length.' };
    }

    // Strip APP1..APP15 (0xE1..0xEF) and COM (0xFE)
    const isMetadataSegment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (isMetadataSegment) {
      const label = marker === 0xfe
        ? 'COM'
        : marker === 0xe1
          ? 'APP1(EXIF/XMP)'
          : `APP${marker - 0xe0}`;
      removedSegments.push(label);
    } else {
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7)) {
        sawFrame = true;
      }
      kept.push(new Uint8Array([0xff, marker]));
      kept.push(bytes.slice(pos, pos + segLen));
    }

    pos += segLen;
  }

  if (!sawSos && !sawFrame) {
    return { ok: false, reason: 'JPEG image contains no valid image frame.' };
  }

  return {
    ok: true,
    bytes: concatChunks(kept),
    removedSegments,
    mimeType: 'image/jpeg',
  };
};

/**
 * Strips PNG metadata chunks (eXIf, tEXt, zTXt, iTXt, tIME, pHYs, iCCP, etc.),
 * keeping only critical image chunks and safe colour-space display chunks.
 */
export const stripPngMetadataBytes = (bytes) => {
  if (!isPngBytes(bytes)) {
    return { ok: false, reason: 'File does not have a valid PNG header.' };
  }

  const kept = [bytes.slice(0, 8)];
  const removedSegments = [];
  let pos = 8;
  let sawIhdr = false;
  let sawIend = false;

  while (pos < bytes.length) {
    if (pos + 12 > bytes.length) {
      return { ok: false, reason: 'Truncated PNG chunk header.' };
    }
    const length = readUint32BE(bytes, pos);
    const chunkEnd = pos + 12 + length;
    if (chunkEnd > bytes.length) {
      return { ok: false, reason: 'Invalid PNG chunk length.' };
    }

    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7],
    );

    if (type === 'IHDR') sawIhdr = true;
    if (type === 'IEND') sawIend = true;

    if (PNG_SAFE_DISPLAY_CHUNKS.has(type)) {
      kept.push(bytes.slice(pos, chunkEnd));
    } else {
      removedSegments.push(type);
    }

    pos = chunkEnd;
    if (type === 'IEND') break;
  }

  if (!sawIhdr || !sawIend) {
    return { ok: false, reason: 'PNG image is missing required IHDR or IEND chunk.' };
  }

  return {
    ok: true,
    bytes: concatChunks(kept),
    removedSegments,
    mimeType: 'image/png',
  };
};

async function readInputBytes(fileOrBlob) {
  if (!fileOrBlob) return null;
  if (fileOrBlob instanceof Uint8Array) return fileOrBlob;
  if (fileOrBlob.bytes instanceof Uint8Array) return fileOrBlob.bytes;
  if (typeof fileOrBlob.arrayBuffer === 'function') {
    const buffer = await fileOrBlob.arrayBuffer();
    return new Uint8Array(buffer);
  }
  return null;
}

async function reencodeViaCanvas(bytes, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;

  let ctx;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  const blob = new Blob([bytes], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return null;

    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);

    const outputMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const strippedBlob = await new Promise((resolve) => {
      if (typeof canvas.toBlob !== 'function') {
        resolve(null);
        return;
      }
      canvas.toBlob((result) => resolve(result), outputMime, 0.88);
    });

    if (!strippedBlob) return null;
    const strippedBytes = new Uint8Array(await strippedBlob.arrayBuffer());
    return {
      bytes: strippedBytes,
      mimeType: outputMime,
      width,
      height,
    };
  } catch {
    return null;
  } finally {
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export const sanitizeEvidenceFilename = (name, mimeType) => {
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';
  if (typeof name !== 'string' || !name.trim()) {
    return `sanitized-evidence.${ext}`;
  }
  // Never preserve original device/IMG_YYYYMMDD_HHMMSS or PII-bearing filenames publicly.
  return `sanitized-evidence.${ext}`;
};

/**
 * Validates an optional photo attachment and strips metadata where feasible.
 * Never returns raw unstripped image bytes on failure.
 */
export async function stripImageMetadata(fileOrInput, { preferCanvas = true } = {}) {
  if (!fileOrInput) {
    return {
      ok: true,
      status: METADATA_REMOVAL_STATUS.NONE,
      removedSegments: [],
      byteLength: 0,
      mimeType: '',
      sanitizedFilename: '',
      notice: 'No photo attached.',
    };
  }

  const mimeType = String(fileOrInput.type || '').toLowerCase().trim();
  const size = typeof fileOrInput.size === 'number' ? fileOrInput.size : undefined;

  if (mimeType === 'image/svg+xml') {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.REJECTED,
      removedSegments: [],
      reason: 'SVG files are not permitted for safety reasons. Upload a JPEG, PNG, or WebP photo.',
    };
  }

  if (!SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType)) {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
      removedSegments: [],
      reason: `Automatic metadata removal is not supported for "${mimeType || 'unknown'}". Please use JPEG or PNG, or submit without a photo.`,
    };
  }

  if (size !== undefined && size > MAX_EVIDENCE_IMAGE_BYTES) {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.REJECTED,
      removedSegments: [],
      reason: 'Photo exceeds the 5 MB upload limit. Please choose a smaller image or submit without a photo.',
    };
  }

  const bytes = await readInputBytes(fileOrInput);
  if (!bytes || bytes.length === 0) {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.REJECTED,
      removedSegments: [],
      reason: 'Selected photo file is empty or unreadable.',
    };
  }

  if (bytes.length > MAX_EVIDENCE_IMAGE_BYTES) {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.REJECTED,
      removedSegments: [],
      reason: 'Photo exceeds the 5 MB upload limit. Please choose a smaller image or submit without a photo.',
    };
  }

  if (looksLikeSvgOrHtml(bytes)) {
    return {
      ok: false,
      status: METADATA_REMOVAL_STATUS.REJECTED,
      removedSegments: [],
      reason: 'Active SVG/HTML payloads are blocked. Upload a real JPEG or PNG photo.',
    };
  }

  if (preferCanvas) {
    const canvasResult = await reencodeViaCanvas(bytes, mimeType);
    if (canvasResult) {
      return {
        ok: true,
        status: METADATA_REMOVAL_STATUS.STRIPPED_VIA_CANVAS,
        removedSegments: ['Canvas re-encode (EXIF/GPS/XMP/IPTC/ICC stripped)'],
        originalByteLength: bytes.length,
        byteLength: canvasResult.bytes.length,
        bytes: canvasResult.bytes,
        mimeType: canvasResult.mimeType,
        width: canvasResult.width,
        height: canvasResult.height,
        sanitizedFilename: sanitizeEvidenceFilename(fileOrInput.name, canvasResult.mimeType),
        notice: 'Photo metadata (EXIF, GPS, device tags) was automatically removed via canvas re-encoding.',
      };
    }
  }

  if (mimeType === 'image/jpeg' || isJpegBytes(bytes)) {
    const stripped = stripJpegMetadataBytes(bytes);
    if (!stripped.ok) {
      return {
        ok: false,
        status: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
        removedSegments: [],
        reason: `Could not safely strip JPEG metadata (${stripped.reason}). Photo was not attached.`,
      };
    }
    return {
      ok: true,
      status: METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY,
      removedSegments: stripped.removedSegments,
      originalByteLength: bytes.length,
      byteLength: stripped.bytes.length,
      bytes: stripped.bytes,
      mimeType: stripped.mimeType,
      sanitizedFilename: sanitizeEvidenceFilename(fileOrInput.name, stripped.mimeType),
      notice: stripped.removedSegments.length > 0
        ? `Automatically stripped ${stripped.removedSegments.length} metadata segment(s): ${stripped.removedSegments.join(', ')}.`
        : 'Verified JPEG contains no EXIF, XMP, ICC, or comment metadata segments.',
    };
  }

  if (mimeType === 'image/png' || isPngBytes(bytes)) {
    const stripped = stripPngMetadataBytes(bytes);
    if (!stripped.ok) {
      return {
        ok: false,
        status: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
        removedSegments: [],
        reason: `Could not safely strip PNG metadata (${stripped.reason}). Photo was not attached.`,
      };
    }
    return {
      ok: true,
      status: METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY,
      removedSegments: stripped.removedSegments,
      originalByteLength: bytes.length,
      byteLength: stripped.bytes.length,
      bytes: stripped.bytes,
      mimeType: stripped.mimeType,
      sanitizedFilename: sanitizeEvidenceFilename(fileOrInput.name, stripped.mimeType),
      notice: stripped.removedSegments.length > 0
        ? `Automatically stripped ${stripped.removedSegments.length} metadata chunk(s): ${stripped.removedSegments.join(', ')}.`
        : 'Verified PNG contains no eXIf, tEXt, iTXt, or timestamp metadata chunks.',
    };
  }

  return {
    ok: false,
    status: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
    removedSegments: [],
    reason: 'Automatic metadata removal is not feasible for this image format without browser canvas support. Upload a JPEG or PNG, or submit without a photo.',
  };
}
