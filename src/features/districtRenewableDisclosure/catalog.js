// Public source transcriptions. A report calculation is never a meter reading.
export const SCHEMA_VERSION = 1;
export const authorities = Object.freeze({
  bmc: { name: 'Brihanmumbai Municipal Corporation', state: 'Maharashtra', locality: 'Mumbai',
    hosts: ['mcap.mcgm.gov.in'] },
  anert: { name: 'Agency for New and Renewable Energy Research and Technology', state: 'Kerala',
    locality: 'Thiruvananthapuram', hosts: ['anert.gov.in'] },
  ksad: { name: 'Kerala State Audit Department', state: 'Kerala', locality: 'Pazhayannur',
    hosts: ['pazhayannurpanchayat.lsgkerala.gov.in'] },
});

const climate = {
  title: 'BMC Climate Budget Report FY 2025–26',
  url: 'https://mcap.mcgm.gov.in/wp-content/uploads/2025/06/English_CB-Report-2025-26_digital.pdf',
  published: null, checked: '2026-07-29', authority: 'bmc',
};
const tender = {
  title: 'ANERT Solar City public buildings tender',
  url: 'https://anert.gov.in/sites/default/files/inline-files/Solar_City_71_sites_0.pdf',
  published: null, checked: '2026-07-29', authority: 'anert',
  note: 'The cover and an interior page show different tender reference numbers. Confirm the applicable reference with ANERT.',
};

const municipal = (id, title, section, capacity, generation, period) => ({
  id, state: 'Maharashtra', jurisdiction: 'Mumbai', authority: 'bmc', district: null,
  versions: [{ version: 1, status: 'reported-complete', title,
    source: { ...climate, section, page: section.endsWith('137') ? 141 : 142 }, period,
    capacity: { value: capacity, unit: 'kW', basis: 'reported-installed' },
    generation: { value: generation, unit: 'MWh', basis: 'source-calculation',
      note: 'The report calculates annual generation using capacity × 8 hours × 365 days. It does not give a meter reading.' },
    maintenance: null }],
});

export const rawCatalog = [
  municipal('bmc-schools-gs-solar', 'Four municipal schools · G/S ward', 'Printed page 137', 20, 58.4, 'FY 2023–24'),
  municipal('bmc-sewer-office-solar', 'Sewer office terrace solar plant', 'Printed page 138', 35, 102.2, 'FY 2023–24'),
  municipal('bmc-topiwala-market-solar', 'Topiwala Market solar system', 'Printed page 138', 100, 292, 'FY 2024–25'),
  {
    id: 'anert-solar-city-71-buildings', state: 'Kerala', jurisdiction: 'Thiruvananthapuram',
    authority: 'anert', district: null,
    versions: [{ version: 1, status: 'tender-notice', title: 'Solar City · 71 public buildings tender',
      source: { ...tender, section: 'Pages 2, 18 and 27 · scope and maintenance', page: 32 },
      period: 'December 2022 tender', capacity: { value: 1232, unit: 'kW', basis: 'proposed' }, generation: null,
      maintenance: 'Tender specifies preventive visits and quarterly reporting of maintenance and generation to ANERT district offices. Completion and actual output are not established by this tender.' }],
  },
  {
    id: 'pazhayannur-veterinary-solar', state: 'Kerala', district: 'Thrissur', jurisdiction: 'Pazhayannur',
    authority: 'ksad',
    versions: [{ version: 1, status: 'audit-note', title: 'Pazhayannur veterinary hospital solar proposal',
      source: { title: 'Pazhayannur Grama Panchayat audit report 2024–25', authority: 'ksad',
        url: 'https://pazhayannurpanchayat.lsgkerala.gov.in/en/node/38', published: null,
        documentDate: '2026-02-19', checked: '2026-07-29', section: '2024–25 report, paragraph 1-36', page: null },
      period: 'FY 2024–25 audit', capacity: { value: 5, unit: 'kWp', basis: 'proposed' },
      generation: null, maintenance: null }],
  },
];
