// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import GroundwaterExtractionComplianceGuide from './GroundwaterExtractionComplianceGuide.jsx';
import { STORAGE_KEY, resetMemoryFallbackForTests } from './storage.js';

function renderGuide() {
  return render(
    <MemoryRouter>
      <GroundwaterExtractionComplianceGuide />
    </MemoryRouter>
  );
}

describe('GroundwaterExtractionComplianceGuide UI & Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
    resetMemoryFallbackForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders single h1, skip link, non-government disclaimer, and privacy storage notice', () => {
    renderGuide();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Skip to main compliance workflow/i })).toBeTruthy();
    expect(screen.getByText(/not a government agency/i)).toBeTruthy();
    expect(screen.getByText(/localStorage/i)).toBeTruthy();
  });

  it('validates step 1 and step 2 inputs with aria-invalid and role=alert before proceeding', async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.click(screen.getByRole('button', { name: /Continue to Use Category/i }));
    expect(screen.getByRole('alert').textContent).toContain('Select a State or Union Territory');
    expect(screen.getByLabelText(/State \/ Union Territory/i).getAttribute('aria-invalid')).toBe('true');

    await user.selectOptions(screen.getByLabelText(/State \/ Union Territory/i), 'DL');
    await user.click(screen.getByRole('button', { name: /Continue to Use Category/i }));

    await user.click(screen.getByRole('button', { name: /Show Compliance Pathway/i }));
    expect(screen.getByRole('alert').textContent).toContain('Select a groundwater use category');
    expect(screen.getByLabelText(/Groundwater Use Category/i).getAttribute('aria-invalid')).toBe('true');
  });

  it('walks Delhi domestic scenario end-to-end and displays official links, freshness, and limitations at point of use', async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.selectOptions(screen.getByLabelText(/State \/ Union Territory/i), 'DL');
    await user.type(screen.getByLabelText(/District \/ Block \/ Taluk/i), 'New Delhi');
    await user.selectOptions(screen.getByLabelText(/Assessment Unit Category/i), 'over_exploited');
    await user.selectOptions(screen.getByLabelText(/Notified Area Status/i), 'notified');
    await user.click(screen.getByRole('button', { name: /Continue to Use Category/i }));

    await user.selectOptions(screen.getByLabelText(/Groundwater Use Category/i), 'individual_domestic');
    await user.click(screen.getByRole('button', { name: /Show Compliance Pathway/i }));

    expect(screen.getByText(/Do NOT rely on central CGWA/i)).toBeTruthy();
    expect(screen.getByText(/Joint UT & district-level rules apply/i)).toBeTruthy();
    expect(screen.getByText(/Navigation aid only/i)).toBeTruthy();

    const links = screen.getAllByRole('link', { name: /Open official link/i });
    expect(links.length).toBeGreaterThanOrEqual(3);
    for (const link of links) {
      expect(link.getAttribute('href').startsWith('https://')).toBe(true);
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
    expect(screen.getAllByText(/Last verified:/i).length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText(/Applicable version:/i).length).toBeGreaterThanOrEqual(3);
  });

  it('supports keyboard ArrowRight, ArrowLeft, Home, and End navigation on tabs', async () => {
    const user = userEvent.setup();
    renderGuide();

    const tab1 = screen.getByRole('tab', { name: /1\. Pathway Finder/i });
    tab1.focus();
    await user.keyboard('{ArrowRight}');
    const tab2 = screen.getByRole('tab', { name: /2\. Renewal & Reporting/i });
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{End}');
    const tab7 = screen.getByRole('tab', { name: /7\. Glossary & Limits/i });
    expect(tab7.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{Home}');
    expect(tab1.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{ArrowLeft}');
    expect(tab7.getAttribute('aria-selected')).toBe('true');
  });

  it('displays loading, empty, and error states cleanly and recovers via retry', async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.click(screen.getByRole('button', { name: /Preview Loading/i }));
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');

    await user.click(screen.getByRole('button', { name: /Preview Empty Filter/i }));
    expect(screen.getByText(/No matching groundwater records/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Preview Error/i }));
    expect(screen.getByRole('alert').textContent).toContain('GW-VIEW-ERR');

    await user.click(screen.getByRole('button', { name: /Retry Loading View/i }));
    expect(screen.getByRole('heading', { name: /Guided Groundwater Permission Pathway Finder/i })).toBeTruthy();
  });

  it('handles renewal validation, national vs state empty filter recovery, and transparent stale/conflicting sources', async () => {
    const user = userEvent.setup();
    renderGuide();

    // Renewal planner
    await user.click(screen.getByRole('tab', { name: /2\. Renewal & Reporting/i }));
    await user.click(screen.getByRole('button', { name: /Calculate Filing Window/i }));
    expect(screen.getByRole('alert').textContent).toContain('expiry date');

    await user.type(screen.getByLabelText(/Existing NOC Expiry Date/i), '2027-06-30');
    await user.click(screen.getByRole('button', { name: /Calculate Filing Window/i }));
    const renewalStatus = screen.getByRole('status');
    expect(renewalStatus.textContent).toContain('2027-04-01');
    expect(renewalStatus.textContent).toContain('90 days before expiry');

    // Matrix filter & empty state recovery
    await user.click(screen.getByRole('tab', { name: /3\. National vs State Rules/i }));
    await user.type(screen.getByLabelText(/Search state, authority, or Act/i), 'no-match-xyz');
    expect(screen.getByText(/No matching jurisdictions/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Clear Filters/i }));
    expect(screen.getByText('Maharashtra')).toBeTruthy();

    // Official Sources freshness audit
    await user.click(screen.getByRole('tab', { name: /5\. Official Sources/i }));
    const tnCard = screen.getByRole('article', { name: /Tamil Nadu Water Resources/i });
    expect(tnCard.textContent).toMatch(/Stale \(\d+d ago\)/i);
    const kaCard = screen.getByRole('article', { name: /Karnataka Ground Water Authority/i });
    expect(kaCard.textContent).toContain('Conflicting / Ambiguous');
    const unavailCard = screen.getByRole('article', { name: /Discontinued District Borewell/i });
    expect(unavailCard.textContent).toContain('Unavailable / Offline');
    const legacyCard = screen.getByRole('article', { name: /NOCAP Legacy Portal/i });
    expect(legacyCard.textContent).toContain('Superseded (Legacy)');
  });

  it('scrubs PII before saving to localStorage and supports deleting and clearing all local data', async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.click(screen.getByRole('tab', { name: /4\. Local Compliance Log/i }));
    await user.type(screen.getByLabelText(/Short Non-Personal Label/i), 'Site A 9876543210');
    await user.type(screen.getByLabelText(/Notes/i), 'Khasra 99/2 citizen@example.com');
    await user.click(screen.getByRole('button', { name: /Save Local Reminder/i }));

    expect(screen.getByRole('status').textContent).toMatch(/automatically redacted/i);
    const rawStored = localStorage.getItem(STORAGE_KEY);
    expect(rawStored).not.toContain('9876543210');
    expect(rawStored).not.toContain('citizen@example.com');
    expect(rawStored).not.toContain('99/2');

    // Add a second reminder and delete just the first one, then clear all
    await user.type(screen.getByLabelText(/Short Non-Personal Label/i), 'Site B audit');
    await user.click(screen.getByRole('button', { name: /Save Local Reminder/i }));
    const removeButtons = screen.getAllByRole('button', { name: /Remove/i });
    expect(removeButtons).toHaveLength(2);
    await user.click(removeButtons[0]);
    expect(screen.getAllByRole('button', { name: /Remove/i })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /Clear All Saved Data/i }));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('generates sanitized outdated-information report drafts and supports Hindi toggle', async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.click(screen.getByRole('tab', { name: /6\. Report Outdated Info/i }));
    await user.type(screen.getByLabelText(/Affected State \/ UT \/ District/i), 'Tamil Nadu');
    await user.type(
      screen.getByLabelText(/Suggested Official HTTPS URL/i),
      'https://www.tn.gov.in/water?ref=abc'
    );
    await user.type(
      screen.getByLabelText(/What changed or looks wrong/i),
      'Portal link moved; reach 9876543210 for copy of the public notification.'
    );
    await user.click(screen.getByRole('button', { name: /Generate Sanitized Report Draft/i }));

    const region = screen.getByRole('region', { name: /Sanitized report draft/i });
    expect(within(region).getByText(/https:\/\/www\.tn\.gov\.in\/water/)).toBeTruthy();
    expect(region.textContent).not.toContain('?ref=abc');
    expect(region.textContent).not.toContain('9876543210');

    await user.selectOptions(screen.getByLabelText(/Language/i), 'hi');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('भूजल निकासी अनुमति');
  });
});
