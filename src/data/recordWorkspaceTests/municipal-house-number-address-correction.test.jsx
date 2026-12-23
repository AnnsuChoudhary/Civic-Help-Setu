// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ws, {
  FRESH_DAYS,
  analyseAddressNavigator,
  buildPrivacySafeSummary,
  detectDuplicateNumbering,
  detectSensitiveHomeExposure,
  isValidPinCode,
  normalizeAddressText,
  normalizeHouseNumber,
  parseHouseNumberParts,
  redactHouseNumberForPublic,
  routeMunicipalAddress,
  wardBoundaryChangeFindings,
  wardOnDate,
} from '../recordWorkspaces/municipal-house-number-address-correction.js';
import { RecordWorkspace } from '../../pages/RecordWorkspacePage.jsx';
import {
  buildChronology,
  buildPacket,
  buildRecord,
  compareRecords,
  findWorkspace,
  loadExample,
  sanitiseRecords,
  validateWorkspace,
  wordingProblem,
} from '../../services/recordWorkspaceService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function rec(typeId, values, id, provenance = 'municipalPortal') {
  const fields = {};
  for (const [k, v] of Object.entries(values)) {
    fields[k] = typeof v === 'object' ? v : { raw: String(v) };
  }
  const { record, errors } = buildRecord(ws, typeId, { fields, provenance });
  if (!record) throw new Error(`${typeId}: ${JSON.stringify(errors)}`);
  return { ...record, id };
}

const NA = { state: 'na' };
const UNK = { state: 'unknown' };
const find = (out, id) => out.find((f) => f.id === id);
const run = (records, today = '2026-12-23') => analyseAddressNavigator(records, { today });

const localRule = (id, over = {}, provenance = 'gazetteNotice') =>
  rec(
    'localBodyRule',
    {
      localBodyName: 'Example Municipal Corporation (Test Fixture)',
      localBodyType: 'municipal_corp',
      stateUt: 'Sample State',
      wardName: 'Ward 12 — North Market',
      lgdCode: 'FIXTURE-LGD-W12',
      responsibleDepartment: 'Revenue & Assessment Wing',
      applicationRoute: 'state_ulb_portal',
      circularRef: 'EMC/DELIM/2026/01',
      validFrom: '2026-01-01',
      validTo: NA,
      sourceUrl: 'https://lgdirectory.gov.in/',
      checkedOn: '2026-12-20',
      ...over,
    },
    id,
    provenance,
  );

const house = (id, over = {}, provenance = 'wardReceipt') =>
  rec(
    'houseNumberRecord',
    {
      recordKey: 'ADDR-1',
      localBodyName: 'Example Municipal Corporation (Test Fixture)',
      wardName: 'Ward 12 — North Market',
      houseNumber: 'H.No. 14',
      streetName: 'Link Rd., Sector 4',
      adjacentNumbers: 'Between 12 and 16',
      postalAddressLine: 'North Market Post Office',
      pinCode: '110001',
      propertyIdKind: 'ptid_assessment',
      propertyIdentifier: 'PTIN-FIXTURE-101',
      numberingStatus: 'assigned_verified',
      issuingDepartment: 'Revenue & Assessment Wing',
      sourceRef: 'EMC/ASSESS/2026/10',
      assignedOn: '2026-03-01',
      validUntil: NA,
      checkedOn: '2026-12-20',
      privateNote: NA,
      ...over,
    },
    id,
    provenance,
  );

const app = (id, over = {}, provenance = 'wardReceipt') =>
  rec(
    'addressApplication',
    {
      recordKey: 'ADDR-1',
      requestKind: 'new_assignment',
      applicationRef: 'EMC-APP-2026-11',
      inspectionRef: 'INSP-2026-03',
      departmentName: 'Revenue & Assessment Wing',
      submissionRoute: 'state_ulb_portal',
      previousStatus: 'ack_received',
      currentStatus: 'field_inspection_scheduled',
      verificationStatus: 'counter_receipt_held',
      submittedOn: '2026-11-01',
      inspectionScheduledOn: '2026-11-20',
      inspectionCompletedOn: NA,
      expectedSlaDays: '30',
      decisionOrderDate: NA,
      outcomeRef: NA,
      checkedOn: '2026-12-20',
      privateNote: NA,
      ...over,
    },
    id,
    provenance,
  );

const notice = (id, over = {}, provenance = 'gazetteNotice') =>
  rec(
    'streetNoticeExtract',
    {
      docLabel: 'EMC Street Naming Circular 2026/05',
      noticeKind: 'street_renaming',
      publicationDate: '2026-02-01',
      effectiveDate: '2026-02-15',
      expiryDate: NA,
      page: '3',
      verbatimText: 'Link Road in Sector 4 carries municipal house numbers 1 to 60.',
      confidence: 'exact',
      reviewed: 'yes',
      checkedOn: '2026-12-20',
      ...over,
    },
    id,
    provenance,
  );

describe('definition, routing, and identifier separation', () => {
  it('is registered and passes validateWorkspace', () => {
    expect(findWorkspace('municipal-house-number-address-correction')).toBe(ws);
    expect(validateWorkspace(ws, { today: '2026-12-23' })).toEqual([]);
  });

  it('loads the invented example cleanly with neutral wording', () => {
    const { records, errors } = loadExample(ws);
    expect(errors).toEqual([]);
    expect(records.length).toBeGreaterThanOrEqual(6);
    const findings = run(records, ws.example.today);
    expect(findings.length).toBeGreaterThan(0);
    for (const f of findings) {
      expect(wordingProblem(`${f.text} ${(f.calculation || []).join(' ')}`)).toBeNull();
    }
  });

  it('routes local-body variations and keeps unsure routes uncertain', () => {
    const corp = routeMunicipalAddress({
      localBodyType: 'municipal_corp',
      serviceNeed: 'new_assignment',
      applicationChannel: 'state_ulb_portal',
    });
    expect(corp.uncertain).toBe(false);
    expect(corp.title).toMatch(/Municipal Corporation/);

    const panchayat = routeMunicipalAddress({
      localBodyType: 'gram_panchayat',
      serviceNeed: 'duplicate_resolution',
      applicationChannel: 'municipal_ward_counter',
    });
    expect(panchayat.uncertain).toBe(false);
    expect(panchayat.text).toMatch(/Gram Panchayat Secretary/i);

    const cantonment = routeMunicipalAddress({
      localBodyType: 'cantonment',
      serviceNeed: 'street_or_address_correction',
      applicationChannel: 'joint_property_assessment',
    });
    expect(cantonment.uncertain).toBe(false);
    expect(cantonment.title).toMatch(/Cantonment Board/);

    const unsure = routeMunicipalAddress({
      localBodyType: 'unsure',
      serviceNeed: 'unsure',
      applicationChannel: 'unsure',
    });
    expect(unsure.uncertain).toBe(true);
  });

  it('distinguishes property IDs and postal PINs from municipal house numbers and validates PINs', () => {
    expect(isValidPinCode('110001')).toBe(true);
    expect(isValidPinCode('012345')).toBe(false);
    expect(isValidPinCode('11001')).toBe(false);

    const pidOnly = house('h-pid', { houseNumber: NA, numberingStatus: 'missing_unassigned', sourceRef: NA, assignedOn: NA });
    const badPin = house('h-pin', { recordKey: 'ADDR-2', houseNumber: '16', pinCode: '009911' });
    const missingProof = house('h-proof', { recordKey: 'ADDR-3', houseNumber: '18', issuingDepartment: UNK, sourceRef: NA });
    const unofficialAssigned = house('h-unofficial', { recordKey: 'ADDR-5', houseNumber: '24' }, 'own');
    const unreadableDoor = house('h-unr', { recordKey: 'ADDR-6', houseNumber: { state: 'unreadable' }, numberingStatus: 'unverified' });
    const unverified = house('h-unv', { recordKey: 'ADDR-4', houseNumber: '20', numberingStatus: 'unverified' }, 'secondaryCopy');

    const out = run([localRule('l1'), pidOnly, badPin, missingProof, unofficialAssigned, unreadableDoor, unverified]);
    expect(find(out, 'h-pid-no-door-only-pid').text).toMatch(/NOT a municipal house number/);
    expect(find(out, 'h-pin-pin-invalid').level).toBe('check');
    expect(find(out, 'h-proof-missing-assignment-proof').level).toBe('gap');
    expect(find(out, 'h-unofficial-unofficial-assigned-provenance').level).toBe('note');
    expect(find(out, 'h-unr-door-unreadable').level).toBe('gap');
    expect(find(out, 'h-unv-unverified-record').level).toBe('note');
  });
});

describe('address normalization and duplicate numbering', () => {
  it('normalizes street abbreviations and door-number prefixes while preserving sub-units', () => {
    expect(normalizeAddressText('Link Rd., Sec. 4, Nr. Mkt.')).toBe('link road sector 4 near market');
    expect(normalizeAddressText('Link Road Sector 4')).toBe('link road sector 4');
    expect(normalizeAddressText('M.G. Ln. Ext.')).toBe('m g lane ext');

    expect(normalizeHouseNumber('H.No. 14')).toBe('14');
    expect(normalizeHouseNumber('Door No. 14 / A')).toBe('14/a');
    expect(normalizeHouseNumber('D.No. 14 - 2')).toBe('14-2');

    expect(parseHouseNumberParts('H.No. 14/A')).toEqual({ full: '14/a', parent: '14', hasSubUnit: true });
    expect(parseHouseNumberParts('Plot 14')).toEqual({ full: '14', parent: '14', hasSubUnit: false });
  });

  it('detects duplicate door numbers across normalized street variants, parent/sub-unit overlaps, and key conflicts', () => {
    const h1 = house('h1', { recordKey: 'ADDR-A', houseNumber: 'H.No. 14', streetName: 'Link Rd., Sec. 4', propertyIdentifier: 'PTIN-1' });
    const h2 = house('h2', { recordKey: 'ADDR-B', houseNumber: 'Door No. 14', streetName: 'Link Road Sector 4', propertyIdentifier: 'PTIN-2' });
    const hSub = house('h3', { recordKey: 'ADDR-C', houseNumber: '14/A', streetName: 'Link Road Sector 4', propertyIdentifier: 'PTIN-3' });

    const dupOut = detectDuplicateNumbering([h1, h2, hSub]);
    expect(find(dupOut, 'h1-duplicate-house-number').level).toBe('check');
    expect(find(dupOut, 'h1-subunit-ambiguity').level).toBe('check');

    const k1 = house('k1', { recordKey: 'ADDR-SAME', houseNumber: '22', streetName: 'Market St.' });
    const k2 = house('k2', { recordKey: 'ADDR-SAME', houseNumber: '24', streetName: 'Market Street' });
    const keyOut = detectDuplicateNumbering([k1, k2]);
    expect(find(keyOut, 'k1-key-conflict').level).toBe('check');

    // Distinct wards with same street/number are not flagged as same-ward street duplicates
    const wA = house('wa', { recordKey: 'ADDR-W1', wardName: 'Ward 1', houseNumber: '14', streetName: 'Main Rd.' });
    const wB = house('wb', { recordKey: 'ADDR-W2', wardName: 'Ward 2', houseNumber: '14', streetName: 'Main Rd.' });
    expect(detectDuplicateNumbering([wA, wB])).toEqual([]);
  });
});

describe('ward boundary changes and lifecycle dates', () => {
  it('resolves the active ward boundary on a given date and flags boundary transitions, overlaps, expired wards, and out-of-period records', () => {
    const oldWard = localRule('l-old', { lgdCode: 'LGD-OLD', validFrom: '2018-01-01', validTo: '2025-12-31' });
    const newWard = localRule('l-new', { lgdCode: 'LGD-NEW', validFrom: '2026-01-01', validTo: NA });

    expect(wardOnDate([oldWard, newWard], 'Ward 12 — North Market', '2024-05-01')?.id).toBe('l-old');
    expect(wardOnDate([oldWard, newWard], 'Ward 12 — North Market', '2026-05-01')?.id).toBe('l-new');
    expect(wardOnDate([oldWard, newWard], 'Ward 12 — North Market', '2015-01-01')).toBeNull();

    const outsideHouse = house('h-out', { assignedOn: '2016-05-10' });
    const outsideApp = app('a-out', { submittedOn: '2017-01-10', inspectionScheduledOn: NA });
    const out = wardBoundaryChangeFindings([oldWard, newWard], [outsideHouse], [outsideApp], '2026-12-23');

    expect(find(out, 'l-old-ward-expired').level).toBe('note');
    expect(find(out, 'l-new-ward-boundary-change').level).toBe('note');
    expect(find(out, 'h-out-outside-ward-period').level).toBe('check');
    expect(find(out, 'a-out-app-outside-ward').level).toBe('check');

    // Overlapping boundary period when prior boundary lacks end date
    const openOld = localRule('l-open', { validFrom: '2018-01-01', validTo: NA });
    const overlapOut = wardBoundaryChangeFindings([openOld, newWard], [], [], '2026-12-23');
    expect(find(overlapOut, 'l-new-ward-boundary-change').level).toBe('check');

    // Undated boundary triggers gap
    const undatedWard = localRule('l-undated', { validFrom: UNK });
    expect(find(wardBoundaryChangeFindings([undatedWard, newWard], [], [], '2026-12-23'), 'l-undated-boundary-undated').level).toBe('gap');
  });

  it('tracks expired provisional records, expired notices, inverted dates, and 180-day stale online checks', () => {
    const expiredHouse = house('h-exp', { assignedOn: '2025-01-01', validUntil: '2026-11-01', checkedOn: '2026-01-01' });
    const invertedHouse = house('h-inv', { recordKey: 'ADDR-INV', houseNumber: '99', assignedOn: '2026-08-01', validUntil: '2026-07-01' });
    const expiredNotice = notice('n-exp', { expiryDate: '2026-12-01' });
    const futureNotice = notice('n-fut', { effectiveDate: '2027-01-15' });
    const summaryNotice = notice('n-sum', { confidence: 'summary' });
    const unreviewedNotice = notice('n-unr', { confidence: 'typed', reviewed: 'no' });

    const out = run([localRule('l1'), expiredHouse, invertedHouse, expiredNotice, futureNotice, summaryNotice, unreviewedNotice], '2026-12-23');
    expect(find(out, 'h-exp-record-expired').level).toBe('check');
    expect(find(out, 'h-exp-stale').calculation[0]).toContain(`re-check after ${FRESH_DAYS}`);
    expect(find(out, 'h-inv-date-inverted').level).toBe('check');
    expect(find(out, 'n-exp-notice-expired').level).toBe('check');
    expect(find(out, 'n-fut-notice-future-effective').level).toBe('note');
    expect(find(out, 'n-sum-notice-summary').level).toBe('note');
    expect(find(out, 'n-unr-notice-unreviewed').level).toBe('note');
  });
});

describe('application and inspection status tracking', () => {
  it('flags invalid status transitions, missing refs, conflicting status, date order errors, and SLA delays', () => {
    const badTrans = app('a-trans', {
      previousStatus: 'drafting',
      currentStatus: 'approved_allotted',
      applicationRef: UNK,
      outcomeRef: UNK,
      submittedOn: '2026-10-01',
      inspectionScheduledOn: '2026-09-25',
      inspectionCompletedOn: '2026-09-20',
      decisionOrderDate: '2026-09-15',
    });
    const pendingSla = app('a-sla', {
      previousStatus: 'submitted',
      currentStatus: 'ack_received',
      submittedOn: '2026-11-01',
      inspectionScheduledOn: NA,
      expectedSlaDays: '30',
      verificationStatus: 'conflicting_status',
    });
    const orphan = app('a-orphan', { recordKey: 'ADDR-NOPE', currentStatus: 'field_inspection_done', inspectionRef: UNK, inspectionScheduledOn: NA });

    const out = run([localRule('l1'), house('h1'), badTrans, pendingSla, orphan], '2026-12-23');
    expect(find(out, 'a-trans-invalid-transition').level).toBe('check');
    expect(find(out, 'a-trans-missing-app-ref').level).toBe('gap');
    expect(find(out, 'a-trans-missing-outcome-ref').level).toBe('gap');
    expect(find(out, 'a-trans-inspection-before-submit').level).toBe('check');
    expect(find(out, 'a-trans-done-before-scheduled').level).toBe('check');
    expect(find(out, 'a-trans-order-before-submit').level).toBe('check');
    expect(find(out, 'a-sla-conflicting-status').level).toBe('check');
    expect(find(out, 'a-sla-sla-elapsed').level).toBe('check');
    expect(find(out, 'a-orphan-orphan-house-record').level).toBe('gap');
    expect(find(out, 'a-orphan-missing-inspection-ref').level).toBe('gap');
  });

  it('handles empty records, idempotent repeated analysis, and malformed stored records safely', () => {
    const emptyOut = run([], '2026-12-23');
    expect(find(emptyOut, 'local-body-missing').level).toBe('gap');

    const { records } = loadExample(ws);
    expect(run(records, '2026-12-23')).toEqual(run(records, '2026-12-23'));

    const sanitized = sanitiseRecords(ws, [
      null,
      { id: 'bad1', type: 'unknownType', values: {} },
      { id: 'bad2', type: 'houseNumberRecord', values: { recordKey: { state: 'value', value: '' } } },
      { id: 'bad3', type: 'houseNumberRecord', values: { recordKey: { state: 'value', value: 'K1' }, assignedOn: { state: 'value', value: 'not-a-date' } } },
      records[0],
    ]);
    expect(sanitized.records).toHaveLength(1);
    expect(sanitized.dropped).toBe(4);
  });

  it('compares records and builds date chronology cleanly', () => {
    const h1 = house('h1', { houseNumber: '14', numberingStatus: 'provisional' });
    const h2 = house('h2', { houseNumber: '14/A', numberingStatus: 'assigned_verified' });
    const diff = compareRecords(ws, h1, h2);
    expect(diff.find((d) => d.field === 'houseNumber').change).toBe('changed');
    const chron = buildChronology(ws, [localRule('l1'), h1, app('a1')]);
    expect(chron.dated.length).toBeGreaterThanOrEqual(4);
  });
});

describe('privacy protection, anti-geolocation, and printable checklist packet', () => {
  it('blocks personal identifiers at input and detects home coordinates or identity document words', () => {
    const bad = buildRecord(ws, 'houseNumberRecord', {
      provenance: 'own',
      fields: {
        recordKey: { raw: 'ADDR-BAD' },
        localBodyName: { raw: 'Example Municipal Corp' },
        wardName: { raw: 'Ward 12' },
        houseNumber: { raw: '14' },
        streetName: { raw: 'Call 9876543210 or email test@example.com' },
        adjacentNumbers: NA,
        postalAddressLine: NA,
        pinCode: NA,
        propertyIdKind: { raw: 'none_yet' },
        propertyIdentifier: NA,
        numberingStatus: { raw: 'unverified' },
        issuingDepartment: NA,
        sourceRef: NA,
        assignedOn: NA,
        validUntil: NA,
        checkedOn: NA,
        privateNote: NA,
      },
    });
    expect(bad.record).toBeNull();
    expect(bad.errors.streetName).toMatch(/phone|e-mail/);

    expect(detectSensitiveHomeExposure('Home GPS 28.6139, 77.2090')).toContain('home_geolocation');
    expect(detectSensitiveHomeExposure('Voter ID EPIC123456')).toContain('identity_document_ref');

    const geoHouse = house('h-geo', {
      streetName: 'Near 28.6139, 77.2090 Link Rd',
      privateNote: 'Call neighbour before inspection',
    });
    const out = run([localRule('l1'), geoHouse]);
    expect(find(out, 'h-geo-privacy-exposure').level).toBe('check');

    const safeSummary = buildPrivacySafeSummary([geoHouse, app('a1')], { today: '2026-12-23' });
    expect(safeSummary).toContain('[HOUSE-NO-REDACTED]');
    expect(safeSummary).not.toContain('H.No. 14');
    expect(safeSummary).not.toContain('Call neighbour before inspection');
    expect(redactHouseNumberForPublic('H.No. 14/A')).toBe('[HOUSE-NO-REDACTED]');
  });

  it('produces a printable packet with ticked checklist items while omitting private notes', () => {
    const h1 = house('h1', { privateNote: 'secret reminder excluded from packet' });
    const packet = buildPacket(
      ws,
      { version: 1, slug: ws.slug, nextId: 3, records: [localRule('l1'), h1, app('a1')] },
      {
        today: '2026-12-23',
        ticked: { 'supportingRecords-0': true, 'supportingRecords-3': true },
      },
    );
    expect(packet).toContain('DOCUMENT CHECKLIST');
    expect(packet).toContain('[x] Local body name, ward name/number, and LGD ward code');
    expect(packet).toContain('[x] Adjacent left and right municipal house numbers');
    expect(packet).not.toContain('secret reminder excluded from packet');
  });
});

describe('page UI and end-to-end user journeys', () => {
  let root;
  let host;

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders routing, postal vs property ID vs house number explainer, checklist, invalid-input errors, and printable packet', () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

    act(() => {
      root.render(
        <MemoryRouter>
          <RecordWorkspace workspace={ws} storage={store} today="2026-12-23" />
        </MemoryRouter>,
      );
    });

    expect(host.querySelector('h1').textContent).toBe(ws.title);
    expect(host.querySelector('#rw-sec-addressDistinction').textContent).toContain('Postal address vs. property identifier vs. municipal house number');
    const checklistSection = host.querySelector('section[aria-labelledby="rw-checklists"]');
    expect(checklistSection.textContent).toContain('Supporting records checklist (no identity document upload needed)');

    // Route navigator journey: select local body, service need, and channel
    const corpRadio = host.querySelector('input[type="radio"][name="rw-q-localBodyType"][value="municipal_corp"]');
    const needRadio = host.querySelector('input[type="radio"][name="rw-q-serviceNeed"][value="new_assignment"]');
    const chanRadio = host.querySelector('input[type="radio"][name="rw-q-applicationChannel"][value="state_ulb_portal"]');
    act(() => {
      corpRadio.click();
      needRadio.click();
      chanRadio.click();
    });
    expect(host.textContent).toContain('Municipal Corporation — Property Assessment / Revenue & House-Numbering Wing');

    // Load invented example and inspect findings
    const tryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Try it with an invented example');
    act(() => {
      tryBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(host.textContent).toContain('Example Municipal Corporation (Test Fixture)');
    expect(host.textContent).toContain('Duplicate municipal house number detected');

    // Open form and test required/invalid field feedback
    const addHouseBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Add a municipal house-number record');
    act(() => {
      addHouseBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const submitBtn = [...host.querySelectorAll('button[type="submit"]')].find((b) => b.textContent.includes('Add municipal house-number record'));
    act(() => {
      submitBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(host.querySelector('[role="alert"]')).not.toBeNull();

    // Cancel form, tick checklist item, and open printable packet
    const cancelBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel');
    act(() => {
      cancelBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const firstBox = checklistSection.querySelector('input[type="checkbox"]');
    act(() => {
      firstBox.click();
    });
    const packetBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Show printable packet');
    act(() => {
      packetBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const packetPre = host.querySelector('#rw-packet');
    expect(packetPre).not.toBeNull();
    expect(packetPre.textContent).toContain('[x] Local body name, ward name/number');

    // Erase everything clears workspace cleanly
    const eraseBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Erase everything on this page');
    act(() => {
      eraseBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(host.querySelector('#rw-packet')).toBeNull();
    expect(host.textContent).toContain('Everything on this page was erased.');
  });
});
