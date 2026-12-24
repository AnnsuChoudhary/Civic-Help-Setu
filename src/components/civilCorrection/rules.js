export const sources = {
  act: { authority: 'India Code · Parliament', url: 'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_5_40_00006_196918_1517807324141&filename=a1969-18.pdf&type=actfile#page=11',
    effective: '1969 Act · section 15 as published in India Code', checked: '2026-12-24', scope: 'India' },
  delhi: { authority: 'Delhi Chief Registrar · Citizen Charter', url: 'https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/link_5.pdf#page=3',
    effective: 'Charter publication date not stated · cites Delhi Rule 11', checked: '2026-12-24', scope: 'Delhi' },
  hospital: { authority: 'Lok Nayak Hospital, Delhi', url: 'https://lnjp.delhi.gov.in/lnjp/corrections',
    effective: 'Page updated 07/08/2026 · effective date not stated', checked: '2026-12-24', scope: 'Lok Nayak Hospital' },
};

export const regions = ['Delhi', 'Other Indian state or UT', 'Outside India', 'Unknown'];
export const relationships = ['Self', 'Parent or guardian', 'Original informant', 'Other or unsure'];
export const categories = {
  spelling: 'Spelling or typographical error',
  parent: 'Parent details',
  date: 'Date or place',
  other: 'Other correction',
};

// Claims are scoped to the source. Institutional procedures do not replace
// the registrar's decision about the civil register.
export const evidence = {
  spelling: 'Ask the registrar which existing record can support the spelling shown. Delhi’s charter describes clerical errors separately.',
  parent: 'Identify the original entry and the supporting facts about the parent. Ask the registrar whether the issue is a substantive error.',
  date: 'Identify the original entry and the evidence of the event date or place. Ask the registrar what declarations or review apply.',
  other: 'Describe the type of error without sending personal records here. Ask the registrar which evidence applies.',
};

export function route({ event, registration, residence, relationship, category, hospital, conflict, recordType }) {
  if (![event, registration, residence].every(v => regions.includes(v)) ||
      !relationships.includes(relationship) || !Object.hasOwn(categories, category)) return { state: 'incomplete' };
  if (conflict) return { state: 'review' };
  if (recordType === 'death') return { state: 'confirm', source: 'act' };
  if (registration !== 'Delhi' || event !== 'Delhi') return { state: 'confirm', source: 'act' };
  if (relationship === 'Other or unsure') return { state: 'confirm', source: 'act' };
  return { state: 'scoped', source: 'delhi', hospital: Boolean(hospital),
    reason: 'The event and original registration are both in Delhi. Start with the registrar holding the entry. Current residence alone does not identify that registrar.' };
}

export function conflictingClaims(a, b) {
  return Boolean(a && b && a.jurisdiction === b.jurisdiction && a.category === b.category &&
    a.scope === b.scope && a.claim !== 'unclear' && b.claim !== 'unclear' && a.claim !== b.claim);
}

export function reviewPacket(category, sourceIds, readings = ['unclear', 'unclear'], jurisdiction = 'Unknown', recordType = 'birth') {
  if (!Object.hasOwn(categories, category) || !regions.includes(jurisdiction) ||
      !['birth', 'death'].includes(recordType) || !Array.isArray(readings) || readings.length !== 2 ||
      !readings.every(v => ['unclear', 'required', 'not required'].includes(v)) || sourceIds.length !== 2 ||
      sourceIds[0] === sourceIds[1] || !sourceIds.every(id => Object.hasOwn(sources, id))) return null;
  return { schemaVersion: 1, category, sourceIds, readings, jurisdiction, recordType, status: 'Needs editorial review',
    checked: '2026-12-24', sources: sourceIds.map(id => sources[id]) };
}
