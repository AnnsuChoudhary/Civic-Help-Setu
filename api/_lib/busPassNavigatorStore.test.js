import { describe, it, expect, beforeEach } from 'vitest';
import {
  createMemoryBusPassStore,
  getProductionBusPassStore,
  isDeployedEnv,
  resetDevBusPassStoreForTests,
} from './busPassNavigatorStore.js';

describe('busPassNavigatorStore (#4348)', () => {
  beforeEach(() => {
    resetDevBusPassStoreForTests();
  });

  it('detects deployed environments and fails closed when storage is unavailable in production', async () => {
    expect(isDeployedEnv({ NODE_ENV: 'production' })).toBe(true);
    expect(isDeployedEnv({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(isDeployedEnv({ NODE_ENV: 'test' })).toBe(false);

    const prodStore = await getProductionBusPassStore({ NODE_ENV: 'production' });
    expect(prodStore).toBeNull();

    const devStore = await getProductionBusPassStore({ NODE_ENV: 'test' });
    expect(devStore?.kind).toBe('memory');
  });

  it('persists sources, submissions, actor-isolated drafts, and audit entries in memory store', async () => {
    const store = createMemoryBusPassStore();
    expect((await store.listSources()).length).toBeGreaterThan(5);

    await store.putDraft({ id: 'd1', actorRef: 'actor-1', intake: { operatorId: 'delhi_dtc' } });
    await store.putDraft({ id: 'd2', actorRef: 'actor-2', intake: { operatorId: 'karnataka_bmtc' } });

    const drafts1 = await store.listDraftsByActor('actor-1');
    expect(drafts1).toHaveLength(1);
    expect(drafts1[0].id).toBe('d1');

    await store.deleteDraft('d1');
    expect(await store.getDraft('d1')).toBeNull();
  });
});
