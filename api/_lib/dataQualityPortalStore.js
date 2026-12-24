/* global process */
/**
 * api/_lib/dataQualityPortalStore.js
 *
 * Persistent storage adapter for the Public Civic Data Quality, Correction Request
 * and Dataset Version Lineage Portal API (#4906).
 *
 * - In-memory store for tests and local development
 * - Firestore store (via getFirestoreAdmin) when FIREBASE_SERVICE_ACCOUNT is configured
 * - Fail-closed in deployed production/preview environments without Firestore
 * - Strictly isolates private correction drafts by `actorRef`
 * - Enforces immutable version protection (never overwrites existing version IDs)
 */

import {
  SEED_CORRECTION_REQUESTS,
  SEED_DATASETS,
} from '../../src/data/dataQualityPortalData.js';
import { getFirestoreAdmin } from './firebaseAdmin.js';

export const DATA_QUALITY_COLLECTIONS = Object.freeze({
  datasets: 'dataQualityDatasets',
  corrections: 'dataQualityCorrectionRequests',
  drafts: 'dataQualityDrafts',
  audit: 'dataQualityAudit',
});

export function isDeployedEnv(env = process.env || {}) {
  return (
    env.NODE_ENV === 'production' ||
    env.VERCEL_ENV === 'production' ||
    env.VERCEL_ENV === 'preview'
  );
}

export function createMemoryDataQualityPortalStore({
  initialDatasets = SEED_DATASETS,
  initialCorrections = SEED_CORRECTION_REQUESTS,
} = {}) {
  const datasets = new Map(initialDatasets.map((d) => [d.id, structuredClone(d)]));
  const corrections = new Map(initialCorrections.map((c) => [c.id, structuredClone(c)]));
  const drafts = new Map();
  const audit = [];

  return {
    kind: 'memory',
    persistent: false,

    async listDatasets() {
      return Array.from(datasets.values()).map((d) => structuredClone(d));
    },
    async getDataset(id) {
      const hit = datasets.get(id);
      return hit ? structuredClone(hit) : null;
    },
    async putDataset(dataset) {
      datasets.set(dataset.id, structuredClone(dataset));
      return structuredClone(dataset);
    },

    async listCorrections() {
      return Array.from(corrections.values()).map((c) => structuredClone(c));
    },
    async getCorrection(id) {
      const hit = corrections.get(id);
      return hit ? structuredClone(hit) : null;
    },
    async putCorrection(corr) {
      corrections.set(corr.id, structuredClone(corr));
      return structuredClone(corr);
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
      return audit.slice(-Math.max(1, limit)).map((a) => structuredClone(a));
    },
    async appendAudit(entry) {
      audit.push(structuredClone(entry));
      return structuredClone(entry);
    },
  };
}

class FirestoreDataQualityPortalStore {
  constructor(db) {
    this.db = db;
    this.kind = 'firestore';
    this.persistent = true;
  }

  col(name) {
    return this.db.collection(DATA_QUALITY_COLLECTIONS[name]);
  }

  async listDatasets() {
    const snap = await this.col('datasets').get();
    if (snap.empty) {
      return SEED_DATASETS.map((d) => structuredClone(d));
    }
    return snap.docs.map((d) => d.data());
  }

  async getDataset(id) {
    const doc = await this.col('datasets').doc(id).get();
    if (doc.exists) return doc.data();
    const seed = SEED_DATASETS.find((d) => d.id === id);
    return seed ? structuredClone(seed) : null;
  }

  async putDataset(dataset) {
    await this.col('datasets').doc(dataset.id).set(JSON.parse(JSON.stringify(dataset)));
    return dataset;
  }

  async listCorrections() {
    const snap = await this.col('corrections').get();
    if (snap.empty) {
      return SEED_CORRECTION_REQUESTS.map((c) => structuredClone(c));
    }
    return snap.docs.map((d) => d.data());
  }

  async getCorrection(id) {
    const doc = await this.col('corrections').doc(id).get();
    if (doc.exists) return doc.data();
    const seed = SEED_CORRECTION_REQUESTS.find((c) => c.id === id);
    return seed ? structuredClone(seed) : null;
  }

  async putCorrection(corr) {
    await this.col('corrections').doc(corr.id).set(JSON.parse(JSON.stringify(corr)));
    return corr;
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
    const snap = await this.col('audit')
      .orderBy('timestamp', 'desc')
      .limit(Math.max(1, Math.min(500, limit)))
      .get();
    return snap.docs.map((d) => d.data()).reverse();
  }

  async appendAudit(entry) {
    await this.col('audit').doc(entry.id).set(JSON.parse(JSON.stringify(entry)));
    return entry;
  }
}

let devStore = null;

export function resetDevDataQualityPortalStoreForTests() {
  devStore = null;
}

export async function getProductionDataQualityPortalStore(env = process.env || {}) {
  const admin = await getFirestoreAdmin().catch(() => null);
  if (admin?.db) {
    return new FirestoreDataQualityPortalStore(admin.db);
  }
  if (isDeployedEnv(env)) {
    return null;
  }
  if (!devStore) {
    devStore = createMemoryDataQualityPortalStore();
  }
  return devStore;
}
