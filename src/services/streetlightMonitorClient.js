/**
 * API client for Streetlight Failure Mapping and Repair Service-Level Monitor (#4294).
 */

import { STREETLIGHT_API_BASE } from '../constants/streetlightMonitor.js';

async function parseJsonSafe(response) {
  const contentType = response.headers?.get?.('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function requestJson(path, { method = 'GET', body, token, signal, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(`${STREETLIGHT_API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });
    const data = await parseJsonSafe(response);
    if (!response.ok) {
      const message =
        data?.error ||
        (response.status === 429
          ? 'Too many requests. Please wait before trying again.'
          : response.status === 401
            ? 'Authentication required.'
            : response.status === 403
              ? 'Not authorized for maintainer operations in this jurisdiction.'
              : response.status === 409
                ? 'Conflict: another review update occurred. Refresh and retry.'
                : `Server error (${response.status}).`);
      const error = new Error(message);
      error.status = response.status;
      error.code = data?.code || null;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export function fetchStreetlightCatalog(signal) {
  return requestJson('/catalog', { signal });
}

export function submitStreetlightCorrection(payload) {
  return requestJson('/corrections', { method: 'POST', body: payload });
}

export function fetchStreetlightReviewQueue(token, signal) {
  return requestJson('/reviews', { token, signal });
}

export function fetchStreetlightAuditTrail(token, signal) {
  return requestJson('/audit', { token, signal });
}

export function submitStreetlightReviewDecision(token, payload) {
  return requestJson('/review', { method: 'POST', token, body: payload });
}

export function submitStreetlightCorrectionResolution(token, payload) {
  return requestJson('/correction-decision', { method: 'POST', token, body: payload });
}
