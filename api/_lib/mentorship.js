import { randomUUID } from 'node:crypto';
import { outcomes, sustained } from '../../src/features/mentorship/criteria.js';

export class RecognitionError extends Error {}
function requireThat(valid, message) {
  if (!valid) throw new RecognitionError(message);
}

function badges(events) {
  const names = [...new Set(events.map((e) => outcomes[e.kind][0]))];
  const times = events.map((e) => e.created);
  if (
    new Set(events.map((e) => e.recipient)).size >= 3 &&
    Math.max(...times) - Math.min(...times) >= 30 * 86400000
  )
    names.push(sustained);
  return names;
}

// Directed edges run from recipients to helpers. Reject even indirect exchanges.
function closesLoop(events, recipient, helpers) {
  const reachable = new Set(helpers);
  for (const id of reachable) {
    if (id === recipient) return true;
    for (const e of events)
      if (e.recipient === id)
        for (const helper of e.helpers) reachable.add(helper);
  }
  return false;
}

export function update(records, actor, body, now = Date.now()) {
  requireThat(actor?.id, 'Sign in first.');
  const { action } = body;
  const mine = records.find(
    (r) => r.type === 'profile' && r.owner === actor.id,
  );
  if (action === 'join') {
    requireThat(!mine, 'Already enrolled.');
    return {
      type: 'profile',
      id: randomUUID(),
      owner: actor.id,
      code: randomUUID().slice(0, 13),
      listed: false,
    };
  }
  if (action === 'visibility') {
    requireThat(
      mine && typeof body.listed === 'boolean',
      'Enroll before changing visibility.',
    );
    return { ...mine, listed: body.listed };
  }
  const events = records.filter((r) => r.type === 'event');
  if (action === 'confirm') {
    const { kind, helpers, number, channel } = body;
    requireThat(
      typeof kind === 'string' &&
        Object.hasOwn(outcomes, kind) &&
        body.useful === true,
      'Confirm a specific useful outcome.',
    );
    requireThat(
      ['pull', 'discussions'].includes(channel) &&
        Number.isSafeInteger(number) &&
        number > 0,
      'Use a public pull request or discussion number.',
    );
    requireThat(
      Array.isArray(helpers) &&
        helpers.length >= 1 &&
        helpers.length <= 5 &&
        new Set(helpers).size === helpers.length,
      'Use one to five distinct mentor codes.',
    );
    const ids = helpers.map(
      (code) =>
        records.find((r) => r.type === 'profile' && r.code === code)?.owner,
    );
    requireThat(
      ids.every(Boolean) && !ids.includes(actor.id),
      'Check mentor codes. Self-credit is excluded.',
    );
    const active = events.filter((e) => e.status !== 'rejected');
    requireThat(
      !active.some(
        (e) =>
          e.channel === channel &&
          e.number === number &&
          (e.recipient === actor.id ||
            ids.some((id) => e.helpers.includes(id))),
      ),
      'Already credited or pending for this resource.',
    );
    requireThat(
      !closesLoop(active, actor.id, ids),
      'Reciprocal credit is excluded.',
    );
    return {
      type: 'event',
      id: randomUUID(),
      recipient: actor.id,
      helpers: ids,
      kind,
      number,
      channel,
      created: now,
      status: 'pending',
    };
  }
  requireThat(
    actor.admin && ['approve', 'reject'].includes(action),
    'Maintainer access required.',
  );
  const event = events.find((e) => e.id === body.id);
  requireThat(event?.status === 'pending', 'Review is no longer pending.');
  requireThat(
    event.recipient !== actor.id && !event.helpers.includes(actor.id),
    'An independent reviewer is required.',
  );
  return {
    ...event,
    status: action === 'approve' ? 'approved' : 'rejected',
    reviewer: actor.id,
    reviewed: now,
  };
}

export function view(records, actor) {
  const profiles = records.filter((r) => r.type === 'profile');
  const events = records.filter((r) => r.type === 'event');
  const awards = (id) =>
    badges(
      events.filter((e) => e.status === 'approved' && e.helpers.includes(id)),
    );
  const alias = (p) => 'Mentor ' + p.id.slice(0, 8);
  const listing = profiles
    .filter((p) => p.listed)
    .map((p) => ({ alias: alias(p), badges: awards(p.owner) }))
    .filter((p) => p.badges.length);
  if (!actor) return { listing };
  const mine = profiles.find((p) => p.owner === actor.id);
  const profile = mine
    ? {
        alias: alias(mine),
        code: mine.code,
        listed: mine.listed,
        badges: awards(actor.id),
      }
    : null;
  const queue = actor.admin
    ? events
        .filter(
          (e) =>
            e.status === 'pending' &&
            e.recipient !== actor.id &&
            !e.helpers.includes(actor.id),
        )
        .map(({ id, kind, number, channel, helpers }) => ({
          id,
          kind,
          number,
          channel,
          mentors: helpers.map((uid) =>
            alias(profiles.find((p) => p.owner === uid)),
          ),
        }))
    : null;
  return { listing, profile, queue };
}
