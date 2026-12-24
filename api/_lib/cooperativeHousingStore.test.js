import { describe, it, expect, beforeEach } from 'vitest';
import {
  COOPERATIVE_HOUSING_COLLECTIONS,
  createMemoryCooperativeHousingStore,
  getProductionCooperativeHousingStore,
  isDeployedEnv,
  resetDevCooperativeHousingStoreForTests,
} from './cooperativeHousingStore.js';

describe('cooperativeHousingStore (#4350)', () => {
  beforeEach(() => {
    resetDevCooperativeHousingStoreForTests();
  });

  it('manages sources, public records, submissions, isolated drafts, and audit entries in memory', async () => {
    const store = createMemoryCooperativeHousingStore();
    expect(store.kind).toBe('memory');
    expect((await store.listSources()).length).toBeGreaterThan(0);
    expect((await store.listRecords()).length).toBeGreaterThan(0);

    await store.putDraft({ id: 'd1', actorRef: 'cohs-a', summaryDraft: 'Draft A' });
    await store.putDraft({ id: 'd2', actorRef: 'cohs-b', summaryDraft: 'Draft B' });

    expect((await store.listDraftsByActor('cohs-a')).map((d) => d.id)).toEqual(['d1']);
    expect((await store.listDraftsByActor('cohs-b')).map((d) => d.id)).toEqual(['d2']);

    await store.appendAudit({ id: 'aud-1', action: 'test', timestamp: '2026-12-23T00:00:00.000Z' });
    expect((await store.listAudit()).length).toBe(1);

    await store.deleteDraft('d1');
    expect(await store.getDraft('d1')).toBeNull();
  });

  it('fails closed in deployed production/preview environments when Firestore is absent', async () => {
    expect(COOPERATIVE_HOUSING_COLLECTIONS.drafts).toBe('coopHousingDrafts');
    expect(isDeployedEnv({ NODE_ENV: 'production' })).toBe(true);
    expect(isDeployedEnv({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(isDeployedEnv({ NODE_ENV: 'test' })).toBe(false);

    const prodStore = await getProductionCooperativeHousingStore({ NODE_ENV: 'production' });
    expect(prodStore).toBeNull();

    const devStore = await getProductionCooperativeHousingStore({ NODE_ENV: 'test' });
    expect(devStore).not.toBeNull();
  });
});
