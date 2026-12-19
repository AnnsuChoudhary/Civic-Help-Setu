/**
 * Curated directory entries, device preparation guides, handover checklist items,
 * and official escalation channels for Issue #3602:
 * Public E-Waste Collection Point Verification and Safe Handover Guide.
 *
 * Every entry claiming authorisation MUST cite a verifiable official source URL
 * (.gov.in / .nic.in), a concrete authorisation evidence reference, and a valid
 * lastChecked ISO date (YYYY-MM-DD). Entries lacking evidence are never marked
 * authorised by ewasteCollectionService.
 */

export const EWASTE_DATA_VERSION = '2026-12-18';

export const COLLECTION_OPTION_TYPES = Object.freeze([
  { id: 'collection_centre', label: 'SPCB / CPCB Authorised Collection Centre' },
  { id: 'municipal_dropoff', label: 'Municipal E-Waste Drop-Off Point' },
  { id: 'producer_takeback', label: 'Producer / Brand EPR Take-Back Channel' },
  { id: 'retail_takeback', label: 'Authorised Retail Take-Back Counter' },
]);

export const DEVICE_CATEGORIES = Object.freeze([
  { id: 'phones_tablets', label: 'Phones & Tablets' },
  { id: 'laptops_pcs', label: 'Laptops, PCs & Drives' },
  { id: 'batteries_chargers', label: 'Batteries & Power Banks' },
  { id: 'printers_appliances', label: 'Printers & Small Appliances' },
]);

export const EWASTE_COLLECTION_POINTS = Object.freeze([
  {
    id: 'ew-cpcb-national-directory',
    name: 'CPCB Registered E-Waste Recyclers & Collection Network',
    optionType: 'collection_centre',
    city: 'All India (National)',
    area: 'Central Registry',
    accessNote: 'Verify facility registration number and valid consent before drop-off.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Portal available 24x7; individual centre timings vary by state',
    sourceName: 'Central Pollution Control Board (CPCB)',
    sourceUrl: 'https://cpcb.nic.in/e-waste/',
    lastChecked: '2026-12-18',
    evidenceReference: 'E-Waste (Management) Rules, 2022 — CPCB Central EPR & Recycler Registry',
    evidenceType: 'Official CPCB Registry',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-dpcc-delhi-network',
    name: 'Delhi Pollution Control Committee (DPCC) E-Waste Collection Centres',
    optionType: 'collection_centre',
    city: 'Delhi NCR',
    area: 'NCT of Delhi',
    accessNote: 'Check the state PCB authorisation list for active ward-level drop-off addresses.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Mon–Sat, 10:00–17:00 (confirm specific centre before travel)',
    sourceName: 'Delhi Pollution Control Committee (DPCC)',
    sourceUrl: 'https://www.dpcc.delhigovt.nic.in/',
    lastChecked: '2026-12-15',
    evidenceReference: 'DPCC Authorised E-Waste Dismantlers & Collection Centres List',
    evidenceType: 'State PCB Authorisation List',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-mpcb-maharashtra-network',
    name: 'MPCB Authorised E-Waste Collection & Recycler Directory',
    optionType: 'collection_centre',
    city: 'Mumbai / Pune / Maharashtra',
    area: 'Maharashtra Urban Local Bodies',
    accessNote: 'Confirm active MPCB consent-to-operate validity on the state portal.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Mon–Sat, 09:30–17:30 (varies by municipal drop-off)',
    sourceName: 'Maharashtra Pollution Control Board (MPCB)',
    sourceUrl: 'https://mpcb.gov.in/',
    lastChecked: '2026-12-10',
    evidenceReference: 'MPCB E-Waste Management Authorisation & Collection Centre Register',
    evidenceType: 'State PCB Authorisation List',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-kspcb-karnataka-network',
    name: 'KSPCB Authorised E-Waste Collection & Municipal Drop-Offs',
    optionType: 'municipal_dropoff',
    city: 'Bengaluru / Karnataka',
    area: 'Bengaluru & Karnataka Districts',
    accessNote: 'Use KSPCB-listed collection centres or municipal dry-waste/e-waste collection drives.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Mon–Sat, 10:00–17:00 (confirm drive schedule with ULB)',
    sourceName: 'Karnataka State Pollution Control Board (KSPCB)',
    sourceUrl: 'https://kspcb.karnataka.gov.in/',
    lastChecked: '2026-12-12',
    evidenceReference: 'KSPCB Authorised E-Waste Handlers & PRO Collection Directory',
    evidenceType: 'State PCB Authorisation List',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-tnpcb-tamilnadu-network',
    name: 'TNPCB Authorised E-Waste Collection Centres',
    optionType: 'collection_centre',
    city: 'Chennai / Tamil Nadu',
    area: 'Chennai & Tamil Nadu',
    accessNote: 'Check TNPCB list for authorised PRO and dismantler collection counters.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Mon–Fri, 10:00–17:00',
    sourceName: 'Tamil Nadu Pollution Control Board (TNPCB)',
    sourceUrl: 'https://tnpcb.gov.in/',
    lastChecked: '2026-12-08',
    evidenceReference: 'TNPCB E-Waste Rules Registered Collection & Dismantling Directory',
    evidenceType: 'State PCB Authorisation List',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-epr-producer-takeback',
    name: 'EPR Producer & Authorised Retail Take-Back Guidance',
    optionType: 'producer_takeback',
    city: 'All India (National)',
    area: 'Manufacturer Service Centres & Retail Counters',
    accessNote: 'Under E-Waste (Management) Rules, 2022, registered producers must provide EPR take-back info on their official product portals.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs', 'batteries_chargers', 'printers_appliances'],
    hours: 'Brand service centre business hours',
    sourceName: 'Ministry of Electronics & IT (MeitY) / CPCB E-Waste Rules',
    sourceUrl: 'https://www.meity.gov.in/',
    lastChecked: '2026-12-14',
    evidenceReference: 'E-Waste (Management) Rules, 2022 — Extended Producer Responsibility (EPR) Take-Back Mandate',
    evidenceType: 'Statutory EPR Rule',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-unverified-informal-sample',
    name: 'Local Market Informal Scrap Collector (Unverified Listing)',
    optionType: 'retail_takeback',
    city: 'General Notice',
    area: 'Unverified Claims',
    accessNote: 'Do not hand over personal devices or batteries unless valid CPCB/SPCB authorisation evidence is verified.',
    acceptedCategories: ['phones_tablets', 'batteries_chargers'],
    hours: 'Not verified',
    sourceName: 'Community Tip (Pending Official Verification)',
    sourceUrl: '',
    lastChecked: '2026-12-01',
    evidenceReference: '',
    evidenceType: '',
    evidenceVerified: false,
    claimedAuthorised: true,
  },
]);

export const EWASTE_DEVICE_GUIDES = Object.freeze([
  {
    id: 'phones_tablets',
    title: 'Smartphones & Tablets',
    summary: 'Back up locally, remove locks, factory reset on-device, and pull out physical cards before handover.',
    dataWipingSteps: [
      'Back up photos, contacts, and authenticator recovery codes to your own computer or encrypted drive—never upload device contents here.',
      'Sign out of Google, Apple ID, or device vendor accounts and turn off Find My / Factory Reset Protection (FRP).',
      'Run the built-in factory reset ("Erase all data") on the phone or tablet itself and wait until the welcome screen reappears.',
      'Eject and keep physical SIM cards and microSD memory cards; destroy expired SIMs separately.',
    ],
    physicalPrepSteps: [
      'Do not pry open sealed batteries; if the back cover is bulging, treat it as a damaged lithium battery.',
      'Keep charger bricks and intact cables bundled separately so recyclers can sort copper and plastics safely.',
    ],
    neverDo: [
      'Do not hand over a signed-in device or share your PIN/password with a collector.',
      'Do not upload device screenshots, IMEI logs, or personal backups to unknown verification sites.',
    ],
  },
  {
    id: 'laptops_pcs',
    title: 'Laptops, Desktops & Storage Drives',
    summary: 'Encrypt or securely wipe drives on your own machine, unpair accounts, and remove external media.',
    dataWipingSteps: [
      'Transfer required tax, identity, or work files to your own backup drive before wiping.',
      'Deauthorize software licences, sign out of browsers and password managers, and clear saved passkeys.',
      'Enable full-disk encryption (BitLocker / FileVault / LUKS) before running a clean OS reset or multi-pass storage wipe on the device.',
      'Check optical drives, SD card slots, and USB ports for forgotten media before packing.',
    ],
    physicalPrepSteps: [
      'If a removable laptop battery is intact, keep it seated or pack it separately with terminals insulated.',
      'Label cracked screens or exposed glass clearly on the outer box for safe handling.',
    ],
    neverDo: [
      'Do not hammer, drill, or burn hard drives at home—this releases toxic dust and does not guarantee safe recycling.',
      'Do not leave company or personal backup archives on the device expecting the collector to delete them.',
    ],
  },
  {
    id: 'batteries_chargers',
    title: 'Lithium Batteries, Power Banks & Chargers',
    summary: 'Prevent short circuits and thermal fires by insulating terminals and isolating swollen cells.',
    dataWipingSteps: [
      'Standard batteries and power banks hold no user data, though smart hubs/routers bundled with chargers should be factory-reset.',
    ],
    physicalPrepSteps: [
      'Cover exposed metal terminals on loose batteries with clear or electrical non-conductive tape.',
      'Place swollen, leaking, or warm batteries in a rigid non-metallic container with dry sand or cardboard padding.',
      'Hand batteries directly to an authorised e-waste or hazardous-battery counter rather than mixed household bins.',
    ],
    neverDo: [
      'Never puncture, bend, crush, or throw lithium-ion cells into regular municipal garbage trucks (fire hazard).',
      'Never tape multiple bare terminals together or store loose cells in metal tins.',
    ],
  },
  {
    id: 'printers_appliances',
    title: 'Printers, Monitors & Small Appliances',
    summary: 'Clear printer memory/network credentials, pack toner/glass safely, and avoid dismantling CRT or cooling units.',
    dataWipingSteps: [
      'On Wi-Fi printers and smart appliances, reset network settings and clear stored scan/fax logs on the device panel.',
      'Remove any attached USB thumb drives or SD memory cards from printers or smart TVs.',
    ],
    physicalPrepSteps: [
      'Seal used ink or toner cartridges in a leak-proof bag before placing them with the printer.',
      'Coil power cords neatly and secure loose trays with paper tape.',
    ],
    neverDo: [
      'Never break open CRT monitors, fluorescent backlight tubes, or refrigerator coils—they contain lead, mercury, or regulated gases.',
    ],
  },
]);

export const EWASTE_HANDOVER_CHECKLIST_ITEMS = Object.freeze([
  'Backed up needed files on my own personal storage (nothing uploaded here)',
  'Signed out of cloud accounts and disabled activation locks (Find My / FRP)',
  'Completed factory reset or encrypted drive wipe on the device itself',
  'Removed SIM cards, microSD cards, and USB drives',
  'Insulated loose battery terminals and kept swollen cells uncrushed',
  'Verified the collection point official source and authorisation evidence',
  'Recorded or saved an optional handover acknowledgement reference',
]);

export const EWASTE_HANDOVER_REQUIREMENTS = Object.freeze({
  'Backed up needed files on my own personal storage (nothing uploaded here)': {
    type: 'optional',
    source: { name: 'MeitY Safe Device Hygiene Guidance', url: 'https://www.meity.gov.in/' },
  },
  'Signed out of cloud accounts and disabled activation locks (Find My / FRP)': {
    type: 'required',
    source: { name: 'MeitY / CPCB Safe Handover Guidance', url: 'https://www.meity.gov.in/' },
  },
  'Completed factory reset or encrypted drive wipe on the device itself': {
    type: 'required',
    source: { name: 'MeitY Safe Device Hygiene Guidance', url: 'https://www.meity.gov.in/' },
  },
  'Removed SIM cards, microSD cards, and USB drives': {
    type: 'required',
    source: { name: 'Citizen Privacy & Data Minimization Practice', url: 'https://www.meity.gov.in/' },
  },
  'Insulated loose battery terminals and kept swollen cells uncrushed': {
    type: 'conditional',
    condition: 'Required whenever handing over loose lithium batteries, power banks, or swollen cells',
    source: { name: 'CPCB E-Waste Safe Handling Guidance', url: 'https://cpcb.nic.in/e-waste/' },
  },
  'Verified the collection point official source and authorisation evidence': {
    type: 'required',
    source: { name: 'E-Waste (Management) Rules, 2022', url: 'https://cpcb.nic.in/e-waste/' },
  },
  'Recorded or saved an optional handover acknowledgement reference': {
    type: 'optional',
    source: { name: 'CPCB EPR Handover Documentation', url: 'https://cpcb.nic.in/e-waste/' },
  },
});

export const REPORT_TYPES = Object.freeze([
  { id: 'unverified_dumping', label: 'Unverified / Illegal E-Waste Dumping or Burning' },
  { id: 'misleading_claim', label: 'Misleading "Authorised Collector" Claim Without Evidence' },
  { id: 'refusal_or_fee', label: 'Authorised Take-Back Refusal or Unauthorised Fee Demand' },
  { id: 'stale_or_closed', label: 'Listed Collection Point Closed, Moved, or Unreachable' },
]);

export const OFFICIAL_REPORTING_CHANNELS = Object.freeze([
  {
    name: 'CPCB E-Waste Management Portal',
    url: 'https://cpcb.nic.in/e-waste/',
    verified: true,
    lastVerified: '2026-12-18',
  },
  {
    name: 'CPGRAMS Public Grievance Portal',
    url: 'https://pgportal.gov.in/',
    verified: true,
    lastVerified: '2026-12-18',
  },
  {
    name: 'DPCC (Delhi) Environmental Complaints',
    url: 'https://www.dpcc.delhigovt.nic.in/',
    verified: true,
    lastVerified: '2026-12-15',
  },
  {
    name: 'MPCB (Maharashtra) Citizen Portal',
    url: 'https://mpcb.gov.in/',
    verified: true,
    lastVerified: '2026-12-10',
  },
]);
