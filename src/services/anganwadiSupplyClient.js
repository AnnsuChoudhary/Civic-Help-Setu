/**
 * Thin API client for /api/anganwadi-supply-monitor with explicit error typing
 * so the UI can distinguish loading, partial/offline, network errors, and 5xx
 * server errors while always preserving usable local guidance.
 */

import { ANGANWADI_API_BASE } from '../constants/anganwadiSupply.js';

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchAnganwadiCatalog({ signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/catalog`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.error || `Server error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function submitAnganwadiCorrection(payload, { signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/corrections`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.errors?.[0] || data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.errors || null;
    throw err;
  }
  return data;
}

export async function fetchAnganwadiReviewQueue(token, { signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/reviews`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.error || `Access denied or error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchAnganwadiAuditTrail(token, { signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/audit`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.error || `Access denied or error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function submitAnganwadiReviewDecision(token, payload, { signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.errors?.[0] || data?.error || `Review action failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function submitAnganwadiCorrectionDecision(token, payload, { signal } = {}) {
  const res = await fetch(`${ANGANWADI_API_BASE}/correction-decision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(
      data?.errors?.[0] || data?.error || `Correction decision failed (${res.status})`
    );
    err.status = res.status;
    throw err;
  }
  return data;
}
