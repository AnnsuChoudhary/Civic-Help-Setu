// Source checks cover the linked inventories and maps, never a resident's coordinates.
const kerala = {
  state: 'Kerala', district: 'Kollam', authority: 'State Wetland Authority Kerala',
  portal: 'https://www.swak.kerala.gov.in/'
};
const inventory = 'https://indianwetlands.in/view-wetland/?profile=';
const metadata = { checked: '2026-12-23', validFrom: null, validTo: null, revision: 1 };

export const sites = [
  {
    ...metadata, ...kerala, id: 'kl-ashtamudi', name: 'Ashtamudi Wetland',
    registry: inventory + 'MTI4NA%3D%3D',
    map: 'https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/2.Ashtamudi.pdf#page=16'
  },
  {
    ...metadata, ...kerala, id: 'kl-sasthamkotta', name: 'Sasthamkotta Lake',
    registry: inventory + 'MTI4Mg%3D%3D',
    map: 'https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/17.Sasthamkotta-Lake.pdf'
  },
  {
    ...metadata, id: 'tn-pallikaranai', name: 'Pallikaranai Marsh', state: 'Tamil Nadu', district: 'Chennai',
    authority: 'Tamil Nadu State Wetlands Authority',
    portal: 'https://www.tnswa.tn.gov.in/ramsar-site-information.php?token=Pallikaranai-Marsh-Reserve-Forest',
    registry: inventory + 'MjA1Mg%3D%3D',
    map: 'https://tnswa.tn.gov.in/pdf/ris_document/Pallikaranai%20Marsh%20Reserve%20Forest.pdf#page=3'
  }
];

export const reasons = ['location', 'correction', 'conflict'];
export const topics = ['boundary', 'works', 'water'];

export function lookup(state, district, id, records = sites) {
  const matches = records.filter(s => s.state === state && s.district === district && (!id || s.id === id));
  if (!matches.length) return { error: 'missing' };
  if (!id || matches.length > 1) return { error: 'ambiguous' };
  const site = matches[0];
  const host = state === 'Kerala' ? 'swak.kerala.gov.in' : 'tnswa.tn.gov.in';
  try {
    for (const key of ['registry', 'map', 'portal']) {
      const url = new URL(site[key]);
      if (url.protocol !== 'https:' || url.username || url.password ||
        url.host.replace(/^www\./, '') !== (key === 'registry' ? 'indianwetlands.in' : host)) return { error: 'missing' };
    }
  } catch { return { error: 'missing' }; }
  return { site };
}

export function reviewKey(data) {
  if (!data || data.consent !== true || Object.keys(data).length !== 5 ||
      !reasons.includes(data.reason) || !topics.includes(data.topic)) return null;
  const site = sites.find(s => s.id === data.site && s.revision === data.revision);
  return site ? [site.id, site.revision, data.topic, data.reason].join('_') : null;
}
