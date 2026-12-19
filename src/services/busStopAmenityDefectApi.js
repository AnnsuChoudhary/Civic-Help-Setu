/**
 * Browser client, EXIF-stripping photo helper, and local offline fallback storage
 * for /api/bus-stop-amenity-defects (#3607).
 */

import {
  ALLOWED_PHOTO_MIME_TYPES,
  BusStopAmenityDefectStore,
  MAX_PHOTO_BYTES,
} from './busStopAmenityDefectService.js';

const BASE = '/api/bus-stop-amenity-defects';
const LOCAL_STORAGE_KEY = 'civic_help_setu_bus_stop_defect_reports_v1';
const MAX_UPLOAD_RAW_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION_PX = 1280;

export class BusStopDefectApiError extends Error {
  constructor(message, { status = 0, code = 'ERR_API', errors = [] } = {}) {
    super(message);
    this.name = 'BusStopDefectApiError';
    this.status = status;
    this.code = code;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

async function requestJson(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new BusStopDefectApiError('Network error while contacting the bus-stop defect service.', {
      status: 0,
      code: 'ERR_NETWORK',
    });
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errors = Array.isArray(data?.errors) ? data.errors : [];
    const message = data?.message || data?.error || `Request failed (HTTP ${response.status}).`;
    throw new BusStopDefectApiError(message, {
      status: response.status,
      code: data?.error || `HTTP_${response.status}`,
      errors,
    });
  }

  return data || {};
}

export const busStopAmenityDefectApi = {
  lookupStops({ query = '', verificationStatus = 'all', jurisdiction = '' } = {}, options = {}) {
    const params = new URLSearchParams();
    if (query) params.set('query', query);
    if (verificationStatus && verificationStatus !== 'all') params.set('verificationStatus', verificationStatus);
    if (jurisdiction) params.set('jurisdiction', jurisdiction);
    const qs = params.toString();
    return requestJson(`/stops${qs ? `?${qs}` : ''}`, { signal: options.signal });
  },

  listReports({ query = '', status = 'all' } = {}, options = {}) {
    const params = new URLSearchParams();
    if (query) params.set('query', query);
    if (status && status !== 'all') params.set('status', status);
    const qs = params.toString();
    return requestJson(`/reports${qs ? `?${qs}` : ''}`, { signal: options.signal });
  },

  createReport(payload, options = {}) {
    return requestJson('/reports', { method: 'POST', body: payload, signal: options.signal });
  },

  updateReport(idOrRef, patch, options = {}) {
    return requestJson(`/reports/${encodeURIComponent(idOrRef)}`, {
      method: 'PATCH',
      body: patch,
      signal: options.signal,
    });
  },

  deleteReport(idOrRef, options = {}) {
    return requestJson(`/reports/${encodeURIComponent(idOrRef)}`, {
      method: 'DELETE',
      signal: options.signal,
    });
  },

  clearReports(options = {}) {
    return requestJson('/reports', { method: 'DELETE', signal: options.signal });
  },
};

/**
 * Strips EXIF metadata from an image File by decoding and re-encoding onto an HTML5 canvas.
 */
export async function stripPhotoExif(file) {
  if (!file) throw new Error('No file selected.');
  const type = String(file.type || '').toLowerCase();
  if (!ALLOWED_PHOTO_MIME_TYPES.includes(type)) {
    throw new Error('Only JPEG, PNG, or WebP photos are supported (SVG and other files are blocked).');
  }
  if (file.size > MAX_UPLOAD_RAW_BYTES) {
    throw new Error('Selected file is too large (max 10 MB before compression).');
  }
  if (typeof document === 'undefined') {
    throw new Error('Image processing requires a browser environment.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode the selected image file.'));
      image.src = objectUrl;
    });

    const width = img.naturalWidth || img.width || 1;
    const height = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable to strip EXIF metadata.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime = type === 'image/png' ? 'image/png' : 'image/jpeg';
    const previewDataUrl = canvas.toDataURL(outputMime, 0.82);
    const base64 = previewDataUrl.split(',')[1] || '';
    const byteSize = Math.floor((base64.length * 3) / 4);

    if (byteSize > MAX_PHOTO_BYTES) {
      throw new Error('Processed photo exceeds 1.5 MB limit; choose a smaller image.');
    }

    return {
      exifStripped: true,
      facesAndPlatesRedacted: false,
      mimeType: outputMime,
      byteSize,
      previewDataUrl,
      caption: 'Infrastructure-only stop photo',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Local fallback store persisted in browser localStorage for offline use.
 */
export function createLocalDefectStore() {
  let initialReports = [];
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) initialReports = parsed;
      }
    }
  } catch {
    initialReports = [];
  }

  const store = new BusStopAmenityDefectStore({ initialReports });
  const persist = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store.reports));
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  return {
    listStops: (filters) => ({ stops: store.listStops(filters) }),
    listReports: (filters) => ({ reports: store.listReports(filters) }),
    createReport: (payload) => {
      const res = store.createReport(payload);
      if (!res.success) throw new BusStopDefectApiError(res.message, { status: 400, code: res.code, errors: res.errors });
      persist();
      return { report: res.report };
    },
    updateReport: (id, patch) => {
      const res = store.updateReport(id, patch);
      if (!res.success) throw new BusStopDefectApiError(res.message, { status: res.statusCode || 400, code: res.code, errors: res.errors });
      persist();
      return { report: res.report };
    },
    deleteReport: (id) => {
      const res = store.deleteReport(id);
      if (!res.success) throw new BusStopDefectApiError(res.message, { status: res.statusCode || 404, code: res.code });
      persist();
      return res;
    },
    clearReports: () => {
      const res = store.clearReports();
      persist();
      return res;
    },
  };
}
