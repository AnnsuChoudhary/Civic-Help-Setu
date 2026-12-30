/**
 * Thin API client for /api/street-vendor-dispute-planner with explicit HTTP
 * status handling so the UI distinguishes loading, partial/offline, network
 * errors, and 5xx server failures while keeping the bundled authoritative
 * catalog usable.
 */

import { VENDOR_DISPUTE_API_BASE } from '../constants/streetVendorDispute.js';

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchVendorDisputeCatalog({ signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/catalog`, {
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

export async function submitVendorDisputeCorrection(payload, { signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/corrections`, {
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

export async function fetchVendorDisputeReviewQueue(token, { signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/reviews`, {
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

export async function fetchVendorDisputeAuditTrail(token, { signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/audit`, {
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

export async function submitVendorDisputeReviewDecision(token, payload, { signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/review`, {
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
      data?.errors?.[0] || data?.error || `Review action failed (${res.status})`
    );
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function submitVendorDisputeCorrectionDecision(token, payload, { signal } = {}) {
  const res = await fetch(`${VENDOR_DISPUTE_API_BASE}/correction-decision`, {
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
      data?.errors?.[0] || data?.error || `Resolution failed (${res.status})`
    );
    err.status = res.status;
    throw err;
  }
  return data;
}
