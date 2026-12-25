import { describe, it, expect } from 'vitest';
import {
  createMemoryDataQualityPortalStore,
  getProductionDataQualityPortalStore,
  isDeployedEnv,
  resetDevDataQualityPortalStoreForTests,
} from './dataQualityPortalStore.js';

describe('dataQualityPortalStore (#4906)', () => {
  it('supports seeded dataset, correction, draft, and audit operations in memory store', async () => {
    const store = createMemoryDataQualityPortalStore();
    expect(store.kind).toBe('memory');

    const datasets = await store.listDatasets();
    expect(datasets.length).toBeGreaterThanOrEqual(5);

    const ds = await store.getDataset(datasets[0].id);
    expect(ds.id).toBe(datasets[0].id);

    await store.putDraft({ id: 'd1', actorRef: 'dqp-a', summaryDraft: 'alpha' });
    await store.putDraft({ id: 'd2', actorRef: 'dqp-b', summaryDraft: 'beta' });
    const listA = await store.listDraftsByActor('dqp-a');
    expect(listA).toHaveLength(1);
    expect(listA[0].id).toBe('d1');

    await store.deleteDraft('d1');
    expect(await store.getDraft('d1')).toBeNull();

    await store.appendAudit({ id: 'aud-1', action: 'TEST' });
    expect(await store.listAudit(10)).toHaveLength(1);
  });

  it('fails closed in deployed environments when Firestore Admin SDK is unavailable', async () => {
    resetDevDataQualityPortalStoreForTests();
    expect(isDeployedEnv({ NODE_ENV: 'production' })).toBe(true);
    expect(isDeployedEnv({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(isDeployedEnv({ NODE_ENV: 'test' })).toBe(false);

    const prodStore = await getProductionDataQualityPortalStore({
      NODE_ENV: 'production',
      VERCEL_ENV: 'production',
    });
    expect(prodStore).toBeNull();

    const devStore = await getProductionDataQualityPortalStore({ NODE_ENV: 'test' });
    expect(devStore?.kind).toBe('memory');
  });
});
