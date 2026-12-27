/**
 * api/_lib/contributorRecognitionNominationStore.js
 *
 * Server-side store wrapper for the Contributor Recognition Nomination and
 * Peer Appreciation Workflow (#6564).
 */

import {
  ContributorRecognitionNominationService,
} from '../../src/services/contributorRecognitionNominationService.js';

let singletonStore = null;

export function createContributorRecognitionNominationStore(options = {}) {
  const service = new ContributorRecognitionNominationService(options);
  return {
    getPublicRecognitions: (filters) => service.getPublicRecognitions(filters),
    getMemberDashboard: (actor) => service.getMemberDashboard(actor),
    getUserPreferences: (actor) => service.getUserPreferences(actor),
    updateUserPreferences: (actor, updates) => service.updateUserPreferences(actor, updates),
    submitNomination: (actor, payload) => service.submitNomination(actor, payload),
    respondToInfoRequest: (actor, id, payload) => service.respondToInfoRequest(actor, id, payload),
    withdrawNomination: (actor, id, reason) => service.withdrawNomination(actor, id, reason),
    recuseNomination: (actor, id, reason) => service.recuseNomination(actor, id, reason),
    reviewNomination: (actor, id, payload) => service.reviewNomination(actor, id, payload),
    reportNomination: (actor, id, payload) => service.reportNomination(actor, id, payload),
    resolveReport: (actor, reportId, payload) => service.resolveReport(actor, reportId, payload),
    getReviewQueue: (actor, filters) => service.getReviewQueue(actor, filters),
    getAuditLog: (actor) => service.getAuditLog(actor),
  };
}

export function getProductionContributorRecognitionNominationStore() {
  if (!singletonStore) {
    singletonStore = createContributorRecognitionNominationStore();
  }
  return singletonStore;
}
