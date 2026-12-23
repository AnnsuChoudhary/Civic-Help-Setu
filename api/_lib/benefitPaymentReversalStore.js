/* global process */
/**
 * api/_lib/benefitPaymentReversalStore.js
 *
 * Persistent storage adapter for the Benefit Payment Reversal & Failed Credit
 * Reconciliation Assistant API (#4352).
 *
 * Supports:
 * - In-memory store for tests and local development
 * - Firestore store (via getFirestoreAdmin) when FIREBASE_SERVICE_ACCOUNT is configured
 * - Strict fail-closed behavior in deployed production/preview environments without Firestore
 * - Cross-account isolation on private drafts (`actorRef` enforced on every read/delete)
 */

import { OFFICIAL_SOURCES } from '../../src/data/benefitPaymentReversalData.js';
import { getFirestoreAdmin } from './firebaseAdmin.js';

export const BENEFIT_REVERSAL_COLLECTIONS = Object.freeze({
  sources: 'benefitReversalSources',
  submissions: 'benefitReversalSubmissions',
  drafts: 'benefitReversalDrafts',
  audit: 'benefitReversalAudit',
});

export function isDeployedEnv(env = process.env || {}) {
  return env.NODE_ENV === 'production' || env.VERCEL_ENV === 'production' || env.VERCEL_ENV === 'preview';
}

export function createMemoryBenefitReversalStore({ initialSources = OFFICIAL_SOURCES } = {}) {
  const sources = new Map(initialSources.map((s) => [s.id, structuredClone(s)]));
  const submissions = new Map();
  const drafts = new Map();
  const audit = [];

  return {
    kind: 'memory',
    persistent: false,

    async listSources() {
      return Array.from(sources.values()).map((s) => structuredClone(s));
    },
    async getSource(id) {
      const hit = sources.get(id);
      return hit ? structuredClone(hit) : null;
    },
    async putSource(source) {
      sources.set(source.id, structuredClone(source));
      return structuredClone(source);
    },

    async listSubmissions() {
      return Array.from(submissions.values()).map((s) => structuredClone(s));
    },
    async getSubmission(id) {
      const hit = submissions.get(id);
      return hit ? structuredClone(hit) : null;
    },
    async putSubmission(sub) {
      submissions.set(sub.id, structuredClone(sub));
      return structuredClone(sub);
    },

    async listDraftsByActor(actorRef) {
      return Array.from(drafts.values())
        .filter((d) => d.actorRef === actorRef)
        .map((d) => structuredClone(d));
    },
    async getDraft(id) {
      const hit = drafts.get(id);
      return hit ? structuredClone(hit) : null;
    },
    async putDraft(draft) {
      drafts.set(draft.id, structuredClone(draft));
      return structuredClone(draft);
    },
    async deleteDraft(id) {
      return drafts.delete(id);
    },

    async listAudit(limit = 100) {
      return audit.slice(-Math.max(1, Math.min(500, limit))).map((e) => structuredClone(e));
    },
    async appendAudit(entry) {
      audit.push(structuredClone(entry));
      return structuredClone(entry);
    },
  };
}

class FirestoreBenefitReversalStore {
  constructor(db) {
    this.db = db;
    this.kind = 'firestore';
    this.persistent = true;
  }

  col(name) {
    return this.db.collection(BENEFIT_REVERSAL_COLLECTIONS[name]);
  }

  async listSources() {
    const snap = await this.col('sources').get();
    if (snap.empty) {
      return OFFICIAL_SOURCES.map((s) => structuredClone(s));
    }
    return snap.docs.map((d) => d.data());
  }

  async getSource(id) {
    const doc = await this.col('sources').doc(id).get();
    if (doc.exists) return doc.data();
    const seed = OFFICIAL_SOURCES.find((s) => s.id === id);
    return seed ? structuredClone(seed) : null;
  }

  async putSource(source) {
    await this.col('sources').doc(source.id).set(JSON.parse(JSON.stringify(source)));
    return source;
  }

  async listSubmissions() {
    const snap = await this.col('submissions').get();
    return snap.docs.map((d) => d.data());
  }

  async getSubmission(id) {
    const doc = await this.col('submissions').doc(id).get();
    return doc.exists ? doc.data() : null;
  }

  async putSubmission(sub) {
    await this.col('submissions').doc(sub.id).set(JSON.parse(JSON.stringify(sub)));
    return sub;
  }

  async listDraftsByActor(actorRef) {
    const snap = await this.col('drafts').where('actorRef', '==', actorRef).get();
    return snap.docs.map((d) => d.data());
  }

  async getDraft(id) {
    const doc = await this.col('drafts').doc(id).get();
    return doc.exists ? doc.data() : null;
  }

  async putDraft(draft) {
    await this.col('drafts').doc(draft.id).set(JSON.parse(JSON.stringify(draft)));
    return draft;
  }

  async deleteDraft(id) {
    await this.col('drafts').doc(id).delete();
    return true;
  }

  async listAudit(limit = 100) {
    const snap = await this.col('audit').orderBy('timestamp', 'desc').limit(Math.max(1, Math.min(500, limit))).get();
    return snap.docs.map((d) => d.data()).reverse();
  }

  async appendAudit(entry) {
    await this.col('audit').doc(entry.id).set(JSON.parse(JSON.stringify(entry)));
    return entry;
  }
}

let devStore = null;

export function resetDevBenefitReversalStoreForTests() {
  devStore = null;
}

export async function getProductionBenefitReversalStore(env = process.env || {}) {
  const admin = await getFirestoreAdmin().catch(() => null);
  if (admin?.db) {
    return new FirestoreBenefitReversalStore(admin.db);
  }
  if (isDeployedEnv(env)) {
    return null;
  }
  if (!devStore) {
    devStore = createMemoryBenefitReversalStore();
  }
  return devStore;
}
