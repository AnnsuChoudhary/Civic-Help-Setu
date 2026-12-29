/**
 * @file storage.js
 * @description SSR-safe localStorage overlay persistence for Issue #5608.
 */

import { SCHEMA_VERSION } from './schemas.js';

export const STORAGE_KEY = 'chsetu_school_transport_safety_map_v1';

export function createEmptyOverlay() {
  return {
    schemaVersion: SCHEMA_VERSION,
    lowBandwidthMode: false,
    extraDocuments: [],
    publicSubmissions: [],
    moderationOverrides: [],
  };
}

export function loadWorkspaceOverlay() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyOverlay();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyOverlay();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
      return createEmptyOverlay();
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      lowBandwidthMode: Boolean(parsed.lowBandwidthMode),
      extraDocuments: Array.isArray(parsed.extraDocuments) ? parsed.extraDocuments : [],
      publicSubmissions: Array.isArray(parsed.publicSubmissions) ? parsed.publicSubmissions : [],
      moderationOverrides: Array.isArray(parsed.moderationOverrides) ? parsed.moderationOverrides : [],
    };
  } catch {
    return createEmptyOverlay();
  }
}

export function saveWorkspaceOverlay(overlay) {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        lowBandwidthMode: Boolean(overlay?.lowBandwidthMode),
        extraDocuments: Array.isArray(overlay?.extraDocuments) ? overlay.extraDocuments : [],
        publicSubmissions: Array.isArray(overlay?.publicSubmissions) ? overlay.publicSubmissions : [],
        moderationOverrides: Array.isArray(overlay?.moderationOverrides) ? overlay.moderationOverrides : [],
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearWorkspaceOverlay() {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
