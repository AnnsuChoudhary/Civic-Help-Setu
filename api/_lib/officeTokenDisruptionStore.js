/**
 * api/_lib/officeTokenDisruptionStore.js
 *
 * Store for the Public Office Appointment Token and Counter Service
 * Disruption Monitor (#4353).
 *
 * Uses an in-memory store with optional Firestore persistence when
 * FIREBASE_SERVICE_ACCOUNT is configured, and scrubs PII before persisting
 * audit log entries.
 */

import {
  MONITOR_SCHEMA_VERSION,
  createInitialMonitorState,
  migrateMonitorState,
} from '../../src/features/4353-office-token-disruption-monitor/officeTokenMonitorService.js';
import { getFirestoreAdmin } from './firebaseAdmin.js';
import { scrubPii } from './piiScrubber.js';

const MAX_AUDIT_LOG = 300;
const COLLECTION = 'officeTokenDisruptionMonitor';
const DOC_ID = 'state_v1';

export class InMemoryOfficeTokenDisruptionStore {
  constructor(initialState = createInitialMonitorState()) {
    this.state = migrateMonitorState(initialState);
    this.privateDraftsByOwner = new Map();
    this.auditLog = [...(this.state.auditLog || [])];
  }

  async getState() {
    return this.state;
  }

  async setState(next) {
    this.state = migrateMonitorState(next);
    return this.state;
  }

  async listPrivateDrafts(ownerId) {
    const safeOwner = String(ownerId || '').trim();
    if (!safeOwner) return [];
    const items = this.privateDraftsByOwner.get(safeOwner) || [];
    return items.map((item) => ({ ...item }));
  }

  async savePrivateDraft(ownerId, draft) {
    const safeOwner = String(ownerId || '').trim();
    if (!safeOwner) throw new Error('ownerId is required');
    const current = this.privateDraftsByOwner.get(safeOwner) || [];
    const filtered = current.filter((d) => d.draftId !== draft.draftId);
    const saved = { ...draft, ownerId: safeOwner, schemaVersion: MONITOR_SCHEMA_VERSION };
    const next = [saved, ...filtered].slice(0, 50);
    this.privateDraftsByOwner.set(safeOwner, next);
    return { ...saved };
  }

  async appendAuditLog(entry) {
    const safe = scrubPii({
      auditId: `otm-aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      schemaVersion: MONITOR_SCHEMA_VERSION,
      timestamp: entry.timestamp || new Date().toISOString(),
      action: String(entry.action || 'UNKNOWN'),
      actorRole: String(entry.actorRole || 'unknown'),
      targetId: entry.targetId ? String(entry.targetId) : null,
      fromState: entry.fromState ?? null,
      toState: entry.toState ?? null,
      reason: String(entry.reason || '').slice(0, 240),
    });
    this.auditLog.unshift(safe);
    if (this.auditLog.length > MAX_AUDIT_LOG) this.auditLog.length = MAX_AUDIT_LOG;
    return safe;
  }

  async listAuditLog({ limit = 50 } = {}) {
    return this.auditLog.slice(0, Math.min(100, Math.max(1, Number(limit) || 50)));
  }
}

export class FirestoreOfficeTokenDisruptionStore {
  constructor(db) {
    this.db = db;
    this.fallback = new InMemoryOfficeTokenDisruptionStore();
  }

  async getState() {
    const snap = await this.db.collection(COLLECTION).doc(DOC_ID).get();
    if (!snap.exists) {
      const initial = createInitialMonitorState();
      await this.db.collection(COLLECTION).doc(DOC_ID).set(initial);
      return initial;
    }
    return migrateMonitorState(snap.data());
  }

  async setState(next) {
    const migrated = migrateMonitorState(next);
    await this.db.collection(COLLECTION).doc(DOC_ID).set(migrated);
    return migrated;
  }

  async listPrivateDrafts(ownerId) {
    const safeOwner = String(ownerId || '').trim();
    if (!safeOwner) return [];
    const snap = await this.db
      .collection(COLLECTION)
      .doc('privateDrafts')
      .collection(encodeURIComponent(safeOwner))
      .limit(50)
      .get();
    return snap.docs.map((doc) => ({ ...doc.data() }));
  }

  async savePrivateDraft(ownerId, draft) {
    const safeOwner = String(ownerId || '').trim();
    if (!safeOwner) throw new Error('ownerId is required');
    const saved = { ...draft, ownerId: safeOwner, schemaVersion: MONITOR_SCHEMA_VERSION };
    await this.db
      .collection(COLLECTION)
      .doc('privateDrafts')
      .collection(encodeURIComponent(safeOwner))
      .doc(saved.draftId)
      .set(saved);
    return saved;
  }

  async appendAuditLog(entry) {
    const safe = scrubPii({
      auditId: `otm-aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      schemaVersion: MONITOR_SCHEMA_VERSION,
      timestamp: entry.timestamp || new Date().toISOString(),
      action: String(entry.action || 'UNKNOWN'),
      actorRole: String(entry.actorRole || 'unknown'),
      targetId: entry.targetId ? String(entry.targetId) : null,
      fromState: entry.fromState ?? null,
      toState: entry.toState ?? null,
      reason: String(entry.reason || '').slice(0, 240),
    });
    await this.db.collection(COLLECTION).doc('auditLog').collection('entries').doc(safe.auditId).set(safe);
    return safe;
  }

  async listAuditLog({ limit = 50 } = {}) {
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const snap = await this.db
      .collection(COLLECTION)
      .doc('auditLog')
      .collection('entries')
      .orderBy('timestamp', 'desc')
      .limit(safeLimit)
      .get();
    return snap.docs.map((d) => d.data());
  }
}

let defaultStore = null;

export async function getProductionOfficeTokenDisruptionStore() {
  if (defaultStore) return defaultStore;
  const db = await getFirestoreAdmin();
  defaultStore = db ? new FirestoreOfficeTokenDisruptionStore(db) : new InMemoryOfficeTokenDisruptionStore();
  return defaultStore;
}

export function resetDefaultOfficeTokenDisruptionStoreForTests() {
  defaultStore = null;
}
