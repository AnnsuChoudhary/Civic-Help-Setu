export const ELECTRICAL_HAZARDS = [
  { id: 'exposed-wire', label: 'Exposed conductor or wire', urgent: true, instruction: 'Do not touch it or allow others near it. Keep people and animals away.' },
  { id: 'sparking', label: 'Sparking, smoking or arcing equipment', urgent: true, instruction: 'Move away, warn others, and contact emergency/utility channels. Do not investigate closely.' },
  { id: 'leaning-pole', label: 'Leaning or damaged pole', urgent: true, instruction: 'Keep outside the fall and contact area. Do not stabilize or climb the asset.' },
  { id: 'unsafe-installation', label: 'Other unsafe public electrical installation', urgent: false, instruction: 'Keep a safe distance and use the relevant utility/local authority channel.' },
];

export function normalizeHazardLocation(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 160);
}

export function normalizeHazardDescription(value) {
  return String(value || '').trim().slice(0, 500);
}

export function buildHazardSummary({ hazardId, location, description }) {
  const hazard = ELECTRICAL_HAZARDS.find((item) => item.id === hazardId);
  if (!hazard) return null;
  return [
    `Hazard: ${hazard.label}`,
    `Approximate location: ${normalizeHazardLocation(location) || 'Not provided'}`,
    `Safe-distance description: ${normalizeHazardDescription(description) || 'Not provided'}`,
    'Status: Civic Help Setu is not dispatching responders.',
  ].join('\n');
}
