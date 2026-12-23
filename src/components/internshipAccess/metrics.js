import { towns, notices, sourceDate, trainingSource } from './snapshot.js';

export const fields = { language: 'Working language', access: 'Disability access', remote: 'Remote participation' };
export const radii = [25, 50, 100];

export function validatePoint({ lat, lon }) {
  // Broad study window catches reversed axes and out-of-region coordinates.
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 28 || lat > 32 || lon < 77 || lon > 82) {
    throw Error('Check the Uttarakhand reference coordinates.');
  }
}

const rad = degrees => degrees * Math.PI / 180;
export function distance(a, b) {
  validatePoint(a);
  validatePoint(b);
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function band(km) {
  return km <= 25 ? '0–25 km' : km <= 50 ? 'Over 25–50 km' : km <= 100 ? 'Over 50–100 km' : 'Over 100 km';
}

// Only public site-level fields enter the output. No demographic or participant counts.
export function calculate(radius, records = notices, places = towns) {
  if (!radii.includes(radius)) throw Error('Unsupported radius');
  const lookup = new Map();
  for (const place of places) {
    validatePoint(place);
    if (!place.name || lookup.has(place.name)) throw Error('Invalid town key');
    lookup.set(place.name, place);
  }
  const unique = new Map();
  for (const { town, title, url, language, access, remote } of records) {
    if (!lookup.has(town) || !/^https:\/\/(www\.)?drdo\.gov\.in\//.test(url)) throw Error('Invalid notice source or town');
    unique.set(town + '|' + url.split('#')[0], { town, title, url, language, access, remote });
  }
  return places.map(({ name, lat, lon, district, centres, rail, transport }) => {
    const place = { name, lat, lon, district, centres, rail, transport };
    const sorted = [...unique.values()].map(record => ({
      ...record, km: distance(place, lookup.get(record.town))
    })).sort((a, b) => a.km - b.km);
    const nearby = sorted.filter(item => item.km <= radius);
    const gaps = Object.keys(fields).filter(key => nearby.some(item => !item[key]));
    return {
      place, nearby, gaps, nearest: sorted[0],
      density: nearby.length * 10000 / (Math.PI * radius ** 2)
    };
  });
}

export function reviewText(rows, radius) {
  return [
    'Uttarakhand internship coverage review · 2025 notice sample',
    'Source check ' + sourceDate + ' · Radius ' + radius + ' km · ' + trainingSource,
    'Zero means no matching records in this sample. Add public source URLs and dates only. Exclude personal details.',
    ...rows.flatMap(({ place, nearby, gaps }) => [
      '', place.name + ' · ' + place.district + ' district', place.transport,
      ...nearby.map(item => item.title + ' ' + item.url),
      nearby.length ? 'Verify missing information — ' + gaps.map(key => fields[key]).join(', ') : 'Check for omitted notices and all participation details.',
      'Confirm district ITIs — ' + place.centres.join(', '),
      'Correction / public evidence / date / review decision: ____________________'
    ])
  ].join('\n');
}
