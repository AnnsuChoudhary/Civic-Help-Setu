const dept = 'Department of Empowerment of Persons with Disabilities (DEPwD)';
const checked = '2026-12-23';
const india = { authority: dept, jurisdiction: 'India', checked, state: 'active' };
export const scheme = {
  ...india,
  title: 'DDRS guidelines and model projects',
  date: '2024-10-01',
  dateLabel: 'Guidelines effective',
  url: 'https://depwd.gov.in/en/ddrs/',
};
export const complaints = {
  ...india,
  title: 'Public service grievances',
  authority: 'Ministry of Personnel, Public Grievances and Pensions · PIB',
  date: '2025-04-02',
  dateLabel: 'Published',
  url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2117813',
};
const register = {
  ...india,
  title: 'DDRS grant releases 2023–24',
  date: '2024-06-26',
  dateLabel: 'Published',
  url: 'https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2024/06/202406261784178579.pdf',
};

export const categories = {
  id: 'Special school · intellectual disability',
  hi: 'Special school · hearing impairment',
  vi: 'Special school · visual impairment',
  home: 'Halfway home · psychosocial rehabilitation',
  leprosy: 'Rehabilitation after leprosy treatment',
};
function project(row, page, state, district, name, category) {
  return {
    row,
    state,
    district,
    name,
    category,
    period: '2023–24',
    current: 'unverified',
    source: {
      ...register,
      jurisdiction: district + ', ' + state,
      url: register.url + '#page=' + page,
    },
  };
}
export const projects = [
  project(2, 1, 'Andhra Pradesh', 'Prakasam', 'Adi Andhra Educational Society', 'id'),
  project(5, 1, 'Andhra Pradesh', 'Eluru', 'Adithya Educational Society', 'hi'),
  project(31, 2, 'Andhra Pradesh', 'Guntur', 'Kala Social Welfare Society', 'vi'),
  project(38, 2, 'Andhra Pradesh', 'Nandyala', 'Louis Braille Blind Welfare Association', 'vi'),
  project(
    293,
    12,
    'Odisha',
    'Subarnapur',
    'National Rural Development Cooperation (NRDC)',
    'leprosy',
  ),
  project(294, 12, 'Odisha', 'Subarnapur', 'National Rural Development Cooperation (NRDC)', 'hi'),
  project(302, 13, 'Odisha', 'Sundargarh', 'Regional Rehabilitation & Research Centre', 'id'),
  project(304, 13, 'Odisha', 'Nayagarh', 'Saheed Yuba Sangha', 'hi'),
  project(432, 18, 'Telangana', 'Rangareddy', 'Shanthiniketan', 'id'),
  project(433, 18, 'Telangana', 'Rangareddy', 'Shanthiniketan', 'home'),
  project(436, 18, 'Telangana', 'Nizamabad', 'Sneha Society for Rural Reconstruction', 'vi'),
  project(437, 18, 'Telangana', 'Nizamabad', 'Sneha Society for Rural Reconstruction', 'id'),
];
export const statuses = {
  active: 'Active reference',
  paused: 'Paused',
  expired: 'Expired',
  unverified: 'Unverified or stale',
  unavailable: 'Unavailable',
};
const validDate = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
export function status(source, now = Date.now()) {
  if (
    !source?.authority ||
    !source.jurisdiction ||
    !/^https:\/\/(?:cdnbbsr\.s3waas|depwd|www\.pib)\.gov\.in\//.test(source.url)
  )
    return 'unavailable';
  if (['paused', 'expired', 'unavailable'].includes(source.state)) return source.state;
  if (
    source.state !== 'active' ||
    !validDate(source.checked) ||
    !validDate(source.date) ||
    source.date > source.checked ||
    !Number.isFinite(now)
  )
    return 'unverified';
  const age = now - Date.parse(source.checked);
  return age < 0 || age >= 90 * 86400000 ? 'unverified' : 'active';
}
export const unique = (values) => [...new Set(values)].sort();
export function filter({ state, district, category }, list = projects) {
  if (
    !Array.isArray(list) ||
    [state, district, category].some((v) => typeof v !== 'string') ||
    (state && !list.some((r) => r.state === state)) ||
    (district && !list.some((r) => r.state === state && r.district === district)) ||
    (category && !Object.hasOwn(categories, category))
  )
    return null;
  return list.filter(
    (r) =>
      (!state || state === r.state) &&
      (!district || district === r.district) &&
      (!category || category === r.category),
  );
}
export const reasons = [
  'Organisation name',
  'District',
  'Project category',
  'Funding period',
  'Source link',
];
export function correction(row, reason) {
  const item = projects.find((p) => p.row === row);
  if (!item || !reasons.includes(reason)) throw Error('Unknown request');
  return [
    'Please review this DDRS directory entry.',
    reason + ' needs verification.',
    item.name,
    item.source.jurisdiction,
    categories[item.category],
    item.source.title + ' · row ' + item.row,
    item.source.url,
    'Checked ' + item.source.checked,
  ].join('\n');
}
