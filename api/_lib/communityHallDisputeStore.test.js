import { describe, it, expect } from 'vitest';
import {
  COMMUNITY_HALL_COLLECTIONS,
  createMemoryCommunityHallStore,
  getProductionCommunityHallStore,
  isDeployedEnv,
} from './communityHallDisputeStore.js';

describe('communityHallDisputeStore (#4347)', () => {
  it('supports CRUD, actor isolation queries, and audit append in memory store', async () => {
    const store = createMemoryCommunityHallStore();
    expect(store.kind).toBe('memory');
    expect((await store.listSources()).length).toBeGreaterThan(5);

    await store.putDraft({ id: 'd-1', actorRef: 'actor-1', note: 'one' });
    await store.putDraft({ id: 'd-2', actorRef: 'actor-2', note: 'two' });

    const a1 = await store.listDraftsByActor('actor-1');
    expect(a1).toHaveLength(1);
    expect(a1[0].id).toBe('d-1');

    await store.deleteDraft('d-1');
    expect(await store.getDraft('d-1')).toBeNull();

    await store.appendAudit({ id: 'aud-1', action: 'test', timestamp: '2026-12-23T00:00:00.000Z' });
    expect(await store.listAudit(10)).toHaveLength(1);
  });

  it('fails closed in deployed environments without Firestore and binds Firestore when available', async () => {
    expect(isDeployedEnv({ NODE_ENV: 'production' })).toBe(true);
    expect(isDeployedEnv({ NODE_ENV: 'test' })).toBe(false);

    const missingInProd = getProductionCommunityHallStore({
      env: { NODE_ENV: 'production' },
      getDb: () => null,
    });
    expect(missingInProd).toBeNull();

    const collections = new Map();
    const fakeDb = {
      collection: (name) => {
        if (!collections.has(name)) collections.set(name, new Map());
        const map = collections.get(name);
        return {
          doc: (id) => ({
            get: async () => ({ exists: map.has(id), data: () => map.get(id) }),
            set: async (data) => map.set(id, data),
            delete: async () => map.delete(id),
          }),
          where: (field, _op, val) => ({
            get: async () => ({
              docs: [...map.values()]
                .filter((d) => d[field] === val)
                .map((d) => ({ data: () => d })),
            }),
          }),
          orderBy: () => ({
            limit: () => ({
              get: async () => ({ docs: [...map.values()].map((d) => ({ data: () => d })) }),
            }),
          }),
          get: async () => ({
            empty: map.size === 0,
            docs: [...map.values()].map((d) => ({ data: () => d })),
          }),
        };
      },
    };

    const fsStore = getProductionCommunityHallStore({
      env: { NODE_ENV: 'production' },
      getDb: () => fakeDb,
    });
    expect(fsStore.kind).toBe('firestore');
    expect(fsStore.persistent).toBe(true);
    await fsStore.putDraft({ id: 'fs-draft-1', actorRef: 'chd-user-1' });
    expect((await fsStore.listDraftsByActor('chd-user-1'))[0].id).toBe('fs-draft-1');
    expect(Object.values(COMMUNITY_HALL_COLLECTIONS)).toHaveLength(4);
  });
});
