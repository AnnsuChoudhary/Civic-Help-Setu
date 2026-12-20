// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import NoticeDeadlinePlannerPage, {
  NoticeDeadlinePlannerIndex,
} from './NoticeDeadlinePlannerPage.jsx';
import { loadNoticeDeadlineScenarios } from '../data/noticeDeadlineScenarios/index.js';
import { PLANNER_STORAGE_KEY } from '../services/noticeDeadlinePlannerStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

function Providers({ initialEntries = ['/learn/notice-deadline-planner'], children }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <NetworkProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/notice-deadline-planner']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<Providers initialEntries={initialEntries}>{node}</Providers>);
  });
  return host;
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.restoreAllMocks();
});

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const setValue = (el, val) => {
  act(() => {
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};
const checkBox = (el, checked) => {
  act(() => {
    if (el.checked !== checked) el.click();
  });
};
const findButton = (labelText) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent.includes(labelText));

describe('NoticeDeadlinePlannerPage states & index', () => {
  const scenarios = loadNoticeDeadlineScenarios();

  it('renders index with one h1, disclaimers, and scenario links', () => {
    const html = renderToStaticMarkup(
      <Providers>
        <NoticeDeadlinePlannerIndex scenarios={scenarios} storage={null} referenceDate="2026-12-17" />
      </Providers>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Government Notice Deadline Planner Challenge');
    expect(html).toContain('Synthetic scenario only');
    expect(html).toContain('never a legal determination');
    expect(html).toContain('href="/learn/notice-deadline-planner/municipal-stall-notice"');
  });

  it('renders loading, empty, error, offline, and unavailable states cleanly', () => {
    const loadingHtml = renderToStaticMarkup(
      <Providers>
        <NoticeDeadlinePlannerIndex scenarios={[]} storage={null} isLoading />
      </Providers>
    );
    expect(loadingHtml).toContain('aria-busy="true"');
    expect(loadingHtml).toContain('Loading notice deadline scenarios');

    const emptyHtml = renderToStaticMarkup(
      <Providers>
        <NoticeDeadlinePlannerIndex scenarios={[]} storage={null} />
      </Providers>
    );
    expect(emptyHtml).toContain('No notice scenarios match this filter');

    const errorHtml = renderToStaticMarkup(
      <Providers>
        <NoticeDeadlinePlannerIndex scenarios={[]} storage={null} error="Unable to load scenario catalog." />
      </Providers>
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Unable to load scenario catalog.');

    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const offlineHtml = renderToStaticMarkup(
      <Providers>
        <NoticeDeadlinePlannerIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect(offlineHtml).toContain('Offline mode active');

    const unavailableHtml = renderToStaticMarkup(
      <Providers initialEntries={['/learn/notice-deadline-planner/unknown-slug']}>
        <Routes>
          <Route
            path="/learn/notice-deadline-planner/:slug"
            element={<NoticeDeadlinePlannerPage scenarios={scenarios} storage={null} />}
          />
        </Routes>
      </Providers>
    );
    expect(unavailableHtml).toContain('Notice challenge unavailable');
  });

  it('shows corrupted storage recovery banner and resume banner only for consented saves', () => {
    const corruptStorage = makeMemoryStorage({ [PLANNER_STORAGE_KEY]: '{broken' });
    mount(<NoticeDeadlinePlannerIndex scenarios={scenarios} storage={corruptStorage} />);
    expect(host.querySelector('[role="alert"]').textContent).toContain('corrupted');
    click(findButton('Reset corrupted saved progress'));
    expect(corruptStorage.removeItem).toHaveBeenCalledWith(PLANNER_STORAGE_KEY);

    act(() => root.unmount());
    host.remove();

    const consentedStorage = makeMemoryStorage({
      [PLANNER_STORAGE_KEY]: JSON.stringify({
        schemaVersion: 1,
        consentGranted: true,
        scenarioSlug: 'rti-fee-and-appeal-notice',
        stage: 'branch',
        interpretations: {},
        branchChoices: [],
        checklistTicks: {},
        hintsUsed: 0,
      }),
    });
    mount(<NoticeDeadlinePlannerIndex scenarios={scenarios} storage={consentedStorage} />);
    expect(host.textContent).toContain('Resume saved challenge');
  });
});

describe('NoticeDeadlinePlannerPage complete player journey & accessibility', () => {
  const scenarios = loadNoticeDeadlineScenarios();

  it('walks through all 4 stages, enforces rule verification, supports hints, branching, checklist, and consent-gated save/resume/delete', () => {
    const storage = makeMemoryStorage();
    mount(
      <Routes>
        <Route
          path="/learn/notice-deadline-planner/:slug"
          element={
            <NoticeDeadlinePlannerPage
              scenarios={scenarios}
              storage={storage}
              referenceDate="2026-12-17"
            />
          }
        />
      </Routes>,
      ['/learn/notice-deadline-planner/municipal-stall-notice']
    );

    // 1. Accessibility baseline: single h1, no text/password/file PII traps, explicit consent off by default
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelectorAll('input[type="password"], input[type="file"]').length).toBe(0);
    expect(storage.setItem).not.toHaveBeenCalled();

    // Toggle plain-language mode and inspect aria-pressed
    const plainBtn = findButton('Plain-language mode:');
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
    click(plainBtn);
    expect(findButton('Plain-language mode:').getAttribute('aria-pressed')).toBe('true');
    expect(host.textContent).toContain('Plain-language overview:');

    // Stage 1: Reveal a hint and verify aria-expanded
    const hintBtn = findButton('Show hint');
    expect(hintBtn.getAttribute('aria-expanded')).toBe('false');
    click(hintBtn);
    expect(hintBtn.getAttribute('aria-expanded')).toBe('true');

    // Answer Stage 1 interpretation questions
    const q1Radio = host.querySelector('input[name="interp-interp-trigger-date"][value="receipt-date"]');
    const q2Radio = host.querySelector('input[name="interp-interp-unverified-rule"][value="reject-unverified"]');
    act(() => {
      q1Radio.click();
      q2Radio.click();
    });
    expect(host.textContent).toContain('Supporting evidence:');
    expect(host.textContent).toContain('Rule source:');

    // Advance to Stage 2
    click(findButton('Continue to Stage 2'));
    expect(document.activeElement?.id).toBe('ndp-calc-stage-heading');

    // Stage 2: Select unverified rule first -> blocked with alert
    setValue(host.querySelector('#ndp-rule-select'), 'rmc-ward-rumour-unverified');
    expect(host.querySelector('[data-testid="rule-verification-badge"]').textContent).toContain(
      'Unverified Rule'
    );
    expect(host.querySelector('[role="alert"]').textContent).toContain('UNVERIFIED CONTENT');
    expect(findButton('Confirm timeline').disabled).toBe(true);

    // Switch to verified rule -> metadata & official URL visible
    setValue(host.querySelector('#ndp-rule-select'), 'rmc-street-vending-verified');
    expect(host.querySelector('[data-testid="rule-verification-badge"]').textContent).toContain(
      'Verified Rule'
    );
    expect(host.textContent).toContain('Act No. 7 of 2014');
    expect(host.textContent).toContain('2014-05-01');

    // Set trigger event date 2026-11-04 and period 15 -> 2026-11-19
    setValue(host.querySelector('#ndp-event-date'), '2026-11-04');
    setValue(host.querySelector('#ndp-period-days'), '15');
    expect(host.textContent).toContain('Calculated Timeline Date: 2026-11-19');

    // Confirm Stage 2 -> moves to Stage 3
    click(findButton('Confirm timeline'));
    expect(document.activeElement?.id).toBe('ndp-branch-stage-heading');

    // Grant explicit storage consent here -> should persist progress
    const consentCheckbox = [...host.querySelectorAll('input[type="checkbox"]')].find((cb) =>
      cb.parentElement.textContent.includes('Save my synthetic practice progress')
    );
    checkBox(consentCheckbox, true);
    expect(storage.setItem).toHaveBeenCalledWith(PLANNER_STORAGE_KEY, expect.any(String));

    // Stage 3: Take a risky branch first, then undo, then take careful branch path to terminal
    click(findButton('Wait and do nothing'));
    expect(host.textContent).toContain('Decision trail so far');
    click(findButton('Try previous branch'));
    click(findButton('Write a dated reply now'));
    click(findButton('Keep the stamped receipt'));
    expect(host.textContent).toContain('Branch outcome:');

    // Advance to Stage 4
    click(findButton('Prepare action checklist'));
    expect(document.activeElement?.id).toBe('ndp-checklist-stage-heading');
    expect(host.textContent).toContain('Untimed Practice');
    expect(host.textContent).toContain('Not a legal determination:');
    expect(host.textContent).toContain('100 of 100');

    // Tick a checklist item -> saved in consented storage
    const firstChecklistInput = host.querySelector('fieldset input[type="checkbox"]');
    checkBox(firstChecklistInput, true);
    const savedRaw = storage.getItem(PLANNER_STORAGE_KEY);
    expect(JSON.parse(savedRaw).stage).toBe('checklist');
    expect(JSON.parse(savedRaw).checklistTicks).toBeTruthy();

    // Unmount and remount -> resumes directly at Stage 4!
    act(() => root.unmount());
    host.remove();
    mount(
      <Routes>
        <Route
          path="/learn/notice-deadline-planner/:slug"
          element={
            <NoticeDeadlinePlannerPage
              scenarios={scenarios}
              storage={storage}
              referenceDate="2026-12-17"
            />
          }
        />
      </Routes>,
      ['/learn/notice-deadline-planner/municipal-stall-notice']
    );
    expect(host.textContent).toContain('Stage 4: Tailored Action Checklist');

    // Delete saved data withdraws consent & removes key
    click(findButton('Delete saved data'));
    expect(storage.removeItem).toHaveBeenCalledWith(PLANNER_STORAGE_KEY);

    // Restart returns to Stage 1
    click(findButton('Restart scenario'));
    expect(host.textContent).toContain('Stage 1: Interpret the Fictional Notice');
  });
});
