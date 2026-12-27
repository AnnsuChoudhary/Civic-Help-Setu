// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { fireEvent, getByRole, getByText, queryByText } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StateOpenSchoolNavigator from './StateOpenSchoolNavigator.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

function renderNavigator() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <StateOpenSchoolNavigator />
      </MemoryRouter>,
    );
  });
  return container;
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  window.localStorage.clear();
  root = null;
  container = null;
});

describe('StateOpenSchoolNavigator interactive workflow & accessibility', () => {
  it('renders non-submission notice, single h1, official links, and state/board filtering', () => {
    const el = renderNavigator();
    expect(el.querySelectorAll('h1')).toHaveLength(1);
    expect(el.textContent).toContain(
      'does not submit applications or verify eligibility',
    );
    expect(el.textContent).toContain('https://www.nios.ac.in/');

    const stateSelect = el.querySelector('#sos-state-select');
    act(() => {
      fireEvent.change(stateSelect, { target: { value: 'Rajasthan' } });
    });
    const boardOptions = Array.from(el.querySelector('#sos-board-select').options).map(
      (o) => o.value,
    );
    expect(boardOptions).toContain('rsos');
    expect(boardOptions).toContain('nios');
    expect(boardOptions).toContain('other_state_ut');
  });

  it('supports keyboard ArrowRight, End, and Home navigation across ARIA tabs', () => {
    const el = renderNavigator();
    const firstTab = el.querySelector('#sos-tab-authority');
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    act(() => {
      fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    });
    expect(el.querySelector('#sos-tab-workflow').getAttribute('aria-selected')).toBe('true');

    act(() => {
      fireEvent.keyDown(el.querySelector('#sos-tab-workflow'), { key: 'End' });
    });
    expect(el.querySelector('#sos-tab-draft').getAttribute('aria-selected')).toBe('true');

    act(() => {
      fireEvent.keyDown(el.querySelector('#sos-tab-draft'), { key: 'Home' });
    });
    expect(el.querySelector('#sos-tab-authority').getAttribute('aria-selected')).toBe('true');
  });

  it('updates workflow stage and tracks required document checklist progress', () => {
    const el = renderNavigator();
    act(() => {
      fireEvent.click(el.querySelector('#sos-tab-workflow'));
    });
    const practicalBtn = getByRole(el, 'button', { name: /3\. Practical Exams/i });
    act(() => {
      fireEvent.click(practicalBtn);
    });
    expect(el.textContent).toContain('Stage 3: Practical Examination, PCP & TMA Requirements');

    const progress = getByRole(el, 'progressbar', { name: /Required document readiness/i });
    expect(progress.getAttribute('aria-valuenow')).toBe('0');

    const firstCheckbox = el.querySelector('input[type="checkbox"]:not(#sos-sim-unavailable)');
    act(() => {
      fireEvent.click(firstCheckbox);
    });
    expect(Number(progress.getAttribute('aria-valuenow'))).toBeGreaterThan(0);

    act(() => {
      fireEvent.click(getByRole(el, 'button', { name: /Save progress locally/i }));
    });
    expect(el.textContent).toContain('Progress saved locally');
  });

  it('filters deadline versions, shows empty state, and handles simulated unavailable data', () => {
    const el = renderNavigator();
    act(() => {
      fireEvent.click(el.querySelector('#sos-tab-deadlines'));
    });
    expect(el.textContent).toContain('NIOS SDMIS Admission Portal & Notifications');

    const searchInput = el.querySelector('#sos-dl-search');
    act(() => {
      fireEvent.change(searchInput, { target: { value: 'nonexistent-xyz-999' } });
    });
    expect(el.textContent).toContain('No deadline versions match your filters.');

    act(() => {
      fireEvent.click(getByRole(el, 'button', { name: /Reset filters/i }));
    });
    expect(queryByText(el, 'No deadline versions match your filters.')).toBeNull();

    // Toggle simulated unavailable source data
    act(() => {
      fireEvent.click(el.querySelector('#sos-sim-unavailable'));
    });
    expect(el.textContent).toContain('Offline / Unavailable Source Mode Enabled');
    expect(el.textContent).toContain('Link unavailable (unavailable)');
  });

  it('loads stale-source sample scenario, validates required fields, and auto-redacts PII', () => {
    const el = renderNavigator();
    const sampleBtn = getByRole(el, 'button', {
      name: /SAMPLE: BBOSE practical notice check/i,
    });
    act(() => {
      fireEvent.click(sampleBtn);
    });
    expect(el.querySelector('#sos-tab-draft').getAttribute('aria-selected')).toBe('true');
    expect(el.textContent).toContain('SAMPLE DATA — NON-PERSONAL');
    expect(el.textContent).toContain('XXXX-7730');

    // Clear and trigger validation errors
    act(() => {
      fireEvent.click(getByRole(el, 'button', { name: /Clear local data/i }));
    });
    act(() => {
      fireEvent.click(getByRole(el, 'button', { name: /Copy masked draft/i }));
    });
    const cycleInput = el.querySelector('#sos-draft-cycle');
    expect(cycleInput.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('#sos-draft-cycle-err').textContent).toContain(
      'Enter the admission block',
    );

    // Enter PII & unsafe claim to verify alerts + redaction
    act(() => {
      fireEvent.change(cycleInput, { target: { value: 'Stream 1 Block I' } });
      fireEvent.change(el.querySelector('#sos-draft-ref'), { target: { value: '270099114321' } });
      fireEvent.change(el.querySelector('#sos-draft-summary'), {
        target: {
          value:
            'Paid via learner@example.com phone 9876543210; Civic Help Setu submitted my admission.',
        },
      });
    });
    expect(getByText(el, /Privacy Protection Active/i)).toBeTruthy();
    expect(getByText(el, /Non-Submission \/ Non-Guarantee Guardrail/i)).toBeTruthy();
    const preview = el.querySelector('.sos-pre').textContent;
    expect(preview).toContain('XXXX-4321');
    expect(preview).not.toContain('270099114321');
    expect(preview).not.toContain('learner@example.com');
    expect(preview).not.toContain('9876543210');
  });
});
