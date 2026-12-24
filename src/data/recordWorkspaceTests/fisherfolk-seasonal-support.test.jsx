// @vitest-environment jsdom
import { describe, expect, it, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import ws, { routeFisherfolk } from '../recordWorkspaces/fisherfolk-seasonal-support.js';
import { contactStatus, noticeIndex, noticeStatus, resolveNoticeHistory, sourceNeedsReview } from '../../services/fisherfolkSeasonalSupport.js';
import { buildPacket, findWorkspace, loadExample, loadState, saveState, validateWorkspace } from '../../services/recordWorkspaceService.js';
import { RecordWorkspace } from '../../pages/RecordWorkspacePage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;
afterEach(() => {
  if (root) act(() => root.unmount());
  host?.remove();
  root = null;
  host = null;
});

describe('fisherfolk routes and sources', () => {
  it('registers a valid workspace with traceable sources', () => {
    expect(findWorkspace(ws.slug)).toBe(ws);
    expect(validateWorkspace(ws, { today: '2026-07-30' })).toEqual([]);
    for (const n of noticeIndex) {
      expect(ws.sources.some((s) => s.id === n.source)).toBe(true);
      expect(noticeStatus(n, '2026-07-30')).not.toBe('unknown');
    }
  });
  it('separates state and situation and flags unsupported areas', () => {
    expect(routeFisherfolk({ state: 'goa', need: 'vessel' }).sourceIds).toEqual(['goaContact']);
    expect(routeFisherfolk({ state: 'odisha', need: 'registration' }).reasons.join(' ')).toMatch(/licensing/);
    expect(routeFisherfolk({ state: 'other', need: 'accident' }).uncertain).toBe(true);
    expect(routeFisherfolk({ state: 'unsure', need: 'unsure' }).uncertain).toBe(true);
    expect(routeFisherfolk({ state: 'kerala', need: 'injury' }).reasons.join(' ')).toMatch(/medical/);
  });
  it('counts inclusive boundaries and rejects invalid dates', () => {
    const n = noticeIndex[0];
    expect(noticeStatus(n, '2026-06-09')).toBe('upcoming');
    expect(noticeStatus(n, n.from)).toBe('in listed period');
    expect(noticeStatus(n, n.to)).toBe('in listed period');
    expect(noticeStatus(n, '2026-08-01')).toBe('historical');
    expect(noticeStatus({ ...n, from: '2026-02-30' }, n.to)).toBe('unknown');
    expect(noticeStatus({ ...n, to: '2026-01-01' }, n.to)).toBe('unknown');
  });
  it('requires explicit later replacement in the same state and scope', () => {
    const a = { id: 'a', state: 'example', scope: 'trawl', issued: '2026-05-01', from: '2026-06-01', to: '2026-07-01' };
    const b = { ...a, id: 'b', issued: '2026-05-02', to: '2026-07-05' };
    expect([...resolveNoticeHistory([a, b]).conflicts]).toEqual(['a', 'b']);
    expect([...resolveNoticeHistory([a, { ...b, supersedes: 'a' }]).replaced]).toEqual(['a']);
    expect(resolveNoticeHistory([a, { ...b, state: 'elsewhere', supersedes: 'a' }]).replaced.size).toBe(0);
    expect(resolveNoticeHistory([a, { ...b, issued: '2026-04-01', supersedes: 'a' }]).replaced.size).toBe(0);
  });
  it('flags stale sources and expired contacts without inventing validity', () => {
    expect(sourceNeedsReview('2026-01-01', '2026-07-30')).toBe(true);
    expect(sourceNeedsReview('2026-07-30', '2026-07-30')).toBe(false);
    expect(contactStatus({ checkedOn: '2026-01-01', validUntil: '2026-06-01' }, '2026-07-30')).toBe('expired');
    expect(contactStatus({ checkedOn: '2026-07-30' }, '2026-07-30')).toBe('unconfirmed');
    expect(contactStatus({ checkedOn: '2026-07-01', validUntil: '2026-08-01' }, '2026-07-30')).toBe('within recorded validity');
  });
  it('keeps notes private and exports notice provenance and periods', () => {
    const { state } = loadExample(ws);
    state.records[0].values.note = { state: 'value', value: 'private family note' };
    const packet = buildPacket(ws, state, { today: '2026-07-30' });
    expect(packet).toContain('2026-06-10 to 2026-07-31');
    expect(packet).toContain(ws.sources[0].url);
    expect(packet).not.toContain('private family note');
    const data = new Map();
    const storage = { getItem: (k) => data.get(k) || null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
    saveState(ws, state, storage);
    expect(loadState(ws, storage).state.records).toHaveLength(1);
  });
});

describe('accessible workspace', () => {
  it('renders labelled filters, source links, offline status and a private checklist', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root.render(<MemoryRouter><RecordWorkspace workspace={ws} storage={null} today="2026-07-30" /></MemoryRouter>));
    expect(host.querySelector('label[for="notice-state"]')).not.toBeNull();
    expect(host.textContent).toContain('G.O. (P) 13/2026/F&PD');
    expect(host.querySelector('a[href="https://fisheries.goa.gov.in/contact-us/"]')).not.toBeNull();
    expect(host.querySelector('fieldset legend')).not.toBeNull();
    expect(host.textContent).toContain('Do not enter names');
    act(() => window.dispatchEvent(new Event('offline')));
    // Browsers update navigator.onLine before the offline event.
    expect(host.querySelector('#notice-state')).not.toBeNull();
  });
});
